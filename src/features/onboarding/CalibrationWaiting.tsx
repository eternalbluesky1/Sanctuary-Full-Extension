/**
 * CalibrationWaiting Component
 * Shows countdown until next check-in is due
 * Auto-transitions to CalibrationCheckIn when timer expires
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Coffee, FastForward } from 'lucide-react';
import { useOnboardingStore } from './useOnboardingStore';
import { CALIBRATION_CONFIG } from '../../constants';
import { CalibrationCheckIn } from './CalibrationCheckIn';

export function CalibrationWaiting() {
    const calibration = useOnboardingStore((s) => s.calibration);
    const [skipped, setSkipped] = useState(false);
    const [timeLeft, setTimeLeft] = useState<number>(() => {
        if (calibration.nextCheckInDue) {
            return Math.max(0, calibration.nextCheckInDue - Date.now());
        }
        return 0;
    });

    useEffect(() => {
        // Don't run interval if skipped
        if (skipped) return;

        const updateTime = () => {
            if (calibration.nextCheckInDue) {
                const remaining = Math.max(0, calibration.nextCheckInDue - Date.now());
                setTimeLeft(remaining);
            }
        };

        updateTime();
        const interval = setInterval(updateTime, 1000);
        return () => clearInterval(interval);
    }, [calibration.nextCheckInDue, skipped]);

    const minutes = Math.floor(timeLeft / 60000);
    const seconds = Math.floor((timeLeft % 60000) / 1000);

    // Auto-transition: show check-in when timer expires OR skipped
    if (timeLeft === 0 || skipped) {
        return (
            <CalibrationCheckIn
                checkInNumber={calibration.checkInsCompleted + 1}
                onComplete={() => {
                    // Reset skipped for next round
                    setSkipped(false);
                }}
            />
        );
    }

    return (
        <div className="flex flex-col min-h-screen p-6 bg-sanctuary items-center justify-center">
            {/* Relaxing illustration */}
            <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 3, repeat: Infinity }}
                className="text-5xl mb-6"
            >
                <Coffee className="w-12 h-12 text-accent-warm" />
            </motion.div>

            <h2 className="text-lg font-bold text-gray-100 mb-2">
                Keep doing your thing
            </h2>

            <p className="text-sm text-gray-400 font-mono mb-6 text-center">
                We'll check in again soon
            </p>

            {/* Timer */}
            <div className="glass-card p-4 text-center">
                <p className="text-xs text-gray-500 font-mono mb-1">Next check-in in</p>
                <p className="text-2xl font-bold text-accent-warm font-mono">
                    {minutes}:{seconds.toString().padStart(2, '0')}
                </p>
            </div>

            {/* Progress */}
            <div className="mt-6 text-center">
                <p className="text-xs text-gray-500 font-mono">
                    {calibration.checkInsCompleted}/{CALIBRATION_CONFIG.requiredCheckIns} check-ins complete
                </p>
                <div className="w-32 h-1 bg-white/10 rounded-full mt-2 overflow-hidden">
                    <div
                        className="h-full bg-accent-warm transition-all"
                        style={{ width: `${(calibration.checkInsCompleted / CALIBRATION_CONFIG.requiredCheckIns) * 100}%` }}
                    />
                </div>
            </div>

            {/* Dev: Skip timer */}
            <button
                onClick={() => setSkipped(true)}
                className="mt-6 px-3 py-1.5 text-xs text-gray-500 hover:text-accent-warm font-mono transition-colors flex items-center gap-1 bg-white/5 rounded-lg hover:bg-white/10"
            >
                <FastForward className="w-3 h-3" />
                Skip timer (dev)
            </button>
        </div>
    );
}

export default CalibrationWaiting;
