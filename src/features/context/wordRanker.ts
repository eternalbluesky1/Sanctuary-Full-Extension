/**
 * Context Word System - Word Ranker
 * Ranks words for display in the 6-slot check-in UI
 * Strategy: 3 Ranked + 2 Wildcards + 1 AI
 */

import type { WordMapping, WordMappingsState } from './wordMappings';
import { getAllWords, getWordTirednessAvg, getWordTensionAvg } from './wordMappings';

// ============================================
// Types
// ============================================

export interface RankedWord {
    word: string;
    score: number;
    slot: 'ranked' | 'wildcard' | 'ai';
}

export interface SlotAssignment {
    ranked: string[];      // Slots 1-3
    wildcards: string[];   // Slots 4-5
    aiSlot: string | null; // Slot 6
}

// ============================================
// Scoring Weights (from Design Brief)
// ============================================

const WEIGHTS = {
    hourlyMatch: 0.4,
    recencyBoost: 0.3,
    stateCorrelation: 0.2,
    frequency: 0.1,
};

// ============================================
// Scoring Functions
// ============================================

/**
 * Calculate hourly match score (0-1)
 * Higher if word is frequently used at current hour
 */
function calculateHourlyScore(mapping: WordMapping, currentHour: number): number {
    const totalUsage = Object.values(mapping.hourlyFrequency).reduce((sum, c) => sum + c, 0);
    if (totalUsage === 0) return 0;

    const hourlyUsage = mapping.hourlyFrequency[currentHour] || 0;
    return hourlyUsage / totalUsage;
}

/**
 * Calculate recency score (0-1)
 * Higher if word was used recently
 */
function calculateRecencyScore(mapping: WordMapping, now: number): number {
    if (mapping.lastUsed === 0) return 0;

    const hoursSinceUse = (now - mapping.lastUsed) / (1000 * 60 * 60);

    // Decay over 24 hours
    if (hoursSinceUse <= 1) return 1;
    if (hoursSinceUse >= 24) return 0;

    return 1 - (hoursSinceUse / 24);
}

/**
 * Calculate state correlation score (0-1)
 * Higher if word's average tiredness/tension matches current state
 */
function calculateCorrelationScore(
    mapping: WordMapping,
    currentTiredness: number | null,
    currentTension: number | null
): number {
    if (mapping.count === 0) return 0.5; // Neutral for unused words
    if (currentTiredness === null && currentTension === null) return 0.5;

    let score = 0;
    let factors = 0;

    if (currentTiredness !== null) {
        const avgTiredness = getWordTirednessAvg(mapping);
        const tirednessDistance = Math.abs(avgTiredness - currentTiredness) / 6; // Normalize to 0-1
        score += 1 - tirednessDistance;
        factors++;
    }

    if (currentTension !== null) {
        const avgTension = getWordTensionAvg(mapping);
        const tensionDistance = Math.abs(avgTension - currentTension) / 6;
        score += 1 - tensionDistance;
        factors++;
    }

    return factors > 0 ? score / factors : 0.5;
}

/**
 * Calculate frequency score (0-1)
 * Higher for more frequently used words
 */
function calculateFrequencyScore(mapping: WordMapping, maxCount: number): number {
    if (maxCount === 0) return 0;
    return Math.min(1, mapping.count / maxCount);
}

// ============================================
// Main Ranking Function
// ============================================

/**
 * Calculate overall score for a word
 */
export function scoreWord(
    mapping: WordMapping,
    currentHour: number,
    now: number,
    currentTiredness: number | null,
    currentTension: number | null,
    maxCount: number
): number {
    const hourlyScore = calculateHourlyScore(mapping, currentHour);
    const recencyScore = calculateRecencyScore(mapping, now);
    const correlationScore = calculateCorrelationScore(mapping, currentTiredness, currentTension);
    const frequencyScore = calculateFrequencyScore(mapping, maxCount);

    return (
        hourlyScore * WEIGHTS.hourlyMatch +
        recencyScore * WEIGHTS.recencyBoost +
        correlationScore * WEIGHTS.stateCorrelation +
        frequencyScore * WEIGHTS.frequency
    );
}

/**
 * Rank all words and assign to slots
 */
export function rankAndAssignSlots(
    state: WordMappingsState,
    currentTiredness: number | null = null,
    currentTension: number | null = null,
    aiSuggestion: string | null = null
): SlotAssignment {
    const now = Date.now();
    const currentHour = new Date(now).getHours();
    const allWords = getAllWords(state);

    // Find max count for normalization
    const maxCount = Math.max(1, ...allWords.map(w => w.count));

    // Score all words
    const scored: RankedWord[] = allWords.map(mapping => ({
        word: mapping.word,
        score: scoreWord(mapping, currentHour, now, currentTiredness, currentTension, maxCount),
        slot: 'ranked' as const,
    }));

    // Sort by score (highest first)
    scored.sort((a, b) => b.score - a.score);

    // Take top 3 for ranked slots
    const ranked = scored.slice(0, 3).map(w => w.word);

    // Remaining words for wildcard pool
    const remaining = scored.slice(3);

    // Shuffle remaining and take 2 for wildcards
    const shuffled = shuffleArray([...remaining]);
    const wildcards = shuffled.slice(0, 2).map(w => w.word);

    return {
        ranked,
        wildcards,
        aiSlot: aiSuggestion,
    };
}

/**
 * Get flat array of words for UI (6 slots)
 */
export function getSlotsAsArray(assignment: SlotAssignment): string[] {
    const slots: string[] = [
        ...assignment.ranked,      // 1-3
        ...assignment.wildcards,   // 4-5
    ];

    // Slot 6: AI or fallback
    if (assignment.aiSlot) {
        slots.push(assignment.aiSlot);
    } else {
        slots.push('Other'); // Fallback
    }

    return slots;
}

// ============================================
// Utility
// ============================================

function shuffleArray<T>(array: T[]): T[] {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}
