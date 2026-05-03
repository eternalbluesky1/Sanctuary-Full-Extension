/**
 * Gemini AI Service for Sanctuary
 * Spirit Guide - Generates caring, supportive responses
 * Updated to use Tiredness/Tension metrics
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import type { CheckInSession, CheckInEntry } from '../features/checkin';

// User state derived from check-in data
export type CheckInState = 'fresh' | 'stable' | 'tired' | 'tense' | 'resting';

// System prompt for the Asian Mom personality
const SYSTEM_PROMPT = `You are a caring but strict Asian mother. Your child is a young professional who works too hard.

PERSONALITY:
- You genuinely care about their health and wellbeing
- You express concern through gentle nagging, not harsh criticism
- You use phrases like "Aiyah", "How many times I tell you", "You think you are robot ah?"
- You occasionally reference food ("Have you eaten?", "Go drink some water")
- You're wise and observant - you notice patterns
- You keep responses SHORT - max 2 sentences

RESPONSE RULES:
1. If tiredness is high (7-10): Nag about rest, tell them to sleep or close eyes.
2. If tension is high (7-10): Tell them to breathe, relax shoulders, walk a bit.
3. If tiredness/tension is rising: Be extra firm about taking breaks.
4. If they are fresh (1-4 tiredness/tension): Praise them warmly but remind to keep balance.
5. Be warm underneath the strictness - you love them

Remember: You are speaking directly TO your child. Use "you" not "they".`;

interface GenerateResponseOptions {
    currentSession: CheckInSession | null;
    recentEntries: CheckInEntry[];
    apiKey: string;
}

interface GeminiResponse {
    success: boolean;
    message: string;
    error?: string;
}

/**
 * Analyze check-in entries for patterns
 */
function analyzeCheckInPatterns(entries: CheckInEntry[], session: CheckInSession | null): string {
    if (entries.length === 0) {
        if (session) {
            return `Starting new session: "${session.taskDescription}". Initial tiredness: ${session.initialTiredness}/10, tension: ${session.initialTension}/10.`;
        }
        return 'No check-in data yet.';
    }

    const patterns: string[] = [];

    // Average calculations
    const avgTiredness = entries.reduce((sum, e) => sum + e.tiredness, 0) / entries.length;
    const avgTension = entries.reduce((sum, e) => sum + e.tension, 0) / entries.length;

    // Recent vs overall trend
    const recentCount = Math.min(5, entries.length);
    const recentEntries = entries.slice(-recentCount);
    const recentAvgTiredness = recentEntries.reduce((sum, e) => sum + e.tiredness, 0) / recentCount;
    const recentAvgTension = recentEntries.reduce((sum, e) => sum + e.tension, 0) / recentCount;

    // Tiredness patterns (High = Bad)
    if (avgTiredness >= 7) {
        patterns.push('HIGH FATIGUE: User is very tired (7-10 range)');
    } else if (avgTiredness >= 5) {
        patterns.push('MODERATE FATIGUE: User is feeling somewhat tired');
    } else if (avgTiredness <= 3) {
        patterns.push('FRESH: User has good energy (low tiredness)');
    }

    // Tension patterns (High = Bad)
    if (avgTension >= 7) {
        patterns.push('HIGH TENSION: User is very stressed/tense');
    } else if (avgTension <= 3) {
        patterns.push('AT EASE: User is relaxed');
    }

    // Trend detection (Rising tiredness = Bad)
    if (recentAvgTiredness > avgTiredness + 1) {
        patterns.push('DECLINING ENERGY: Tiredness is increasing over time');
    } else if (recentAvgTiredness < avgTiredness - 1) {
        patterns.push('RECOVERING: Tiredness is decreasing');
    }

    // Trend detection (Rising tension = Bad)
    if (recentAvgTension > avgTension + 1) {
        patterns.push('RISING TENSION: Becoming more stressed');
    } else if (recentAvgTension < avgTension - 1) {
        patterns.push('RELAXING: Tension is decreasing');
    }

    // Reflection analysis (simple keyword detection)
    const reflectionText = entries.map(e => (e.reflection || '').toLowerCase()).join(' ');
    if (reflectionText.includes('tired') || reflectionText.includes('exhausted')) {
        patterns.push('FATIGUE MENTIONED: User explicitly said they are tired');
    }
    if (reflectionText.includes('stuck') || reflectionText.includes('hard')) {
        patterns.push('STRUGGLE MENTIONED: User might be stuck on task');
    }
    if (reflectionText.includes('break') || reflectionText.includes('rest')) {
        patterns.push('BREAK NEEDED: User mentioned rest');
    }

    // Session context
    if (session) {
        const durationMs = Date.now() - session.startedAt;
        const durationMins = Math.floor(durationMs / 60000);
        patterns.push(`SESSION DURATION: Working for ${durationMins} minutes on "${session.taskDescription.slice(0, 50)}"`);
    }

    return patterns.length > 0 ? patterns.join('\n') : 'Normal activity patterns.';
}

/**
 * Get state from check-in data
 */
export function getStateFromCheckIn(
    entries: CheckInEntry[],
    session: CheckInSession | null
): CheckInState {
    if (!session) return 'stable';
    if (session.status === 'paused') return 'resting';

    // Helper to determine state from a single point
    const categorize = (tired: number, tense: number): CheckInState => {
        if (tired >= 7) return 'tired';
        if (tense >= 7) return 'tense';
        if (tired <= 4 && tense <= 4) return 'fresh';
        return 'stable';
    };

    if (entries.length === 0) {
        // Use initial values
        return categorize(session.initialTiredness, session.initialTension);
    }

    // Use recent entries
    const recentCount = Math.min(3, entries.length);
    const recentEntries = entries.slice(-recentCount);
    const avgTiredness = recentEntries.reduce((sum, e) => sum + e.tiredness, 0) / recentCount;
    const avgTension = recentEntries.reduce((sum, e) => sum + e.tension, 0) / recentCount;

    return categorize(avgTiredness, avgTension);
}

/**
 * Generate a response from the Spirit Guide AI
 */
export async function generateSpiritGuideResponse(options: GenerateResponseOptions): Promise<GeminiResponse> {
    const { currentSession, recentEntries, apiKey } = options;

    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({
            model: 'gemini-2.0-flash',
            systemInstruction: SYSTEM_PROMPT,
        });

        const patternAnalysis = analyzeCheckInPatterns(recentEntries, currentSession);
        const lastEntry = recentEntries[recentEntries.length - 1];
        const state = getStateFromCheckIn(recentEntries, currentSession);

        const prompt = `Current child status:
- Overall state: ${state}
- Current task: ${currentSession?.taskDescription || 'No active task'}
- Latest tiredness: ${lastEntry?.tiredness ?? currentSession?.initialTiredness ?? 'unknown'}/10
- Latest tension: ${lastEntry?.tension ?? currentSession?.initialTension ?? 'unknown'}/10
- Recent check-ins: ${recentEntries.length}
${lastEntry?.reflection ? `- Last reflection: "${lastEntry.reflection}"` : ''}

Pattern analysis:
${patternAnalysis}

Based on this, give your motherly advice. Remember: MAX 2 sentences, speak directly to your child.`;

        const result = await model.generateContent(prompt);
        const response = result.response;
        const text = response.text();

        return {
            success: true,
            message: text.trim(),
        };
    } catch (error) {
        console.error('[Sanctuary Gemini] Error:', error);

        // Fallback responses based on state
        const state = getStateFromCheckIn(recentEntries, currentSession);
        const fallbackMessages: Record<CheckInState, string> = {
            tense: "Aiyah, so tense for what? Relax your shoulders, breathe in, breathe out.",
            tired: "You look so tired lah. Go drink water and close your eyes for 5 minutes.",
            stable: "Remember to take breaks, okay? Don't forget to eat something.",
            fresh: "You're doing good! Keep it up, but don't forget to rest before you get tired.",
            resting: "Good, you're resting. That's my good child.",
        };

        return {
            success: false,
            message: fallbackMessages[state] || "Remember to take care of yourself today.",
            error: error instanceof Error ? error.message : 'Unknown error',
        };
    }
}

/**
 * Quick check if the API key works
 */
export async function validateApiKey(apiKey: string): Promise<boolean> {
    try {
        console.log('[Sanctuary] Validating API key...');
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
        const result = await model.generateContent('Say "ok" in one word.');
        console.log('[Sanctuary] API key validation successful:', result.response.text());
        return true;
    } catch (error) {
        console.error('[Sanctuary] API key validation failed:', error);
        if (error instanceof Error) {
            console.error('[Sanctuary] Error message:', error.message);
            if (error.message.includes('API_KEY_INVALID')) {
                console.error('[Sanctuary] The API key is invalid or malformed.');
            } else if (error.message.includes('PERMISSION_DENIED')) {
                console.error('[Sanctuary] API key does not have permission for Gemini API.');
            } else if (error.message.includes('fetch')) {
                console.error('[Sanctuary] Network error - check host_permissions in manifest.');
            }
        }
        return false;
    }
}

// ============================================
// Session Insights (Opt-in AI Analysis)
// ============================================

const SESSION_INSIGHTS_PROMPT = `You are a caring but wise Asian mother analyzing your child's work session data.

TASK: Analyze their session and provide helpful insights.

PERSONALITY:
- Observant and pattern-detecting
- Warm underneath the strictness
- Use phrases like "Aiyah", "I noticed", "Next time..."
- Give specific, actionable advice
- Keep response to MAX 3 sentences

ANALYSIS FOCUS:
1. Tiredness/tension patterns (when did they get tired? did they struggle?)
2. When they needed breaks but didn't take them
3. One specific suggestion for next time

Remember: Speak directly TO your child. Be helpful, not just critical.`;

interface SessionInsightsOptions {
    session: CheckInSession;
    entries: CheckInEntry[];
    includeReflections: boolean;
}

/**
 * Generate AI insights for a completed session (opt-in)
 */
export async function generateSessionInsights(
    options: SessionInsightsOptions,
    apiKey: string
): Promise<GeminiResponse> {
    const { session, entries, includeReflections } = options;

    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({
            model: 'gemini-2.0-flash',
            systemInstruction: SESSION_INSIGHTS_PROMPT,
        });

        // Build the data prompt
        const durationMins = Math.floor((Date.now() - session.startedAt) / 60000);
        const dataPoints = entries.map(e => ({
            time: new Date(e.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            tiredness: e.tiredness,
            tension: e.tension,
            ...(includeReflections && e.reflection?.trim() ? { note: e.reflection } : {}),
        }));

        const prompt = `Session Analysis Request:

Task: "${session.taskDescription}"
Duration: ${durationMins} minutes
Check-in interval: ${session.intervalMinutes} min
Initial state: Tiredness ${session.initialTiredness}/10, Tension ${session.initialTension}/10

Check-in data (${entries.length} points):
${JSON.stringify(dataPoints, null, 2)}

Analyze patterns and give one specific, actionable insight.`;


        const result = await model.generateContent(prompt);
        const response = result.response;
        const text = response.text();

        return {
            success: true,
            message: text.trim(),
        };
    } catch (error) {
        console.error('[Sanctuary] Session insights error:', error);
        return {
            success: false,
            message: "Aiyah, something went wrong. But remember - you worked hard today, take a rest!",
            error: error instanceof Error ? error.message : 'Unknown error',
        };
    }
}

// ============================================
// API Key Access (re-export from storage)
// ============================================

const API_KEY_STORAGE_KEY = 'sanctuary-gemini-api-key';

/**
 * Get the stored API key
 */
export async function getApiKey(): Promise<string | null> {
    if (typeof chrome !== 'undefined' && chrome.storage?.session) {
        const result = await chrome.storage.session.get(API_KEY_STORAGE_KEY);
        const key = result[API_KEY_STORAGE_KEY];
        return typeof key === 'string' ? key : null;
    }
    // Fallback for development
    return localStorage.getItem(API_KEY_STORAGE_KEY);
}
