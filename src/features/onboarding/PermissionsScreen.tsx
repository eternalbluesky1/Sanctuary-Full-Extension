/**
 * Permissions Screen
 * Requests optional tabs permission with explanation
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, Eye, ChevronRight, AlertTriangle } from 'lucide-react';
import { cn } from '../../utils';
import { useOnboardingStore } from './useOnboardingStore';

export function PermissionsScreen() {
    const { advance, setPermissions } = useOnboardingStore();
    const [isRequesting, setIsRequesting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleGrantPermissions = async () => {
        setIsRequesting(true);
        setError(null);

        try {
            // Request tabs permission
            const granted = await chrome.permissions.request({
                permissions: ['tabs'],
            });

            setPermissions(granted);

            if (granted) {
                console.log('[Onboarding] Tabs permission granted');
            } else {
                console.log('[Onboarding] Tabs permission denied, continuing in degraded mode');
            }

            // Advance regardless of permission status
            advance();
        } catch (err) {
            console.error('[Onboarding] Permission request failed:', err);
            setError('Could not request permissions. Continuing anyway...');
            setPermissions(false);
            // Still advance after a short delay
            setTimeout(advance, 1500);
        } finally {
            setIsRequesting(false);
        }
    };

    const handleSkip = () => {
        console.log('[Onboarding] Permissions skipped, degraded mode');
        setPermissions(false);
        // Ensure state persists before advancing
        setTimeout(() => {
            advance();
        }, 100);
    };

    return (
        <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex flex-col min-h-screen p-6 bg-sanctuary"
        >
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-full bg-accent-warm/20 flex items-center justify-center">
                    <Shield className="w-5 h-5 text-accent-warm" />
                </div>
                <div>
                    <h1 className="text-lg font-bold text-gray-100">Permissions</h1>
                </div>
            </div>

            {/* Explanation */}
            <div className="glass-card p-4 mb-6">
                <div className="flex gap-3 mb-3">
                    <Eye className="w-5 h-5 text-accent-warm flex-shrink-0 mt-0.5" />
                    <div>
                        <h3 className="text-sm font-medium text-gray-200 mb-1">
                            Tab Awareness
                        </h3>
                        <p className="text-xs text-gray-300 leading-relaxed">
                            <strong className="text-amber-300">We can read your URLs</strong> — but only to detect patterns
                            (e.g., "switched 5 times"). No URL data ever leaves your device.
                        </p>
                    </div>
                </div>

                <div className="border-t border-white/5 pt-3 mt-3">
                    <div className="text-[10px] text-gray-400 space-y-1">
                        <p>✓ All data stays on your device</p>
                        <p>✓ Revocable anytime in Chrome settings</p>
                    </div>
                </div>
            </div>

            {/* What happens without */}
            <div className="glass-card p-3 mb-6 bg-amber-900/10 border-amber-500/20">
                <div className="flex gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                    <div>
                        <p className="text-xs text-amber-200 font-medium mb-1">
                            Without this:
                        </p>
                        <p className="text-[10px] text-gray-300">
                            Predictive mechanisms will be less accurate. Manual check-ins still work.
                        </p>
                    </div>
                </div>
            </div>

            {/* Error message */}
            {error && (
                <div className="glass-card p-3 mb-4 bg-red-900/10 border-red-500/20">
                    <p className="text-xs text-red-300">{error}</p>
                </div>
            )}

            {/* Spacer */}
            <div className="flex-1" />

            {/* Actions */}
            <div className="space-y-3">
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleGrantPermissions}
                    disabled={isRequesting}
                    className={cn(
                        'w-full py-3 px-4 rounded-xl text-sm',
                        'bg-accent-warm text-gray-900 font-medium',
                        'transition-all hover:shadow-lg hover:shadow-accent-warm/20',
                        'flex items-center justify-center gap-2',
                        isRequesting && 'opacity-70 cursor-not-allowed'
                    )}
                >
                    {isRequesting ? (
                        <>
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                                className="w-4 h-4 border-2 border-sanctuary border-t-transparent rounded-full"
                            />
                            Requesting...
                        </>
                    ) : (
                        <>
                            Enable Tab Awareness
                            <ChevronRight className="w-4 h-4" />
                        </>
                    )}
                </motion.button>

                <button
                    onClick={handleSkip}
                    disabled={isRequesting}
                    className={cn(
                        'w-full py-2 px-4 rounded-xl font-mono text-xs',
                        'text-gray-500 hover:text-gray-300 transition-colors',
                        isRequesting && 'opacity-50'
                    )}
                >
                    Skip for now
                </button>
            </div>

            {/* Progress */}
            <div className="flex justify-center gap-1.5 mt-6">
                <div className="w-2 h-2 rounded-full bg-accent-warm" />
                <div className="w-2 h-2 rounded-full bg-accent-warm" />
                <div className="w-2 h-2 rounded-full bg-white/20" />
                <div className="w-2 h-2 rounded-full bg-white/20" />
            </div>
        </motion.div>
    );
}

export default PermissionsScreen;
