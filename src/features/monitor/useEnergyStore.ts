import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// 2D Cartesian energy state
export interface EnergyPoint {
    mind: number;  // -1 (foggy) to 1 (sharp)
    body: number;  // -1 (tired) to 1 (fresh)
}

// History entry for AI context
export interface HistoryEntry {
    timestamp: number;
    mind: number;
    body: number;
    context: 'grid_click' | 'audio_detected' | 'manual_rest';
}

// User mode for onboarding flow
export type UserMode = 'new' | 'egg' | 'active';

// User profile data
export interface UserData {
    wakeTime: string;  // e.g., "07:00"
    sleepTime: string; // e.g., "23:00"
}

// Spirit mood derived from energy state
export type SpiritMood = 'happy' | 'focus' | 'warn' | 'tired' | 'resting' | 'egg';

// Maximum history entries to keep
const MAX_HISTORY_ENTRIES = 50;

interface EnergyState {
    // User onboarding state
    userMode: UserMode;
    userData: UserData | null;

    // Core 2D state
    energyState: EnergyPoint;
    isResting: boolean;
    lastUpdated: number;

    // AI Integration state
    historyQueue: HistoryEntry[];
    hatchProgress: number; // 0-100

    // Actions
    setUserMode: (mode: UserMode) => void;
    setUserData: (data: UserData) => void;
    setEnergyState: (mind: number, body: number, context?: HistoryEntry['context']) => void;
    setResting: (resting: boolean) => void;
    resetEnergy: () => void;
    resetAll: () => void;
    injectSimulationData: () => void;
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

// Clamp value between -1 and 1
const clamp = (value: number): number => Math.max(-1, Math.min(1, value));

export const useEnergyStore = create<EnergyState>()(
    persist(
        (set, get) => ({
            // Initial onboarding state
            userMode: 'new',
            userData: null,

            // Initial energy state: centered (neutral)
            energyState: { mind: 0, body: 0 },
            isResting: false,
            lastUpdated: Date.now(),

            // AI Integration state
            historyQueue: [],
            hatchProgress: 0,

            // Set user mode (onboarding flow)
            setUserMode: (mode: UserMode) =>
                set({ userMode: mode }),

            // Set user profile data
            setUserData: (data: UserData) =>
                set({ userData: data, userMode: 'active' }),

            // Set 2D energy state with history tracking
            setEnergyState: (mind: number, body: number, context: HistoryEntry['context'] = 'grid_click') => {
                const state = get();
                const newEntry: HistoryEntry = {
                    timestamp: Date.now(),
                    mind: clamp(mind),
                    body: clamp(body),
                    context,
                };

                // Add to history, keep max 50 entries
                const updatedQueue = [...state.historyQueue, newEntry];
                if (updatedQueue.length > MAX_HISTORY_ENTRIES) {
                    updatedQueue.shift(); // Remove oldest
                }

                // Increment hatch progress by 10 per click (capped at 100)
                const newHatchProgress = Math.min(100, state.hatchProgress + 10);

                set({
                    energyState: { mind: clamp(mind), body: clamp(body) },
                    lastUpdated: Date.now(),
                    historyQueue: updatedQueue,
                    hatchProgress: newHatchProgress,
                });
            },

            // Toggle resting state
            setResting: (resting: boolean) =>
                set({ isResting: resting }),

            // Reset to center
            resetEnergy: () =>
                set({
                    energyState: { mind: 0, body: 0 },
                    isResting: false,
                    lastUpdated: Date.now(),
                }),

            // Full reset (back to welcome screen)
            resetAll: () =>
                set({
                    userMode: 'new',
                    userData: null,
                    energyState: { mind: 0, body: 0 },
                    isResting: false,
                    lastUpdated: Date.now(),
                    historyQueue: [],
                    hatchProgress: 0,
                }),

            // Demo: Inject severe burnout simulation data
            injectSimulationData: () => {
                const now = Date.now();
                const sixHoursAgo = now - (6 * 60 * 60 * 1000);
                const interval = (6 * 60 * 60 * 1000) / 20; // 20 entries over 6 hours

                const simulatedHistory: HistoryEntry[] = Array.from({ length: 20 }, (_, i) => ({
                    timestamp: sixHoursAgo + (i * interval),
                    mind: 0.7 + Math.random() * 0.3,  // High mind (0.7-1.0)
                    body: -0.8 - Math.random() * 0.2, // Severe body exhaustion (-0.8 to -1.0)
                    context: 'grid_click' as const,
                }));

                set({
                    historyQueue: simulatedHistory,
                    hatchProgress: 100,
                    userMode: 'active',
                    energyState: { mind: 0.9, body: -0.9 }, // Current: manic burnout
                    isResting: false,
                    lastUpdated: Date.now(),
                });
            },
        }),
        {
            name: 'sanctuary-energy-storage',
            storage: createJSONStorage(() => chromeStorage),
            partialize: (state) => ({
                userMode: state.userMode,
                userData: state.userData,
                energyState: state.energyState,
                isResting: state.isResting, // Now persisted!
                lastUpdated: state.lastUpdated,
                historyQueue: state.historyQueue,
                hatchProgress: state.hatchProgress,
            }),
        }
    )
);

// ============================================
// Secure API Key Management (chrome.storage.session)
// ============================================

const API_KEY_STORAGE_KEY = 'sanctuary-gemini-api-key';

/**
 * Set the Gemini API key securely
 * Uses chrome.storage.session for security (cleared when browser closes)
 */
export async function setApiKey(key: string): Promise<void> {
    if (typeof chrome !== 'undefined' && chrome.storage?.session) {
        await chrome.storage.session.set({ [API_KEY_STORAGE_KEY]: key });
    } else {
        // Fallback for development (localStorage - less secure)
        sessionStorage.setItem(API_KEY_STORAGE_KEY, key);
    }
}

/**
 * Get the stored Gemini API key
 */
export async function getApiKey(): Promise<string | null> {
    if (typeof chrome !== 'undefined' && chrome.storage?.session) {
        const result = await chrome.storage.session.get(API_KEY_STORAGE_KEY);
        const key = result[API_KEY_STORAGE_KEY];
        return typeof key === 'string' ? key : null;
    } else {
        return sessionStorage.getItem(API_KEY_STORAGE_KEY);
    }
}

/**
 * Remove/delete the stored Gemini API key
 */
export async function removeApiKey(): Promise<void> {
    if (typeof chrome !== 'undefined' && chrome.storage?.session) {
        await chrome.storage.session.remove(API_KEY_STORAGE_KEY);
    } else {
        sessionStorage.removeItem(API_KEY_STORAGE_KEY);
    }
}

/**
 * Check if API key exists without retrieving it
 */
export async function hasApiKey(): Promise<boolean> {
    const key = await getApiKey();
    return key !== null && key.length > 0;
}

/**
 * Derive mood from energy state and audio detection
 * Priority: focus (audio) > warn (manic) > tired > happy
 */
export const getMoodFromEnergy = (
    energyState: EnergyPoint,
    isResting: boolean,
    isAudioDetected: boolean
): SpiritMood => {
    if (isResting) return 'resting';
    if (isAudioDetected) return 'focus';

    const { mind, body } = energyState;

    // Manic zone: sharp mind but tired body
    if (mind > 0.5 && body < -0.5) return 'warn';

    // Tired zone: body is exhausted
    if (body < -0.5) return 'tired';

    // Default: happy
    return 'happy';
};

export default useEnergyStore;
