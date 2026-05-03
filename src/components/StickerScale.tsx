/**
 * StickerScale Component
 * 7-point emoji sticker scale for tiredness and tension
 */

import { motion } from 'framer-motion';
import { cn } from '../utils';
import {
    TIREDNESS_STICKERS,
    TENSION_STICKERS,
    type StickerConfig
} from '../constants';

// ============================================
// Types
// ============================================

export interface StickerScaleProps {
    variant: 'tiredness' | 'tension';
    value: number | null;
    onChange: (value: number) => void;
    size?: 'sm' | 'md' | 'lg';
    showLabels?: boolean;
    disabled?: boolean;
}

// ============================================
// Component
// ============================================

export function StickerScale({
    variant,
    value,
    onChange,
    size = 'md',
    showLabels = true,
    disabled = false,
}: StickerScaleProps) {
    const stickers: StickerConfig[] = variant === 'tiredness'
        ? TIREDNESS_STICKERS
        : TENSION_STICKERS;

    const sizeClasses = {
        sm: 'text-base p-1',
        md: 'text-xl p-1.5',
        lg: 'text-2xl p-2',
    };

    const containerClasses = {
        sm: 'gap-0.5',
        md: 'gap-1',
        lg: 'gap-2',
    };

    return (
        <div className="flex flex-col items-center">
            {/* Scale Label */}
            {showLabels && (
                <div className="flex justify-between w-full mb-2 px-2">
                    <span className="text-[10px] text-gray-500 font-mono">
                        {variant === 'tiredness' ? 'Fresh' : 'At ease'}
                    </span>
                    <span className="text-[10px] text-gray-500 font-mono">
                        {variant === 'tiredness' ? 'Ready to rest' : 'Tense'}
                    </span>
                </div>
            )}

            {/* Sticker Grid - wraps to 2 rows if needed */}
            <div className={cn(
                'flex items-center justify-center',
                containerClasses[size]
            )}>
                {stickers.map((sticker) => {
                    const isSelected = value === sticker.value;

                    return (
                        <motion.button
                            key={sticker.value}
                            whileHover={disabled ? {} : { scale: 1.1 }}
                            whileTap={disabled ? {} : { scale: 0.95 }}
                            onClick={() => !disabled && onChange(sticker.value)}
                            disabled={disabled}
                            className={cn(
                                'rounded-full transition-all duration-200',
                                sizeClasses[size],
                                isSelected
                                    ? 'bg-accent-warm/30 ring-2 ring-accent-warm shadow-lg'
                                    : 'bg-white/5 hover:bg-white/10',
                                disabled && 'opacity-50 cursor-not-allowed',
                                !disabled && 'cursor-pointer'
                            )}
                            title={sticker.label}
                            aria-label={`${sticker.label} (${sticker.value} of 7)`}
                        >
                            <span role="img" aria-hidden="true">
                                {sticker.emoji}
                            </span>
                        </motion.button>
                    );
                })}
            </div>

            {/* Selected Label */}
            {showLabels && value !== null && (
                <motion.p
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-xs text-gray-400 mt-2 font-mono"
                >
                    {stickers.find(s => s.value === value)?.label}
                </motion.p>
            )}
        </div>
    );
}

// ============================================
// Compact Variant (for inline display)
// ============================================

export interface StickerDisplayProps {
    variant: 'tiredness' | 'tension';
    value: number;
    size?: 'sm' | 'md';
}

export function StickerDisplay({ variant, value, size = 'md' }: StickerDisplayProps) {
    const stickers = variant === 'tiredness' ? TIREDNESS_STICKERS : TENSION_STICKERS;
    const sticker = stickers.find(s => s.value === value) ?? stickers[3]; // Neutral fallback

    const sizeClasses = {
        sm: 'text-base',
        md: 'text-xl',
    };

    return (
        <span
            className={cn(sizeClasses[size])}
            title={sticker.label}
            role="img"
            aria-label={sticker.label}
        >
            {sticker.emoji}
        </span>
    );
}

export default StickerScale;
