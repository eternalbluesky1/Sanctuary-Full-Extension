/**
 * Sticker Configuration
 * Emoji stickers for tiredness and tension scales
 */

export interface StickerConfig {
    emoji: string;
    label: string;
    value: number;
}

// ============================================
// Tiredness Scale: Set B (Nature Theme)
// ============================================

export const TIREDNESS_STICKERS: StickerConfig[] = [
    { emoji: '☀️', label: 'Sunrise', value: 1 },
    { emoji: '🌻', label: 'Bloom', value: 2 },
    { emoji: '🌿', label: 'Fresh', value: 3 },
    { emoji: '🌥️', label: 'Cloudy', value: 4 },
    { emoji: '🌧️', label: 'Drizzle', value: 5 },
    { emoji: '🌑', label: 'Dusk', value: 6 },
    { emoji: '🌙', label: 'Night', value: 7 },
];

// ============================================
// Tension Scale: Set C (Abstract/Colors)
// ============================================

export const TENSION_STICKERS: StickerConfig[] = [
    { emoji: '🟢', label: 'Green', value: 1 },
    { emoji: '💚', label: 'Light Green', value: 2 },
    { emoji: '🟡', label: 'Yellow', value: 3 },
    { emoji: '⚪', label: 'Neutral', value: 4 },
    { emoji: '🟠', label: 'Orange', value: 5 },
    { emoji: '🔴', label: 'Red', value: 6 },
    { emoji: '❌', label: 'Critical', value: 7 },
];

// ============================================
// Context Options (Step 3 defaults - max 6)
// ============================================

export const DEFAULT_CONTEXT_OPTIONS: string[] = [
    'Deep focus',
    'In meetings',
    'Stuck',
    'Making progress',
    'Taking a break',
    'Other',
];

// ============================================
// Utilities
// ============================================

export function getStickerByValue(set: StickerConfig[], value: number): StickerConfig {
    const rounded = Math.round(Math.max(1, Math.min(7, value)));
    return set.find(s => s.value === rounded) ?? set[3]; // Neutral fallback
}

export function getTirednessSticker(value: number): StickerConfig {
    return getStickerByValue(TIREDNESS_STICKERS, value);
}

export function getTensionSticker(value: number): StickerConfig {
    return getStickerByValue(TENSION_STICKERS, value);
}
