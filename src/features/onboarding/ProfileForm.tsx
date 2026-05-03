import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Clock, Moon, Shield } from 'lucide-react';
import { useEnergyStore } from '../monitor';
import { cn } from '../../utils';

interface ProfileFormProps {
    onBack: () => void;
}

export function ProfileForm({ onBack }: ProfileFormProps) {
    const { setUserData } = useEnergyStore();
    const [wakeTime, setWakeTime] = useState('07:00');
    const [sleepTime, setSleepTime] = useState('23:00');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setUserData({ wakeTime, sleepTime });
    };

    return (
        <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex flex-col min-h-screen p-6 bg-sanctuary"
        >
            {/* Header */}
            <button
                onClick={onBack}
                className="flex items-center gap-2 text-gray-400 hover:text-gray-200 transition-colors mb-6"
            >
                <ArrowLeft className="w-4 h-4" />
                <span className="text-sm font-mono">Back</span>
            </button>

            <h2 className="text-xl font-bold text-gray-100 mb-2">Your Rhythm</h2>
            <p className="text-sm text-gray-400 mb-6 font-mono">
                Tell me your daily schedule
            </p>

            {/* Form */}
            <form onSubmit={handleSubmit} className="flex-1 flex flex-col">
                <div className="space-y-4 flex-1">
                    {/* Wake Time */}
                    <div className="glass-card p-4">
                        <label className="flex items-center gap-2 text-sm text-gray-300 mb-2">
                            <Clock className="w-4 h-4 text-accent-warm" />
                            <span className="font-mono">Wake Time</span>
                        </label>
                        <input
                            type="time"
                            value={wakeTime}
                            onChange={(e) => setWakeTime(e.target.value)}
                            className={cn(
                                'w-full px-3 py-2 rounded-lg',
                                'bg-sanctuary border border-white/10',
                                'text-gray-200 font-mono text-lg',
                                'focus:outline-none focus:border-accent-warm/50'
                            )}
                        />
                    </div>

                    {/* Sleep Time */}
                    <div className="glass-card p-4">
                        <label className="flex items-center gap-2 text-sm text-gray-300 mb-2">
                            <Moon className="w-4 h-4 text-accent-rest" />
                            <span className="font-mono">Sleep Time</span>
                        </label>
                        <input
                            type="time"
                            value={sleepTime}
                            onChange={(e) => setSleepTime(e.target.value)}
                            className={cn(
                                'w-full px-3 py-2 rounded-lg',
                                'bg-sanctuary border border-white/10',
                                'text-gray-200 font-mono text-lg',
                                'focus:outline-none focus:border-accent-rest/50'
                            )}
                        />
                    </div>
                </div>

                {/* Privacy Notice */}
                <div className="flex items-start gap-2 text-gray-500 mb-4 mt-6">
                    <Shield className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <p className="text-xs font-mono">
                        Data stays on your device. We never collect or transmit your information.
                    </p>
                </div>

                {/* Submit */}
                <motion.button
                    type="submit"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={cn(
                        'w-full py-3 px-4 rounded-xl font-mono text-sm',
                        'bg-accent-rest text-sanctuary font-medium',
                        'transition-all hover:shadow-lg hover:shadow-accent-rest/20'
                    )}
                >
                    Start My Journey
                </motion.button>
            </form>
        </motion.div>
    );
}

export default ProfileForm;
