/**
 * Onboarding State Machine
 * Manages the full onboarding flow: Welcome → Permissions → Questionnaire → Calibration → Complete
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
    OnboardingState,
    CalibrationState,
    QuestionnaireData,
    QuestionnaireResponse
} from '../../types';
import { CALIBRATION_CONFIG } from '../../constants';
import { useCheckInStore } from '../checkin/useCheckInStore';

// ============================================
// Default States
// ============================================

const DEFAULT_CALIBRATION: CalibrationState = {
    isActive: false,
    checkInsCompleted: 0,
    startedAt: null,
    nextCheckInDue: null,
};

const DEFAULT_QUESTIONNAIRE: QuestionnaireData = {
    completedAt: null,
    responses: [],
};

// ============================================
// Store Interface
// ============================================

interface OnboardingStore {
    // State
    state: OnboardingState;
    permissionsGranted: boolean;
    calibration: CalibrationState;
    questionnaire: QuestionnaireData;

    // Actions
    advance(): void;
    goBack(): void;
    setPermissions(granted: boolean): void;

    // Questionnaire
    addQuestionnaireResponse(response: QuestionnaireResponse): void;
    completeQuestionnaire(): void;

    // Calibration
    startCalibration(): void;
    recordCalibrationCheckIn(): void;
    completeCalibration(): void;
    finishOnboarding(): void;

    // Reset
    resetOnboarding(): void;
}

// ============================================
// State Flow
// ============================================

const STATE_ORDER: OnboardingState[] = [
    'fresh_install',
    'welcome',
    'permissions',
    'questionnaire',
    'calibration',
    'complete',
];

function getNextState(current: OnboardingState): OnboardingState {
    const idx = STATE_ORDER.indexOf(current);
    return idx < STATE_ORDER.length - 1 ? STATE_ORDER[idx + 1] : current;
}

function getPrevState(current: OnboardingState): OnboardingState {
    const idx = STATE_ORDER.indexOf(current);
    return idx > 0 ? STATE_ORDER[idx - 1] : current;
}

// ============================================
// Chrome Storage Adapter
// ============================================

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

export const useOnboardingStore = create<OnboardingStore>()(
    persist(
        (set, get) => ({
            // Initial state
            state: 'fresh_install',
            permissionsGranted: false,
            calibration: DEFAULT_CALIBRATION,
            questionnaire: DEFAULT_QUESTIONNAIRE,

            // Advance to next state
            advance: () => {
                const current = get().state;
                const next = getNextState(current);
                console.log(`[Onboarding] ${current} → ${next}`);
                set({ state: next });
            },

            // Go back to previous state
            goBack: () => {
                const current = get().state;
                const prev = getPrevState(current);
                set({ state: prev });
            },

            // Set permissions status
            setPermissions: (granted) => {
                set({ permissionsGranted: granted });
            },

            // Add questionnaire response
            addQuestionnaireResponse: (response) => {
                set((state) => ({
                    questionnaire: {
                        ...state.questionnaire,
                        responses: [...state.questionnaire.responses, response],
                    },
                }));
            },

            // Complete questionnaire
            completeQuestionnaire: () => {
                set((state) => ({
                    questionnaire: {
                        ...state.questionnaire,
                        completedAt: Date.now(),
                    },
                }));
                // Auto-advance to calibration
                get().advance();
            },

            // Start calibration mode
            startCalibration: () => {
                const now = Date.now();
                set({
                    calibration: {
                        isActive: true,
                        checkInsCompleted: 0,
                        startedAt: now,
                        nextCheckInDue: now + CALIBRATION_CONFIG.intervalMinutes * 60 * 1000,
                    },
                });
            },

            // Record a calibration check-in
            recordCalibrationCheckIn: () => {
                set((state) => {
                    const newCount = state.calibration.checkInsCompleted + 1;
                    const isComplete = newCount >= CALIBRATION_CONFIG.requiredCheckIns;

                    return {
                        calibration: {
                            ...state.calibration,
                            checkInsCompleted: newCount,
                            isActive: !isComplete,
                            nextCheckInDue: isComplete
                                ? null
                                : Date.now() + CALIBRATION_CONFIG.intervalMinutes * 60 * 1000,
                        },
                    };
                });

                // Auto-complete if we've hit the target
                if (get().calibration.checkInsCompleted >= CALIBRATION_CONFIG.requiredCheckIns) {
                    get().completeCalibration();
                }
            },

            // Complete calibration (marks calibration done, but stays in calibration state for success screen)
            completeCalibration: () => {
                set({
                    calibration: {
                        ...get().calibration,
                        isActive: false,
                    },
                });
            },

            // User clicks Continue on CalibrationSuccess -> finish onboarding
            finishOnboarding: async () => {
                set({
                    state: 'complete',
                });

                // Auto-start a check-in session so Halo appears
                const onboardingInterval = 15;
                useCheckInStore.getState().startSession(onboardingInterval, 'Onboarding starter session', 5, 5);

                // Start the check-in alarm
                try {
                    chrome.runtime.sendMessage({ type: 'START_CHECKIN_ALARM', intervalMinutes: onboardingInterval });
                } catch {
                    // Background script may not be ready
                }

                console.log('[Sanctuary] Onboarding complete, session started');
            },

            // Reset everything
            resetOnboarding: () => {
                set({
                    state: 'fresh_install',
                    permissionsGranted: false,
                    calibration: DEFAULT_CALIBRATION,
                    questionnaire: DEFAULT_QUESTIONNAIRE,
                });
            },
        }),
        {
            name: 'sanctuary-onboarding-storage',
            storage: createJSONStorage(() => chromeStorage),
            partialize: (state) => ({
                state: state.state,
                permissionsGranted: state.permissionsGranted,
                calibration: state.calibration,
                questionnaire: state.questionnaire,
            }),
        }
    )
);

// ============================================
// Selectors
// ============================================

export const selectIsOnboardingComplete = (state: OnboardingStore) =>
    state.state === 'complete';

export const selectCalibrationProgress = (state: OnboardingStore) =>
    `${state.calibration.checkInsCompleted}/${CALIBRATION_CONFIG.requiredCheckIns}`;

export default useOnboardingStore;
