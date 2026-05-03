/**
 * TestDataGenerator Component
 * Configurable test data generation for analytics testing
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Database, Shuffle, ChevronDown, ChevronUp } from 'lucide-react';
import { useCheckInStore } from '../features/checkin/useCheckInStore';

// ============================================
// Types
// ============================================

export interface TestDataConfig {
    entryCount: number;                    // 1-50
    tirednessRange: [number, number];      // [min, max] within 1-10
    tensionRange: [number, number];        // [min, max] within 1-10
    timeSpanMinutes: number;               // Spread entries over this time
    includeContextWords: boolean;
    includeTabMetrics: boolean;
}

const DEFAULT_CONFIG: TestDataConfig = {
    entryCount: 10,
    tirednessRange: [3, 8],
    tensionRange: [2, 7],
    timeSpanMinutes: 60,
    includeContextWords: true,
    includeTabMetrics: true,
};

// ============================================
// Component
// ============================================

export function TestDataGenerator() {
    const [isExpanded, setIsExpanded] = useState(false);
    const [config, setConfig] = useState<TestDataConfig>(DEFAULT_CONFIG);
    const [generated, setGenerated] = useState(false);

    const injectConfigurableTestData = useCheckInStore((s) => s.injectConfigurableTestData);

    const handleGenerate = () => {
        injectConfigurableTestData(config);
        setGenerated(true);
        setTimeout(() => setGenerated(false), 2000);
    };

    const updateConfig = <K extends keyof TestDataConfig>(key: K, value: TestDataConfig[K]) => {
        setConfig(prev => ({ ...prev, [key]: value }));
    };

    return (
        <div className="bg-black/30 rounded-lg overflow-hidden">
            {/* Header */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full px-2 py-1.5 flex items-center justify-between text-[10px] font-bold text-gray-300 hover:bg-white/5"
            >
                <span className="flex items-center gap-1">
                    <Database className="w-3 h-3 text-green-400" />
                    🧪 Test Data Generator
                </span>
                {isExpanded ? <ChevronUp className="w-2.5 h-2.5" /> : <ChevronDown className="w-2.5 h-2.5" />}
            </button>

            {/* Content */}
            {isExpanded && (
                <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="px-2 pb-2 space-y-2"
                >
                    {/* Entry Count */}
                    <div>
                        <label className="text-[9px] text-gray-500 block mb-0.5">
                            Entry Count: <span className="text-green-400">{config.entryCount}</span>
                        </label>
                        <input
                            title="Entry Count"
                            type="range"
                            min={1}
                            max={50}
                            value={config.entryCount}
                            onChange={(e) => updateConfig('entryCount', parseInt(e.target.value))}
                            className="w-full h-1 bg-gray-700 rounded appearance-none cursor-pointer"
                        />
                    </div>

                    {/* Tiredness Range */}
                    <div>
                        <label className="text-[9px] text-gray-500 block mb-0.5">
                            Tiredness Range: <span className="text-amber-400">{config.tirednessRange[0]} - {config.tirednessRange[1]}</span>
                        </label>
                        <div className="flex gap-1">
                            <input
                                title="Min Tiredness"
                                type="number"
                                min={1}
                                max={10}
                                value={config.tirednessRange[0]}
                                onChange={(e) => updateConfig('tirednessRange', [parseInt(e.target.value), config.tirednessRange[1]])}
                                className="w-12 px-1 py-0.5 text-[9px] bg-black/50 border border-white/10 rounded text-gray-200"
                            />
                            <span className="text-gray-500 text-[9px]">to</span>
                            <input
                                title="Max Tiredness"
                                type="number"
                                min={1}
                                max={10}
                                value={config.tirednessRange[1]}
                                onChange={(e) => updateConfig('tirednessRange', [config.tirednessRange[0], parseInt(e.target.value)])}
                                className="w-12 px-1 py-0.5 text-[9px] bg-black/50 border border-white/10 rounded text-gray-200"
                            />
                        </div>
                    </div>

                    {/* Tension Range */}
                    <div>
                        <label className="text-[9px] text-gray-500 block mb-0.5">
                            Tension Range: <span className="text-pink-400">{config.tensionRange[0]} - {config.tensionRange[1]}</span>
                        </label>
                        <div className="flex gap-1">
                            <input
                                title="Min Tension"
                                type="number"
                                min={1}
                                max={10}
                                value={config.tensionRange[0]}
                                onChange={(e) => updateConfig('tensionRange', [parseInt(e.target.value), config.tensionRange[1]])}
                                className="w-12 px-1 py-0.5 text-[9px] bg-black/50 border border-white/10 rounded text-gray-200"
                            />
                            <span className="text-gray-500 text-[9px]">to</span>
                            <input
                                title="Max Tension"
                                type="number"
                                min={1}
                                max={10}
                                value={config.tensionRange[1]}
                                onChange={(e) => updateConfig('tensionRange', [config.tensionRange[0], parseInt(e.target.value)])}
                                className="w-12 px-1 py-0.5 text-[9px] bg-black/50 border border-white/10 rounded text-gray-200"
                            />
                        </div>
                    </div>

                    {/* Time Span */}
                    <div>
                        <label className="text-[9px] text-gray-500 block mb-0.5">
                            Time Span: <span className="text-blue-400">{config.timeSpanMinutes}m</span>
                        </label>
                        <input
                            title="Time Span (Minutes)"
                            type="range"
                            min={10}
                            max={480}
                            step={10}
                            value={config.timeSpanMinutes}
                            onChange={(e) => updateConfig('timeSpanMinutes', parseInt(e.target.value))}
                            className="w-full h-1 bg-gray-700 rounded appearance-none cursor-pointer"
                        />
                    </div>

                    {/* Toggles */}
                    <div className="flex gap-2">
                        <label className="flex items-center gap-1 text-[9px] text-gray-400 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={config.includeContextWords}
                                onChange={(e) => updateConfig('includeContextWords', e.target.checked)}
                                className="w-3 h-3"
                            />
                            Context Words
                        </label>
                        <label className="flex items-center gap-1 text-[9px] text-gray-400 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={config.includeTabMetrics}
                                onChange={(e) => updateConfig('includeTabMetrics', e.target.checked)}
                                className="w-3 h-3"
                            />
                            Tab Metrics
                        </label>
                    </div>

                    {/* Generate Button */}
                    <button
                        onClick={handleGenerate}
                        className={`w-full py-1.5 rounded text-[10px] font-bold flex items-center justify-center gap-1 transition-all ${generated
                            ? 'bg-green-500/30 text-green-400 border border-green-500/30'
                            : 'bg-green-500/20 text-green-400 hover:bg-green-500/30 border border-green-500/30'
                            }`}
                    >
                        {generated ? (
                            <>✓ Generated {config.entryCount} entries!</>
                        ) : (
                            <>
                                <Shuffle className="w-3 h-3" />
                                Generate Test Data
                            </>
                        )}
                    </button>
                </motion.div>
            )}
        </div>
    );
}

export default TestDataGenerator;
