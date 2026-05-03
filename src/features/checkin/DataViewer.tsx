/**
 * DataViewer Component
 * Transparent data access: view raw data, export, and clear
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Database, Download, Trash2, ChevronDown, ChevronUp, Eye, BarChart3, Sparkles } from 'lucide-react';
import { useCheckInStore, getSessionEntries } from './useCheckInStore';
import { SessionAnalytics } from './SessionAnalytics';
import { AIInsightsPanel } from './AIInsightsPanel';
import { useLanguage } from '../../i18n';
import { useEnergyStore } from '../monitor';

// Helper function (moved outside component for purity)
function formatDuration(startMs: number, endMs: number): string {
    const duration = endMs - startMs;
    const mins = Math.floor(duration / 60000);
    const hours = Math.floor(mins / 60);
    if (hours > 0) {
        return `${hours}h ${mins % 60}m`;
    }
    return `${mins}m`;
}

export function DataViewer() {
    const { t } = useLanguage();
    const [isExpanded, setIsExpanded] = useState(false);
    const [showRawJson, setShowRawJson] = useState(false);
    const [showAnalytics, setShowAnalytics] = useState(false);
    const [showAIInsights, setShowAIInsights] = useState(false);
    const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
    const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);

    const sessions = useCheckInStore((s) => s.sessions);
    const entries = useCheckInStore((s) => s.entries);
    const exportData = useCheckInStore((s) => s.exportData);
    const clearAllData = useCheckInStore((s) => s.clearAllData);
    const resetAll = useEnergyStore((s) => s.resetAll);

    const handleExport = () => {
        const data = exportData();
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sanctuary-checkins-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleClear = () => {
        if (confirm(t.clearDataConfirm)) {
            clearAllData();
        }
    };

    const formatDate = (timestamp: number) => {
        return new Date(timestamp).toLocaleString(undefined, {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
        });
    };

    return (
        <div className="mt-1">
            {/* Header - Always visible */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full flex items-center justify-between p-1.5 rounded-lg 
                         bg-sanctuary-light/30 hover:bg-sanctuary-light/50 transition-all"
            >
                <div className="flex items-center gap-1">
                    <Database className="w-2.5 h-2.5 text-gray-400" />
                    <span className="text-[9px] text-gray-300">View Your Data</span>
                    <span className="text-[8px] text-gray-500 font-mono">
                        ({sessions.length} {t.sessions}, {entries.length} {t.entries})
                    </span>
                </div>
                {isExpanded ? (
                    <ChevronUp className="w-2.5 h-2.5 text-gray-400" />
                ) : (
                    <ChevronDown className="w-2.5 h-2.5 text-gray-400" />
                )}
            </button>

            {/* Expanded Content */}
            <AnimatePresence>
                {isExpanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="p-2 border border-white/5 border-t-0 rounded-b-lg bg-sanctuary-light/20">
                            {/* Action Buttons - Icon only with tooltips */}
                            <div className="flex gap-1 mb-2">
                                <button
                                    onClick={() => setShowAnalytics(!showAnalytics)}
                                    title="Analytics"
                                    className={`py-1.5 px-2 rounded flex items-center justify-center
                                             ${showAnalytics
                                            ? 'bg-accent-warm/30 text-accent-warm'
                                            : 'bg-accent-warm/15 hover:bg-accent-warm/25 text-amber-400'}`}
                                >
                                    <BarChart3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                    onClick={handleExport}
                                    title="Export"
                                    className="py-1.5 px-2 rounded bg-blue-500/20 hover:bg-blue-500/30
                                             text-blue-400 flex items-center justify-center"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                </button>
                                <button
                                    onClick={() => setShowAIInsights(!showAIInsights)}
                                    title="AI Insights"
                                    className={`py-1.5 px-2 rounded flex items-center justify-center
                                             ${showAIInsights
                                            ? 'bg-purple-500/30 text-purple-300'
                                            : 'bg-purple-500/20 hover:bg-purple-500/30 text-purple-400'}`}
                                >
                                    <Sparkles className="w-3.5 h-3.5" />
                                </button>
                                <button
                                    onClick={() => setShowRawJson(!showRawJson)}
                                    title="View Raw Data"
                                    className={`py-1.5 px-2 rounded flex items-center justify-center
                                             ${showRawJson
                                            ? 'bg-gray-500/30 text-gray-300'
                                            : 'bg-gray-500/20 hover:bg-gray-500/30 text-gray-400'}`}
                                >
                                    <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                    onClick={handleClear}
                                    disabled={sessions.length === 0 && entries.length === 0}
                                    title="Clear All Data"
                                    className="py-1.5 px-2 rounded bg-red-500/20 hover:bg-red-500/30
                                             text-red-400 flex items-center justify-center
                                             disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </div>

                            {/* Reset Everything - inside dropdown */}
                            <div className="mt-2 pt-2 border-t border-white/5">
                                <button
                                    onClick={() => {
                                        if (confirm('Reset all data and settings? This cannot be undone.')) {
                                            clearAllData();
                                            resetAll();
                                        }
                                    }}
                                    className="w-full py-1.5 text-[10px] text-red-400 hover:text-red-300 transition-colors"
                                >
                                    Reset Everything
                                </button>
                            </div>

                            {/* Session Selector for AI */}
                            {sessions.length > 0 && (
                                <div className="mb-2 flex items-center gap-2">
                                    <span className="text-[9px] text-gray-400">Session for AI:</span>
                                    <select
                                        title="Select Session for AI Analysis"
                                        value={selectedSessionId || ''}
                                        onChange={(e) => setSelectedSessionId(e.target.value || null)}
                                        className="flex-1 py-1 px-2 rounded bg-sanctuary-light/50 border border-white/10
                                                 text-gray-200 text-[9px] font-mono
                                                 focus:outline-none focus:border-accent-warm/50"
                                        style={{ colorScheme: 'dark' }}
                                    >
                                        <option value="" className="bg-gray-900 text-gray-400">Most recent</option>
                                        {sessions.slice().reverse().map((session, idx) => (
                                            <option key={session.id} value={session.id} className="bg-gray-900 text-gray-200">
                                                {idx + 1}. {session.taskDescription.slice(0, 30)}...
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {/* Analytics Panel */}
                            <AnimatePresence>
                                {showAnalytics && <SessionAnalytics />}
                            </AnimatePresence>

                            {/* AI Insights Panel */}
                            <AnimatePresence>
                                {showAIInsights && (
                                    <AIInsightsPanel
                                        session={selectedSessionId ? sessions.find(s => s.id === selectedSessionId) || null : sessions[sessions.length - 1] || null}
                                        entries={entries}
                                        onClose={() => setShowAIInsights(false)}
                                    />
                                )}
                            </AnimatePresence>

                            {/* Raw JSON View */}
                            {showRawJson && (
                                <div className="mb-4 p-2 rounded-lg bg-black/30 overflow-auto max-h-60">
                                    <pre className="text-[10px] text-gray-400 font-mono whitespace-pre-wrap">
                                        {exportData()}
                                    </pre>
                                </div>
                            )}

                            {/* Sessions List */}
                            {sessions.length === 0 ? (
                                <p className="text-xs text-gray-500 text-center py-4">
                                    No sessions yet. Start one above!
                                </p>
                            ) : (
                                <div className="space-y-2 max-h-80 overflow-y-auto">
                                    {sessions.slice().reverse().map((session) => {
                                        const sessionEntries = getSessionEntries(session.id, entries);
                                        const isExpanded = expandedSessionId === session.id;
                                        return (
                                            <div
                                                key={session.id}
                                                className={`p-2 rounded-lg bg-sanctuary-light/30 text-xs transition-all
                                                          ${selectedSessionId === session.id ? 'ring-1 ring-purple-500/50' : ''}`}
                                            >
                                                <div
                                                    className="cursor-pointer"
                                                    onClick={() => setExpandedSessionId(isExpanded ? null : session.id)}
                                                >
                                                    <div className="flex items-center justify-between mb-1">
                                                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${session.status === 'active' ? 'bg-green-500/20 text-green-400' :
                                                            session.status === 'paused' ? 'bg-yellow-500/20 text-yellow-400' :
                                                                'bg-gray-500/20 text-gray-400'
                                                            }`}>
                                                            {session.status}
                                                        </span>
                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                onClick={(e) => { e.stopPropagation(); setSelectedSessionId(session.id); }}
                                                                className="text-[9px] text-purple-400 hover:text-purple-300 px-1"
                                                                title="Select for AI analysis"
                                                            >
                                                                <Sparkles className="w-3 h-3" />
                                                            </button>

                                                            <span className="text-gray-500 font-mono">
                                                                {/* eslint-disable-next-line react-hooks/purity */}
                                                                {formatDuration(session.startedAt, session.endedAt ?? Date.now())}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <p className="text-gray-300 line-clamp-1 mb-1">
                                                        {session.taskDescription}
                                                    </p>
                                                    <div className="flex items-center justify-between text-[10px] text-gray-500">
                                                        <span>{formatDate(session.startedAt)}</span>
                                                        <span>{sessionEntries.length} check-ins {isExpanded ? '▲' : '▼'}</span>
                                                    </div>
                                                </div>

                                                {/* Expanded Session Entries */}
                                                <AnimatePresence>
                                                    {isExpanded && sessionEntries.length > 0 && (
                                                        <motion.div
                                                            initial={{ height: 0, opacity: 0 }}
                                                            animate={{ height: 'auto', opacity: 1 }}
                                                            exit={{ height: 0, opacity: 0 }}
                                                            className="mt-2 pt-2 border-t border-white/10 space-y-1.5"
                                                        >
                                                            {sessionEntries.map((entry) => (
                                                                <div key={entry.id} className="p-1.5 rounded bg-black/20 text-[9px]">
                                                                    <div className="flex items-center justify-between text-gray-400">
                                                                        <span>{new Date(entry.timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>
                                                                        <div className="flex gap-2">
                                                                            <span className="text-amber-400">😫 {entry.tiredness.toFixed(1)}</span>
                                                                            <span className="text-pink-400">😤 {entry.tension.toFixed(1)}</span>
                                                                        </div>
                                                                    </div>
                                                                    {entry.reflection && (
                                                                        <p className="text-gray-400 mt-1 italic">"{entry.reflection}"</p>
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

export default DataViewer;
