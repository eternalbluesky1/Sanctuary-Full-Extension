/**
 * Metrics Types
 * Types for behavioral metrics and feature vectors
 */

// ============================================
// Time Scope
// ============================================

export type TimeScope = '30m' | '1h' | '2h' | '4h' | '8h' | 'day' | 'week';

export const TIME_SCOPE_MS: Record<TimeScope, number> = {
    '30m': 30 * 60 * 1000,
    '1h': 60 * 60 * 1000,
    '2h': 2 * 60 * 60 * 1000,
    '4h': 4 * 60 * 60 * 1000,
    '8h': 8 * 60 * 60 * 1000,
    'day': 24 * 60 * 60 * 1000,
    'week': 7 * 24 * 60 * 60 * 1000,
};

// ============================================
// Tab Events
// ============================================

export interface TabEvent {
    tabId: number;
    timestamp: number;
    duration?: number;          // Duration spent on this tab
    url?: string;               // Optional (requires permission)
    category?: DomainCategory;  // Categorized domain
}

export type DomainCategory = 'work' | 'social' | 'shopping' | 'entertainment' | 'unknown';

// ============================================
// Idle Events
// ============================================

export type IdleState = 'active' | 'idle' | 'locked';

export interface IdleEvent {
    state: IdleState;
    timestamp: number;
    duration?: number;
}

// ============================================
// Feature Vector (14 Features)
// ============================================

export interface FeatureVector {
    // Time features (cyclical encoding)
    timeSin: number;            // sin((hour/24) × 2π)
    timeCos: number;            // cos((hour/24) × 2π)

    // Day segment (one-hot encoded: [morning, afternoon, evening, night])
    daySegment: [number, number, number, number];

    // Session features
    sessionDuration: number;    // Minutes since session start

    // Entropy features
    entropyCurrent: number;     // Shannon entropy now
    entropyRolling: number;     // Avg over selected scope
    entropyDelta: number;       // Current - rolling

    // Tab switch features
    switchRateCurrent: number;  // Tab switches/min now
    switchRateRolling: number;  // Avg over selected scope

    // Idle features
    idleRatio: number;          // % of scope spent idle

    // Previous state (lagged)
    lastTiredness: number;
    lastTension: number;
    timeSinceCheckin: number;   // Minutes since last check-in

    // Baseline from questionnaire
    questionnaireBaseline: number;
}

// ============================================
// Metrics State (Background)
// ============================================

export interface MetricsState {
    tabSwitchCount: number;
    tabVisitDurations: Record<number, number>;
    lastTabActivatedAt: number;
    currentTabId: number | null;
    metricsWindowStartedAt: number;
    workRestState: 'active' | 'resting';
    workStartedAt: number;
    restStartedAt: number | null;
    totalWorkMs: number;
    totalRestMs: number;
    sessionStartedAt: number;
    needsRestNudge: boolean;
    lastNudgeShownAt: number | null;
}
