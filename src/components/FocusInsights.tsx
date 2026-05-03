/**
 * FocusInsights Component
 * Real-time focus metrics from ML feature extraction
 * Shows entropy, focus state, switch rate, and predictions
 */

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
    Brain,
    Activity,
    Gauge,
    Sparkles,
    ChevronDown,
    ChevronUp,
    AlertCircle
} from 'lucide-react';

// ============================================
// Types
// ============================================

interface FocusMetrics {
    entropy: number;           // 0-1 (0=focused, 1=scattered)
    focusState: 'deep' | 'multitasking' | 'exploratory' | 'scattered' | null;
    switchRate: number;        // switches per minute
    tabCount: number;
    confidence: number;        // 0-1 data confidence
    confidenceReason: string;
}

interface Prediction {
    tirednessValue: number;
    tirednessLabel: string;
    tensionValue: number;
    tensionLabel: string;
    confidence: 'high' | 'medium' | 'low';
}

// ============================================
// Focus State Styling
// ============================================

const focusStateConfig: Record<string, { label: string; color: string; bg: string; emoji: string }> = {
    deep: { label: 'Deep Focus', color: 'text-green-400', bg: 'bg-green-500/20', emoji: '🎯' },
    multitasking: { label: 'Multitasking', color: 'text-blue-400', bg: 'bg-blue-500/20', emoji: '⚡' },
    exploratory: { label: 'Exploring', color: 'text-amber-400', bg: 'bg-amber-500/20', emoji: '🔍' },
    scattered: { label: 'Scattered', color: 'text-red-400', bg: 'bg-red-500/20', emoji: '💫' },
};

// ============================================
// Component
// ============================================

export function FocusInsights() {
    const [isExpanded, setIsExpanded] = useState(true);
    const [metrics, setMetrics] = useState<FocusMetrics | null>(null);
    const [prediction] = useState<Prediction | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [modelTrained, setModelTrained] = useState(false);

    // Fetch metrics from background
    const fetchMetrics = useCallback(async () => {
        try {
            if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
                const response = await chrome.runtime.sendMessage({ type: 'GET_METRICS' });
                if (response) {
                    setMetrics({
                        entropy: response.entropy ?? 0,
                        focusState: response.focusState || null,
                        switchRate: response.tabSwitchRate ?? 0,
                        tabCount: response.tabCount ?? 0,
                        confidence: response.confidence ?? 0.5,
                        confidenceReason: response.confidenceReason || 'Collecting data...',
                    });
                }
            }
        } catch {
            // Ignore errors
        }
        setIsLoading(false);
    }, []);

    // Check if model is trained
    const checkModelStatus = useCallback(async () => {
        try {
            if (typeof chrome !== 'undefined' && chrome.storage?.local) {
                const result = await chrome.storage.local.get(['sanctuary-tiredness-model', 'sanctuary-tension-model']);
                setModelTrained(!!result['sanctuary-tiredness-model'] && !!result['sanctuary-tension-model']);
            }
        } catch {
            // Ignore
        }
    }, []);

    // Initial fetch and refresh interval
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchMetrics();
        checkModelStatus();
        const interval = setInterval(fetchMetrics, 5000); // Refresh every 5s
        return () => clearInterval(interval);
    }, [fetchMetrics, checkModelStatus]);

    // Get entropy color based on value
    const getEntropyColor = (value: number) => {
        if (value <= 0.3) return 'bg-green-500';
        if (value <= 0.6) return 'bg-amber-500';
        return 'bg-red-500';
    };

    // Get confidence color
    const getConfidenceColor = (value: number) => {
        if (value >= 0.7) return 'text-green-400';
        if (value >= 0.4) return 'text-amber-400';
        return 'text-red-400';
    };

    const focusConfig = metrics?.focusState ? focusStateConfig[metrics.focusState] : null;

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card overflow-hidden"
        >
            {/* Header */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full px-4 py-3 flex items-center justify-between hover:bg-white/5 transition-colors"
            >
                <div className="flex items-center gap-2">
                    <Brain className="w-4 h-4 text-purple-400" />
                    <span className="text-sm font-semibold text-gray-200">Focus Insights</span>
                    {metrics?.focusState && focusConfig && (
                        <span className={`text-xs px-2 py-0.5 rounded-full ${focusConfig.bg} ${focusConfig.color}`}>
                            {focusConfig.emoji} {focusConfig.label}
                        </span>
                    )}
                </div>
                {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-gray-500" />
                ) : (
                    <ChevronDown className="w-4 h-4 text-gray-500" />
                )}
            </button>

            {/* Content */}
            {isExpanded && (
                <div className="px-4 pb-4 space-y-3">
                    {isLoading ? (
                        <div className="text-xs text-gray-500 text-center py-2">Loading metrics...</div>
                    ) : metrics ? (
                        <>
                            {/* Metrics Grid */}
                            <div className="grid grid-cols-2 gap-2">
                                {/* Entropy */}
                                <div className="p-2 rounded-lg bg-sanctuary-light/30">
                                    <div className="flex items-center gap-1 mb-1">
                                        <Activity className="w-3 h-3 text-purple-400" />
                                        <span className="text-[10px] text-gray-500">Entropy</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="flex-1 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full ${getEntropyColor(metrics.entropy)} transition-all`}
                                                style={{ width: `${metrics.entropy * 100}%` }}
                                            />
                                        </div>
                                        <span className="text-xs font-mono text-gray-300">
                                            {metrics.entropy.toFixed(2)}
                                        </span>
                                    </div>
                                </div>

                                {/* Switch Rate */}
                                <div className="p-2 rounded-lg bg-sanctuary-light/30">
                                    <div className="flex items-center gap-1 mb-1">
                                        <Gauge className="w-3 h-3 text-blue-400" />
                                        <span className="text-[10px] text-gray-500">Switch Rate</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-bold text-blue-400">
                                            {metrics.switchRate.toFixed(1)}
                                        </span>
                                        <span className="text-[9px] text-gray-500">/min</span>
                                    </div>
                                </div>

                                {/* Tab Count */}
                                <div className="p-2 rounded-lg bg-sanctuary-light/30">
                                    <div className="flex items-center gap-1 mb-1">
                                        <span className="text-[10px]">📑</span>
                                        <span className="text-[10px] text-gray-500">Tabs Open</span>
                                    </div>
                                    <span className="text-sm font-bold text-cyan-400">{metrics.tabCount}</span>
                                </div>

                                {/* Data Confidence */}
                                <div className="p-2 rounded-lg bg-sanctuary-light/30">
                                    <div className="flex items-center gap-1 mb-1">
                                        <AlertCircle className="w-3 h-3 text-amber-400" />
                                        <span className="text-[10px] text-gray-500">Confidence</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className={`text-sm font-bold ${getConfidenceColor(metrics.confidence)}`}>
                                            {Math.round(metrics.confidence * 100)}%
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* ML Prediction Section */}
                            <div className="p-3 rounded-lg bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-500/20">
                                <div className="flex items-center gap-2 mb-2">
                                    <Sparkles className="w-3 h-3 text-purple-400" />
                                    <span className="text-[10px] font-semibold text-purple-300">ML Prediction</span>
                                </div>

                                {modelTrained && prediction ? (
                                    <div className="space-y-1">
                                        <p className="text-xs text-gray-300">
                                            Predicted tiredness: <span className="font-bold text-amber-400">{prediction.tirednessLabel}</span>
                                        </p>
                                        <p className="text-[9px] text-gray-500">
                                            Confidence: {prediction.confidence}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="text-xs text-gray-500">
                                        {modelTrained
                                            ? 'Waiting for next prediction cycle...'
                                            : '🔬 Training requires 10+ check-ins'
                                        }
                                    </div>
                                )}
                            </div>

                            {/* Interpretation */}
                            <div className="text-[9px] text-gray-500 text-center">
                                {metrics.entropy <= 0.3 && 'Deep focus detected - minimal context switching'}
                                {metrics.entropy > 0.3 && metrics.entropy <= 0.6 && 'Moderate activity - normal multitasking'}
                                {metrics.entropy > 0.6 && 'High fragmentation - many tab switches detected'}
                            </div>
                        </>
                    ) : (
                        <div className="text-xs text-gray-500 text-center py-2">
                            No metrics available
                        </div>
                    )}
                </div>
            )}
        </motion.div>
    );
}

export default FocusInsights;
