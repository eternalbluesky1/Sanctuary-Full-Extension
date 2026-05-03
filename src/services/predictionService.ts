/**
 * ML Prediction Service
 * Orchestrates Random Forest training and prediction
 * Auto-trains when sufficient data exists
 */

import {
    createTirednessModel,
    createTensionModel,
    trainModel,
    predict,
    saveModels,
    loadModels
} from '../ml/randomForest';
import {
    extractFeatures,
    vectorToArray,
    type ExtractFeaturesInput
} from '../ml/mlFeatures';
import type { CheckInEntry } from '../features/checkin/useCheckInStore';

// ============================================
// Types
// ============================================

export interface PredictionResult {
    tiredness: {
        value: number;
        label: string;
    };
    tension: {
        value: number;
        label: string;
    };
    confidence: 'high' | 'medium' | 'low';
    dataConfidence: number;
}

export interface TrainingStatus {
    isTrained: boolean;
    sampleCount: number;
    lastTrainedAt: number | null;
    canTrain: boolean;
    minSamplesRequired: number;
}

// ============================================
// Constants
// ============================================

const MIN_TRAINING_SAMPLES = 10;
const TRAINING_COOLDOWN_MS = 60 * 60 * 1000; // 1 hour
const TRAINING_STATUS_KEY = 'sanctuary-ml-training-status';

const STATE_LABELS: Record<number, string> = {
    1: 'Very Fresh',
    2: 'Fresh',
    3: 'Okay',
    4: 'Neutral',
    5: 'Tired',
    6: 'Very Tired',
    7: 'Exhausted',
};

// ============================================
// Training Status
// ============================================

async function getTrainingStatus(): Promise<{ lastTrainedAt: number | null; sampleCount: number }> {
    try {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
            const result = await chrome.storage.local.get(TRAINING_STATUS_KEY);
            const stored = result[TRAINING_STATUS_KEY] as { lastTrainedAt: number | null; sampleCount: number } | undefined;
            return stored || { lastTrainedAt: null, sampleCount: 0 };
        }
    } catch {
        // Fallback
    }
    return { lastTrainedAt: null, sampleCount: 0 };
}

async function saveTrainingStatus(lastTrainedAt: number, sampleCount: number): Promise<void> {
    try {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
            await chrome.storage.local.set({
                [TRAINING_STATUS_KEY]: { lastTrainedAt, sampleCount }
            });
        }
    } catch {
        // Ignore
    }
}

// ============================================
// Feature Extraction from Entries
// ============================================

/**
 * Convert check-in entries to feature vectors for training
 */
function entriesToFeatureVectors(entries: CheckInEntry[]): { X: number[][]; yTiredness: number[]; yTension: number[] } {
    const X: number[][] = [];
    const yTiredness: number[] = [];
    const yTension: number[] = [];

    for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const prevEntry = entries[i - 1];

        // Build input from entry data
        const input: ExtractFeaturesInput = {
            sessionStartTime: entry.timestamp - (i * 5 * 60 * 1000), // Estimate
            tabVisitCounts: {}, // We don't have tab history per entry
            tabSwitchTimestamps: [],
            idleRatio: 0,
            lastTiredness: prevEntry?.tiredness ?? null,
            lastTension: prevEntry?.tension ?? null,
            lastCheckinTime: prevEntry?.timestamp ?? null,
            questionnaireBaseline: null,
            totalCheckins: i,
        };

        const result = extractFeatures(input);

        // Override with actual entry data if available
        const vector = vectorToArray(result.vector);

        // Use actual entropy if stored
        if (entry.entropy !== undefined) {
            vector[4] = entry.entropy; // entropy_current
        }

        X.push(vector);
        yTiredness.push(entry.tiredness);
        yTension.push(entry.tension);
    }

    return { X, yTiredness, yTension };
}

// ============================================
// Main Functions
// ============================================

/**
 * Check if we can and should train models
 */
export async function checkTrainingStatus(entries: CheckInEntry[]): Promise<TrainingStatus> {
    const { lastTrainedAt, sampleCount } = await getTrainingStatus();
    const now = Date.now();

    const canTrain =
        entries.length >= MIN_TRAINING_SAMPLES &&
        (lastTrainedAt === null || now - lastTrainedAt >= TRAINING_COOLDOWN_MS || entries.length > sampleCount + 5);

    return {
        isTrained: lastTrainedAt !== null,
        sampleCount,
        lastTrainedAt,
        canTrain,
        minSamplesRequired: MIN_TRAINING_SAMPLES,
    };
}

/**
 * Train models on check-in data
 */
export async function trainModels(entries: CheckInEntry[]): Promise<boolean> {
    if (entries.length < MIN_TRAINING_SAMPLES) {
        console.log(`[ML] Not enough data to train: ${entries.length}/${MIN_TRAINING_SAMPLES}`);
        return false;
    }

    console.log(`[ML] Training models on ${entries.length} entries...`);

    try {
        const { X, yTiredness, yTension } = entriesToFeatureVectors(entries);

        const tirednessModel = createTirednessModel();
        const tensionModel = createTensionModel();

        const tirednessSuccess = trainModel(tirednessModel, X, yTiredness);
        const tensionSuccess = trainModel(tensionModel, X, yTension);

        if (tirednessSuccess && tensionSuccess) {
            await saveModels(tirednessModel, tensionModel);
            await saveTrainingStatus(Date.now(), entries.length);
            console.log('[ML] Models trained and saved successfully');
            return true;
        }
    } catch (error) {
        console.error('[ML] Training failed:', error);
    }

    return false;
}

/**
 * Get prediction for current state
 */
export async function getPrediction(
    currentFeatures: ExtractFeaturesInput
): Promise<PredictionResult | null> {
    try {
        const { tirednessModel, tensionModel } = await loadModels();

        if (!tirednessModel || !tensionModel) {
            return null;
        }

        const featureResult = extractFeatures(currentFeatures);
        const featureVector = vectorToArray(featureResult.vector);

        const tirednessValue = predict(tirednessModel, featureVector);
        const tensionValue = predict(tensionModel, featureVector);

        // Determine confidence
        let confidence: 'high' | 'medium' | 'low' = 'medium';
        if (featureResult.confidence.score >= 0.7) {
            confidence = 'high';
        } else if (featureResult.confidence.score < 0.4) {
            confidence = 'low';
        }

        return {
            tiredness: {
                value: tirednessValue,
                label: STATE_LABELS[Math.round(tirednessValue)] || 'Unknown',
            },
            tension: {
                value: tensionValue,
                label: STATE_LABELS[Math.round(tensionValue)] || 'Unknown',
            },
            confidence,
            dataConfidence: featureResult.confidence.score,
        };
    } catch (error) {
        console.error('[ML] Prediction failed:', error);
        return null;
    }
}

/**
 * Auto-train if conditions are met
 */
export async function autoTrain(entries: CheckInEntry[]): Promise<boolean> {
    const status = await checkTrainingStatus(entries);

    if (status.canTrain) {
        return await trainModels(entries);
    }

    return false;
}
