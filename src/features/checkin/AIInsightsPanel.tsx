/**
 * AIInsightsPanel Component
 * Opt-in AI analysis with full data transparency
 * 
 * Privacy-first: Shows exactly what will be sent before user confirms
 */

import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Eye, EyeOff, Loader2, X, AlertCircle } from 'lucide-react';
import type { CheckInSession, CheckInEntry } from './useCheckInStore';
import { getSessionEntries } from './useCheckInStore';
import { generateSessionInsights, getApiKey } from '../../services/gemini';

// ============================================
// Types
// ============================================

interface AIInsightsPanelProps {
    session: CheckInSession | null;
    entries: CheckInEntry[];
    onClose: () => void;
}

interface InsightResult {
    message: string;
    timestamp: number;
    success: boolean;
}

// ============================================
// Main Component
// ============================================

export function AIInsightsPanel({ session, entries, onClose }: AIInsightsPanelProps) {
    const [includeReflections, setIncludeReflections] = useState(false); // OFF by default
    const [showDataPreview, setShowDataPreview] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [insight, setInsight] = useState<InsightResult | null>(null);
    const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);

    // Check for API key on mount
    useEffect(() => {
        let mounted = true;

        getApiKey()
            .then((key) => {
                if (mounted) {
                    setHasApiKey(!!key);
                }
            })
            .catch(() => {
                if (mounted) {
                    setHasApiKey(false);
                }
            });

        return () => {
            mounted = false;
        };
    }, []);

    // Get entries for the selected session
    const sessionEntries = useMemo(() => {
        if (!session) return entries;
        return getSessionEntries(session.id, entries);
    }, [session, entries]);

    // Build the data payload that will be sent
    const dataPayload = useMemo(() => {
        if (!session) return null;

        const baseData = {
            task: session.taskDescription,
            duration: `${Math.floor((Date.now() - session.startedAt) / 60000)} minutes`,
            interval: `${session.intervalMinutes} min`,
            checkInCount: sessionEntries.length,
            checkIns: sessionEntries.map(e => ({
                time: new Date(e.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                tiredness: e.tiredness,
                tension: e.tension,
            })),
        };

        if (includeReflections) {
            return {
                ...baseData,
                reflections: sessionEntries
                    .filter(e => e.reflection?.trim())
                    .map(e => e.reflection),
            };
        }

        return baseData;
    }, [session, sessionEntries, includeReflections]);

    // Handle asking for insights
    const handleAskInsights = async () => {
        if (!session || !dataPayload) return;

        setIsLoading(true);
        setError(null);

        try {
            const apiKey = await getApiKey();
            if (!apiKey) {
                setError('No API key configured. Add one in settings.');
                setIsLoading(false);
                return;
            }

            const result = await generateSessionInsights({
                session,
                entries: sessionEntries,
                includeReflections,
            }, apiKey);

            setInsight({
                message: result.message,
                timestamp: Date.now(),
                success: result.success,
            });

            if (!result.success && result.error) {
                setError(result.error);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to get insights');
        } finally {
            setIsLoading(false);
        }
    };

    // No session selected
    if (!session) {
        return (
            <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="glass-panel p-4 mt-3"
            >
                <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-gray-200 flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-purple-400" />
                        AI Insights
                    </h3>
                    <button onClick={onClose} className="p-1 hover:bg-white/10 rounded" aria-label="Close panel">
                        <X className="w-3.5 h-3.5 text-gray-400" />
                    </button>
                </div>
                <p className="text-xs text-gray-500 text-center py-4">
                    Select a specific session from Analytics to get AI insights.
                </p>
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="glass-panel p-4 mt-3"
        >
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-gray-200 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    AI Insights
                </h3>
                <button onClick={onClose} className="p-1 hover:bg-white/10 rounded" aria-label="Close panel">
                    <X className="w-3.5 h-3.5 text-gray-400" />
                </button>
            </div>

            {/* Data Preview Section */}
            <div className="p-3 rounded-lg bg-white/5 border border-white/10 mb-3">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] text-gray-400 uppercase tracking-wide">
                        What will be sent
                    </span>
                    <button
                        onClick={() => setShowDataPreview(!showDataPreview)}
                        className="text-[10px] text-purple-400 hover:text-purple-300 flex items-center gap-1"
                    >
                        {showDataPreview ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        {showDataPreview ? 'Hide' : 'Preview'}
                    </button>
                </div>

                {/* Summary */}
                <div className="space-y-1 text-xs text-gray-300">
                    <div className="flex items-center gap-2">
                        <span className="text-green-400">✓</span>
                        Task: "{session.taskDescription.slice(0, 30)}..."
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-green-400">✓</span>
                        {sessionEntries.length} check-ins (tiredness/tension data)
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer group">
                        <input
                            type="checkbox"
                            checked={includeReflections}
                            onChange={(e) => setIncludeReflections(e.target.checked)}
                            className="w-3.5 h-3.5 rounded border-gray-600 bg-transparent 
                                     text-purple-500 focus:ring-purple-500 focus:ring-offset-0"
                        />
                        <span className={includeReflections ? 'text-purple-300' : 'text-gray-500'}>
                            Include reflection text
                        </span>
                        {includeReflections && (
                            <span className="text-[9px] text-amber-400/70">(personal thoughts)</span>
                        )}
                    </label>
                </div>

                {/* Raw JSON Preview */}
                <AnimatePresence>
                    {showDataPreview && dataPayload && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="mt-3 overflow-hidden"
                        >
                            <pre className="p-2 rounded bg-black/40 text-[9px] text-gray-400 
                                          font-mono overflow-auto max-h-40">
                                {JSON.stringify(dataPayload, null, 2)}
                            </pre>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Ask Button */}
            <button
                onClick={handleAskInsights}
                disabled={isLoading || hasApiKey === false || sessionEntries.length === 0}
                className="w-full py-2.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 
                         text-purple-300 text-sm font-medium transition-colors
                         disabled:opacity-50 disabled:cursor-not-allowed
                         flex items-center justify-center gap-2"
            >
                {isLoading ? (
                    <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Thinking...
                    </>
                ) : (
                    <>
                        <Sparkles className="w-4 h-4" />
                        Ask for Insights
                    </>
                )}
            </button>

            {hasApiKey === false && (
                <p className="text-[10px] text-amber-400/70 text-center mt-2">
                    No API key configured
                </p>
            )}

            {sessionEntries.length === 0 && (
                <p className="text-[10px] text-gray-500 text-center mt-2">
                    No check-ins recorded for this session
                </p>
            )}

            {/* Error Display */}
            {error && (
                <div className="mt-3 p-2 rounded-lg bg-red-500/10 border border-red-500/20 
                              flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-red-300">{error}</p>
                </div>
            )}

            {/* Insight Response */}
            <AnimatePresence>
                {insight && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="mt-3 p-3 rounded-lg bg-gradient-to-br from-purple-500/10 to-pink-500/10 
                                 border border-purple-500/20"
                    >
                        <p className="text-sm text-gray-200 leading-relaxed">
                            💬 {insight.message}
                        </p>
                        <p className="text-[9px] text-gray-500 mt-2 text-right">
                            {new Date(insight.timestamp).toLocaleTimeString()}
                        </p>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}

export default AIInsightsPanel;
