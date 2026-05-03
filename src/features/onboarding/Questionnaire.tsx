/**
 * Questionnaire Component
 * 8-question onboarding flow: 6 anchor/delta + 2 open-ended
 */

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { cn } from '../../utils';
import { StickerScale } from '../../components/StickerScale';
import { useOnboardingStore } from './useOnboardingStore';
import {
    QUESTIONNAIRE_QUESTIONS,
    DELTA_OPTIONS,
    REST_STRATEGIES_QUESTION,
    REST_MINDSET_QUESTION,
    applyDelta,
} from '../../constants';

// ============================================
// Types
// ============================================

interface TimeSlotResponse {
    tiredness: number;
    tension: number;
}

// ============================================
// Total number of steps (6 time slots + 2 open questions)
// ============================================

const TOTAL_STEPS = 8;

// ============================================
// Component
// ============================================

export function Questionnaire() {
    const { addQuestionnaireResponse, completeQuestionnaire } = useOnboardingStore();

    const [step, setStep] = useState(0);
    const [responses, setResponses] = useState<Record<string, TimeSlotResponse>>({});
    const [currentTiredness, setCurrentTiredness] = useState<number | null>(null);
    const [currentTension, setCurrentTension] = useState<number | null>(null);
    const [currentDelta, setCurrentDelta] = useState<number | null>(null);
    const [restStrategies, setRestStrategies] = useState('');
    const [restMindset, setRestMindset] = useState<number[]>([]);

    // Get current question config
    const isTimeSlotStep = step < 6;
    const isRestStrategiesStep = step === 6;
    const isRestMindsetStep = step === 7;

    const currentQuestion = isTimeSlotStep ? QUESTIONNAIRE_QUESTIONS[step] : null;
    const isAnchor = currentQuestion?.type === 'anchor';
    const isDelta = currentQuestion?.type === 'delta';

    // Check if current step is complete
    const isStepComplete = useCallback(() => {
        if (isTimeSlotStep) {
            if (isAnchor) {
                return currentTiredness !== null && currentTension !== null;
            } else {
                return currentDelta !== null;
            }
        }
        if (isRestStrategiesStep) {
            return restStrategies.trim().length > 0;
        }
        if (isRestMindsetStep) {
            return restMindset.length > 0;
        }
        return false;
    }, [isTimeSlotStep, isAnchor, currentTiredness, currentTension, currentDelta, isRestStrategiesStep, restStrategies, isRestMindsetStep, restMindset]);

    // Get previous anchor for delta calculation
    const getPreviousAnchor = (stepIdx: number): TimeSlotResponse | null => {
        if (stepIdx < 1) return null;
        const prevQuestion = QUESTIONNAIRE_QUESTIONS[stepIdx - 1];
        return responses[prevQuestion.timeSlot] || null;
    };

    // Handle next step
    const handleNext = () => {
        if (!isStepComplete()) return;

        // Save current response
        if (isTimeSlotStep && currentQuestion) {
            let tiredness: number;
            let tension: number;

            if (isAnchor) {
                tiredness = currentTiredness!;
                tension = currentTension!;
            } else {
                // Delta: apply to previous anchor
                const prevAnchor = getPreviousAnchor(step);
                if (prevAnchor && currentDelta !== null) {
                    tiredness = applyDelta(prevAnchor.tiredness, currentDelta);
                    tension = applyDelta(prevAnchor.tension, currentDelta);
                } else {
                    tiredness = 4;
                    tension = 4;
                }
            }

            setResponses((prev) => ({
                ...prev,
                [currentQuestion.timeSlot]: { tiredness, tension },
            }));

            // Store in onboarding store
            addQuestionnaireResponse({
                timeSlot: currentQuestion.timeSlot,
                hour: currentQuestion.hour,
                type: currentQuestion.type,
                tiredness,
                tension,
            });
        }

        // Reset current values for next step
        setCurrentTiredness(null);
        setCurrentTension(null);
        setCurrentDelta(null);

        // Move to next step or complete
        if (step < TOTAL_STEPS - 1) {
            setStep(step + 1);
        } else {
            // Complete questionnaire
            completeQuestionnaire();
        }
    };

    // Handle back
    const handleBack = () => {
        if (step > 0) {
            setStep(step - 1);
            setCurrentTiredness(null);
            setCurrentTension(null);
            setCurrentDelta(null);
        }
    };

    // Toggle mindset option
    const toggleMindset = (value: number) => {
        setRestMindset((prev) =>
            prev.includes(value)
                ? prev.filter((v) => v !== value)
                : [...prev, value]
        );
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col min-h-screen p-4 bg-sanctuary"
        >
            {/* Header */}
            <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                    <h1 className="text-lg font-bold text-gray-100">Your Energy Profile</h1>
                    <span className="text-xs text-gray-500 font-mono">
                        {step + 1} / {TOTAL_STEPS}
                    </span>
                </div>

                {/* Progress bar */}
                <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                    <motion.div
                        className="h-full bg-accent-warm"
                        initial={{ width: 0 }}
                        animate={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%` }}
                        transition={{ duration: 0.3 }}
                    />
                </div>
            </div>

            {/* Definitions - show only on first anchor step */}
            {isTimeSlotStep && isAnchor && step === 0 && (
                <div className="glass-card p-3 mb-4 text-xs text-gray-300">
                    <p className="mb-1.5"><strong className="text-amber-300">Tiredness</strong> = Physical exhaustion (body fatigue)</p>
                    <p><strong className="text-pink-300">Tension</strong> = Mental stress (mind pressure)</p>
                </div>
            )}



            {/* Question content */}
            <div className="flex-1">
                <AnimatePresence mode="wait">
                    {/* Time slot questions (1-6) */}
                    {isTimeSlotStep && currentQuestion && (
                        <motion.div
                            key={`step-${step}`}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-4"
                        >
                            {/* Question */}
                            <p className="text-lg text-gray-200 text-center mb-4">
                                {currentQuestion.question}
                            </p>

                            {isAnchor && (
                                <div className="space-y-6 mt-6">
                                    {/* Tiredness scale */}
                                    <div className="glass-card p-4">
                                        <p className="text-xs text-gray-400 font-mono mb-3 text-center">
                                            Tiredness
                                        </p>
                                        <StickerScale
                                            variant="tiredness"
                                            value={currentTiredness}
                                            onChange={setCurrentTiredness}
                                            size="md"
                                        />
                                    </div>

                                    {/* Tension scale */}
                                    <div className="glass-card p-4">
                                        <p className="text-xs text-gray-400 font-mono mb-3 text-center">
                                            Tension
                                        </p>
                                        <StickerScale
                                            variant="tension"
                                            value={currentTension}
                                            onChange={setCurrentTension}
                                            size="md"
                                        />
                                    </div>
                                </div>
                            )}

                            {isDelta && (
                                <div className="glass-card p-4 mt-2">
                                    <div className="space-y-2">
                                        {DELTA_OPTIONS.map((option) => (
                                            <button
                                                key={option.value}
                                                onClick={() => setCurrentDelta(option.value)}
                                                className={cn(
                                                    'w-full py-2 px-3 rounded-lg text-sm transition-all',
                                                    currentDelta === option.value
                                                        ? option.value < 0
                                                            ? 'bg-green-500 text-white'
                                                            : option.value === 0
                                                                ? 'bg-gray-500 text-white'
                                                                : 'bg-orange-500 text-white'
                                                        : option.value < 0
                                                            ? 'bg-green-500/10 text-green-400 hover:bg-green-500/20'
                                                            : option.value === 0
                                                                ? 'bg-gray-500/10 text-gray-400 hover:bg-gray-500/20'
                                                                : 'bg-orange-500/10 text-orange-400 hover:bg-orange-500/20'
                                                )}
                                            >
                                                {option.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    )}

                    {/* Rest strategies question (Q7) */}
                    {isRestStrategiesStep && (
                        <motion.div
                            key="rest-strategies"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-4"
                        >
                            <p className="text-sm text-gray-200 text-center">
                                {REST_STRATEGIES_QUESTION.question}
                            </p>

                            <div className="glass-card p-4">
                                <textarea
                                    value={restStrategies}
                                    onChange={(e) => setRestStrategies(e.target.value)}
                                    placeholder={REST_STRATEGIES_QUESTION.placeholder}
                                    className={cn(
                                        'w-full h-24 bg-transparent text-gray-200 font-mono text-sm',
                                        'placeholder:text-gray-600 resize-none',
                                        'focus:outline-none'
                                    )}
                                />
                            </div>

                            <p className="text-[10px] text-gray-500 font-mono text-center">
                                This helps us personalize your check-in options
                            </p>
                        </motion.div>
                    )}

                    {/* Rest mindset question (Q8) */}
                    {isRestMindsetStep && (
                        <motion.div
                            key="rest-mindset"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-4"
                        >
                            <p className="text-sm text-gray-200 text-center">
                                {REST_MINDSET_QUESTION.question}
                            </p>

                            <p className="text-[10px] text-gray-500 font-mono text-center">
                                Select all that apply
                            </p>

                            <div className="space-y-2">
                                {REST_MINDSET_QUESTION.options.map((option) => (
                                    <button
                                        key={option.id}
                                        onClick={() => toggleMindset(option.value)}
                                        className={cn(
                                            'w-full py-2.5 px-3 rounded-lg text-sm font-mono transition-all text-left flex items-center gap-2',
                                            restMindset.includes(option.value)
                                                ? 'bg-accent-warm/20 text-accent-warm border border-accent-warm/30'
                                                : 'bg-white/5 text-gray-300 hover:bg-white/10 border border-transparent'
                                        )}
                                    >
                                        <div className={cn(
                                            'w-4 h-4 rounded border flex items-center justify-center flex-shrink-0',
                                            restMindset.includes(option.value)
                                                ? 'bg-accent-warm border-accent-warm'
                                                : 'border-gray-500'
                                        )}>
                                            {restMindset.includes(option.value) && (
                                                <Check className="w-3 h-3 text-sanctuary" />
                                            )}
                                        </div>
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Navigation */}
            <div className="flex gap-3 mt-6">
                {step > 0 && (
                    <button
                        onClick={handleBack}
                        className="flex-1 py-2.5 px-4 rounded-xl font-mono text-sm bg-white/5 text-gray-300 hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back
                    </button>
                )}

                <motion.button
                    whileHover={isStepComplete() ? { scale: 1.02 } : {}}
                    whileTap={isStepComplete() ? { scale: 0.98 } : {}}
                    onClick={handleNext}
                    disabled={!isStepComplete()}
                    className={cn(
                        'flex-1 py-2.5 px-4 rounded-xl font-mono text-sm transition-all flex items-center justify-center gap-2',
                        isStepComplete()
                            ? 'bg-accent-warm text-sanctuary'
                            : 'bg-white/10 text-gray-500 cursor-not-allowed'
                    )}
                >
                    {step < TOTAL_STEPS - 1 ? (
                        <>
                            Next
                            <ArrowRight className="w-4 h-4" />
                        </>
                    ) : (
                        <>
                            Complete
                            <Check className="w-4 h-4" />
                        </>
                    )}
                </motion.button>
            </div>

            {/* Progress dots */}
            <div className="flex justify-center gap-1.5 mt-4">
                <div className="w-2 h-2 rounded-full bg-accent-warm" />
                <div className="w-2 h-2 rounded-full bg-accent-warm" />
                <div className="w-2 h-2 rounded-full bg-accent-warm" />
                <div className="w-2 h-2 rounded-full bg-white/20" />
            </div>
        </motion.div>
    );
}

export default Questionnaire;
