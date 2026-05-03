/**
 * Random Forest Wrapper
 * Lightweight wrapper around ml-random-forest for browser extension
 * 
 * Now using REAL ml-random-forest package!
 */

import { RandomForestRegression } from 'ml-random-forest';
import { TRAINING_CONFIG, RF_CONFIG } from '../constants/mlConfig';

// ============================================
// Types
// ============================================

export interface RFModel {
    train(X: number[][], y: number[]): void;
    predict(X: number[][]): number[];
    toJSON(): object;
    isTrained(): boolean;
}

export interface SerializedModel {
    type: 'random-forest';
    data: object;
    trainedAt: number;
    sampleCount: number;
}

// ============================================
// Model Creation
// ============================================

/**
 * Create a new Random Forest model for tiredness prediction
 */
export function createTirednessModel(): RFModel {
    return createRFWrapper();
}

/**
 * Create a new Random Forest model for tension prediction
 */
export function createTensionModel(): RFModel {
    return createRFWrapper();
}

/**
 * Create a wrapped Random Forest model
 */
function createRFWrapper(): RFModel {
    let model: RandomForestRegression | null = null;
    let trained = false;
    let sampleCount = 0;

    return {
        train(X: number[][], y: number[]) {
            try {
                // Create new model with configuration
                // ml-random-forest uses numeric maxFeatures (fraction of features)
                model = new RandomForestRegression({
                    nEstimators: RF_CONFIG.nEstimators,
                    maxFeatures: 0.5, // 50% of features per split
                    seed: RF_CONFIG.seed,
                });

                model.train(X, y);
                trained = true;
                sampleCount = X.length;
                console.log(`[RF] Model trained on ${sampleCount} samples`);
            } catch (error) {
                console.error('[RF] Training error:', error);
                trained = false;
            }
        },

        predict(X: number[][]): number[] {
            if (!model || !trained) {
                console.warn('[RF] Model not trained, returning neutral predictions');
                return X.map(() => 4); // Neutral value
            }

            try {
                return model.predict(X);
            } catch (error) {
                console.error('[RF] Prediction error:', error);
                return X.map(() => 4);
            }
        },

        toJSON(): object {
            if (!model || !trained) {
                return { type: 'untrained' };
            }

            return {
                type: 'random-forest',
                data: model.toJSON(),
                trainedAt: Date.now(),
                sampleCount,
            } as SerializedModel;
        },

        isTrained(): boolean {
            return trained;
        },
    };
}

// ============================================
// Training
// ============================================

/**
 * Train a model with feature vectors and labels
 * Handles edge cases and validates input
 */
export function trainModel(model: RFModel, X: number[][], y: number[]): boolean {
    if (X.length < TRAINING_CONFIG.minSamplesForTraining) {
        console.warn(`[RF] Not enough samples: ${X.length} < ${TRAINING_CONFIG.minSamplesForTraining}`);
        return false;
    }

    if (X.length !== y.length) {
        console.error('[RF] X and y length mismatch');
        return false;
    }

    try {
        // Limit to max training samples (use most recent)
        const maxSamples = TRAINING_CONFIG.maxTrainingSamples;
        const startIdx = Math.max(0, X.length - maxSamples);
        const trainX = X.slice(startIdx);
        const trainY = y.slice(startIdx);

        model.train(trainX, trainY);
        return true;
    } catch (error) {
        console.error('[RF] Training failed:', error);
        return false;
    }
}

// ============================================
// Prediction
// ============================================

/**
 * Predict a single value from features
 * Returns value clamped to 1-7 scale
 */
export function predict(model: RFModel, features: number[]): number {
    try {
        const predictions = model.predict([features]);
        const raw = predictions[0];
        // Clamp to valid range and round
        return Math.round(Math.max(1, Math.min(7, raw)));
    } catch (error) {
        console.error('[RF] Prediction failed:', error);
        return 4; // Return neutral on error
    }
}

/**
 * Predict with confidence-aware output
 */
export interface PredictionResult {
    value: number;           // 1-7 scale
    raw: number;             // Unrounded prediction
    label: string;           // Human-readable label
    confidence: 'high' | 'medium' | 'low';
}

const STATE_LABELS: Record<number, string> = {
    1: 'Very Fresh',
    2: 'Fresh',
    3: 'Okay',
    4: 'Neutral',
    5: 'Tired',
    6: 'Very Tired',
    7: 'Exhausted',
};

export function predictWithMeta(
    model: RFModel,
    features: number[],
    dataConfidence: number // 0-1 from mlFeatures.ts
): PredictionResult {
    const raw = model.predict([features])[0] || 4;
    const value = Math.round(Math.max(1, Math.min(7, raw)));

    // Determine confidence based on model training + data quality
    let confidence: 'high' | 'medium' | 'low' = 'medium';
    if (!model.isTrained()) {
        confidence = 'low';
    } else if (dataConfidence >= 0.7) {
        confidence = 'high';
    } else if (dataConfidence < 0.4) {
        confidence = 'low';
    }

    return {
        value,
        raw,
        label: STATE_LABELS[value] || 'Unknown',
        confidence,
    };
}

// ============================================
// Serialization
// ============================================

/**
 * Serialize model for chrome.storage
 */
export function serializeModel(model: RFModel): string {
    try {
        return JSON.stringify(model.toJSON());
    } catch (error) {
        console.error('[RF] Serialization failed:', error);
        return '';
    }
}

/**
 * Deserialize model from storage
 */
export function deserializeModel(json: string): RFModel | null {
    try {
        const parsed = JSON.parse(json) as SerializedModel;

        if (parsed.type !== 'random-forest' || !parsed.data) {
            console.warn('[RF] Invalid serialized model format');
            return null;
        }

        // Create wrapper and load the model
        const wrapper = createRFWrapper();

        // Load the trained model from JSON
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const loadedModel = RandomForestRegression.load(parsed.data as any);

        // We need to create a new wrapper with the loaded model
        // Since we can't mutate the internal model directly, 
        // we create a custom wrapper
        return {
            train: wrapper.train,
            predict: (X: number[][]) => loadedModel.predict(X),
            toJSON: () => parsed,
            isTrained: () => true,
        };
    } catch (error) {
        console.error('[RF] Deserialization failed:', error);
        return null;
    }
}

// ============================================
// Storage Helpers
// ============================================

const TIREDNESS_MODEL_KEY = 'sanctuary-tiredness-model';
const TENSION_MODEL_KEY = 'sanctuary-tension-model';

/**
 * Save models to chrome.storage
 */
export async function saveModels(
    tirednessModel: RFModel,
    tensionModel: RFModel
): Promise<void> {
    try {
        const tirednessJson = serializeModel(tirednessModel);
        const tensionJson = serializeModel(tensionModel);

        if (tirednessJson && tensionJson) {
            await chrome.storage.local.set({
                [TIREDNESS_MODEL_KEY]: tirednessJson,
                [TENSION_MODEL_KEY]: tensionJson,
            });
            console.log('[RF] Models saved to storage');
        }
    } catch (error) {
        console.error('[RF] Failed to save models:', error);
    }
}

/**
 * Load models from chrome.storage
 */
export async function loadModels(): Promise<{
    tirednessModel: RFModel | null;
    tensionModel: RFModel | null;
}> {
    try {
        const result = await chrome.storage.local.get([
            TIREDNESS_MODEL_KEY,
            TENSION_MODEL_KEY,
        ]);

        return {
            tirednessModel: result[TIREDNESS_MODEL_KEY]
                ? deserializeModel(result[TIREDNESS_MODEL_KEY] as string)
                : null,
            tensionModel: result[TENSION_MODEL_KEY]
                ? deserializeModel(result[TENSION_MODEL_KEY] as string)
                : null,
        };
    } catch (error) {
        console.error('[RF] Failed to load models:', error);
        return { tirednessModel: null, tensionModel: null };
    }
}
