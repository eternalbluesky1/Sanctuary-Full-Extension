/**
 * HaloCheckIn Component - 3-Step Check-in Popup for Halo
 * Compact popup with sticker scales (not sliders)
 * Step 1: Tiredness stickers
 * Step 2: Tension stickers  
 * Step 3: Context word chips
 */

import { useState, useCallback, useEffect } from 'react';
import { TIREDNESS_STICKERS, TENSION_STICKERS } from '../constants';
import { useContextOptions } from '../features/context/useContextOptions';

// Storage keys
const CHECKIN_STORAGE_KEY = 'sanctuary-checkin-storage';

interface HaloCheckInProps {
    onClose: () => void;
}

// Colors - minimalist dark theme
const colors = {
    bg: '#1a1a1a',
    bgLight: '#242424',
    border: 'rgba(255, 255, 255, 0.1)',
    text: '#e0e0e0',
    textMuted: '#888888',
    accent: '#f59e0b',
};

export function HaloCheckIn({ onClose }: HaloCheckInProps) {
    const [step, setStep] = useState(1);
    const [tiredness, setTiredness] = useState<number | null>(null);
    const [tension, setTension] = useState<number | null>(null);
    const [contexts, setContexts] = useState<string[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Dynamic context options
    const { options: contextOptions, loading: optionsLoading, recordSelection: recordContextSelection, refreshOptions } = useContextOptions(tiredness, tension);

    // Refresh options when tiredness/tension are selected
    useEffect(() => {
        if (tiredness !== null && tension !== null) {
            refreshOptions(tiredness, tension);
        }
    }, [tiredness, tension, refreshOptions]);

    const isContextValid = useCallback(() => {
        try {
            return !!chrome.runtime?.id;
        } catch {
            return false;
        }
    }, []);

    const handleStickerSelect = (value: number) => {
        if (step === 1) {
            setTiredness(value);
            setStep(2);
        } else if (step === 2) {
            setTension(value);
            setStep(3);
        }
    };

    const toggleContext = (ctx: string) => {
        setContexts(prev =>
            prev.includes(ctx)
                ? prev.filter(c => c !== ctx)
                : [...prev, ctx]
        );
    };

    const handleSubmit = useCallback(async () => {
        if (!isContextValid() || tiredness === null || tension === null) return;
        setIsSubmitting(true);

        interface StorageState {
            state: {
                currentSession: { id: string; lastCheckInAt: number } | null;
                sessions: unknown[];
                entries: unknown[];
                pendingCheckIn: boolean;
            };
        }

        try {
            const result = await chrome.storage.local.get(CHECKIN_STORAGE_KEY);
            const data: StorageState = (result[CHECKIN_STORAGE_KEY] as StorageState) || {
                state: { currentSession: null, sessions: [], entries: [], pendingCheckIn: false }
            };

            const entry = {
                id: `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
                sessionId: data.state.currentSession?.id || 'unknown',
                timestamp: Date.now(),
                tiredness,
                tension,
                contexts,
            };

            if (!data.state.entries) data.state.entries = [];
            data.state.entries.push(entry);

            if (data.state.currentSession) {
                data.state.currentSession.lastCheckInAt = Date.now();
            }

            data.state.pendingCheckIn = false;
            await chrome.storage.local.set({ [CHECKIN_STORAGE_KEY]: data });

            // Record selection to word mappings for learning
            await recordContextSelection(contexts, tiredness, tension);

            onClose();
        } catch (error) {
            console.log('[Sanctuary Halo] Submit error:', error);
        }

        setIsSubmitting(false);
    }, [tiredness, tension, contexts, onClose, isContextValid, recordContextSelection]);

    const stopPropagation = (e: React.MouseEvent) => {
        e.stopPropagation();
    };

    const currentStickers = step === 1 ? TIREDNESS_STICKERS : TENSION_STICKERS;

    return (
        <div
            style={{
                backgroundColor: colors.bg,
                border: `1px solid ${colors.border}`,
                borderRadius: '16px',
                padding: '16px',
                width: '340px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
            }}
            onClick={stopPropagation}
            onMouseDown={stopPropagation}
        >
            {/* Header */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '10px'
            }}>
                <span style={{
                    color: colors.textMuted,
                    fontSize: '10px',
                    fontFamily: 'monospace'
                }}>
                    {step === 1 && 'How tired?'}
                    {step === 2 && 'How tense?'}
                    {step === 3 && "What's going on?"}
                </span>
                <button
                    onClick={onClose}
                    style={{
                        background: 'none',
                        border: 'none',
                        color: colors.textMuted,
                        fontSize: '16px',
                        cursor: 'pointer',
                        padding: '2px 6px',
                        lineHeight: 1,
                    }}
                >
                    ×
                </button>
            </div>

            {/* Progress dots */}
            <div style={{
                display: 'flex',
                gap: '4px',
                justifyContent: 'center',
                marginBottom: '10px'
            }}>
                {[1, 2, 3].map(s => (
                    <div
                        key={s}
                        style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            backgroundColor: s <= step ? colors.accent : colors.bgLight,
                        }}
                    />
                ))}
            </div>

            {/* Steps 1-2: Sticker selection */}
            {(step === 1 || step === 2) && (
                <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '4px',
                    justifyContent: 'center',
                }}>
                    {currentStickers.map((sticker) => (
                        <button
                            key={sticker.value}
                            onClick={() => handleStickerSelect(sticker.value)}
                            style={{
                                width: '28px',
                                height: '28px',
                                fontSize: '16px',
                                background: colors.bgLight,
                                border: `1px solid ${colors.border}`,
                                borderRadius: '8px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                            title={sticker.label}
                        >
                            {sticker.emoji}
                        </button>
                    ))}
                </div>
            )}

            {/* Step 3: Context words */}
            {step === 3 && (
                <>
                    {optionsLoading ? (
                        <div style={{ textAlign: 'center', color: colors.textMuted, fontSize: '10px', marginBottom: '10px' }}>Loading...</div>
                    ) : (
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: '4px',
                            marginBottom: '10px'
                        }}>
                            {contextOptions.map((ctx, index) => (
                                <button
                                    key={ctx}
                                    onClick={() => toggleContext(ctx)}
                                    style={{
                                        padding: '6px 4px',
                                        fontSize: '10px',
                                        fontFamily: 'monospace',
                                        background: contexts.includes(ctx) ? colors.accent : colors.bgLight,
                                        color: contexts.includes(ctx) ? colors.bg : colors.text,
                                        border: `1px solid ${colors.border}`,
                                        borderRadius: '6px',
                                        cursor: 'pointer',
                                        textAlign: 'center',
                                    }}
                                >
                                    {contexts.includes(ctx) ? '✓ ' : ''}
                                    {ctx}
                                    {index === 5 && <span style={{ marginLeft: '2px', fontSize: '8px' }}>✨</span>}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Submit */}
                    <button
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        style={{
                            width: '100%',
                            padding: '8px',
                            backgroundColor: colors.accent,
                            color: colors.bg,
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            opacity: isSubmitting ? 0.6 : 1,
                        }}
                    >
                        Done ✓
                    </button>
                </>
            )}

            {/* Back button for steps 2-3 */}
            {step > 1 && (
                <button
                    onClick={() => setStep(s => s - 1)}
                    style={{
                        width: '100%',
                        marginTop: '6px',
                        padding: '6px',
                        background: 'none',
                        border: 'none',
                        color: colors.textMuted,
                        fontSize: '10px',
                        cursor: 'pointer',
                        fontFamily: 'monospace',
                    }}
                >
                    ← Back
                </button>
            )}
        </div>
    );
}

export default HaloCheckIn;

