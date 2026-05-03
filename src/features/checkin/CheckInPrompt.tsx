/**
 * CheckInPrompt Component
 * Periodic check-in form shown when notification is clicked
 * REFACTORED: Energy/Mood -> Tiredness/Tension
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Moon, Activity, MessageSquare, Send } from 'lucide-react'; // Changed icons
import { useCheckInStore } from './useCheckInStore';
import { useLanguage } from '../../i18n';

export function CheckInPrompt() {
    const { t } = useLanguage();
    const [tiredness, setTiredness] = useState(10.0); // Start at 10 (Fresh) - measure remaining energy
    const [tension, setTension] = useState(10.0);     // Start at 10 (At ease) - measure remaining calm
    const [reflection, setReflection] = useState('');

    const recordCheckIn = useCheckInStore((s) => s.recordCheckIn);
    const currentSession = useCheckInStore((s) => s.currentSession);
    const setPendingCheckIn = useCheckInStore((s) => s.setPendingCheckIn);

    const handleSubmit = async () => {
        // Fetch tab metrics from background (privacy-safe: no URLs)
        let tabMetrics: { tabCount?: number; tabSwitchRate?: number } = {};
        try {
            if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
                tabMetrics = await chrome.runtime.sendMessage({ type: 'GET_TAB_METRICS' });
            }
        } catch {
            // Ignore errors if background not available
        }

        recordCheckIn(tiredness, tension, reflection, tabMetrics);

        // Reset tab counter for next interval
        try {
            if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
                chrome.runtime.sendMessage({ type: 'RESET_TAB_COUNTER' });
            }
        } catch {
            // Ignore
        }

        // Reset form
        setTiredness(5.0);
        setTension(5.0);
        setReflection('');
    };

    const handleDismiss = () => {
        setPendingCheckIn(false);
    };

    if (!currentSession) return null;

    return (
        <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="glass-card p-4 border-l-4 border-accent-warm"
        >
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-100">{t.checkIn}</h2>
                <button
                    onClick={handleDismiss}
                    className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
                >
                    {t.skipCheckIn}
                </button>
            </div>

            <p className="text-xs text-gray-500 mb-4 font-mono">
                {t.whatWorking}: {currentSession.taskDescription.slice(0, 50)}
                {currentSession.taskDescription.length > 50 ? '...' : ''}
            </p>

            {/* Tiredness Slider (1=Fresh/Amber -> 10=Tired/Indigo) */}
            <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                    <Moon className="w-4 h-4 text-amber-400" />
                    <label className="text-sm text-gray-400">{t.tirednessLabel}</label>
                    <span className="ml-auto text-lg font-bold text-amber-400">{tiredness.toFixed(1)}</span>
                </div>
                <input
                    type="range"
                    min="1"
                    max="10"
                    step="0.1"
                    value={tiredness}
                    onChange={(e) => setTiredness(parseFloat(e.target.value))}
                    className="w-full h-2 rounded-lg appearance-none cursor-pointer
                             bg-gradient-to-r from-amber-400 via-gray-400 to-indigo-500
                             [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
                             [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md
                             [&::-webkit-slider-thumb]:cursor-pointer"
                />
                <div className="flex justify-between text-sm mt-1">
                    <span>😌</span>
                    <span>😫</span>
                </div>
            </div>

            {/* Tension Slider (1=At ease/Amber -> 10=Tense/Indigo) */}
            <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                    <Activity className="w-4 h-4 text-pink-400" />
                    <label className="text-sm text-gray-400">{t.tensionLabel}</label>
                    <span className="ml-auto text-lg font-bold text-pink-400">{tension.toFixed(1)}</span>
                </div>
                <input
                    type="range"
                    min="1"
                    max="10"
                    step="0.1"
                    value={tension}
                    onChange={(e) => setTension(parseFloat(e.target.value))}
                    className="w-full h-2 rounded-lg appearance-none cursor-pointer
                             bg-gradient-to-r from-amber-400 via-gray-400 to-indigo-500
                             [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
                             [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md
                             [&::-webkit-slider-thumb]:cursor-pointer"
                />
                <div className="flex justify-between text-sm mt-1">
                    <span>😌</span>
                    <span>😤</span>
                </div>
            </div>

            {/* Reflection */}
            <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                    <MessageSquare className="w-4 h-4 text-blue-400" />
                    <label className="text-sm text-gray-400">{t.whatChanged}</label>
                </div>
                <input
                    type="text"
                    value={reflection}
                    onChange={(e) => setReflection(e.target.value.slice(0, 100))}
                    placeholder={t.taskPlaceholder}
                    className="w-full px-3 py-2 rounded-lg bg-sanctuary-light/50 border border-white/10 
                             text-gray-200 text-sm font-mono
                             focus:outline-none focus:border-accent-warm/50"
                />
            </div>

            {/* Submit Button */}
            <button
                onClick={handleSubmit}
                className="w-full py-3 rounded-xl bg-accent-warm text-sanctuary font-bold
                         flex items-center justify-center gap-2
                         hover:bg-accent-warm/90 transition-all"
            >
                <Send className="w-4 h-4" />
                {t.submit}
            </button>
        </motion.div>
    );
}

export default CheckInPrompt;
