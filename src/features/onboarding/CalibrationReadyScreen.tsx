/**
 * CalibrationReadyScreen
 * Pre-calibration prompt with disclaimer about self-directed time
 */

import { motion } from 'framer-motion';
import { Clock, AlertTriangle, ArrowRight } from 'lucide-react';
import { cn } from '../../utils';
import { useOnboardingStore } from './useOnboardingStore';
import { CALIBRATION_CONFIG } from '../../constants';

export function CalibrationReadyScreen() {
    const { startCalibration, goBack } = useOnboardingStore();

    const handleStart = () => {
        startCalibration();
    };

    const handleMaybeLater = () => {
        // For now, just go back — we could add a "pending calibration" state later
        goBack();
    };

    const totalMinutes = CALIBRATION_CONFIG.intervalMinutes * CALIBRATION_CONFIG.requiredCheckIns;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col min-h-screen p-6 bg-sanctuary"
        >
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-full bg-accent-warm/20 flex items-center justify-center">
                    <Clock className="w-6 h-6 text-accent-warm" />
                </div>
                <div>
                    <h1 className="text-xl font-bold text-gray-100">Calibration Mode</h1>
                    <p className="text-xs text-gray-500 font-mono">Learn your real patterns</p>
                </div>
            </div>

            {/* Explanation */}
            <div className="glass-card p-4 mb-4">
                <h2 className="text-sm font-medium text-gray-200 mb-2">What happens next?</h2>
                <ul className="space-y-2 text-xs text-gray-400 font-mono">
                    <li className="flex items-start gap-2">
                        <span className="text-accent-warm">1.</span>
                        <span>We'll check in with you <strong className="text-gray-200">{CALIBRATION_CONFIG.requiredCheckIns} times</strong></span>
                    </li>
                    <li className="flex items-start gap-2">
                        <span className="text-accent-warm">2.</span>
                        <span>Every <strong className="text-gray-200">{CALIBRATION_CONFIG.intervalMinutes} minutes</strong></span>
                    </li>
                    <li className="flex items-start gap-2">
                        <span className="text-accent-warm">3.</span>
                        <span>Takes about <strong className="text-gray-200">{totalMinutes} minutes</strong> total</span>
                    </li>
                </ul>
            </div>

            {/* Important disclaimer */}
            <div className="glass-card p-4 mb-6 bg-amber-900/10 border border-amber-500/20">
                <div className="flex gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0" />
                    <div>
                        <p className="text-sm text-amber-200 font-medium mb-1">
                            For best results
                        </p>
                        <p className="text-xs text-gray-400 leading-relaxed">
                            Please ensure your next hour is <strong className="text-gray-200">self-directed</strong>.
                            Avoid meetings or commitments that would interrupt your check-ins.
                        </p>
                    </div>
                </div>
            </div>

            {/* What we'll discover */}
            <div className="glass-card p-4 mb-6">
                <h2 className="text-sm font-medium text-gray-200 mb-2">What you'll discover</h2>
                <div className="grid grid-cols-2 gap-3">
                    <div className="text-center p-2 bg-white/5 rounded-lg">
                        <span className="text-xl">📉</span>
                        <p className="text-[10px] text-gray-400 font-mono mt-1">Energy dips</p>
                    </div>
                    <div className="text-center p-2 bg-white/5 rounded-lg">
                        <span className="text-xl">🧠</span>
                        <p className="text-[10px] text-gray-400 font-mono mt-1">Your archetype</p>
                    </div>
                </div>
            </div>

            {/* Spacer */}
            <div className="flex-1" />

            {/* Actions */}
            <div className="space-y-3">
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleStart}
                    className={cn(
                        'w-full py-3 px-4 rounded-xl font-mono text-sm',
                        'bg-accent-warm text-sanctuary font-medium',
                        'transition-all hover:shadow-lg hover:shadow-accent-warm/20',
                        'flex items-center justify-center gap-2'
                    )}
                >
                    Start Calibration
                    <ArrowRight className="w-4 h-4" />
                </motion.button>

                <button
                    onClick={handleMaybeLater}
                    className="w-full py-2 px-4 rounded-xl font-mono text-xs text-gray-500 hover:text-gray-300 transition-colors"
                >
                    Maybe later
                </button>
            </div>

            {/* Progress dots */}
            <div className="flex justify-center gap-1.5 mt-6">
                <div className="w-2 h-2 rounded-full bg-accent-warm" />
                <div className="w-2 h-2 rounded-full bg-accent-warm" />
                <div className="w-2 h-2 rounded-full bg-accent-warm" />
                <div className="w-2 h-2 rounded-full bg-accent-warm" />
            </div>
        </motion.div>
    );
}

export default CalibrationReadyScreen;
