/**
 * Halo Component - Persistent Check-in Indicator
 * A draggable pill widget that shows current state and allows voluntary check-ins
 * 
 * Features:
 * - Full 2D dragging (X and Y)
 * - Edge-gravity: snaps to nearest edge on release
 * - Avoids center of screen (gravitates to edges)
 * - Persists position in storage
 * 
 * Visual States:
 * - Idle: Static pill with mood emoji, subtle dark border
 * - Check-in Due: Glowing pulse + slight shake animation
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { HaloCheckIn } from './HaloCheckIn';

// Storage keys
const CHECKIN_STORAGE_KEY = 'sanctuary-checkin-storage';
const HALO_POSITION_KEY = 'sanctuary-halo-position';

// Types
type MoodEmoji = '😊' | '😌' | '😰' | '😫' | '🧘' | '💤';

interface CheckInSession {
    id: string;
    status: 'active' | 'paused' | 'ended';
    intervalMinutes: number;
    lastCheckInAt: number;
}

interface CheckInStorageData {
    state: {
        currentSession: CheckInSession | null;
        pendingCheckIn?: boolean;
        entries?: Array<{ tiredness: number; tension: number; timestamp: number }>;
    };
}

// Position type - absolute x/y with nearest edge for popup orientation
type Edge = 'top' | 'bottom' | 'left' | 'right';

interface HaloPosition {
    x: number;          // Absolute left position
    y: number;          // Absolute top position
    nearestEdge: Edge;  // Used for popup orientation
}

const DEFAULT_POSITION: HaloPosition = {
    x: 100,
    y: 100,
    nearestEdge: 'top',
};

// Calculate nearest edge for popup orientation (no snapping)
function calculateNearestEdge(
    clientX: number,
    clientY: number
): Edge {
    const screenW = window.innerWidth;
    const screenH = window.innerHeight;

    const distToTop = clientY;
    const distToBottom = screenH - clientY;
    const distToLeft = clientX;
    const distToRight = screenW - clientX;

    const min = Math.min(distToTop, distToBottom, distToLeft, distToRight);

    if (min === distToTop) return 'top';
    if (min === distToBottom) return 'bottom';
    if (min === distToLeft) return 'left';
    return 'right';
}

// Calculate free-drag position (no edge snapping)
function calculateFreePosition(
    clientX: number,
    clientY: number,
    pillWidth: number = 60,
    pillHeight: number = 32,
    margin: number = 4
): HaloPosition {
    const screenW = window.innerWidth;
    const screenH = window.innerHeight;

    // Clamp to screen bounds
    const x = Math.max(margin, Math.min(screenW - pillWidth - margin, clientX - pillWidth / 2));
    const y = Math.max(margin, Math.min(screenH - pillHeight - margin, clientY - pillHeight / 2));
    const nearestEdge = calculateNearestEdge(clientX, clientY);

    return { x, y, nearestEdge };
}

// Get mood emoji from last check-in data
function getMoodEmoji(entries?: Array<{ tiredness: number; tension: number }>): MoodEmoji {
    if (!entries || entries.length === 0) return '😊';
    const last = entries[entries.length - 1];
    const avg = (last.tiredness + last.tension) / 2;
    if (avg <= 3) return '😊';
    if (avg <= 5) return '😌';
    if (avg <= 7) return '😰';
    return '😫';
}

// Check if check-in is due
function isCheckInDue(session: CheckInSession | null): boolean {
    if (!session || session.status !== 'active') return false;
    const elapsed = Date.now() - session.lastCheckInAt;
    const intervalMs = session.intervalMinutes * 60 * 1000;
    return elapsed >= intervalMs;
}

// Convert position to CSS style (absolute positioning)
function positionToStyle(pos: HaloPosition): React.CSSProperties {
    return {
        position: 'fixed',
        zIndex: 2147483647, // Max 32-bit signed int - highest possible
        left: `${pos.x}px`,
        top: `${pos.y}px`,
    };
}

// Inline styles
const createStyles = (isDue: boolean, isHovered: boolean) => ({
    pill: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '6px 12px',
        backgroundColor: '#1a1a1a',
        border: `1px solid ${isDue ? 'rgba(245, 158, 11, 0.6)' : 'rgba(255, 255, 255, 0.1)'}`,
        borderRadius: '20px',
        boxShadow: isDue
            ? '0 0 20px rgba(245, 158, 11, 0.4), 0 0 40px rgba(245, 158, 11, 0.2)'
            : '0 2px 8px rgba(0, 0, 0, 0.3)',
        transition: 'all 0.3s ease',
        transform: isHovered ? 'scale(1.05)' : 'scale(1)',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        cursor: 'grab',
        userSelect: 'none' as const,
    },
    emoji: {
        fontSize: '18px',
        lineHeight: 1,
    },
    statusDot: {
        width: '6px',
        height: '6px',
        borderRadius: '50%',
        backgroundColor: isDue ? '#f59e0b' : '#10b981',
    },
    popupContainer: {
        position: 'absolute' as const,
        marginTop: '8px',
    },
});

// Keyframe animations as CSS string
const keyframes = `
    @keyframes haloGlow {
        0%, 100% { 
            box-shadow: 0 0 20px rgba(245, 158, 11, 0.4), 0 0 40px rgba(245, 158, 11, 0.2);
        }
        50% { 
            box-shadow: 0 0 30px rgba(245, 158, 11, 0.6), 0 0 60px rgba(245, 158, 11, 0.3);
        }
    }
    @keyframes haloShake {
        0%, 100% { transform: translateX(0); }
        10%, 30%, 50%, 70%, 90% { transform: translateX(-1px); }
        20%, 40%, 60%, 80% { transform: translateX(1px); }
    }
    @keyframes fadeIn {
        from { opacity: 0; transform: translateY(-4px); }
        to { opacity: 1; transform: translateY(0); }
    }
    @keyframes edgeSnap {
        from { opacity: 0.7; }
        to { opacity: 1; }
    }
`;

export function Halo() {
    const [isOpen, setIsOpen] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const [mood, setMood] = useState<MoodEmoji>('😊');
    const [isDue, setIsDue] = useState(false);
    const [hasSession, setHasSession] = useState(false);
    const [position, setPosition] = useState<HaloPosition>(DEFAULT_POSITION);
    const [isDragging, setIsDragging] = useState(false);
    const [dragPosition, setDragPosition] = useState<{ x: number; y: number } | null>(null);
    const dragRef = useRef<{ startX: number; startY: number; startPos: HaloPosition } | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // Check extension context validity
    const isContextValid = useCallback(() => {
        try {
            return !!chrome.runtime?.id;
        } catch {
            return false;
        }
    }, []);

    // Load saved position
    useEffect(() => {
        if (!isContextValid()) return;
        try {
            chrome.storage.local.get(HALO_POSITION_KEY, (result) => {
                // Handle migration from old edge-based format
                const stored = result[HALO_POSITION_KEY];
                if (stored && typeof stored === 'object') {
                    if ('x' in stored && 'y' in stored && typeof stored.x === 'number' && typeof stored.y === 'number') {
                        // New format with absolute x/y
                        setPosition({
                            x: stored.x,
                            y: stored.y,
                            nearestEdge: ('nearestEdge' in stored ? stored.nearestEdge : 'top') as Edge,
                        });
                    } else if ('edge' in stored) {
                        // Old format, use default position
                        setPosition(DEFAULT_POSITION);
                    }
                }
            });
        } catch {
            // Ignore
        }
    }, [isContextValid]);

    // Load and listen to storage changes
    useEffect(() => {
        if (!isContextValid()) return;

        const updateFromStorage = (data: CheckInStorageData | undefined) => {
            if (!data?.state) {
                setHasSession(false);
                setIsDue(false);
                return;
            }

            const hasActiveSession = data.state.currentSession?.status === 'active';
            setHasSession(hasActiveSession);

            if (hasActiveSession) {
                setMood(getMoodEmoji(data.state.entries));
                // Use pendingCheckIn OR local calculation - pill glows if either is true
                const pending = data.state.pendingCheckIn || isCheckInDue(data.state.currentSession);
                setIsDue(pending);
            } else {
                setIsDue(false);
            }
        };

        // Initial load
        try {
            chrome.storage.local.get(CHECKIN_STORAGE_KEY, (result) => {
                if (chrome.runtime.lastError) return;
                updateFromStorage(result[CHECKIN_STORAGE_KEY] as CheckInStorageData | undefined);
            });
        } catch {
            return;
        }

        // Listen for changes
        const handleChange = (changes: { [key: string]: chrome.storage.StorageChange }, areaName: string) => {
            if (areaName !== 'local') return;
            if (changes[CHECKIN_STORAGE_KEY]) {
                updateFromStorage(changes[CHECKIN_STORAGE_KEY].newValue as CheckInStorageData | undefined);
            }
        };

        chrome.storage.onChanged.addListener(handleChange);

        // ============================================
        // SPA-Resilient State Sync
        // Handles Gemini chat and other aggressive SPAs
        // ============================================

        // Helper to refresh state from storage
        const refreshFromStorage = () => {
            if (!isContextValid()) return;
            try {
                chrome.storage.local.get(CHECKIN_STORAGE_KEY, (result) => {
                    if (chrome.runtime.lastError) return;
                    updateFromStorage(result[CHECKIN_STORAGE_KEY] as CheckInStorageData | undefined);
                });
            } catch {
                // Extension context invalidated
            }
        };

        // 1. Visibility Change: Re-sync when tab becomes visible
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                refreshFromStorage();
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);

        // 2. Window Focus: Re-sync when window regains focus
        const handleFocus = () => {
            refreshFromStorage();
        };
        window.addEventListener('focus', handleFocus);

        // 3. Periodic polling (reduced to 10 seconds for faster sync)
        const interval = setInterval(refreshFromStorage, 10000);

        return () => {
            chrome.storage.onChanged.removeListener(handleChange);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('focus', handleFocus);
            clearInterval(interval);
        };
    }, [isContextValid]);

    // Drag handlers
    const handleMouseDown = (e: React.MouseEvent) => {
        if (e.button !== 0) return; // Only left click
        // Don't preventDefault - allows click to fire
        setIsDragging(true);
        setDragPosition({ x: e.clientX, y: e.clientY });
        dragRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            startPos: position,
        };
    };

    useEffect(() => {
        if (!isDragging) return;

        let hasMoved = false;

        const handleMouseMove = (e: MouseEvent) => {
            // Check if moved more than threshold
            if (dragRef.current) {
                const movedX = Math.abs(e.clientX - dragRef.current.startX);
                const movedY = Math.abs(e.clientY - dragRef.current.startY);
                if (movedX > 5 || movedY > 5) {
                    hasMoved = true;
                }
            }
            setDragPosition({ x: e.clientX, y: e.clientY });
        };

        const handleMouseUp = (e: MouseEvent) => {
            setIsDragging(false);
            setDragPosition(null);

            // Only snap to edge if actually dragged
            if (hasMoved) {
                const newPosition = calculateFreePosition(e.clientX, e.clientY);
                setPosition(newPosition);

                if (isContextValid()) {
                    try {
                        chrome.storage.local.set({ [HALO_POSITION_KEY]: newPosition });
                    } catch {
                        // Ignore
                    }
                }
            }

            // If didn't move much, treat as click
            if (!hasMoved && isDue) {
                setIsOpen(prev => !prev);
            }

            // Clear drag ref
            dragRef.current = null;
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, isDue, isContextValid]);

    const handleClick = (e: React.MouseEvent) => {
        // Only open if not dragging significantly
        if (dragRef.current) {
            const movedX = Math.abs(e.clientX - dragRef.current.startX);
            const movedY = Math.abs(e.clientY - dragRef.current.startY);
            if (movedX > 5 || movedY > 5) return; // Was a drag, not a click
        }

        // Only open popup when check-in is due (glowing)
        if (isDue) {
            setIsOpen(prev => !prev);
        }
    };

    const handleCheckInClose = () => {
        setIsOpen(false);
        setIsDue(false);
        // Add slight delay before next click can open again
        dragRef.current = {
            startX: 999999,
            startY: 999999,
            startPos: position,
        };
        setTimeout(() => {
            dragRef.current = null;
        }, 300);
    };

    // Don't render if no active session
    if (!hasSession) return null;

    const styles = createStyles(isDue, isHovered);

    // Calculate popup position based on nearest edge
    const getPopupStyle = (): React.CSSProperties => {
        switch (position.nearestEdge) {
            case 'top':
                return { top: '100%', left: 0, marginTop: '8px' };
            case 'bottom':
                return { bottom: '100%', left: 0, marginBottom: '8px' };
            case 'left':
                return { left: '100%', top: 0, marginLeft: '8px' };
            case 'right':
                return { right: '100%', top: 0, marginRight: '8px' };
        }
    };

    // While dragging, show at cursor position
    const containerStyle = isDragging && dragPosition
        ? {
            position: 'fixed' as const,
            left: `${dragPosition.x - 30}px`,  // Center on cursor
            top: `${dragPosition.y - 16}px`,
            zIndex: 2147483647,
            opacity: 0.8,
            pointerEvents: 'none' as const, // Ensure drag doesn't flicker
        }
        : positionToStyle(position);

    return (
        <div
            ref={containerRef}
            className="sanctuary-halo"
            style={containerStyle}
        >
            <style>{keyframes}</style>

            {/* Pill */}
            <div
                style={{
                    ...styles.pill,
                    cursor: isDragging ? 'grabbing' : (isDue ? 'pointer' : 'grab'), // Pointer only when clickable
                    animation: isDue && !isDragging ? 'haloGlow 2s ease-in-out infinite, haloShake 4s ease-in-out infinite' : 'none',
                }}
                onMouseDown={handleMouseDown}
                onClick={handleClick}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                title={isDue ? 'Time for a check-in!' : 'Drag me to any edge • Click to check in'}
            >
                <span style={styles.emoji}>{mood}</span>
                <span style={styles.statusDot} />
            </div>

            {/* Check-in popup */}
            {isOpen && !isDragging && (
                <div style={{ ...styles.popupContainer, ...getPopupStyle(), animation: 'fadeIn 0.15s ease-out' }}>
                    <HaloCheckIn onClose={handleCheckInClose} />
                </div>
            )}
        </div>
    );
}

export default Halo;
