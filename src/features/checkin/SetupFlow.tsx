/**
 * SetupFlow Component
 * Initial session setup wizard: interval selection + initial questions
 * REFACTORED: Energy/Mood -> Tiredness/Tension
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Moon, Activity, ChevronRight, Check } from 'lucide-react'; // Updated icons
import { useCheckInStore, INTERVAL_OPTIONS, type IntervalOption } from './useCheckInStore';
import { useLanguage } from '../../i18n';

type SetupStep = 'interval' | 'questions' | 'complete';

export function SetupFlow() {
    const { t } = useLanguage();
    const [step, setStep] = useState<SetupStep>('interval');
    const [selectedInterval, setSelectedInterval] = useState<IntervalOption | null>(null);
    const [taskDescription, setTaskDescription] = useState('');
    const [tiredness, setTiredness] = useState(10.0); // Start at 10 (Fresh) - measure remaining energy
    const [tension, setTension] = useState(10.0);     // Start at 10 (At ease) - measure remaining calm

    const startSession = useCheckInStore((s) => s.startSession);

    const handleIntervalSelect = (interval: IntervalOption) => {
        setSelectedInterval(interval);
        setStep('questions');
    };

    const handleSubmit = () => {
        if (!selectedInterval) return;
        startSession(selectedInterval, taskDescription, tiredness, tension);
        setStep('complete');

        // Auto-dismiss complete message after 2 seconds
        setTimeout(() => {
            // The session is now active, component will remount as SessionControls
        }, 2000);
    };

    const getIntervalLabel = (interval: IntervalOption) => {
        return INTERVAL_OPTIONS.find((o) => o.value === interval)?.label || `${interval}m`;
    };

    return (
        <div className="flex flex-col gap-2">
            <AnimatePresence mode="wait">
                {/* Step 1: Interval Selection */}
                {step === 'interval' && (
                    <motion.div
                        key="interval"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="glass-card p-3"
                    >
                        {/* Interval Dropdown */}
                        <div className="flex items-center gap-2 mb-3">
                            <Clock className="w-3.5 h-3.5 text-gray-400" />
                            <span className="text-[10px] text-gray-400">Check-in every:</span>
                            <select
                                value={selectedInterval || 15}
                                onChange={(e) => setSelectedInterval(parseInt(e.target.value) as IntervalOption)}
                                className="flex-1 py-1 px-2 rounded-lg bg-sanctuary-light border border-white/20 
                                         text-gray-200 text-[10px]
                                         focus:outline-none focus:border-accent-warm/50
                                         cursor-pointer"
                                style={{ colorScheme: 'dark' }}
                            >
                                {INTERVAL_OPTIONS.map(({ value, label }) => (
                                    <option key={value} value={value} className="bg-gray-900 text-gray-200">
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Begin Session Button - Dusty Coral */}
                        <button
                            onClick={() => handleIntervalSelect(selectedInterval || 15)}
                            className="w-full py-3 px-4 rounded-xl bg-accent-warm hover:bg-accent-warm/80 
                                     text-white font-medium text-sm shadow-lg shadow-accent-warm/20
                                     transition-all flex items-center justify-center gap-2"
                        >
                            Begin Session
                        </button>
                    </motion.div>
                )}

                {/* Step 2: Initial Questions */}
                {step === 'questions' && selectedInterval && (
                    <motion.div
                        key="questions"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="glass-card p-2"
                    >
                        {/* Header row */}
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[9px] font-medium text-gray-300">Session Setup</span>
                            <span className="text-[8px] font-mono text-accent-warm bg-accent-warm/10 px-1 rounded">
                                {getIntervalLabel(selectedInterval)}
                            </span>
                        </div>

                        {/* Task Description - Prominently highlighted */}
                        <div className="mb-2">
                            <label className="text-[9px] text-gray-400 mb-1 block">
                                What are you working on? <span className="text-accent-warm">*</span>
                            </label>
                            <textarea
                                value={taskDescription}
                                onChange={(e) => setTaskDescription(e.target.value.slice(0, 200))}
                                placeholder="e.g., Writing report, Coding feature, Studying chapter 5..."
                                className="w-full h-10 px-2 py-1.5 rounded-lg bg-sanctuary-light border-2 border-white/30 
                                         text-gray-100 text-[10px] resize-none
                                         focus:outline-none focus:border-accent-warm/70
                                         placeholder:text-gray-500 placeholder:italic"
                            />
                        </div>

                        {/* Tiredness Slider */}
                        <div className="mb-2">
                            <div className="flex items-center gap-0.5 mb-0.5">
                                <Moon className="w-2.5 h-2.5 text-accent-warm" />
                                <span className="text-[8px] text-gray-500">{t.tirednessLabel}</span>
                                <span className="ml-auto text-[10px] font-bold text-accent-warm">{tiredness.toFixed(1)}</span>
                            </div>
                            <input
                                type="range" min="1" max="10" step="0.1" value={tiredness}
                                onChange={(e) => setTiredness(parseFloat(e.target.value))}
                                className="w-full h-1.5 rounded-lg appearance-none cursor-pointer
                                         bg-gradient-to-r from-accent-warm via-gray-500 to-gray-700
                                         [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3
                                         [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md
                                         [&::-webkit-slider-thumb]:cursor-pointer"
                            />
                            <div className="flex justify-between text-[9px] mt-0.5">
                                <span>😌</span>
                                <span>😫</span>
                            </div>
                        </div>

                        {/* Tension Slider */}
                        <div className="mb-1.5">
                            <div className="flex items-center gap-0.5 mb-0.5">
                                <Activity className="w-2.5 h-2.5 text-accent-rest" />
                                <span className="text-[8px] text-gray-500">{t.tensionLabel}</span>
                                <span className="ml-auto text-[10px] font-bold text-accent-rest">{tension.toFixed(1)}</span>
                            </div>
                            <input
                                type="range" min="1" max="10" step="0.1" value={tension}
                                onChange={(e) => setTension(parseFloat(e.target.value))}
                                className="w-full h-1.5 rounded-lg appearance-none cursor-pointer
                                         bg-gradient-to-r from-accent-rest via-gray-500 to-gray-700
                                         [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3
                                         [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md
                                         [&::-webkit-slider-thumb]:cursor-pointer"
                            />
                            <div className="flex justify-between text-[9px] mt-0.5">
                                <span>😌</span>
                                <span>😤</span>
                            </div>
                        </div>

                        {/* Buttons */}
                        <div className="flex gap-1">
                            <button
                                onClick={() => setStep('interval')}
                                className="py-0.5 px-1.5 text-[8px] text-gray-400 hover:text-gray-200"
                            >
                                ←
                            </button>
                            <button
                                onClick={handleSubmit}
                                disabled={!taskDescription.trim()}
                                className="flex-1 py-1 rounded bg-accent-warm text-sanctuary text-[9px] font-medium
                                         flex items-center justify-center gap-0.5
                                         hover:bg-accent-warm/90 disabled:opacity-50"
                            >
                                {t.startSession}
                                <ChevronRight className="w-2.5 h-2.5" />
                            </button>
                        </div>
                    </motion.div>
                )}

                {/* Step 3: Complete */}
                {step === 'complete' && (
                    <motion.div
                        key="complete"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="glass-card p-4 text-center"
                    >
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: 'spring', delay: 0.1 }}
                            className="w-10 h-10 mx-auto mb-2 rounded-full bg-green-500/20 
                                     flex items-center justify-center"
                        >
                            <Check className="w-5 h-5 text-green-400" />
                        </motion.div>
                        <h2 className="text-sm font-bold text-gray-100 mb-1">Ready!</h2>
                        <p className="text-[10px] text-gray-400">
                            I'll gently check in with you soon. Be well.
                        </p>
                    </motion.div>
                )}
            </AnimatePresence>
        </div >
    );
}

export default SetupFlow;
