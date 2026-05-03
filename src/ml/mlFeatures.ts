/**
 * ML Feature Extraction Service
 * Extracts the 14-dimensional feature vector for Random Forest prediction
 * 
 * ADVERSARIAL FIX: Includes Data Confidence Score to handle "OS Blind Spot"
 * - When idle_ratio is high but no browser activity, confidence is LOW
 * - Predictions with low confidence should be presented as "uncertain"
 */

// ============================================
// Types
// ============================================

export interface FeatureVector {
    // Temporal (Biological Rhythm)
    time_sin: number;           // sin((hour/24) * 2π)
    time_cos: number;           // cos((hour/24) * 2π)
    day_segment: [number, number, number, number]; // One-hot: [Morning, Afternoon, Evening, Night]
    session_duration: number;   // Minutes since session start

    // Behavioral (Cognitive Load)
    entropy_current: number;    // Shannon entropy now (0-1 normalized)
    entropy_rolling: number;    // Avg entropy over window
    entropy_delta: number;      // Current - rolling (spike detection)
    switch_rate_current: number; // Tab switches/min now
    switch_rate_rolling: number; // Avg over window

    // Context
    idle_ratio: number;         // % of time idle (0-1)

    // State Momentum
    last_tiredness: number;     // Previous check-in (0-1 normalized from 1-7)
    last_tension: number;       // Previous check-in (0-1 normalized from 1-7)
    time_since_checkin: number; // Minutes since last check-in

    // Personal Baseline
    questionnaire_baseline: number; // Expected value at this hour (0-1)
}

export interface FeatureResult {
    vector: FeatureVector;
    confidence: DataConfidence;
}

export interface DataConfidence {
    score: number;              // 0-1, how much we trust the data
    reason: ConfidenceReason;   // Why confidence is low
    canPredict: boolean;        // Should we show prediction at all?
}

export type ConfidenceReason =
    | 'high_quality'            // Good data, trust prediction
    | 'high_idle_browser_open'  // Idle but browser visible (reading?)
    | 'high_idle_no_activity'   // Idle with no clicks (likely desktop app)
    | 'insufficient_data'       // Not enough check-ins yet
    | 'stale_state';            // Last check-in was too long ago

// ============================================
// Constants
// ============================================

const TWO_PI = 2 * Math.PI;
const ROLLING_WINDOW_MINUTES = 30;
const MAX_TAB_EVENTS = 100; // Cap for performance
const STALE_CHECKIN_THRESHOLD_MINUTES = 120; // 2 hours
const HIGH_IDLE_THRESHOLD = 0.8; // 80% idle = suspicious

// ============================================
// Cyclical Time Encoding
// ============================================

export function encodeTime(date: Date = new Date()): { time_sin: number; time_cos: number } {
    const hour = date.getHours() + date.getMinutes() / 60;
    const radians = (hour / 24) * TWO_PI;
    return {
        time_sin: Math.sin(radians),
        time_cos: Math.cos(radians),
    };
}

export function encodeDaySegment(date: Date = new Date()): [number, number, number, number] {
    const hour = date.getHours();
    // Morning: 6-12, Afternoon: 12-17, Evening: 17-21, Night: 21-6
    if (hour >= 6 && hour < 12) return [1, 0, 0, 0];  // Morning
    if (hour >= 12 && hour < 17) return [0, 1, 0, 0]; // Afternoon
    if (hour >= 17 && hour < 21) return [0, 0, 1, 0]; // Evening
    return [0, 0, 0, 1]; // Night
}

// ============================================
// Shannon Entropy
// ============================================

/**
 * Calculate Shannon entropy of tab distribution
 * High entropy = scattered across many tabs (distracted)
 * Low entropy = focused on few tabs (deep work)
 * 
 * @param tabVisitCounts - Map of tabId to visit count
 * @returns Normalized entropy (0-1)
 */
export function calculateEntropy(tabVisitCounts: Record<string, number>): number {
    const counts = Object.values(tabVisitCounts);
    if (counts.length === 0) return 0;
    if (counts.length === 1) return 0; // Perfect focus

    const total = counts.reduce((a, b) => a + b, 0);
    if (total === 0) return 0;

    // Calculate probability distribution
    const probabilities = counts.map(c => c / total);

    // Shannon entropy: H = -Σ p(x) * log2(p(x))
    let entropy = 0;
    for (const p of probabilities) {
        if (p > 0) {
            entropy -= p * Math.log2(p);
        }
    }

    // Normalize by max possible entropy (log2(n))
    const maxEntropy = Math.log2(counts.length);
    return maxEntropy > 0 ? entropy / maxEntropy : 0;
}

// ============================================
// Tab Switch Rate
// ============================================

/**
 * Calculate tab switches per minute
 * @param timestamps - Array of switch timestamps (ms)
 * @param windowMs - Time window to consider
 */
export function calculateSwitchRate(timestamps: number[], windowMs: number): number {
    if (timestamps.length < 2) return 0;

    const now = Date.now();
    const windowStart = now - windowMs;
    const recentSwitches = timestamps.filter(t => t >= windowStart);

    if (recentSwitches.length < 2) return 0;

    const windowMinutes = windowMs / 60000;
    return recentSwitches.length / windowMinutes;
}

// ============================================
// Data Confidence Score (ADVERSARIAL FIX)
// ============================================

/**
 * Calculate confidence in our data quality
 * This is the KEY FIX for the "OS Blind Spot" problem
 */
export function calculateConfidence(
    idleRatio: number,
    switchRate: number,
    timeSinceCheckin: number,
    totalCheckins: number
): DataConfidence {
    // Case 1: Not enough data yet
    if (totalCheckins < 3) {
        return {
            score: 0.3,
            reason: 'insufficient_data',
            canPredict: false,
        };
    }

    // Case 2: Stale check-in (user hasn't checked in for hours)
    if (timeSinceCheckin > STALE_CHECKIN_THRESHOLD_MINUTES) {
        return {
            score: 0.4,
            reason: 'stale_state',
            canPredict: true, // Can predict but with low confidence
        };
    }

    // Case 3: High idle with NO tab activity = likely using desktop apps
    if (idleRatio > HIGH_IDLE_THRESHOLD && switchRate < 0.5) {
        return {
            score: 0.3,
            reason: 'high_idle_no_activity',
            canPredict: true, // Predict but warn user
        };
    }

    // Case 4: High idle but SOME activity = reading/watching
    if (idleRatio > HIGH_IDLE_THRESHOLD && switchRate >= 0.5) {
        return {
            score: 0.6,
            reason: 'high_idle_browser_open',
            canPredict: true,
        };
    }

    // Case 5: Good data quality
    return {
        score: 0.9,
        reason: 'high_quality',
        canPredict: true,
    };
}

// ============================================
// Full Feature Extraction
// ============================================

export interface ExtractFeaturesInput {
    sessionStartTime: number;
    tabVisitCounts: Record<string, number>;
    tabSwitchTimestamps: number[];
    idleRatio: number;
    lastTiredness: number | null;  // 1-7 scale
    lastTension: number | null;    // 1-7 scale
    lastCheckinTime: number | null;
    questionnaireBaseline: number | null; // 1-7 scale
    totalCheckins: number;
}

export function extractFeatures(input: ExtractFeaturesInput): FeatureResult {
    const now = Date.now();
    const date = new Date(now);

    // Temporal features
    const { time_sin, time_cos } = encodeTime(date);
    const day_segment = encodeDaySegment(date);
    const session_duration = (now - input.sessionStartTime) / 60000; // minutes

    // Entropy (current window)
    const entropy_current = calculateEntropy(input.tabVisitCounts);
    // For rolling, we'd need historical data - using current as placeholder
    const entropy_rolling = entropy_current; // TODO: Implement rolling storage
    const entropy_delta = entropy_current - entropy_rolling;

    // Switch rates
    const windowMs = ROLLING_WINDOW_MINUTES * 60 * 1000;
    const switch_rate_current = calculateSwitchRate(
        input.tabSwitchTimestamps.slice(-MAX_TAB_EVENTS),
        5 * 60 * 1000 // 5 minute window for "current"
    );
    const switch_rate_rolling = calculateSwitchRate(
        input.tabSwitchTimestamps.slice(-MAX_TAB_EVENTS),
        windowMs
    );

    // State momentum (normalize 1-7 to 0-1)
    const last_tiredness = input.lastTiredness ? (input.lastTiredness - 1) / 6 : 0.5;
    const last_tension = input.lastTension ? (input.lastTension - 1) / 6 : 0.5;
    const time_since_checkin = input.lastCheckinTime
        ? (now - input.lastCheckinTime) / 60000
        : 999; // Large value if never checked in

    // Baseline (normalize 1-7 to 0-1)
    const questionnaire_baseline = input.questionnaireBaseline
        ? (input.questionnaireBaseline - 1) / 6
        : 0.5;

    // Confidence score (ADVERSARIAL FIX)
    const confidence = calculateConfidence(
        input.idleRatio,
        switch_rate_current,
        time_since_checkin,
        input.totalCheckins
    );

    return {
        vector: {
            time_sin,
            time_cos,
            day_segment,
            session_duration,
            entropy_current,
            entropy_rolling,
            entropy_delta,
            switch_rate_current,
            switch_rate_rolling,
            idle_ratio: input.idleRatio,
            last_tiredness,
            last_tension,
            time_since_checkin,
            questionnaire_baseline,
        },
        confidence,
    };
}

// ============================================
// Utility: Flatten for ML Input
// ============================================

/**
 * Convert FeatureVector to flat array for ML model input
 * Total: 14 features (day_segment is 4 values)
 */
export function vectorToArray(v: FeatureVector): number[] {
    return [
        v.time_sin,
        v.time_cos,
        ...v.day_segment,
        v.session_duration,
        v.entropy_current,
        v.entropy_rolling,
        v.entropy_delta,
        v.switch_rate_current,
        v.switch_rate_rolling,
        v.idle_ratio,
        v.last_tiredness,
        v.last_tension,
        v.time_since_checkin,
        v.questionnaire_baseline,
    ];
}
