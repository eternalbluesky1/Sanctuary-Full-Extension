/**
 * CalibrationCheckIn Component
 * Single-screen check-in: tiredness + tension + context (all visible at once)
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Clock } from 'lucide-react';
import { cn } from '../../utils';
import { StickerScale } from '../../components/StickerScale';
import { useOnboardingStore } from './useOnboardingStore';
import { CALIBRATION_CONFIG, DEFAULT_CONTEXT_OPTIONS } from '../../constants';

// ============================================
// Types
// ============================================

interface CalibrationCheckInProps {
    onComplete: () => void;
    checkInNumber: number;
}

// ============================================
// Component
// ============================================

export function CalibrationCheckIn({ onComplete, checkInNumber }: CalibrationCheckInProps) {
    const { recordCalibrationCheckIn } = useOnboardingStore();

    const [tiredness, setTiredness] = useState<number | null>(null);
    const [tension, setTension] = useState<number | null>(null);
    const [context, setContext] = useState<string | null>(null);

    const canSubmit = tiredness !== null && tension !== null && context !== null;

    const handleSubmit = () => {
        if (!canSubmit) return;
        recordCalibrationCheckIn();
        onComplete();
    };

    return (
        <div className="flex flex-col min-h-screen p-4 bg-sanctuary">
            {/* Compact Header */}
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-accent-warm" />
                    <span className="text-xs font-mono text-gray-400">
                        Check-in {checkInNumber}/{CALIBRATION_CONFIG.requiredCheckIns}
                    </span>
                </div>
                {/* Progress bar */}
                <div className="w-20 h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-accent-warm transition-all"
                        style={{ width: `${((checkInNumber - 1) / CALIBRATION_CONFIG.requiredCheckIns) * 100}%` }}
                    />
                </div>
            </div>

            {/* All inputs on one screen */}
            <div className="space-y-4 flex-1">
                {/* Tiredness */}
                <div className="glass-card p-3">
                    <p className="text-xs text-gray-400 font-mono mb-2 text-center">
                        How tired?
                    </p>
                    <StickerScale
                        variant="tiredness"
                        value={tiredness}
                        onChange={setTiredness}
                        size="sm"
                        showLabels={false}
                    />
                </div>

                {/* Tension */}
                <div className="glass-card p-3">
                    <p className="text-xs text-gray-400 font-mono mb-2 text-center">
                        How tense?
                    </p>
                    <StickerScale
                        variant="tension"
                        value={tension}
                        onChange={setTension}
                        size="sm"
                        showLabels={false}
                    />
                </div>

                {/* Context - 2-column grid */}
                <div className="glass-card p-3">
                    <p className="text-xs text-gray-400 font-mono mb-2 text-center">
                        Right now?
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                        {DEFAULT_CONTEXT_OPTIONS.map((option) => (
                            <button
                                key={option}
                                onClick={() => setContext(option)}
                                className={cn(
                                    'py-1.5 px-2 rounded text-xs font-mono transition-all text-center',
                                    context === option
                                        ? 'bg-accent-warm text-sanctuary'
                                        : 'bg-white/5 text-gray-400 hover:bg-white/10'
                                )}
                            >
                                {option}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Submit */}
            <motion.button
                whileHover={canSubmit ? { scale: 1.02 } : {}}
                whileTap={canSubmit ? { scale: 0.98 } : {}}
                onClick={handleSubmit}
                disabled={!canSubmit}
                className={cn(
                    'w-full py-3 rounded-xl font-mono text-sm transition-all flex items-center justify-center gap-2 mt-3',
                    canSubmit
                        ? 'bg-accent-warm text-sanctuary'
                        : 'bg-white/10 text-gray-500 cursor-not-allowed'
                )}
            >
                <Check className="w-4 h-4" />
                Done
            </motion.button>
        </div>
    );
}

export default CalibrationCheckIn;
