/**
 * Metrics Collector
 * Extracted from background/index.ts for modularity
 * Handles tab tracking, idle detection, entropy calculation
 */

import type { MetricsState, FocusState } from '../types';
import { STORAGE_KEYS } from '../services/storage';

// ============================================
// Types
// ============================================

export interface FocusConfig {
    frequencyThreshold: number;
    entropyThreshold: number;
}

export interface ComputedMetrics {
    tabCount: number;
    tabSwitchCount: number;
    tabSwitchRate: number;
    entropy: number | null;
    focusState: FocusState | null;
    metricsWindowMinutes: number;
    entropyAvailable: boolean;
    workRestState: 'active' | 'resting';
    totalWorkMinutes: number;
    totalRestMinutes: number;
    needsRestNudge: boolean;
}

// ============================================
// Default Configuration
// ============================================

export const DEFAULT_FOCUS_CONFIG: FocusConfig = {
    frequencyThreshold: 2,
    entropyThreshold: 1.5,
};

// ============================================
// Default State
// ============================================

export function createDefaultMetricsState(): MetricsState {
    const now = Date.now();
    return {
        tabSwitchCount: 0,
        tabVisitDurations: {},
        lastTabActivatedAt: now,
        currentTabId: null,
        metricsWindowStartedAt: now,
        workRestState: 'active',
        workStartedAt: now,
        restStartedAt: null,
        totalWorkMs: 0,
        totalRestMs: 0,
        sessionStartedAt: now,
        needsRestNudge: false,
        lastNudgeShownAt: null,
    };
}

// ============================================
// Pure Calculation Functions
// ============================================

/**
 * Calculate Shannon entropy from tab visit durations
 * Higher entropy = more scattered attention
 */
export function calculateEntropy(tabDurations: Record<number, number>): number {
    const durations = Object.values(tabDurations);
    if (durations.length === 0) return 0;

    const total = durations.reduce((sum, d) => sum + d, 0);
    if (total === 0) return 0;

    let entropy = 0;
    for (const duration of durations) {
        const p = duration / total;
        if (p > 0) {
            entropy -= p * Math.log2(p);
        }
    }
    return Math.round(entropy * 100) / 100;
}

/**
 * Derive focus state from rate and entropy
 */
export function deriveFocusState(
    rate: number,
    entropy: number,
    config: FocusConfig = DEFAULT_FOCUS_CONFIG
): FocusState {
    const highFreq = rate >= config.frequencyThreshold;
    const highEntropy = entropy >= config.entropyThreshold;

    if (!highFreq && !highEntropy) return 'deep';
    if (highFreq && !highEntropy) return 'multitasking';
    if (!highFreq && highEntropy) return 'exploratory';
    return 'scattered';
}

/**
 * Calculate tab switch rate (switches per minute)
 */
export function calculateSwitchRate(switchCount: number, windowMs: number): number {
    const windowMinutes = windowMs / (1000 * 60);
    if (windowMinutes <= 0) return 0;
    return Math.round((switchCount / windowMinutes) * 10) / 10;
}

// ============================================
// State Management Functions
// ============================================

/**
 * Handle tab activation - update durations and count
 */
export function handleTabActivation(
    state: MetricsState,
    newTabId: number
): MetricsState {
    const now = Date.now();
    const updated = { ...state };

    // Record duration for previous tab
    if (state.currentTabId !== null) {
        const duration = now - state.lastTabActivatedAt;
        const prevTabId = state.currentTabId;
        updated.tabVisitDurations = {
            ...state.tabVisitDurations,
            [prevTabId]: (state.tabVisitDurations[prevTabId] || 0) + duration,
        };
    }

    updated.tabSwitchCount = state.tabSwitchCount + 1;
    updated.currentTabId = newTabId;
    updated.lastTabActivatedAt = now;

    return updated;
}

/**
 * Handle idle state change
 */
export function handleIdleStateChange(
    state: MetricsState,
    newIdleState: 'active' | 'idle' | 'locked'
): MetricsState {
    const now = Date.now();
    const updated = { ...state };

    if (newIdleState === 'idle' || newIdleState === 'locked') {
        if (state.workRestState === 'active') {
            const workDuration = now - state.workStartedAt;
            updated.totalWorkMs = state.totalWorkMs + workDuration;
            updated.workRestState = 'resting';
            updated.restStartedAt = now - (5 * 60 * 1000); // Backdate by 5 min
            updated.needsRestNudge = false;
        }
    } else if (newIdleState === 'active') {
        if (state.workRestState === 'resting' && state.restStartedAt) {
            const restDuration = now - state.restStartedAt;
            updated.totalRestMs = state.totalRestMs + restDuration;
        }
        updated.workRestState = 'active';
        updated.workStartedAt = now;
        updated.restStartedAt = null;
    }

    return updated;
}

/**
 * Reset metrics for a new check-in window
 */
export function resetCheckInMetrics(state: MetricsState): MetricsState {
    return {
        ...state,
        tabSwitchCount: 0,
        tabVisitDurations: {},
        metricsWindowStartedAt: Date.now(),
    };
}

/**
 * Reset daily metrics
 */
export function resetDailyMetrics(state: MetricsState): MetricsState {
    return {
        ...state,
        totalWorkMs: 0,
        totalRestMs: 0,
        sessionStartedAt: Date.now(),
        needsRestNudge: false,
        lastNudgeShownAt: null,
    };
}

// ============================================
// Computed Metrics
// ============================================

/**
 * Get computed metrics from state
 */
export async function getComputedMetrics(
    state: MetricsState,
    focusConfig?: FocusConfig
): Promise<ComputedMetrics> {
    const now = Date.now();
    const config = focusConfig || DEFAULT_FOCUS_CONFIG;

    // Update current tab duration
    const tabVisitDurations = { ...state.tabVisitDurations };
    if (state.currentTabId !== null) {
        const duration = now - state.lastTabActivatedAt;
        tabVisitDurations[state.currentTabId] =
            (tabVisitDurations[state.currentTabId] || 0) + duration;
    }

    const windowMs = now - state.metricsWindowStartedAt;
    const windowMinutes = windowMs / (1000 * 60);
    const minWindowMinutes = 15;

    const tabCount = Object.keys(tabVisitDurations).length;
    const switchRate = calculateSwitchRate(state.tabSwitchCount, windowMs);

    let entropy: number | null = null;
    let focusState: FocusState | null = null;

    if (windowMinutes >= minWindowMinutes) {
        entropy = calculateEntropy(tabVisitDurations);
        focusState = deriveFocusState(switchRate, entropy, config);
    }

    // Calculate current work/rest totals
    let currentWorkMs = state.totalWorkMs;
    let currentRestMs = state.totalRestMs;

    if (state.workRestState === 'active') {
        currentWorkMs += now - state.workStartedAt;
    } else if (state.restStartedAt) {
        currentRestMs += now - state.restStartedAt;
    }

    return {
        tabCount,
        tabSwitchCount: state.tabSwitchCount,
        tabSwitchRate: switchRate,
        entropy,
        focusState,
        metricsWindowMinutes: Math.round(windowMinutes),
        entropyAvailable: windowMinutes >= minWindowMinutes,
        workRestState: state.workRestState,
        totalWorkMinutes: Math.round(currentWorkMs / 60000),
        totalRestMinutes: Math.round(currentRestMs / 60000),
        needsRestNudge: state.needsRestNudge,
    };
}

// ============================================
// Storage Helpers
// ============================================

/**
 * Load metrics state from storage
 */
export async function loadMetricsState(): Promise<MetricsState> {
    try {
        const result = await chrome.storage.local.get(STORAGE_KEYS.METRICS);
        const stored = result[STORAGE_KEYS.METRICS] as Partial<MetricsState> | undefined;
        if (stored) {
            return { ...createDefaultMetricsState(), ...stored };
        }
    } catch (error) {
        console.error('[MetricsCollector] Load error:', error);
    }
    return createDefaultMetricsState();
}

/**
 * Save metrics state to storage
 */
export async function saveMetricsState(state: MetricsState): Promise<void> {
    try {
        await chrome.storage.local.set({ [STORAGE_KEYS.METRICS]: state });
    } catch (error) {
        console.error('[MetricsCollector] Save error:', error);
    }
}

/**
 * Load focus config from storage
 */
export async function loadFocusConfig(): Promise<FocusConfig> {
    try {
        const result = await chrome.storage.local.get(STORAGE_KEYS.FOCUS_CONFIG);
        const stored = result[STORAGE_KEYS.FOCUS_CONFIG] as Partial<FocusConfig> | undefined;
        if (stored) {
            return { ...DEFAULT_FOCUS_CONFIG, ...stored };
        }
    } catch {
        // Use defaults
    }
    return DEFAULT_FOCUS_CONFIG;
}
