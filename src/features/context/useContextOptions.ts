/**
 * useContextOptions Hook
 * Provides dynamic context word options for the check-in UI
 */

import { useState, useEffect, useCallback } from 'react';
import {
    loadWordMappings,
    saveWordMappings,
    recordSelection,
    type WordMappingsState,
} from './wordMappings';
import { rankAndAssignSlots, getSlotsAsArray } from './wordRanker';

interface UseContextOptionsReturn {
    options: string[];
    loading: boolean;
    recordSelection: (words: string[], tiredness: number, tension: number) => Promise<void>;
    refreshOptions: (tiredness?: number, tension?: number) => Promise<void>;
}

/**
 * Hook to get dynamic context word options
 */
export function useContextOptions(
    initialTiredness: number | null = null,
    initialTension: number | null = null
): UseContextOptionsReturn {
    const [state, setState] = useState<WordMappingsState | null>(null);
    const [options, setOptions] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    // Load word mappings on mount
    useEffect(() => {
        loadWordMappings().then((loaded) => {
            setState(loaded);
            const assignment = rankAndAssignSlots(loaded, initialTiredness, initialTension, null);
            setOptions(getSlotsAsArray(assignment));
            setLoading(false);
        });
    }, [initialTiredness, initialTension]);

    // Refresh options when tiredness/tension changes
    const refreshOptions = useCallback(
        async (tiredness?: number, tension?: number) => {
            if (!state) return;

            const assignment = rankAndAssignSlots(
                state,
                tiredness ?? initialTiredness,
                tension ?? initialTension,
                null // AI suggestion would be fetched separately
            );
            setOptions(getSlotsAsArray(assignment));
        },
        [state, initialTiredness, initialTension]
    );

    // Record a selection and update state
    const handleRecordSelection = useCallback(
        async (words: string[], tiredness: number, tension: number) => {
            if (!state) return;

            const updatedState = recordSelection(state, words, tiredness, tension);
            setState(updatedState);
            await saveWordMappings(updatedState);
        },
        [state]
    );

    return {
        options,
        loading,
        recordSelection: handleRecordSelection,
        refreshOptions,
    };
}
