/**
 * useSpiritGuide Hook
 * Watches check-in state and triggers AI responses
 * Provides gentle guidance based on user's wellbeing state
 */

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useCheckInStore, getSessionEntries } from '../features/checkin';
import { getApiKey } from '../features/monitor/useEnergyStore';
import { generateSpiritGuideResponse, getStateFromCheckIn } from '../services/gemini';

// Debounce delay in milliseconds
const DEBOUNCE_DELAY = 2000;

interface SpiritGuideState {
    message: string | null;
    isLoading: boolean;
    error: string | null;
    lastTriggered: number | null;
}

interface UseSpiritGuideReturn extends SpiritGuideState {
    triggerResponse: () => Promise<void>;
    clearMessage: () => void;
}

export function useSpiritGuide(): UseSpiritGuideReturn {
    const [state, setState] = useState<SpiritGuideState>({
        message: null,
        isLoading: false,
        error: null,
        lastTriggered: null,
    });

    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const lastEntryCountRef = useRef<number>(0);

    // Get check-in store values
    const currentSession = useCheckInStore((s) => s.currentSession);
    const entries = useCheckInStore((s) => s.entries);
    const pendingCheckIn = useCheckInStore((s) => s.pendingCheckIn);

    // Get entries for current session (memoized to prevent dependency churn)
    const sessionEntries = useMemo(() => {
        return currentSession
            ? getSessionEntries(currentSession.id, entries)
            : [];
    }, [currentSession, entries]);

    // Calculate current state
    const currentState = getStateFromCheckIn(sessionEntries, currentSession);

    // Manual trigger function
    const triggerResponse = useCallback(async () => {
        setState(prev => ({ ...prev, isLoading: true, error: null }));

        try {
            const apiKey = await getApiKey();

            if (!apiKey) {
                setState(prev => ({
                    ...prev,
                    isLoading: false,
                    error: 'No API key configured. Please set your Gemini API key.',
                    message: "Aiyah, you need to give me your API key first! How else can I talk to you?",
                }));
                return;
            }

            const response = await generateSpiritGuideResponse({
                currentSession,
                recentEntries: sessionEntries.slice(-10), // Last 10 entries
                apiKey,
            });

            setState({
                message: response.message,
                isLoading: false,
                error: response.success ? null : response.error || null,
                lastTriggered: Date.now(),
            });
        } catch (error) {
            setState(prev => ({
                ...prev,
                isLoading: false,
                error: error instanceof Error ? error.message : 'Unknown error',
                message: "Hmm, something wrong with my connection. But still - take care of yourself!",
            }));
        }
    }, [currentSession, sessionEntries]);

    // Clear message
    const clearMessage = useCallback(() => {
        setState(prev => ({ ...prev, message: null }));
    }, []);

    // Auto-trigger when a new check-in entry is recorded
    useEffect(() => {
        const currentEntryCount = sessionEntries.length;

        // Skip if no change in entry count
        if (currentEntryCount === lastEntryCountRef.current) {
            return;
        }

        // Skip if this is the first load (initial state)
        if (lastEntryCountRef.current === 0 && currentEntryCount > 0) {
            lastEntryCountRef.current = currentEntryCount;
            return;
        }

        lastEntryCountRef.current = currentEntryCount;

        // Only trigger for concerning states (tired or tense) after a check-in
        if (currentState !== 'tired' && currentState !== 'tense') {
            return;
        }

        // Debounce the trigger
        if (debounceRef.current) {
            clearTimeout(debounceRef.current);
        }

        debounceRef.current = setTimeout(() => {
            triggerResponse();
        }, DEBOUNCE_DELAY);

        return () => {
            if (debounceRef.current) {
                clearTimeout(debounceRef.current);
            }
        };
    }, [sessionEntries.length, currentState, triggerResponse]);

    // Also trigger when completing a check-in with high tiredness or tension
    useEffect(() => {
        if (!pendingCheckIn && sessionEntries.length > 0) {
            const lastEntry = sessionEntries[sessionEntries.length - 1];

            // If the last check-in had high tiredness or tension, trigger a response
            // 7+ is considered high/concerning
            if (lastEntry && (lastEntry.tiredness >= 7 || lastEntry.tension >= 7)) {
                // Small delay to let the UI update first
                const timer = setTimeout(() => {
                    triggerResponse();
                }, 500);

                return () => clearTimeout(timer);
            }
        }
    }, [pendingCheckIn, sessionEntries, triggerResponse]);

    return {
        ...state,
        triggerResponse,
        clearMessage,
    };
}

export default useSpiritGuide;
