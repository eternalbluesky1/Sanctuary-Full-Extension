/**
 * ML Configuration
 * Hyperparameters for Random Forest and DBSCAN
 * Optimized for browser extension constraints
 */

// ============================================
// Random Forest Configuration
// ============================================

export const RF_CONFIG = {
    /**
     * Number of trees in the forest
     * - Power of 2 for efficiency
     * - 8 is sufficient for <50 training samples
     * - Accuracy stabilizes around 10-20 trees for small datasets
     */
    nEstimators: 8,

    /**
     * Maximum depth of each tree
     * - Shallow trees generalize better on small data
     * - Rule: maxDepth ≈ log2(nSamples), rounded down
     * - For 50 samples: log2(50) ≈ 5.6 → use 4
     */
    maxDepth: 4,

    /**
     * Minimum samples required to split a node
     * - Default of 2 causes overfitting on small data
     * - 3 ensures at least 2 samples per leaf
     */
    minSamplesSplit: 3,

    /**
     * Number of features to consider per split
     * - 'sqrt' = √14 ≈ 4 features per split
     * - Forces tree diversity (decorrelation)
     * - Standard practice for regression
     */
    maxFeatures: 'sqrt' as const,

    /**
     * Seed for reproducibility (optional)
     */
    seed: 42,
};

// ============================================
// DBSCAN Configuration
// ============================================

export const DBSCAN_CONFIG = {
    /**
     * Distance threshold (epsilon)
     * - Defines "neighborhood" radius
     * - 0.3 = 30% distance for normalized data
     * - Lower = tighter clusters, Higher = looser
     */
    epsilon: 0.3,

    /**
     * Minimum points to form a cluster
     * - 3 = "once is chance, twice coincidence, thrice pattern"
     * - Lower values detect patterns earlier with less data
     */
    minPoints: 3,
};

// ============================================
// Training Configuration
// ============================================

export const TRAINING_CONFIG = {
    /**
     * Minimum check-ins before training
     * - Need at least 6 (from calibration) to start
     */
    minSamplesForTraining: 6,

    /**
     * Retrain trigger threshold
     * - Retrain when this many new check-ins since last train
     */
    retrainThreshold: 5,

    /**
     * Maximum samples to use for training
     * - Prevents memory issues with very long history
     * - Uses most recent N samples
     */
    maxTrainingSamples: 200,
};

// ============================================
// Calibration Configuration
// ============================================

export const CALIBRATION_CONFIG = {
    /**
     * Interval between calibration check-ins (minutes)
     */
    intervalMinutes: 10,

    /**
     * Number of check-ins required to complete calibration
     */
    requiredCheckIns: 6,

    /**
     * Total calibration duration (minutes)
     */
    totalDuration: 60,

    /**
     * Maximum delayed responses before extending calibration
     */
    maxDelayedBeforeExtension: 2,

    /**
     * Time threshold for "delayed" response (minutes)
     */
    delayedThresholdMinutes: 15,
};
