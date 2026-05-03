/**
 * WelcomeView - Onboarding Welcome Screen
 * First screen in the new onboarding flow
 */

import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { cn } from '../../utils';
import { useOnboardingStore } from './useOnboardingStore';

export function WelcomeView() {
    const { advance, state } = useOnboardingStore();

    const handleGetStarted = () => {
        // If fresh_install, advance to welcome then to permissions
        if (state === 'fresh_install') {
            // Set to welcome first, then immediately to permissions
            advance(); // fresh_install → welcome
        }
        advance(); // welcome → permissions
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex flex-col items-center justify-center min-h-screen p-6 bg-sanctuary"
        >
            {/* Logo */}
            <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2, type: 'spring' }}
                className="text-6xl mb-4"
            >
                🏯
            </motion.div>

            {/* Title */}
            <motion.h1
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-2xl font-bold text-gray-100 mb-2"
            >
                Sanctuary
            </motion.h1>

            {/* Tagline */}
            <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="text-sm text-gray-400 text-center mb-10 max-w-[240px]"
            >
                Learn your rhythms. <br />
                Rest is the destination.
            </motion.p>

            {/* Features preview */}
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="glass-card p-4 mb-8 w-full max-w-[280px]"
            >
                <div className="space-y-3">
                    <FeatureItem emoji="📊" text="Track your exhaustion" />
                    <FeatureItem emoji="🧠" text="ML learns your energy" />
                    <FeatureItem emoji="💬" text="A sympathetic partner for your capacity" />
                </div>
            </motion.div>

            {/* CTA Button */}
            <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleGetStarted}
                className={cn(
                    'w-full max-w-[280px] py-3 px-4 rounded-xl text-sm',
                    'bg-accent-warm text-gray-900 font-medium',
                    'transition-all hover:shadow-lg hover:shadow-accent-warm/20',
                    'flex items-center justify-center gap-2'
                )}
            >
                <Sparkles className="w-4 h-4" />
                Get Started
                <ArrowRight className="w-4 h-4" />
            </motion.button>

            {/* Privacy note - Enhanced visibility */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.7 }}
                className="mt-6 px-4 py-2.5 rounded-lg bg-teal-500/15 border border-teal-500/30"
            >
                <p className="text-sm text-teal-300 font-medium text-center">
                    🔒 All data stays on your device
                </p>
            </motion.div>

            {/* Progress dots */}
            <div className="flex justify-center gap-1.5 mt-4">
                <div className="w-2 h-2 rounded-full bg-accent-warm" />
                <div className="w-2 h-2 rounded-full bg-white/20" />
                <div className="w-2 h-2 rounded-full bg-white/20" />
                <div className="w-2 h-2 rounded-full bg-white/20" />
            </div>
        </motion.div>
    );
}

// Helper component
function FeatureItem({ emoji, text }: { emoji: string; text: string }) {
    return (
        <div className="flex items-center gap-3">
            <span className="text-lg">{emoji}</span>
            <span className="text-xs text-gray-300">{text}</span>
        </div>
    );
}

export default WelcomeView;
