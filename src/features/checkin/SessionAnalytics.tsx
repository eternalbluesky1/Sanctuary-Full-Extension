/**
 * SessionAnalytics Component
 * Interactive visualization of check-in session data
 * REFACTORED: Energy/Mood -> Tiredness/Tension
 */

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    ReferenceLine,
    ResponsiveContainer,
} from 'recharts';
import { Calendar, ChevronDown, Settings2 } from 'lucide-react';
import { useCheckInStore, getSessionEntries, type CheckInSession, type CheckInEntry } from './useCheckInStore';
import { useLanguage } from '../../i18n';

// ============================================
// Types
// ============================================

type TimePreset = 'today' | 'week' | 'all';

interface ChartDataPoint {
    time: string;
    timestamp: number;
    tiredness: number;
    tension: number;
    reflection: string;
}

// ============================================
// Custom Tooltip
// ============================================

interface CustomTooltipProps {
    active?: boolean;
    payload?: Array<{ payload: ChartDataPoint }>;
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
    const { t } = useLanguage();
    if (!active || !payload || !payload.length) return null;

    const data = payload[0].payload;
    return (
        <div className="glass-panel p-3 min-w-[160px]">
            <p className="text-xs text-gray-400 font-mono mb-2">{data.time}</p>
            <div className="space-y-1">
                <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-300">{t.tirednessLabel}</span>
                    {/* Tiredness: Dusty Coral */}
                    <span className="text-sm font-semibold" style={{ color: '#C97B60' }}>
                        {data.tiredness.toFixed(1)}
                    </span>
                </div>
                <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-300">{t.tensionLabel}</span>
                    {/* Tension: Soft Teal */}
                    <span className="text-sm font-semibold" style={{ color: '#5EEAD4' }}>
                        {data.tension.toFixed(1)}
                    </span>
                </div>
            </div>
            {data.reflection && (
                <p className="text-[10px] text-gray-500 mt-2 line-clamp-2 italic">
                    "{data.reflection}"
                </p>
            )}
        </div>
    );
}

// ============================================
// Main Component
// ============================================

export function SessionAnalytics() {
    const { t } = useLanguage();
    const sessions = useCheckInStore((s) => s.sessions);
    const entries = useCheckInStore((s) => s.entries);

    const [selectedSessionId, setSelectedSessionId] = useState<string | 'all'>('all');
    const [timePreset, setTimePreset] = useState<TimePreset>('all');
    const [showSettings, setShowSettings] = useState(false);
    const [panelOpacity, setPanelOpacity] = useState(85); // User-configurable opacity (0-100)
    const [dropdownOpen, setDropdownOpen] = useState(false);

    // Get completed sessions for dropdown
    const completedSessions = useMemo(() => {
        return sessions.filter(s => s.status === 'ended' || s.status === 'active');
    }, [sessions]);

    // Filter entries based on selection
    const filteredEntries = useMemo(() => {
        let result: CheckInEntry[] = [];

        if (selectedSessionId === 'all') {
            result = [...entries];
        } else {
            result = getSessionEntries(selectedSessionId, entries);
        }

        // Apply time preset filter
        // eslint-disable-next-line react-hooks/purity
        const now = Date.now();
        const dayMs = 24 * 60 * 60 * 1000;

        switch (timePreset) {
            case 'today': {
                const todayStart = new Date().setHours(0, 0, 0, 0);
                result = result.filter(e => e.timestamp >= todayStart);
                break;
            }
            case 'week':
                result = result.filter(e => e.timestamp >= now - 7 * dayMs);
                break;
            case 'all':
            default:
                break;
        }

        return result.sort((a, b) => a.timestamp - b.timestamp);
    }, [entries, selectedSessionId, timePreset]);

    // Transform to chart data (Refactored to tiredness/tension)
    const chartData: ChartDataPoint[] = useMemo(() => {
        return filteredEntries.map(entry => ({
            time: new Date(entry.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
            }),
            timestamp: entry.timestamp,
            tiredness: entry.tiredness,
            tension: entry.tension,
            reflection: entry.reflection,
        }));
    }, [filteredEntries]);

    // Calculate averages
    const averages = useMemo(() => {
        if (filteredEntries.length === 0) return { tiredness: 5, tension: 5 };
        const avgTiredness = filteredEntries.reduce((sum, e) => sum + e.tiredness, 0) / filteredEntries.length;
        const avgTension = filteredEntries.reduce((sum, e) => sum + e.tension, 0) / filteredEntries.length;
        return { tiredness: avgTiredness, tension: avgTension };
    }, [filteredEntries]);

    // Get selected session info
    const selectedSession = useMemo(() => {
        if (selectedSessionId === 'all') return null;
        return sessions.find(s => s.id === selectedSessionId);
    }, [sessions, selectedSessionId]);

    // Format session label
    const formatSessionLabel = (session: CheckInSession) => {
        const date = new Date(session.startedAt).toLocaleDateString([], {
            month: 'short',
            day: 'numeric',
        });
        const task = session.taskDescription.slice(0, 25) + (session.taskDescription.length > 25 ? '...' : '');
        return `${task} - ${date}`;
    };

    // Dynamic opacity style
    const panelStyle = {
        '--panel-opacity': panelOpacity / 100,
        background: `rgba(30, 41, 59, ${panelOpacity / 100})`, // Sanctuary darkened slate
    } as React.CSSProperties;

    if (completedSessions.length === 0 && entries.length === 0) {
        return (
            <div className="glass-panel p-4 text-center">
                <p className="text-sm text-gray-400">No session data yet.</p>
                <p className="text-xs text-gray-500 mt-1">Complete a session to see analytics.</p>
            </div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="glass-panel p-4 mt-3"
            style={panelStyle}
        >
            {/* Header Row */}
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-gray-200">Session Analytics</h3>
                <button
                    onClick={() => setShowSettings(!showSettings)}
                    className="p-1.5 rounded-md hover:bg-white/5 transition-colors"
                    title="Appearance settings"
                >
                    <Settings2 className="w-3.5 h-3.5 text-gray-400" />
                </button>
            </div>

            {/* Settings Panel */}
            <AnimatePresence>
                {showSettings && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="mb-4 overflow-hidden"
                    >
                        <div className="p-3 rounded-lg bg-white/5 border border-white/5">
                            <label className="flex items-center justify-between">
                                <span className="text-xs text-gray-400">Panel Opacity</span>
                                <span className="text-xs text-gray-500 font-mono">{panelOpacity}%</span>
                            </label>
                            <input
                                title="Panel Opacity"
                                type="range"
                                min="50"
                                max="100"
                                value={panelOpacity}
                                onChange={(e) => setPanelOpacity(Number(e.target.value))}
                                className="w-full mt-2 accent-accent-warm"
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Session Selector */}
            <div className="relative mb-3">
                <button
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="w-full flex items-center justify-between p-2.5 rounded-lg 
                             bg-white/5 hover:bg-white/8 border border-white/5 transition-colors"
                >
                    <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                        <span className="text-xs text-gray-300">
                            {selectedSessionId === 'all'
                                ? 'All Sessions'
                                : selectedSession
                                    ? formatSessionLabel(selectedSession)
                                    : 'Select session'}
                        </span>
                    </div>
                    <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                    {dropdownOpen && (
                        <motion.div
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            className="absolute z-10 w-full mt-1 rounded-lg bg-sanctuary-light border border-white/10 shadow-lg overflow-hidden"
                        >
                            <button
                                onClick={() => { setSelectedSessionId('all'); setDropdownOpen(false); }}
                                className={`w-full px-3 py-2 text-left text-xs transition-colors
                                          ${selectedSessionId === 'all' ? 'bg-accent-warm/20 text-accent-warm' : 'text-gray-300 hover:bg-white/5'}`}
                            >
                                All Sessions
                            </button>
                            {completedSessions.slice().reverse().map(session => (
                                <button
                                    key={session.id}
                                    onClick={() => { setSelectedSessionId(session.id); setDropdownOpen(false); }}
                                    className={`w-full px-3 py-2 text-left text-xs transition-colors
                                              ${selectedSessionId === session.id ? 'bg-accent-warm/20 text-accent-warm' : 'text-gray-300 hover:bg-white/5'}`}
                                >
                                    {formatSessionLabel(session)}
                                </button>
                            ))}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Time Presets */}
            <div className="flex gap-2 mb-4">
                {(['today', 'week', 'all'] as TimePreset[]).map((preset) => (
                    <button
                        key={preset}
                        onClick={() => setTimePreset(preset)}
                        className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors
                                  ${timePreset === preset
                                ? 'bg-accent-warm/20 text-accent-warm'
                                : 'bg-white/5 text-gray-400 hover:bg-white/10'}`}
                    >
                        {preset === 'today' ? 'Today' : preset === 'week' ? 'This Week' : 'All Time'}
                    </button>
                ))}
            </div>

            {/* Chart */}
            {chartData.length > 0 ? (
                <div className="chart-container p-3">
                    <ResponsiveContainer width="100%" height={200}>
                        <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <XAxis
                                dataKey="time"
                                tick={{ fill: '#6b7280', fontSize: 10 }}
                                axisLine={{ stroke: '#374151' }}
                                tickLine={false}
                            />
                            <YAxis
                                domain={[1, 10]}
                                tick={{ fill: '#6b7280', fontSize: 10 }}
                                axisLine={{ stroke: '#374151' }}
                                tickLine={false}
                            />
                            <Tooltip content={<CustomTooltip />} />

                            {/* Average reference lines */}
                            <ReferenceLine
                                y={averages.tiredness}
                                stroke="#C97B60"
                                strokeDasharray="4 4"
                                strokeOpacity={0.5}
                            />
                            <ReferenceLine
                                y={averages.tension}
                                stroke="#5EEAD4"
                                strokeDasharray="4 4"
                                strokeOpacity={0.5}
                            />

                            {/* Data lines */}
                            {/* Tiredness: Dusty Coral */}
                            <Line
                                type="monotone"
                                dataKey="tiredness"
                                stroke="#C97B60"
                                strokeWidth={2}
                                dot={{ fill: '#C97B60', strokeWidth: 0, r: 3 }}
                                activeDot={{ r: 5, stroke: '#C97B60', strokeWidth: 2, fill: '#080808' }}
                            />
                            {/* Tension: Soft Teal */}
                            <Line
                                type="monotone"
                                dataKey="tension"
                                stroke="#5EEAD4"
                                strokeWidth={2}
                                dot={{ fill: '#5EEAD4', strokeWidth: 0, r: 3 }}
                                activeDot={{ r: 5, stroke: '#5EEAD4', strokeWidth: 2, fill: '#080808' }}
                            />
                        </LineChart>
                    </ResponsiveContainer>

                    {/* Legend */}
                    <div className="flex justify-center gap-6 mt-3">
                        <div className="flex items-center gap-1.5">
                            <div className="w-3 h-0.5 rounded-full" style={{ background: '#C97B60' }} />
                            <span className="text-[10px] text-gray-400">{t.avgEnergy} ({averages.tiredness.toFixed(1)})</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <div className="w-3 h-0.5 rounded-full" style={{ background: '#5EEAD4' }} />
                            <span className="text-[10px] text-gray-400">{t.avgMood} ({averages.tension.toFixed(1)})</span>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="chart-container p-6 text-center">
                    <p className="text-xs text-gray-500">No check-ins for this period.</p>
                </div>
            )}

            {/* Entry count */}
            <p className="text-[10px] text-gray-500 text-center mt-3 font-mono">
                {filteredEntries.length} {t.entries} displayed
            </p>
        </motion.div>
    );
}

export default SessionAnalytics;
