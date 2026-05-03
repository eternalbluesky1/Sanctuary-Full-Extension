import { motion } from 'framer-motion';
import { useEnergyStore, getMoodFromEnergy, type SpiritMood } from '../monitor';
import { useAudioDetection } from '../../hooks';
import { cn } from '../../utils';

interface SpiritContainerProps {
    className?: string;
}

// Mood emoji mapping
const moodEmojis: Record<SpiritMood, string> = {
    happy: '😊',
    focus: '🎧',
    warn: '😤',
    tired: '😔',
    resting: '😴',
    egg: '🥚',
};

// Mood messages (Asian Mom style) - shorter versions
const moodMessages: Record<SpiritMood, string> = {
    happy: 'Tốt lắm!',
    focus: 'Đang tập trung...',
    warn: 'Nghỉ đi con!',
    tired: 'Mệt quá rồi!',
    resting: 'Rest well...',
    egg: 'Growing...',
};

// Mood colors for border/accent
const moodColors: Record<SpiritMood, string> = {
    happy: 'border-green-400/50',
    focus: 'border-blue-400/50',
    warn: 'border-amber-400/50',
    tired: 'border-red-400/50',
    resting: 'border-gray-400/50',
    egg: 'border-yellow-300/50',
};

// Simple pulse animation
const pulseVariants = {
    animate: {
        scale: [1, 1.1, 1],
        transition: {
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut' as const,
        },
    },
};

export function SpiritContainer({ className }: SpiritContainerProps) {
    const { energyState, isResting } = useEnergyStore();
    const { isAudible } = useAudioDetection();

    // Derive mood from state
    const mood = getMoodFromEnergy(energyState, isResting, isAudible);

    return (
        <div className={cn(
            'flex items-center gap-2 px-2 py-1 rounded-lg min-w-0',
            'bg-sanctuary-light/30 border',
            moodColors[mood],
            className
        )}>
            {/* Spirit emoji - small */}
            <motion.span
                className="text-lg select-none shrink-0"
                variants={pulseVariants}
                animate="animate"
            >
                {moodEmojis[mood]}
            </motion.span>

            {/* Message - compact, truncated */}
            <p className="font-mono text-[9px] text-gray-300 flex-1 min-w-0 truncate">
                {moodMessages[mood]}
            </p>

            {/* Mood dot */}
            <div className="flex items-center gap-1 shrink-0">
                <div
                    className={cn(
                        'w-1 h-1 rounded-full',
                        mood === 'happy' && 'bg-green-400',
                        mood === 'focus' && 'bg-blue-400',
                        mood === 'warn' && 'bg-amber-400',
                        mood === 'tired' && 'bg-red-400',
                        mood === 'resting' && 'bg-gray-400',
                        mood === 'egg' && 'bg-yellow-300'
                    )}
                />
                <span className="text-[8px] text-white/40 font-mono capitalize">{mood}</span>
            </div>
        </div>
    );
}

export default SpiritContainer;

