import { useState, useEffect, useCallback } from 'react';

interface AudioDetectionState {
    isAudible: boolean;
    audibleCount: number;
    isLoading: boolean;
    error: string | null;
}

/**
 * Hook to detect if any browser tab is playing audio
 * Uses chrome.tabs.query({ audible: true }) via the background service worker
 */
export function useAudioDetection(pollInterval = 5000): AudioDetectionState {
    const [state, setState] = useState<AudioDetectionState>({
        isAudible: false,
        audibleCount: 0,
        isLoading: true,
        error: null,
    });

    const checkAudio = useCallback(async () => {
        try {
            // Check if chrome runtime is available (extension context)
            if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
                // Fallback for development mode
                setState((prev) => ({ ...prev, isLoading: false }));
                return;
            }

            const response = await chrome.runtime.sendMessage({ type: 'CHECK_AUDIO' });

            if (response) {
                setState({
                    isAudible: response.isAudible,
                    audibleCount: response.audibleCount,
                    isLoading: false,
                    error: null,
                });
            }
        } catch (error) {
            setState((prev) => ({
                ...prev,
                isLoading: false,
                error: error instanceof Error ? error.message : 'Failed to check audio',
            }));
        }
    }, []);

    useEffect(() => {
        // Initial check
        checkAudio();

        // Poll at specified interval
        const intervalId = setInterval(checkAudio, pollInterval);

        return () => clearInterval(intervalId);
    }, [checkAudio, pollInterval]);

    return state;
}

export default useAudioDetection;
