/**
 * API Key Settings Component
 * Allows users to manage their Gemini API key securely
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Key, Eye, EyeOff, Check, X, Trash2, ExternalLink } from 'lucide-react';
import { LanguageSelector } from './LanguageSelector';
import { setApiKey, getApiKey, removeApiKey, hasApiKey } from '../features/monitor/useEnergyStore';
import { validateApiKey } from '../services/gemini';

interface ApiKeySettingsProps {
    isOpen: boolean;
    onClose: () => void;
}

export function ApiKeySettings({ isOpen, onClose }: ApiKeySettingsProps) {
    const [apiKey, setApiKeyState] = useState('');
    const [hasKey, setHasKey] = useState(false);
    const [showKey, setShowKey] = useState(false);
    const [isValidating, setIsValidating] = useState(false);
    const [validationStatus, setValidationStatus] = useState<'idle' | 'valid' | 'invalid'>('idle');
    const [isSaving, setIsSaving] = useState(false);

    // Check if key exists on mount
    useEffect(() => {
        if (isOpen) {
            hasApiKey().then(setHasKey);
            setApiKeyState('');
            setValidationStatus('idle');
            setShowKey(false);
        }
    }, [isOpen]);

    // Handle save
    const handleSave = async () => {
        if (!apiKey.trim()) return;

        setIsSaving(true);
        setIsValidating(true);

        try {
            // Validate the key first
            const isValid = await validateApiKey(apiKey.trim());

            if (isValid) {
                await setApiKey(apiKey.trim());
                setValidationStatus('valid');
                setHasKey(true);

                // Close after short delay
                setTimeout(() => {
                    onClose();
                }, 1000);
            } else {
                setValidationStatus('invalid');
            }
        } catch {
            setValidationStatus('invalid');
        } finally {
            setIsSaving(false);
            setIsValidating(false);
        }
    };

    // Handle delete
    const handleDelete = async () => {
        if (confirm('Remove your API key? The Asian Mom will use fallback responses.')) {
            await removeApiKey();
            setHasKey(false);
            setApiKeyState('');
            setValidationStatus('idle');
        }
    };

    // Handle load existing key for editing
    const handleLoadKey = async () => {
        const key = await getApiKey();
        if (key) {
            setApiKeyState(key);
            setShowKey(true);
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                onClick={onClose}
            >
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="glass-card w-full max-w-sm p-5"
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <Key className="w-5 h-5 text-accent-warm" />
                            <h2 className="text-lg font-bold text-gray-100">API Key</h2>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-1 text-gray-400 hover:text-gray-200 transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Description */}
                    <p className="text-xs text-gray-400 mb-4 font-mono">
                        Enter your Gemini API key to enable personalized Asian Mom responses.
                        Your key is stored securely and never leaves your browser.
                    </p>

                    {/* Language Setting */}
                    <div className="flex items-center justify-between py-3 mb-4 border-b border-white/10">
                        <span className="text-xs text-gray-400">Language</span>
                        <LanguageSelector />
                    </div>

                    {/* Current status */}
                    {hasKey && (
                        <div className="flex items-center justify-between bg-accent-rest/10 border border-accent-rest/30 rounded-lg p-3 mb-4">
                            <div className="flex items-center gap-2">
                                <Check className="w-4 h-4 text-accent-rest" />
                                <span className="text-sm text-accent-rest font-mono">Key configured</span>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={handleLoadKey}
                                    className="p-1.5 text-gray-400 hover:text-gray-200 transition-colors"
                                    title="Edit key"
                                >
                                    <Eye className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={handleDelete}
                                    className="p-1.5 text-red-400 hover:text-red-300 transition-colors"
                                    title="Delete key"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Input field */}
                    <div className="relative mb-4">
                        <input
                            type={showKey ? 'text' : 'password'}
                            value={apiKey}
                            onChange={(e) => {
                                setApiKeyState(e.target.value);
                                setValidationStatus('idle');
                            }}
                            placeholder={hasKey ? 'Enter new key to replace...' : 'AIza...'}
                            className={`w-full bg-sanctuary-light border rounded-lg px-4 py-3 pr-12 text-sm font-mono text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 transition-all ${validationStatus === 'valid'
                                ? 'border-accent-rest focus:ring-accent-rest/50'
                                : validationStatus === 'invalid'
                                    ? 'border-red-500 focus:ring-red-500/50'
                                    : 'border-white/10 focus:ring-accent-warm/50'
                                }`}
                        />
                        <button
                            onClick={() => setShowKey(!showKey)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-200 transition-colors"
                        >
                            {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                    </div>

                    {/* Validation message */}
                    {validationStatus === 'invalid' && (
                        <p className="text-xs text-red-400 mb-4 font-mono">
                            Invalid API key. Please check and try again.
                        </p>
                    )}

                    {/* Save button */}
                    <button
                        onClick={handleSave}
                        disabled={!apiKey.trim() || isSaving}
                        className={`w-full py-3 rounded-xl font-mono text-sm transition-all flex items-center justify-center gap-2 ${!apiKey.trim() || isSaving
                            ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                            : validationStatus === 'valid'
                                ? 'bg-accent-rest text-sanctuary'
                                : 'bg-accent-warm text-sanctuary hover:bg-accent-warm/80'
                            }`}
                    >
                        {isValidating ? (
                            <>
                                <motion.div
                                    animate={{ rotate: 360 }}
                                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                                    className="w-4 h-4 border-2 border-sanctuary border-t-transparent rounded-full"
                                />
                                Validating...
                            </>
                        ) : validationStatus === 'valid' ? (
                            <>
                                <Check className="w-4 h-4" />
                                Saved!
                            </>
                        ) : (
                            'Save Key'
                        )}
                    </button>

                    {/* Help link */}
                    <a
                        href="https://aistudio.google.com/app/apikey"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1 mt-4 text-xs text-gray-500 hover:text-accent-warm transition-colors"
                    >
                        Get a free API key
                        <ExternalLink className="w-3 h-3" />
                    </a>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}

export default ApiKeySettings;
