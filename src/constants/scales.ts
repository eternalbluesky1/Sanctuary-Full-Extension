/**
 * Scale Configuration
 * 7-point scale settings and delta mappings
 */

// ============================================
// Scale Constants
// ============================================

export const SCALE_MIN = 1;
export const SCALE_MAX = 7;
export const SCALE_NEUTRAL = 4;

// ============================================
// Delta Options (for questionnaire)
// ============================================

export interface DeltaOption {
    label: string;
    value: number;
}

export const DELTA_OPTIONS: DeltaOption[] = [
    { label: 'Much better', value: -2 },
    { label: 'Slightly better', value: -1 },
    { label: 'Same', value: 0 },
    { label: 'Slightly worse', value: +1 },
    { label: 'Much worse', value: +2 },
];

// ============================================
// Questionnaire Time Slots
// ============================================

export interface QuestionConfig {
    timeSlot: string;
    hour: number;
    type: 'anchor' | 'delta';
    question: string;
}

export const QUESTIONNAIRE_QUESTIONS: QuestionConfig[] = [
    { timeSlot: '08:00', hour: 8, type: 'anchor', question: 'On a normal day when you wake up (8am), how do you typically feel?' },
    { timeSlot: '10:00', hour: 10, type: 'delta', question: 'By mid-morning (10am), how has your energy changed?' },
    { timeSlot: '14:00', hour: 14, type: 'anchor', question: 'After lunch (2pm), typical state?' },
    { timeSlot: '16:00', hour: 16, type: 'delta', question: 'By late afternoon (4pm), change from post-lunch?' },
    { timeSlot: '18:00', hour: 18, type: 'anchor', question: 'End of workday (6pm), typical state?' },
    { timeSlot: '22:00', hour: 22, type: 'delta', question: 'By late evening (10pm), change from end-of-day?' },
];

// ============================================
// Open-ended Questions (Q7-Q8)
// ============================================

export const REST_STRATEGIES_QUESTION = {
    id: 'rest_strategies',
    question: "When you're tired, what helps you rest?",
    placeholder: 'e.g., walk, music, coffee, nap...',
};

export const REST_MINDSET_QUESTION = {
    id: 'rest_mindset',
    question: "What's usually on your mind when resting?",
    options: [
        { id: 'work_tasks', label: 'Work tasks I still need to do', value: 1 },
        { id: 'guilt', label: 'Feeling guilty about resting', value: 2 },
        { id: 'efficiency', label: 'Pressure to "rest efficiently"', value: 3 },
        { id: 'planning', label: 'Planning what to do next', value: 4 },
        { id: 'relaxed', label: 'Actually relaxing, nothing specific', value: 5 },
        { id: 'other_worries', label: 'Other worries (non-work)', value: 6 },
    ],
};

// ============================================
// Utilities
// ============================================

export function clampToScale(value: number): number {
    return Math.round(Math.max(SCALE_MIN, Math.min(SCALE_MAX, value)));
}

export function applyDelta(anchor: number, delta: number): number {
    return clampToScale(anchor + delta);
}
