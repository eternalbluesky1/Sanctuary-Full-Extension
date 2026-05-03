/**
 * CalibrationSuccess Screen
 * Reveals user's archetype with Gemini-generated tagline
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, ArrowRight } from 'lucide-react';
import { cn } from '../../utils';
import { useOnboardingStore } from './useOnboardingStore';
import {
    detectArchetype,
    ARCHETYPES,
    type CalibrationCheckIn
} from '../../constants/archetypes';
import { getApiKey } from '../../services/gemini';
import { GoogleGenerativeAI } from '@google/generative-ai';

// ============================================
// Gemini Tagline Generation
// ============================================

const GEMINI_MODEL = 'gemini-2.5-flash';

const TAGLINE_SYSTEM_PROMPT = `You craft personalized, dignified taglines for energy archetypes.

RULES:
- Maximum 15 words
- Second person ("Your energy...", "You thrive...")  
- Poetic but not cheesy
- No clichés (early bird, night owl, burning candle)
- Evoke uniqueness`;

async function generateTagline(
    archetypeName: string,
    archetypeDescription: string,
    peakHour?: number,
    dipHour?: number
): Promise<string | null> {
    try {
        const apiKey = await getApiKey();
        if (!apiKey) return null;

        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({
            model: GEMINI_MODEL,
            systemInstruction: TAGLINE_SYSTEM_PROMPT,
        });

        const prompt = `Archetype: ${archetypeName}
Description: ${archetypeDescription}
${peakHour ? `Peak energy hour: ${peakHour}:00` : ''}
${dipHour ? `Energy dip hour: ${dipHour}:00` : ''}

Generate a single personalized tagline.`;

        const result = await model.generateContent(prompt);
        return result.response.text().trim();
    } catch (error) {
        console.error('[CalibrationSuccess] Tagline generation failed:', error);
        return null;
    }
}

// ============================================
// Component
// ============================================

export function CalibrationSuccess() {
    const { finishOnboarding, calibration, questionnaire } = useOnboardingStore();
    const [tagline, setTagline] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Mock calibration check-ins from questionnaire responses for now
    // In reality, these would come from actual calibration check-ins
    const mockCheckIns: CalibrationCheckIn[] = questionnaire.responses.map(r => ({
        // eslint-disable-next-line react-hooks/purity
        timestamp: Date.now(),
        hour: r.hour,
        tiredness: r.tiredness,
        tension: r.tension,
    }));

    const archetype = detectArchetype(mockCheckIns);

    // Generate tagline on mount
    useEffect(() => {
        const loadTagline = async () => {
            setIsLoading(true);
            const generated = await generateTagline(
                archetype.name,
                archetype.description
            );
            setTagline(generated || archetype.fallbackTagline);
            setIsLoading(false);
        };

        loadTagline();
    }, [archetype.name, archetype.description, archetype.fallbackTagline]);

    const handleContinue = () => {
        finishOnboarding();
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col min-h-screen p-6 bg-sanctuary items-center justify-center"
        >
            {/* Celebration animation */}
            <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', delay: 0.2 }}
                className="text-6xl mb-4"
            >
                ✨
            </motion.div>

            {/* Title */}
            <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-xl font-bold text-gray-100 mb-2 text-center"
            >
                Calibration Complete!
            </motion.h1>

            {/* Archetype reveal */}
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 }}
                className="glass-card p-6 mb-6 w-full max-w-[320px] text-center"
            >
                <p className="text-xs text-gray-500 font-mono mb-2">You are a...</p>

                <motion.h2
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.7 }}
                    className="text-2xl font-bold text-accent-warm mb-3"
                >
                    {archetype.name}
                </motion.h2>

                {/* Tagline */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.9 }}
                    className="min-h-[40px]"
                >
                    {isLoading ? (
                        <div className="flex items-center justify-center gap-2 text-gray-500">
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                                className="w-3 h-3 border-2 border-gray-500 border-t-transparent rounded-full"
                            />
                            <span className="text-xs font-mono">Crafting your tagline...</span>
                        </div>
                    ) : (
                        <p className="text-sm text-gray-300 italic">
                            "{tagline}"
                        </p>
                    )}
                </motion.div>
            </motion.div>

            {/* Stats (placeholder) */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.1 }}
                className="glass-card p-4 mb-6 w-full max-w-[320px]"
            >
                <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                        <p className="text-2xl font-bold text-accent-warm">
                            {calibration.checkInsCompleted}
                        </p>
                        <p className="text-[10px] text-gray-500 font-mono">Check-ins</p>
                    </div>
                    <div className="text-center">
                        <p className="text-2xl font-bold text-gray-200">
                            ~{ARCHETYPES.findIndex(a => a.id === archetype.id) * 12 + 8}%
                        </p>
                        <p className="text-[10px] text-gray-500 font-mono">Share this pattern</p>
                    </div>
                </div>
            </motion.div>

            {/* CTA */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.3 }}
                className="w-full max-w-[320px] space-y-3"
            >
                <p className="text-xs text-gray-400 text-center font-mono mb-2">
                    Ready to see how predictions adapt to your rhythm?
                </p>

                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleContinue}
                    className={cn(
                        'w-full py-3 px-4 rounded-xl font-mono text-sm',
                        'bg-accent-warm text-sanctuary font-medium',
                        'transition-all hover:shadow-lg hover:shadow-accent-warm/20',
                        'flex items-center justify-center gap-2'
                    )}
                >
                    <Sparkles className="w-4 h-4" />
                    Start Exploring
                    <ArrowRight className="w-4 h-4" />
                </motion.button>
            </motion.div>
        </motion.div>
    );
}

export default CalibrationSuccess;
