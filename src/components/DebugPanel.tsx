/**
 * DebugPanel Component
 * Development tools for seamless debugging within the extension
 * Toggle with triple-click on header or Shift+D
 */

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bug, Trash2, RefreshCw, ChevronDown, ChevronUp, Zap, Database } from 'lucide-react';
import { useCheckInStore } from '../features/checkin/useCheckInStore';
import { TestDataGenerator } from './TestDataGenerator';

interface MetricsSnapshot {
    tabCount?: number;
    tabSwitchCount?: number;
    tabSwitchRate?: number;
    entropy?: number | null;
    focusState?: string | null;
    workRestState?: string;
    totalWorkMinutes?: number;
    totalRestMinutes?: number;
    needsRestNudge?: boolean;
}

interface StorageData {
    [key: string]: unknown;
}

export function DebugPanel() {
    const [isOpen, setIsOpen] = useState(false);
    const [metrics, setMetrics] = useState<MetricsSnapshot>({});
    const [storage, setStorage] = useState<StorageData>({});
    const [isLoading, setIsLoading] = useState(false);
    const injectTestData = useCheckInStore((s) => s.injectTestData);

    // Fetch metrics from background
    const fetchMetrics = useCallback(async () => {
        if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) return;
        try {
            chrome.runtime.sendMessage({ type: 'GET_METRICS' }, (response) => {
                if (response) setMetrics(response);
            });
        } catch {
            // Ignore
        }
    }, []);

    // Fetch storage
    const fetchStorage = useCallback(async () => {
        if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
        try {
            const result = await chrome.storage.local.get(null);
            setStorage(result);
        } catch {
            // Ignore
        }
    }, []);

    // Refresh all
    const refresh = useCallback(async () => {
        setIsLoading(true);
        await Promise.all([fetchMetrics(), fetchStorage()]);
        setIsLoading(false);
    }, [fetchMetrics, fetchStorage]);

    // Load on open
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (isOpen) refresh();
    }, [isOpen, refresh]);

    // Keyboard shortcut (Shift+D)
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (e.shiftKey && e.key === 'D') {
                e.preventDefault();
                setIsOpen((prev) => !prev);
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, []);

    // Quick actions
    const triggerNudge = () => {
        chrome.runtime?.sendMessage?.({ type: 'TRIGGER_NUDGE_TEST' });
        refresh();
    };

    const resetMetrics = () => {
        chrome.runtime?.sendMessage?.({ type: 'RESET_CHECKIN_METRICS' });
        refresh();
    };

    const clearStorage = async () => {
        if (!confirm('Clear ALL storage? This will reset everything.')) return;
        await chrome.storage.local.clear();
        refresh();
    };

    return (
        <>
            {/* Toggle Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="fixed bottom-2 right-2 p-1.5 rounded-full bg-purple-500/20 border border-purple-500/30 
                         text-purple-400 hover:bg-purple-500/30 transition-all z-50"
                title="Debug Panel (Shift+D)"
            >
                <Bug className="w-3 h-3" />
            </button>

            {/* Panel */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                        className="fixed bottom-10 right-2 left-2 max-h-[60vh] overflow-y-auto
                                 bg-[#1a1a1a] border border-purple-500/30 rounded-lg shadow-xl z-50"
                    >
                        {/* Header */}
                        <div className="sticky top-0 bg-[#1a1a1a] border-b border-purple-500/20 p-2 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Bug className="w-3 h-3 text-purple-400" />
                                <span className="text-xs font-bold text-purple-400">Debug Panel</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={refresh}
                                    disabled={isLoading}
                                    className="p-1 rounded hover:bg-white/10 transition-colors"
                                    aria-label="Refresh metrics"
                                >
                                    <RefreshCw className={`w-3 h-3 text-gray-400 ${isLoading ? 'animate-spin' : ''}`} />
                                </button>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="p-1 rounded hover:bg-white/10 transition-colors"
                                    aria-label="Minimize debug panel"
                                >
                                    <ChevronDown className="w-3 h-3 text-gray-400" />
                                </button>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="p-2 space-y-3">
                            {/* Metrics */}
                            <Section title="📊 Metrics">
                                <div className="grid grid-cols-3 gap-1 text-[10px]">
                                    <MetricItem label="Tabs" value={metrics.tabCount ?? '--'} />
                                    <MetricItem label="Switches" value={metrics.tabSwitchCount ?? '--'} />
                                    <MetricItem label="Rate" value={`${metrics.tabSwitchRate ?? '--'}/min`} />
                                    <MetricItem label="Entropy" value={metrics.entropy ?? '--'} />
                                    <MetricItem label="Focus" value={metrics.focusState ?? '--'} />
                                    <MetricItem label="State" value={metrics.workRestState ?? '--'} />
                                    <MetricItem label="Work" value={`${metrics.totalWorkMinutes ?? 0}m`} />
                                    <MetricItem label="Rest" value={`${metrics.totalRestMinutes ?? 0}m`} />
                                    <MetricItem label="Nudge" value={metrics.needsRestNudge ? '⚠️' : '✓'} />
                                </div>
                            </Section>

                            {/* Quick Actions */}
                            <Section title="⚡ Quick Actions">
                                <div className="flex flex-wrap gap-1 mb-2">
                                    <ActionButton onClick={resetMetrics} icon={<RefreshCw className="w-2.5 h-2.5" />} label="Reset Metrics" />
                                    <ActionButton onClick={triggerNudge} icon={<Zap className="w-2.5 h-2.5" />} label="Test Nudge" />
                                    <ActionButton
                                        onClick={() => { injectTestData(); refresh(); }}
                                        icon={<Database className="w-2.5 h-2.5" />}
                                        label="Quick Inject (6 entries)"
                                    />
                                    <ActionButton onClick={clearStorage} icon={<Trash2 className="w-2.5 h-2.5" />} label="Clear Storage" danger />
                                </div>
                            </Section>

                            {/* Test Data Generator */}
                            <TestDataGenerator />

                            {/* Storage */}
                            <Section title="💾 Storage Keys" collapsible>
                                <div className="space-y-1 text-[9px] font-mono">
                                    {Object.keys(storage).map((key) => (
                                        <div key={key} className="flex items-center justify-between bg-black/30 p-1 rounded">
                                            <span className="text-gray-400 truncate max-w-[150px]">{key}</span>
                                            <span className="text-gray-500 text-[8px]">
                                                {JSON.stringify(storage[key]).slice(0, 50)}...
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </Section>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}

// Sub-components
function Section({ title, children, collapsible = false }: { title: string; children: React.ReactNode; collapsible?: boolean }) {
    const [isExpanded, setIsExpanded] = useState(!collapsible);

    return (
        <div className="bg-black/20 rounded-lg overflow-hidden">
            <button
                onClick={() => collapsible && setIsExpanded(!isExpanded)}
                className={`w-full px-2 py-1.5 flex items-center justify-between text-[10px] font-bold text-gray-300
                          ${collapsible ? 'hover:bg-white/5 cursor-pointer' : 'cursor-default'}`}
            >
                <span>{title}</span>
                {collapsible && (isExpanded ? <ChevronUp className="w-2.5 h-2.5" /> : <ChevronDown className="w-2.5 h-2.5" />)}
            </button>
            {isExpanded && <div className="px-2 pb-2">{children}</div>}
        </div>
    );
}

function MetricItem({ label, value }: { label: string; value: string | number }) {
    return (
        <div className="bg-black/30 p-1.5 rounded text-center">
            <p className="text-gray-500 text-[8px]">{label}</p>
            <p className="text-gray-200 font-mono">{value}</p>
        </div>
    );
}

function ActionButton({
    onClick,
    icon,
    label,
    danger = false,
}: {
    onClick: () => void;
    icon: React.ReactNode;
    label: string;
    danger?: boolean;
}) {
    return (
        <button
            onClick={onClick}
            className={`flex items-center gap-1 px-2 py-1 rounded text-[9px] font-mono transition-colors
                      ${danger
                    ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30'
                    : 'bg-white/5 text-gray-300 hover:bg-white/10 border border-white/10'
                }`}
        >
            {icon}
            {label}
        </button>
    );
}

export default DebugPanel;
