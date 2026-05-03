import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Settings, Maximize2, Minimize2 } from 'lucide-react';
import { DevResetButton } from './components/DevResetButton';
import { useEnergyStore } from './features/monitor';
import {
    WelcomeView,
    ProfileForm,
    PermissionsScreen,
    Questionnaire,
    CalibrationReadyScreen,
    CalibrationCheckIn,
    CalibrationWaiting,
    CalibrationSuccess,
    useOnboardingStore
} from './features/onboarding';
import { SpiritContainer } from './features/spirit';
import {
    useCheckInStore,
    SetupFlow,
    CheckInPrompt,
    SessionControls,
    DataViewer,
    ResumePrompt
} from './features/checkin';
import { ApiKeySettings } from './components/ApiKeySettings';
import { DebugPanel } from './components/DebugPanel';
import { FocusInsights } from './components/FocusInsights';
import { useLanguage } from './i18n';
import { useSpiritGuide } from './hooks/useAsianMom';
import './index.css';

// Asian Mom Message Bubble
function MomMessage({ message, onDismiss }: { message: string; onDismiss: () => void }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="glass-card p-2 mb-2 border-l-2 border-accent-warm cursor-pointer hover:bg-white/5 transition-colors"
            onClick={onDismiss}
        >
            <div className="flex items-start gap-1.5">
                <span className="text-sm">👩‍👧</span>
                <div className="flex-1">
                    <p className="text-[10px] text-gray-300 font-mono leading-snug">{message}</p>
                </div>
            </div>
        </motion.div>
    );
}

// Panel size options
type PanelSize = 'compact' | 'comfortable' | 'spacious';
const PANEL_SIZE_KEY = 'sanctuary-panel-size';

const panelSizeClasses: Record<PanelSize, { container: string; spacing: string; text: string }> = {
    compact: { container: 'p-2', spacing: 'mb-1 gap-1', text: 'text-[10px]' },
    comfortable: { container: 'p-3', spacing: 'mb-2 gap-2', text: 'text-xs' },
    spacious: { container: 'p-4', spacing: 'mb-3 gap-3', text: 'text-sm' },
};

export function SidePanel() {
    const { userMode } = useEnergyStore();
    const [showProfileForm, setShowProfileForm] = useState(false);
    const [showApiKeySettings, setShowApiKeySettings] = useState(false);
    const [panelSize, setPanelSize] = useState<PanelSize>('compact');

    // Load panel size preference
    useEffect(() => {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
            chrome.storage.local.get(PANEL_SIZE_KEY).then(result => {
                if (result[PANEL_SIZE_KEY]) {
                    setPanelSize(result[PANEL_SIZE_KEY] as PanelSize);
                }
            });
        }
    }, []);

    // Save panel size preference
    const cyclePanelSize = () => {
        const sizes: PanelSize[] = ['compact', 'comfortable', 'spacious'];
        const currentIndex = sizes.indexOf(panelSize);
        const nextSize = sizes[(currentIndex + 1) % sizes.length];
        setPanelSize(nextSize);
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
            chrome.storage.local.set({ [PANEL_SIZE_KEY]: nextSize });
        }
    };

    const sizeClasses = panelSizeClasses[panelSize];

    // New onboarding store
    const onboardingState = useOnboardingStore((s) => s.state);
    const calibration = useOnboardingStore((s) => s.calibration);

    // Language
    const { t } = useLanguage();

    // Check-in store
    const currentSession = useCheckInStore((s) => s.currentSession);
    const pendingCheckIn = useCheckInStore((s) => s.pendingCheckIn);
    const showResumePrompt = useCheckInStore((s) => s.showResumePrompt);
    const setShowResumePrompt = useCheckInStore((s) => s.setShowResumePrompt);

    // Spirit Guide AI hook
    const { message: momMessage, isLoading: momLoading, clearMessage } = useSpiritGuide();

    // Check for resume prompt on mount
    useEffect(() => {
        if (currentSession && (currentSession.status === 'active' || currentSession.status === 'paused')) {
            // Check if we should show resume prompt (e.g., after browser restart)
            const timeSinceLastCheckIn = Date.now() - currentSession.lastCheckInAt;
            const intervalMs = currentSession.intervalMinutes * 60 * 1000;

            // If more than 2x the interval has passed, show resume prompt
            if (timeSinceLastCheckIn > intervalMs * 2 && currentSession.status === 'paused') {
                setShowResumePrompt(true);
            }
        }
    }, [currentSession, setShowResumePrompt]);

    // Onboarding flow - check new onboarding state first
    if (onboardingState === 'fresh_install' || onboardingState === 'welcome') {
        return <><WelcomeView /><DevResetButton /></>;
    }

    if (onboardingState === 'permissions') {
        return <><PermissionsScreen /><DevResetButton /></>;
    }

    if (onboardingState === 'questionnaire') {
        return <><Questionnaire /><DevResetButton /></>;
    }

    // Calibration: show ready screen if not started, else show success when complete
    if (onboardingState === 'calibration') {
        const checkInsCompleted = calibration.checkInsCompleted;
        const isActive = calibration.isActive;
        const nextCheckInDue = calibration.nextCheckInDue;

        // If calibration is done (6 check-ins), show success
        if (checkInsCompleted >= 6) {
            return <><CalibrationSuccess /><DevResetButton /></>;
        }

        // If calibration hasn't started yet, show ready screen
        if (!isActive && checkInsCompleted === 0) {
            return <><CalibrationReadyScreen /><DevResetButton /></>;
        }

        // During active calibration, check if next check-in is due
        // Note: Checking nextCheckInDue directly - if null or in past, show check-in
        // eslint-disable-next-line react-hooks/purity
        const isCheckInDue = !nextCheckInDue || nextCheckInDue <= Date.now();

        if (isCheckInDue) {
            // Show check-in form
            return (
                <>
                    <CalibrationCheckIn
                        checkInNumber={checkInsCompleted + 1}
                        onComplete={() => {
                            // State updates automatically
                        }}
                    />
                    <DevResetButton />
                </>
            );
        } else {
            // Show waiting screen with countdown
            return <><CalibrationWaiting /><DevResetButton /></>;
        }
    }

    // ============================================
    // Completed Onboarding - Show Main Dashboard
    // ============================================
    // NOTE: This check MUST come before the legacy userMode check below,
    // otherwise users who complete onboarding will be redirected to WelcomeView.
    if (onboardingState === 'complete') {
        // Fall through to render main content below
    }
    // Legacy: OLD user mode check (for backwards compatibility during migration)
    else if (userMode === 'new') {
        if (showProfileForm) {
            return <ProfileForm onBack={() => setShowProfileForm(false)} />;
        }
        // Redirect old users to new onboarding
        return <WelcomeView />;
    }

    // Determine what to show in the main content area
    const renderMainContent = () => {
        // Show resume prompt if needed
        if (showResumePrompt && currentSession) {
            return <ResumePrompt />;
        }

        // Show check-in prompt if pending
        if (pendingCheckIn && currentSession) {
            return <CheckInPrompt />;
        }

        // Show session controls if active session
        if (currentSession && currentSession.status !== 'ended') {
            return <SessionControls />;
        }

        // Show setup flow if no active session
        return <SetupFlow />;
    };

    // EGG mode or ACTIVE mode - both use the new check-in system
    return (
        <div className={`min-h-screen bg-sanctuary ${sizeClasses.container} flex flex-col transition-all duration-200`}>
            {/* Header with Settings */}
            <header className={`flex items-center justify-center ${sizeClasses.spacing} relative`}>
                {/* Size toggle */}
                <button
                    onClick={cyclePanelSize}
                    className="absolute left-0 p-1 text-gray-400 hover:text-accent-warm transition-colors"
                    title={`Panel size: ${panelSize}`}
                >
                    {panelSize === 'compact' ? (
                        <Minimize2 className="w-3 h-3" />
                    ) : (
                        <Maximize2 className="w-3 h-3" />
                    )}
                </button>
                <div className="text-center">
                    <h1 className={`${sizeClasses.text} font-bold text-gray-100`}>{t.appName}</h1>
                    <p className="text-[8px] text-gray-500">
                        {currentSession ? t.sessionInProgress : t.readyToStart}
                    </p>
                </div>
                <button
                    onClick={() => setShowApiKeySettings(true)}
                    className="absolute right-0 p-1 text-gray-400 hover:text-accent-warm transition-colors"
                    title={t.settings}
                >
                    <Settings className="w-3 h-3" />
                </button>
            </header>

            {/* Asian Mom Message */}
            {momMessage && (
                <MomMessage message={momMessage} onDismiss={clearMessage} />
            )}

            {/* Loading indicator for AI */}
            {momLoading && (
                <div className="glass-card p-1.5 mb-2 flex items-center justify-center gap-1.5">
                    <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                        className="w-2.5 h-2.5 border-2 border-accent-warm border-t-transparent rounded-full"
                    />
                    <span className="text-[9px] text-gray-400 font-mono">Thinking...</span>
                </div>
            )}

            {/* Spirit status bar - always visible, compact */}
            <SpiritContainer className="mb-2" />

            {/* Main Check-in Content */}
            <div className="mb-2">
                {renderMainContent()}
            </div>

            {/* Data Viewer (Transparency) */}
            <DataViewer />

            {/* Focus Insights - ML Metrics (only when session active) */}
            {currentSession && currentSession.status !== 'ended' && (
                <div className="mb-2">
                    <FocusInsights />
                </div>
            )}            {/* API Key Settings Modal */}
            <ApiKeySettings
                isOpen={showApiKeySettings}
                onClose={() => setShowApiKeySettings(false)}
            />

            {/* Debug Panel (dev mode) */}
            <DebugPanel />

            {/* Dev Reset Button */}
            <DevResetButton />
        </div>
    );
}

export default SidePanel;
