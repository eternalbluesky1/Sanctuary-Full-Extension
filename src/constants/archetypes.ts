/**
 * Archetype Constants
 * Predefined energy archetypes based on calibration patterns
 */

// ============================================
// Archetype Definitions
// ============================================

export interface Archetype {
    id: string;
    name: string;
    description: string;
    pattern: string;
    fallbackTagline: string;
}

export const ARCHETYPES: Archetype[] = [
    {
        id: 'circadian_classic',
        name: 'Circadian Classic',
        description: 'Peak morning energy with natural afternoon dip',
        pattern: 'morning_peak_afternoon_dip',
        fallbackTagline: 'Your energy follows the sun — bright mornings, restful afternoons.',
    },
    {
        id: 'the_constant',
        name: 'The Constant',
        description: 'Steady energy throughout the day',
        pattern: 'steady',
        fallbackTagline: 'Your energy is remarkably stable — a rare and valuable trait.',
    },
    {
        id: 'nocturnal_flow',
        name: 'Nocturnal Flow',
        description: 'Energy builds toward evening hours',
        pattern: 'evening_surge',
        fallbackTagline: 'Your focus strengthens as the sun sets — you thrive in the quiet hours.',
    },
    {
        id: 'adaptive_rhythm',
        name: 'Adaptive Rhythm',
        description: 'Variable patterns, context-dependent energy',
        pattern: 'erratic',
        fallbackTagline: 'Your energy adapts to circumstances — flexibility is your strength.',
    },
    {
        id: 'midday_reset',
        name: 'Midday Reset',
        description: 'Sharp post-lunch energy dip',
        pattern: 'post_lunch_crash',
        fallbackTagline: 'Your body asks for midday rest — listen to it, and you\'ll recharge faster.',
    },
    {
        id: 'second_wind',
        name: 'Second Wind',
        description: 'Early fade with evening recovery',
        pattern: 'early_fade_evening_recovery',
        fallbackTagline: 'When others wind down, you find new energy — your second wind is powerful.',
    },
];

// ============================================
// Pattern Detection
// ============================================

export interface CalibrationCheckIn {
    timestamp: number;
    hour: number;
    tiredness: number;  // 1-7
    tension: number;    // 1-7
}

/**
 * Detect archetype from calibration check-ins
 */
export function detectArchetype(checkIns: CalibrationCheckIn[]): Archetype {
    if (checkIns.length < 4) {
        return ARCHETYPES.find(a => a.id === 'adaptive_rhythm')!;
    }

    // Sort by hour for analysis
    const sorted = [...checkIns].sort((a, b) => a.hour - b.hour);

    // Calculate morning (before 12pm) vs afternoon (after 12pm) averages
    const morning = sorted.filter(c => c.hour < 12);
    const afternoon = sorted.filter(c => c.hour >= 12 && c.hour < 18);
    const evening = sorted.filter(c => c.hour >= 18);

    const avgMorningTiredness = morning.length > 0
        ? morning.reduce((s, c) => s + c.tiredness, 0) / morning.length
        : 4;
    const avgAfternoonTiredness = afternoon.length > 0
        ? afternoon.reduce((s, c) => s + c.tiredness, 0) / afternoon.length
        : 4;
    const avgEveningTiredness = evening.length > 0
        ? evening.reduce((s, c) => s + c.tiredness, 0) / evening.length
        : 4;

    // Calculate variance for "steady" detection
    const allTiredness = sorted.map(c => c.tiredness);
    const mean = allTiredness.reduce((s, v) => s + v, 0) / allTiredness.length;
    const variance = allTiredness.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / allTiredness.length;

    // Pattern matching
    if (variance < 0.5) {
        return ARCHETYPES.find(a => a.id === 'the_constant')!;
    }

    // Morning peak (low tiredness AM, higher PM)
    if (avgMorningTiredness < 3 && avgAfternoonTiredness > avgMorningTiredness + 1.5) {
        return ARCHETYPES.find(a => a.id === 'circadian_classic')!;
    }

    // Post-lunch crash (sharp spike 12-15)
    const lunchTime = sorted.filter(c => c.hour >= 12 && c.hour <= 15);
    if (lunchTime.length > 0) {
        const lunchTiredness = lunchTime.reduce((s, c) => s + c.tiredness, 0) / lunchTime.length;
        if (lunchTiredness > 5 && avgMorningTiredness < 4) {
            return ARCHETYPES.find(a => a.id === 'midday_reset')!;
        }
    }

    // Evening surge (lowest tiredness in evening)
    if (avgEveningTiredness < avgMorningTiredness && avgEveningTiredness < avgAfternoonTiredness) {
        return ARCHETYPES.find(a => a.id === 'nocturnal_flow')!;
    }

    // Second wind (high mid-day, lower evening)
    if (avgAfternoonTiredness > 4.5 && avgEveningTiredness < avgAfternoonTiredness - 1) {
        return ARCHETYPES.find(a => a.id === 'second_wind')!;
    }

    // Default
    return ARCHETYPES.find(a => a.id === 'adaptive_rhythm')!;
}

// ============================================
// Gemini Tagline Prompt
// ============================================

export const ARCHETYPE_TAGLINE_PROMPT = `You are crafting a personalized tagline for someone's energy archetype.

RULES:
- Maximum 15 words
- Dignified and poetic, not comical
- Second person ("Your energy...", "You thrive...")
- Evoke a sense of uniqueness
- No clichés like "early bird" or "burning the midnight oil"

ARCHETYPE: {archetype_name}
PATTERN: {archetype_description}
USER'S PEAK HOUR: {peak_hour}
USER'S DIP HOUR: {dip_hour}

Generate a single tagline.`;
