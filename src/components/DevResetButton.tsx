/**
 * DevResetButton
 * Master reset button for testing - resets all onboarding state
 */

import { RotateCcw } from 'lucide-react';
import { useOnboardingStore } from '../features/onboarding';

export function DevResetButton() {
    const resetOnboarding = useOnboardingStore((s) => s.resetOnboarding);

    const handleReset = async () => {
        // Reset onboarding store
        resetOnboarding();

        // Also clear any other storage
        try {
            if (typeof chrome !== 'undefined' && chrome.storage?.local) {
                await chrome.storage.local.remove([
                    'sanctuary-onboarding-storage',
                    'sanctuary-energy-state',
                    'sanctuary-checkin-store',
                ]);
            }
        } catch (e) {
            console.error('[DevReset] Storage clear failed:', e);
        }

        // Force reload sidebar
        window.location.reload();
    };

    return (
        <button
            onClick={handleReset}
            className="fixed bottom-4 left-4 z-50 p-2 rounded-full bg-red-600/80 hover:bg-red-500 text-white shadow-lg transition-all"
            title="Reset & Restart (Dev)"
        >
            <RotateCcw className="w-4 h-4" />
        </button>
    );
}

export default DevResetButton;
