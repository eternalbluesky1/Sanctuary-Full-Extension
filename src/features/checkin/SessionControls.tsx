/**
 * SessionControls Component
 * Active session management: status display, end session, modify interval
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, Square, Settings, Clock, Moon, Activity } from 'lucide-react';
import { useCheckInStore, INTERVAL_OPTIONS, type IntervalOption, getSessionEntries, getRecentStats } from './useCheckInStore';
import { useLanguage } from '../../i18n';

export function SessionControls() {
    const currentSession = useCheckInStore((s) => s.currentSession);
    const entries = useCheckInStore((s) => s.entries);
    const pauseSession = useCheckInStore((s) => s.pauseSession);
    const resumeSession = useCheckInStore((s) => s.resumeSession);
    const endSession = useCheckInStore((s) => s.endSession);
    const modifyInterval = useCheckInStore((s) => s.modifyInterval);
    const recordCheckIn = useCheckInStore((s) => s.recordCheckIn);
    const setPendingCheckIn = useCheckInStore((s) => s.setPendingCheckIn);

    const [showModify, setShowModify] = useState(false);
    const [showCheckIn, setShowCheckIn] = useState(false);
    const [newInterval, setNewInterval] = useState<IntervalOption | null>(null);
    const [newTask, setNewTask] = useState('');
    const [checkInTiredness, setCheckInTiredness] = useState(5);
    const [checkInTension, setCheckInTension] = useState(5);
    const [timeUntilNext, setTimeUntilNext] = useState(() => {
        // Initialize based on current session state
        return currentSession?.status === 'active' ? 'Calculating...' : '';
    });
    const [isDue, setIsDue] = useState(false);
    const [liveTabCount, setLiveTabCount] = useState<number | null>(null);
    const { t } = useLanguage();

    // Fetch live tab count from background
    useEffect(() => {
        const fetchTabCount = async () => {
            try {
                if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
                    const metrics = await chrome.runtime.sendMessage({ type: 'GET_TAB_METRICS' });
                    if (metrics?.tabCount !== undefined) {
                        setLiveTabCount(metrics.tabCount);
                    }
                }
            } catch {
                // Ignore errors
            }
        };

        fetchTabCount();
        const interval = setInterval(fetchTabCount, 10000); // Refresh every 10s
        return () => clearInterval(interval);
    }, []);

    // Calculate time until next check-in (only runs when session is active)
    useEffect(() => {
        if (!currentSession || currentSession.status !== 'active') return;

        const updateTimer = () => {
            const elapsed = Date.now() - currentSession.lastCheckInAt;
            const intervalMs = currentSession.intervalMinutes * 60 * 1000;
            const remaining = Math.max(0, intervalMs - elapsed);

            const mins = Math.floor(remaining / 60000);
            const secs = Math.floor((remaining % 60000) / 1000);

            if (remaining <= 0) {
                setTimeUntilNext('Due now!');
                setIsDue(true);
            } else if (mins > 0) {
                setTimeUntilNext(`${mins}m ${secs}s`);
                setIsDue(false);
            } else {
                setTimeUntilNext(`${secs}s`);
                setIsDue(false);
            }
        };

        updateTimer();
        const interval = setInterval(updateTimer, 1000);
        return () => clearInterval(interval);
    }, [currentSession]);

    if (!currentSession) return null;

    const sessionEntries = getSessionEntries(currentSession.id, entries);
    const stats = getRecentStats(sessionEntries);
    const isActive = currentSession.status === 'active';

    const handleModifySubmit = () => {
        if (newInterval && newTask.trim()) {
            modifyInterval(newInterval, newTask);
            setShowModify(false);
            setNewInterval(null);
            setNewTask('');
        }
    };

    const handleEndSession = () => {
        if (confirm('End this session? Your check-in data will be saved.')) {
            endSession();
        }
    };

    const getIntervalLabel = (interval: IntervalOption) => {
        return INTERVAL_OPTIONS.find((o) => o.value === interval)?.label || `${interval}m`;
    };

    return (
        <div className="flex flex-col gap-4">
            {/* Session Status Card */}
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-4"
            >
                {/* Header */}
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-400 animate-pulse' : 'bg-yellow-400'}`} />
                        <span className="text-sm font-bold text-gray-200">
                            {isActive ? 'Session Active' : 'Session Paused'}
                        </span>
                    </div>
                    <span className="text-xs font-mono text-accent-warm bg-accent-warm/10 px-2 py-1 rounded">
                        Every {getIntervalLabel(currentSession.intervalMinutes)}
                    </span>
                </div>

                {/* Task Description */}
                <p className="text-xs text-gray-400 font-mono mb-3 line-clamp-2">
                    📋 {currentSession.taskDescription}
                </p>

                {/* Stats Row */}
                <div className="grid grid-cols-4 gap-2 mb-3">
                    <div
                        className={`text-center p-2 rounded-lg bg-sanctuary-light/30 ${isDue ? 'cursor-pointer ring-2 ring-accent-warm/50 animate-pulse' : ''}`}
                        onClick={() => isDue && setShowCheckIn(true)}
                        title={isDue ? 'Click to check in now!' : ''}
                    >
                        <div className="flex items-center justify-center gap-1 mb-1">
                            <Clock className={`w-3 h-3 ${isDue ? 'text-accent-warm' : 'text-blue-400'}`} />
                        </div>
                        <p className="text-[10px] text-gray-500">Next in</p>
                        <p className={`text-sm font-bold ${isDue ? 'text-accent-warm' : 'text-blue-400'}`}>{timeUntilNext || '--'}</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-sanctuary-light/30">
                        <div className="flex items-center justify-center gap-1 mb-1">
                            <Moon className="w-3 h-3 text-amber-400" />
                        </div>
                        <p className="text-[10px] text-gray-500">Tiredness</p>
                        <p className="text-sm font-bold text-amber-400">{stats.avgTiredness.toFixed(1)}</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-sanctuary-light/30">
                        <div className="flex items-center justify-center gap-1 mb-1">
                            <Activity className="w-3 h-3 text-pink-400" />
                        </div>
                        <p className="text-[10px] text-gray-500">Tension</p>
                        <p className="text-sm font-bold text-pink-400">{stats.avgTension.toFixed(1)}</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-sanctuary-light/30">
                        <p className="text-[10px] text-gray-500 mb-1">📑 Tabs</p>
                        <p className="text-sm font-bold text-cyan-400">
                            {liveTabCount !== null ? liveTabCount : '--'}
                        </p>
                    </div>
                </div>

                {/* Trend Indicator */}
                {sessionEntries.length >= 2 && (
                    <div className="text-center mb-3">
                        <span className={`text-xs font-mono px-2 py-1 rounded ${stats.trend === 'improving' ? 'bg-green-500/20 text-green-400' :
                            stats.trend === 'declining' ? 'bg-red-500/20 text-red-400' :
                                'bg-gray-500/20 text-gray-400'
                            }`}>
                            {stats.trend === 'improving' ? '📈 Getting fresher' :
                                stats.trend === 'declining' ? '📉 Getting tired' :
                                    '➡️ Stable'}
                        </span>
                    </div>
                )}

                {/* Check-in count */}
                <p className="text-[10px] text-gray-500 text-center">
                    {sessionEntries.length} check-in{sessionEntries.length !== 1 ? 's' : ''} this session
                </p>
            </motion.div>

            {/* Control Buttons */}
            <div className="grid grid-cols-3 gap-2">
                {/* Pause/Resume */}
                <button
                    onClick={isActive ? pauseSession : resumeSession}
                    className="py-3 rounded-lg bg-sanctuary-light/50 hover:bg-sanctuary-light
                             border border-white/10 transition-all
                             flex flex-col items-center gap-1"
                >
                    {isActive ? (
                        <>
                            <Pause className="w-5 h-5 text-yellow-400" />
                            <span className="text-[10px] text-gray-400">Pause</span>
                        </>
                    ) : (
                        <>
                            <Play className="w-5 h-5 text-green-400" />
                            <span className="text-[10px] text-gray-400">Resume</span>
                        </>
                    )}
                </button>

                {/* Modify */}
                <button
                    onClick={() => {
                        setNewInterval(currentSession.intervalMinutes);
                        setNewTask(currentSession.taskDescription);
                        setShowModify(true);
                    }}
                    className="py-3 rounded-lg bg-sanctuary-light/50 hover:bg-sanctuary-light
                             border border-white/10 transition-all
                             flex flex-col items-center gap-1"
                >
                    <Settings className="w-5 h-5 text-blue-400" />
                    <span className="text-[10px] text-gray-400">Modify</span>
                </button>

                {/* End */}
                <button
                    onClick={handleEndSession}
                    className="py-3 rounded-lg bg-red-500/10 hover:bg-red-500/20
                             border border-red-500/20 transition-all
                             flex flex-col items-center gap-1"
                >
                    <Square className="w-5 h-5 text-red-400" />
                    <span className="text-[10px] text-red-400">End</span>
                </button>
            </div>

            {/* Modify Modal */}
            {showModify && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-card p-4 border border-blue-500/30"
                >
                    <h3 className="text-sm font-bold text-gray-200 mb-3">Modify Session</h3>

                    {/* Interval Selection */}
                    <p className="text-xs text-gray-400 mb-2">New interval:</p>
                    <div className="grid grid-cols-4 gap-1 mb-4">
                        {INTERVAL_OPTIONS.map(({ value, label }) => (
                            <button
                                key={value}
                                onClick={() => setNewInterval(value)}
                                className={`py-2 px-1 rounded text-xs font-mono transition-all ${newInterval === value
                                    ? 'bg-accent-warm text-sanctuary'
                                    : 'bg-sanctuary-light/50 text-gray-300 hover:bg-sanctuary-light'
                                    }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    {/* New Task Description */}
                    <p className="text-xs text-gray-400 mb-2">
                        What will you be doing for the next {newInterval ? getIntervalLabel(newInterval) : '...'}?
                    </p>
                    <textarea
                        title="New task description"
                        value={newTask}
                        onChange={(e) => setNewTask(e.target.value.slice(0, 200))}
                        className="w-full h-16 px-3 py-2 rounded-lg bg-sanctuary-light/50 border border-white/10 
                                 text-gray-200 text-sm font-mono resize-none mb-3
                                 focus:outline-none focus:border-accent-warm/50"
                    />

                    <div className="flex gap-2">
                        <button
                            onClick={() => setShowModify(false)}
                            className="flex-1 py-2 rounded-lg bg-sanctuary-light/50 text-gray-300 text-sm"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleModifySubmit}
                            disabled={!newInterval || !newTask.trim()}
                            className="flex-1 py-2 rounded-lg bg-accent-warm text-sanctuary text-sm font-bold
                                     disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Apply
                        </button>
                    </div>
                </motion.div>
            )}

            {/* Quick Check-In Form */}
            <AnimatePresence>
                {showCheckIn && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="glass-card p-4 border border-accent-warm/30"
                    >
                        <h3 className="text-sm font-bold text-gray-200 mb-3">⏰ Check-in Time!</h3>

                        {/* Tiredness Slider */}
                        <div className="mb-3">
                            <div className="flex items-center justify-between mb-1">
                                <span className="text-[10px] text-gray-400 flex items-center gap-1">
                                    <Moon className="w-3 h-3 text-accent-warm" /> {t.tirednessLabel}
                                </span>
                                <span className="text-xs font-bold text-accent-warm">{checkInTiredness.toFixed(1)}</span>
                            </div>
                            <input
                                title={t.tirednessLabel}
                                type="range" min="1" max="10" step="0.5" value={checkInTiredness}
                                onChange={(e) => setCheckInTiredness(parseFloat(e.target.value))}
                                className="w-full h-1.5 rounded-lg appearance-none cursor-pointer
                                         bg-gradient-to-r from-accent-warm via-gray-500 to-gray-700
                                         [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
                                         [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md"
                            />
                        </div>

                        {/* Tension Slider */}
                        <div className="mb-4">
                            <div className="flex items-center justify-between mb-1">
                                <span className="text-[10px] text-gray-400 flex items-center gap-1">
                                    <Activity className="w-3 h-3 text-accent-rest" /> {t.tensionLabel}
                                </span>
                                <span className="text-xs font-bold text-accent-rest">{checkInTension.toFixed(1)}</span>
                            </div>
                            <input
                                title={t.tensionLabel}
                                type="range" min="1" max="10" step="0.5" value={checkInTension}
                                onChange={(e) => setCheckInTension(parseFloat(e.target.value))}
                                className="w-full h-1.5 rounded-lg appearance-none cursor-pointer
                                         bg-gradient-to-r from-accent-rest via-gray-500 to-gray-700
                                         [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
                                         [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md"
                            />
                        </div>

                        <div className="flex gap-2">
                            <button
                                onClick={() => setShowCheckIn(false)}
                                className="flex-1 py-2 rounded-lg bg-sanctuary-light/50 text-gray-300 text-sm"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={async () => {
                                    let tabMetrics = {};
                                    try {
                                        if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
                                            tabMetrics = await chrome.runtime.sendMessage({ type: 'GET_TAB_METRICS' });
                                        }
                                    } catch {
                                        // Ignore errors if background is unavailable
                                    }

                                    recordCheckIn(checkInTiredness, checkInTension, 'Quick check-in', tabMetrics);
                                    setPendingCheckIn(false);

                                    try {
                                        if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
                                            chrome.runtime.sendMessage({ type: 'RESET_TAB_COUNTER' });
                                        }
                                    } catch {
                                        // Ignore
                                    }

                                    setShowCheckIn(false);
                                    setCheckInTiredness(5);
                                    setCheckInTension(5);
                                    setIsDue(false);
                                }}
                                className="flex-1 py-2 rounded-lg bg-accent-warm text-sanctuary text-sm font-bold"
                            >
                                Submit ✓
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

export default SessionControls;
