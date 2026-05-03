/**
 * Check-in Types
 * Shared type definitions for check-in sessions and entries
 */

// ============================================
// Interval Options
// ============================================

export type IntervalOption = 1 | 2 | 5 | 15 | 30 | 45 | 60 | 120;

export const INTERVAL_OPTIONS: { value: IntervalOption; label: string }[] = [
    { value: 1, label: '1 min' },
    { value: 2, label: '2 min' },
    { value: 5, label: '5 min' },
    { value: 15, label: '15 min' },
    { value: 30, label: '30 min' },
    { value: 45, label: '45 min' },
    { value: 60, label: '1 hour' },
    { value: 120, label: '2 hours' },
];

// ============================================
// Session Types
// ============================================

export type SessionStatus = 'active' | 'paused' | 'ended';

export interface CheckInSession {
    id: string;
    status: SessionStatus;
    intervalMinutes: IntervalOption;
    taskDescription: string;
    initialTiredness: number;
    initialTension: number;
    startedAt: number;
    lastCheckInAt: number;
    endedAt?: number;
}

// ============================================
// Entry Types
// ============================================

export type FocusState = 'deep' | 'multitasking' | 'exploratory' | 'scattered';

export interface CheckInEntry {
    id: string;
    sessionId: string;
    timestamp: number;
    tiredness: number;            // 1-7 (new sticker scale)
    tension: number;              // 1-7 (new sticker scale)
    reflection: string;           // Optional text
    context?: string[];           // Selected context stickers/words
    isCalibration?: boolean;      // Flag for calibration check-ins
    // Tab metrics (optional)
    tabCount?: number;
    tabSwitchRate?: number;
    entropy?: number;
    focusState?: FocusState;
}

// ============================================
// Context Profile (Adaptive Question Engine)
// ============================================

export interface ContextProfile {
    /** Frequency of each option per hour: { "Hungry": { 14: 5, 15: 3 } } */
    hourlyFrequency: Record<string, Record<number, number>>;
    /** Average tiredness/tension when option is selected */
    stateCorrelation: Record<string, { avgTiredness: number; avgTension: number; count: number }>;
    /** Recent selections for recency boost */
    recentSelections: Array<{ option: string; timestamp: number }>;
}

// ============================================
// Questionnaire Types
// ============================================

export type QuestionType = 'anchor' | 'delta';

export interface QuestionnaireResponse {
    timeSlot: string;           // "08:00", "10:00", etc.
    hour: number;               // 8, 10, 14, etc.
    tiredness: number;          // 1-7 or delta (-2 to +2)
    tension: number;            // 1-7 or delta (-2 to +2)
    type: QuestionType;
}

export interface QuestionnaireData {
    completedAt: number | null;
    responses: QuestionnaireResponse[];
}
