/**
 * Context Word System - Word Mappings
 * Tracks usage patterns and state correlations for context words
 */

import { STORAGE_KEYS } from '../../services/storage';

// ============================================
// Types
// ============================================

export interface WordMapping {
    word: string;
    tirednessSum: number;      // Accumulated tiredness when selected
    tensionSum: number;        // Accumulated tension when selected
    count: number;             // Times selected
    hourlyFrequency: Record<number, number>; // hour (0-23) -> count
    lastUsed: number;          // Timestamp
    source: 'static' | 'ai' | 'user';
}

export interface ContextSelection {
    timestamp: number;
    words: string[];
    tiredness: number;
    tension: number;
}

export interface WordMappingsState {
    mappings: Record<string, WordMapping>;
    recentSelections: ContextSelection[];
}

// ============================================
// Bootstrap Word Pool (28 words - Sanctuary Hybrid)
// ============================================

export const BOOTSTRAP_WORDS: { word: string; category: string }[] = [
    // Focus & Activity (10)
    { word: 'Deep Focus', category: 'focus' },
    { word: 'Meetings', category: 'focus' },
    { word: 'In Class', category: 'focus' },
    { word: 'Studying', category: 'focus' },
    { word: 'Admin Tasks', category: 'focus' },
    { word: 'Planning', category: 'focus' },
    { word: 'Deadlines', category: 'focus' },
    { word: 'Creative Work', category: 'focus' },
    { word: 'Researching', category: 'focus' },
    { word: 'Collaborating', category: 'focus' },
    // Mental State (8)
    { word: 'In the Zone', category: 'mental' },
    { word: 'Scattered', category: 'mental' },
    { word: 'Sharp', category: 'mental' },
    { word: 'Foggy', category: 'mental' },
    { word: 'Stuck', category: 'mental' },
    { word: 'Calm', category: 'mental' },
    { word: 'Anxious', category: 'mental' },
    { word: 'Bored', category: 'mental' },
    // Physical & Sensory (6)
    { word: 'High Energy', category: 'physical' },
    { word: 'Drained', category: 'physical' },
    { word: 'Hungry', category: 'physical' },
    { word: 'Caffeinated', category: 'physical' },
    { word: 'Restless', category: 'physical' },
    { word: 'Headache', category: 'physical' },
    // Transitions (4)
    { word: 'Just Started', category: 'transition' },
    { word: 'Wrapping Up', category: 'transition' },
    { word: 'Taking a Break', category: 'transition' },
    { word: 'Commuting', category: 'transition' },
];

// ============================================
// Storage Key
// ============================================

const WORD_MAPPINGS_KEY = 'sanctuary-word-mappings';

// ============================================
// Context Validation
// ============================================

function isContextValid(): boolean {
    try {
        return !!chrome.runtime?.id;
    } catch {
        return false;
    }
}

// ============================================
// Default State
// ============================================

export function createDefaultWordMappingsState(): WordMappingsState {
    const mappings: Record<string, WordMapping> = {};

    for (const { word } of BOOTSTRAP_WORDS) {
        mappings[word] = {
            word,
            tirednessSum: 0,
            tensionSum: 0,
            count: 0,
            hourlyFrequency: {},
            lastUsed: 0,
            source: 'static',
        };
    }

    return {
        mappings,
        recentSelections: [],
    };
}

// ============================================
// Storage Operations
// ============================================

export async function loadWordMappings(): Promise<WordMappingsState> {
    // Check if extension context is valid
    if (!isContextValid()) {
        return createDefaultWordMappingsState();
    }

    try {
        const result = await chrome.storage.local.get(WORD_MAPPINGS_KEY);
        const stored = result[WORD_MAPPINGS_KEY] as WordMappingsState | undefined;

        if (stored && stored.mappings) {
            // Merge with bootstrap to ensure new words are available
            const defaultState = createDefaultWordMappingsState();
            return {
                mappings: { ...defaultState.mappings, ...stored.mappings },
                recentSelections: stored.recentSelections || [],
            };
        }
    } catch (error) {
        // Silently fail if context invalidated
        if (String(error).includes('Extension context invalidated')) {
            return createDefaultWordMappingsState();
        }
        console.error('[WordMappings] Load error:', error);
    }

    return createDefaultWordMappingsState();
}

export async function saveWordMappings(state: WordMappingsState): Promise<void> {
    // Check if extension context is valid
    if (!isContextValid()) {
        return;
    }

    try {
        await chrome.storage.local.set({ [WORD_MAPPINGS_KEY]: state });
    } catch (error) {
        // Silently fail if context invalidated
        if (String(error).includes('Extension context invalidated')) {
            return;
        }
        console.error('[WordMappings] Save error:', error);
    }
}

// ============================================
// Update Operations
// ============================================

/**
 * Record a context selection and update word mappings
 */
export function recordSelection(
    state: WordMappingsState,
    words: string[],
    tiredness: number,
    tension: number
): WordMappingsState {
    const now = Date.now();
    const hour = new Date(now).getHours();

    const updatedMappings = { ...state.mappings };

    for (const word of words) {
        const existing = updatedMappings[word] || {
            word,
            tirednessSum: 0,
            tensionSum: 0,
            count: 0,
            hourlyFrequency: {},
            lastUsed: 0,
            source: 'user' as const,
        };

        updatedMappings[word] = {
            ...existing,
            tirednessSum: existing.tirednessSum + tiredness,
            tensionSum: existing.tensionSum + tension,
            count: existing.count + 1,
            hourlyFrequency: {
                ...existing.hourlyFrequency,
                [hour]: (existing.hourlyFrequency[hour] || 0) + 1,
            },
            lastUsed: now,
        };
    }

    // Keep last 50 selections for recency tracking
    const newSelection: ContextSelection = {
        timestamp: now,
        words,
        tiredness,
        tension,
    };

    const recentSelections = [newSelection, ...state.recentSelections].slice(0, 50);

    return {
        mappings: updatedMappings,
        recentSelections,
    };
}

/**
 * Add a new word from AI or user
 */
export function addCustomWord(
    state: WordMappingsState,
    word: string,
    source: 'ai' | 'user'
): WordMappingsState {
    if (state.mappings[word]) {
        return state; // Word already exists
    }

    return {
        ...state,
        mappings: {
            ...state.mappings,
            [word]: {
                word,
                tirednessSum: 0,
                tensionSum: 0,
                count: 0,
                hourlyFrequency: {},
                lastUsed: 0,
                source,
            },
        },
    };
}

// ============================================
// Query Helpers
// ============================================

/**
 * Get average tiredness for a word
 */
export function getWordTirednessAvg(mapping: WordMapping): number {
    if (mapping.count === 0) return 4; // Neutral default
    return mapping.tirednessSum / mapping.count;
}

/**
 * Get average tension for a word
 */
export function getWordTensionAvg(mapping: WordMapping): number {
    if (mapping.count === 0) return 4; // Neutral default
    return mapping.tensionSum / mapping.count;
}

/**
 * Get all words as array
 */
export function getAllWords(state: WordMappingsState): WordMapping[] {
    return Object.values(state.mappings);
}

// Re-export storage key for external use
export { STORAGE_KEYS };
