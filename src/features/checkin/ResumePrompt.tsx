/**
 * ResumePrompt Component
 * Shown when browser reopens with an active/paused session
 */

import { motion } from 'framer-motion';
import { Play, X, Clock } from 'lucide-react';
import { useCheckInStore, INTERVAL_OPTIONS } from './useCheckInStore';

// Helper function (moved outside component for purity)
function formatTimeAgo(timestamp: number, now: number): string {
    const diff = now - timestamp;
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (mins > 0) return `${mins} minute${mins > 1 ? 's' : ''} ago`;
    return 'just now';
}

export function ResumePrompt() {
    const currentSession = useCheckInStore((s) => s.currentSession);
    const resumeSession = useCheckInStore((s) => s.resumeSession);
    const endSession = useCheckInStore((s) => s.endSession);
    const setShowResumePrompt = useCheckInStore((s) => s.setShowResumePrompt);

    if (!currentSession) return null;

    const handleResume = () => {
        resumeSession();
    };

    const handleDiscard = () => {
        endSession();
        setShowResumePrompt(false);
    };

    const getIntervalLabel = (interval: number) => {
        return INTERVAL_OPTIONS.find((o) => o.value === interval)?.label || `${interval}m`;
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card p-4 border-2 border-blue-500/30"
        >
            <div className="flex items-center gap-2 mb-3">
                <Clock className="w-5 h-5 text-blue-400" />
                <h2 className="text-lg font-bold text-gray-100">Resume Session?</h2>
            </div>

            <div className="bg-sanctuary-light/30 rounded-lg p-3 mb-4">
                <p className="text-xs text-gray-400 mb-1">You were working on:</p>
                <p className="text-sm text-gray-200 font-mono line-clamp-2">
                    {currentSession.taskDescription}
                </p>
                <div className="flex items-center justify-between mt-2 text-[10px] text-gray-500">
                    <span>Every {getIntervalLabel(currentSession.intervalMinutes)}</span>
                    {/* eslint-disable-next-line react-hooks/purity */}
                    <span>Last active {formatTimeAgo(currentSession.lastCheckInAt, Date.now())}</span>
                </div>
            </div>

            <div className="flex gap-2">
                <button
                    onClick={handleDiscard}
                    className="flex-1 py-3 rounded-lg bg-sanctuary-light/50 hover:bg-sanctuary-light
                             text-gray-300 text-sm flex items-center justify-center gap-2"
                >
                    <X className="w-4 h-4" />
                    End Session
                </button>
                <button
                    onClick={handleResume}
                    className="flex-1 py-3 rounded-lg bg-accent-warm text-sanctuary
                             font-bold text-sm flex items-center justify-center gap-2"
                >
                    <Play className="w-4 h-4" />
                    Resume
                </button>
            </div>
        </motion.div>
    );
}

export default ResumePrompt;
