/**
 * Check-in Session Store
 * Manages periodic check-in sessions with transparent data storage
 * REFACTORED: Energy/Mood -> Tiredness/Tension
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { BOOTSTRAP_WORDS } from '../context/wordMappings';

// ============================================
// Types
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

export type SessionStatus = 'active' | 'paused' | 'ended';

export interface CheckInSession {
    id: string;
    status: SessionStatus;
    intervalMinutes: IntervalOption;
    taskDescription: string;        // "What are you doing?" (max 200 chars)
    initialTiredness: number;       // 1 (Fresh) - 10 (Tired)
    initialTension: number;         // 1 (At ease) - 10 (Tense)
    startedAt: number;              // timestamp
    lastCheckInAt: number;          // timestamp
    endedAt?: number;               // timestamp when ended
}

export type FocusState = 'deep' | 'multitasking' | 'exploratory' | 'scattered';

export interface CheckInEntry {
    id: string;
    sessionId: string;
    timestamp: number;
    tiredness: number;              // 1 (Fresh) - 10 (Tired)
    tension: number;                // 1 (At ease) - 10 (Tense)
    reflection: string;             // "What changed?" (brief text)
    tabCount?: number;              // Number of tabs open at check-in
    tabSwitchRate?: number;         // Tab switches per minute since last check-in
    entropy?: number;               // Shannon entropy (focus fragmentation)
    focusState?: FocusState;        // Derived focus state
}

// Tiredness scale labels (1-10)
export const TIREDNESS_LABELS = {
    1: 'Fresh',
    5: 'Present',
    10: 'Ready to Rest',
} as const;

// Tension scale labels (1-10)
export const TENSION_LABELS = {
    1: 'At ease',
    5: 'Steady',
    10: 'Tense',
} as const;

// ============================================
// Store Interface
// ============================================

interface CheckInState {
    // Current session
    currentSession: CheckInSession | null;

    // Pending check-in flag (set when notification clicked)
    pendingCheckIn: boolean;

    // Show resume prompt
    showResumePrompt: boolean;

    // History (fully transparent, exportable)
    sessions: CheckInSession[];
    entries: CheckInEntry[];

    // Actions
    startSession: (interval: IntervalOption, task: string, tiredness: number, tension: number) => void;
    recordCheckIn: (tiredness: number, tension: number, reflection: string, tabMetrics?: { tabCount?: number; tabSwitchRate?: number; entropy?: number; focusState?: FocusState }) => void;
    pauseSession: () => void;
    resumeSession: () => void;
    endSession: () => void;
    modifyInterval: (newInterval: IntervalOption, newTask: string) => void;

    // Check-in prompt management
    setPendingCheckIn: (pending: boolean) => void;
    setShowResumePrompt: (show: boolean) => void;

    // Data transparency
    exportData: () => string;
    clearAllData: () => void;

    // Dev/Testing
    injectTestData: () => void;
    injectConfigurableTestData: (config: TestDataConfig) => void;
}

// Test data configuration type
export interface TestDataConfig {
    entryCount: number;                    // 1-50
    tirednessRange: [number, number];      // [min, max] within 1-10
    tensionRange: [number, number];        // [min, max] within 1-10
    timeSpanMinutes: number;               // Spread entries over this time
    includeContextWords: boolean;
    includeTabMetrics: boolean;
}

// ============================================
// Utilities
// ============================================

function generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

// Custom storage adapter for Chrome extension
const chromeStorage = {
    getItem: async (name: string): Promise<string | null> => {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
            const result = await chrome.storage.local.get(name);
            return result[name] ? JSON.stringify(result[name]) : null;
        }
        return localStorage.getItem(name);
    },
    setItem: async (name: string, value: string): Promise<void> => {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
            await chrome.storage.local.set({ [name]: JSON.parse(value) });
        } else {
            localStorage.setItem(name, value);
        }
    },
    removeItem: async (name: string): Promise<void> => {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
            await chrome.storage.local.remove(name);
        } else {
            localStorage.removeItem(name);
        }
    },
};

// ============================================
// Store
// ============================================

export const useCheckInStore = create<CheckInState>()(
    persist(
        (set, get) => ({
            // Initial state
            currentSession: null,
            pendingCheckIn: false,
            showResumePrompt: false,
            sessions: [],
            entries: [],

            // Start a new session
            startSession: (interval, task, tiredness, tension) => {
                const session: CheckInSession = {
                    id: generateId(),
                    status: 'active',
                    intervalMinutes: interval,
                    taskDescription: task.slice(0, 200),
                    initialTiredness: tiredness,
                    initialTension: tension,
                    startedAt: Date.now(),
                    lastCheckInAt: Date.now(),
                };

                set((state) => ({
                    currentSession: session,
                    sessions: [...state.sessions, session],
                    pendingCheckIn: false,
                    showResumePrompt: false,
                }));

                // Create initial entry so averages work from the start
                const initialEntry: CheckInEntry = {
                    id: generateId(),
                    sessionId: session.id,
                    timestamp: Date.now(),
                    tiredness,
                    tension,
                    reflection: 'Session started',
                };

                set((state) => ({
                    entries: [...state.entries, initialEntry],
                }));
            },

            // Record a check-in entry
            recordCheckIn: (tiredness, tension, reflection, tabMetrics) => {
                const state = get();
                if (!state.currentSession) return;

                const entry: CheckInEntry = {
                    id: generateId(),
                    sessionId: state.currentSession.id,
                    timestamp: Date.now(),
                    tiredness,
                    tension,
                    reflection: reflection.trim(),
                    tabCount: tabMetrics?.tabCount,
                    tabSwitchRate: tabMetrics?.tabSwitchRate,
                    entropy: tabMetrics?.entropy,
                    focusState: tabMetrics?.focusState,
                };

                const updatedSession: CheckInSession = {
                    ...state.currentSession,
                    lastCheckInAt: Date.now(),
                };

                set((state) => ({
                    currentSession: updatedSession,
                    entries: [...state.entries, entry],
                    sessions: state.sessions.map((s) =>
                        s.id === updatedSession.id ? updatedSession : s
                    ),
                    pendingCheckIn: false,
                }));
            },

            // Pause the session
            pauseSession: () => {
                const state = get();
                if (!state.currentSession) return;

                const updatedSession: CheckInSession = {
                    ...state.currentSession,
                    status: 'paused',
                };

                set((state) => ({
                    currentSession: updatedSession,
                    sessions: state.sessions.map((s) =>
                        s.id === updatedSession.id ? updatedSession : s
                    ),
                }));
            },

            // Resume the session
            resumeSession: () => {
                const state = get();
                if (!state.currentSession) return;

                const updatedSession: CheckInSession = {
                    ...state.currentSession,
                    status: 'active',
                };

                set((state) => ({
                    currentSession: updatedSession,
                    sessions: state.sessions.map((s) =>
                        s.id === updatedSession.id ? updatedSession : s
                    ),
                    showResumePrompt: false,
                }));
            },

            // End the session
            endSession: () => {
                const state = get();
                if (!state.currentSession) return;

                const updatedSession: CheckInSession = {
                    ...state.currentSession,
                    status: 'ended',
                    endedAt: Date.now(),
                };

                set((state) => ({
                    currentSession: null,
                    sessions: state.sessions.map((s) =>
                        s.id === updatedSession.id ? updatedSession : s
                    ),
                    pendingCheckIn: false,
                }));
            },

            // Modify interval
            modifyInterval: (newInterval, newTask) => {
                const state = get();
                if (!state.currentSession) return;

                const updatedSession: CheckInSession = {
                    ...state.currentSession,
                    intervalMinutes: newInterval,
                    taskDescription: newTask.slice(0, 200),
                };

                set((state) => ({
                    currentSession: updatedSession,
                    sessions: state.sessions.map((s) =>
                        s.id === updatedSession.id ? updatedSession : s
                    ),
                }));
            },

            // Set pending check-in flag
            setPendingCheckIn: (pending) => set({ pendingCheckIn: pending }),

            // Set resume prompt visibility
            setShowResumePrompt: (show) => set({ showResumePrompt: show }),

            // Export all data as JSON
            exportData: () => {
                const state = get();
                const exportObj = {
                    exportedAt: new Date().toISOString(),
                    currentSession: state.currentSession,
                    sessions: state.sessions,
                    entries: state.entries,
                };
                return JSON.stringify(exportObj, null, 2);
            },

            // Clear all data
            clearAllData: () => {
                set({
                    currentSession: null,
                    pendingCheckIn: false,
                    showResumePrompt: false,
                    sessions: [],
                    entries: [],
                });
            },

            // Inject test data for demo/analytics testing
            injectTestData: () => {
                const sessionId = generateId();
                const now = Date.now();
                const intervalMs = 5 * 60 * 1000; // 5 min intervals

                const testSession: CheckInSession = {
                    id: sessionId,
                    status: 'active',
                    intervalMinutes: 5,
                    taskDescription: 'Demo session with test data',
                    initialTiredness: 3,
                    initialTension: 2,
                    startedAt: now - (6 * intervalMs),
                    lastCheckInAt: now,
                };

                const testData = [
                    { tiredness: 3, tension: 2, reflection: 'Starting fresh' },
                    { tiredness: 4, tension: 3, reflection: 'Getting into flow' },
                    { tiredness: 5, tension: 4, reflection: 'Mid-session focus' },
                    { tiredness: 6, tension: 5, reflection: 'Some fatigue' },
                    { tiredness: 7, tension: 6, reflection: 'Need a break soon' },
                    { tiredness: 5, tension: 4, reflection: 'Quick stretch helped' },
                ];

                const testEntries: CheckInEntry[] = testData.map((data, i) => ({
                    id: generateId(),
                    sessionId,
                    timestamp: now - ((testData.length - i) * intervalMs),
                    tiredness: data.tiredness,
                    tension: data.tension,
                    reflection: data.reflection,
                    tabCount: Math.floor(Math.random() * 15) + 5, // 5-20 tabs
                    tabSwitchRate: Math.random() * 3, // 0-3 switches/min
                }));

                set((state) => ({
                    currentSession: testSession,
                    sessions: [...state.sessions, testSession],
                    entries: [...state.entries, ...testEntries],
                    pendingCheckIn: false,
                    showResumePrompt: false,
                }));

                console.log('[Sanctuary] Test data injected:', testEntries.length, 'entries');
            },

            // Configurable test data injection
            injectConfigurableTestData: (config) => {
                const sessionId = generateId();
                const now = Date.now();
                const timeSpanMs = config.timeSpanMinutes * 60 * 1000;
                const intervalMs = timeSpanMs / Math.max(1, config.entryCount - 1);

                // Pseudorandom in range helper
                const randomInRange = (min: number, max: number) =>
                    Math.round((min + Math.random() * (max - min)) * 10) / 10;

                // Pick random words from bootstrap pool
                const pickRandomWords = (count: number): string[] => {
                    const shuffled = [...BOOTSTRAP_WORDS].sort(() => Math.random() - 0.5);
                    return shuffled.slice(0, count).map(w => w.word);
                };

                // Reflection templates with context words
                const reflectionTemplates = [
                    'Feeling #WORD#',
                    'Currently #WORD#',
                    '#WORD# right now',
                    'Just #WORD#',
                    'Been #WORD#',
                    'Getting #WORD#',
                ];

                const [tirednessMin, tirednessMax] = config.tirednessRange;
                const [tensionMin, tensionMax] = config.tensionRange;

                // Generate initial values
                const initialTiredness = randomInRange(tirednessMin, Math.min(tirednessMin + 2, tirednessMax));
                const initialTension = randomInRange(tensionMin, Math.min(tensionMin + 2, tensionMax));

                const testSession: CheckInSession = {
                    id: sessionId,
                    status: 'active',
                    intervalMinutes: Math.round(config.timeSpanMinutes / config.entryCount) as IntervalOption,
                    taskDescription: `Test session (${config.entryCount} entries, ${config.timeSpanMinutes}m)`,
                    initialTiredness,
                    initialTension,
                    startedAt: now - timeSpanMs,
                    lastCheckInAt: now,
                };

                // Generate entries with trending pattern
                const testEntries: CheckInEntry[] = [];
                let prevTiredness = initialTiredness;
                let prevTension = initialTension;

                for (let i = 0; i < config.entryCount; i++) {
                    // Create organic drift in values (slight trend with noise)
                    const drift = (Math.random() - 0.4) * 1.5; // Slight upward bias
                    prevTiredness = Math.max(tirednessMin, Math.min(tirednessMax, prevTiredness + drift));
                    prevTension = Math.max(tensionMin, Math.min(tensionMax, prevTension + (Math.random() - 0.5) * 1.2));

                    const tiredness = Math.round(prevTiredness * 10) / 10;
                    const tension = Math.round(prevTension * 10) / 10;

                    // Generate reflection with random word
                    let reflection = '';
                    if (config.includeContextWords) {
                        const word = pickRandomWords(1)[0];
                        const template = reflectionTemplates[Math.floor(Math.random() * reflectionTemplates.length)];
                        reflection = template.replace('#WORD#', word.toLowerCase());
                    } else {
                        reflection = `Check-in ${i + 1}`;
                    }

                    const entry: CheckInEntry = {
                        id: generateId(),
                        sessionId,
                        timestamp: now - timeSpanMs + (i * intervalMs),
                        tiredness,
                        tension,
                        reflection,
                    };

                    // Add tab metrics if enabled
                    if (config.includeTabMetrics) {
                        entry.tabCount = Math.floor(Math.random() * 20) + 3; // 3-23 tabs
                        entry.tabSwitchRate = Math.round(Math.random() * 5 * 10) / 10; // 0-5 switches/min
                        entry.entropy = Math.round(Math.random() * 100) / 100; // 0-1 normalized
                    }

                    testEntries.push(entry);
                }

                set((state) => ({
                    currentSession: testSession,
                    sessions: [...state.sessions, testSession],
                    entries: [...state.entries, ...testEntries],
                    pendingCheckIn: false,
                    showResumePrompt: false,
                }));

                console.log(`[Sanctuary] Configurable test data injected: ${testEntries.length} entries over ${config.timeSpanMinutes}m`);
                console.log('[Sanctuary] Tiredness range:', tirednessMin, '-', tirednessMax);
                console.log('[Sanctuary] Tension range:', tensionMin, '-', tensionMax);
            },
        }),
        {
            name: 'sanctuary-checkin-storage',
            storage: createJSONStorage(() => chromeStorage),
            partialize: (state) => ({
                currentSession: state.currentSession,
                sessions: state.sessions,
                entries: state.entries,
                // Don't persist UI state like pendingCheckIn or showResumePrompt
            }),
        }
    )
);

// ============================================
// Helper: Get entries for a specific session
// ============================================

export function getSessionEntries(sessionId: string, entries: CheckInEntry[]): CheckInEntry[] {
    return entries.filter((e) => e.sessionId === sessionId).sort((a, b) => a.timestamp - b.timestamp);
}

// ============================================
// Helper: Calculate trends for AI
// ============================================

export function getRecentStats(entries: CheckInEntry[], count = 10) {
    const recent = entries.slice(-count);
    if (recent.length === 0) return { avgTiredness: 5, avgTension: 5, trend: 'stable' as const };

    const avgTiredness = recent.reduce((sum, e) => sum + e.tiredness, 0) / recent.length;
    const avgTension = recent.reduce((sum, e) => sum + e.tension, 0) / recent.length;

    // Calculate trend (comparing first half vs second half)
    const half = Math.floor(recent.length / 2);
    if (half > 0) {
        const firstHalf = recent.slice(0, half);
        const secondHalf = recent.slice(half);
        const firstAvg = firstHalf.reduce((sum, e) => sum + e.tiredness, 0) / firstHalf.length;
        const secondAvg = secondHalf.reduce((sum, e) => sum + e.tiredness, 0) / secondHalf.length;

        // Inverted logic: Increase in tiredness = "declining energy" (need rest)
        if (secondAvg > firstAvg + 0.5) return { avgTiredness, avgTension, trend: 'declining' as const };
        if (secondAvg < firstAvg - 0.5) return { avgTiredness, avgTension, trend: 'improving' as const };
    }

    return { avgTiredness, avgTension, trend: 'stable' as const };
}

export default useCheckInStore;
