/**
 * Background Service Worker for Sanctuary Chrome Extension
 * Refactored to use modular metricsCollector
 */

import { STORAGE_KEYS } from '../services/storage';
import type { MetricsState } from '../types';
import {
    createDefaultMetricsState,
    handleTabActivation,
    handleIdleStateChange,
    resetCheckInMetrics as resetMetrics,
    resetDailyMetrics as resetDaily,
    getComputedMetrics,
    loadMetricsState,
    saveMetricsState,
    loadFocusConfig,
} from './metricsCollector';

// ============================================
// Metrics State (in-memory, synced to storage)
// ============================================

let metricsState: MetricsState = createDefaultMetricsState();

// ============================================
// Initialization
// ============================================

async function initMetrics() {
    try {
        metricsState = await loadMetricsState();

        // Reset if new day
        const hoursSinceSession = (Date.now() - metricsState.sessionStartedAt) / (1000 * 60 * 60);
        if (hoursSinceSession >= 24) {
            metricsState = resetDaily(metricsState);
        }
    } catch (error) {
        console.error('[Sanctuary BG] Init error:', error);
    }

    // Get current tab
    try {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tabs[0]?.id) {
            metricsState.currentTabId = tabs[0].id;
            metricsState.lastTabActivatedAt = Date.now();
        }
    } catch {
        // Ignore
    }

    console.log('[Sanctuary BG] Metrics initialized');
}

// ============================================
// Tab Switch Tracking
// ============================================

chrome.tabs.onActivated.addListener((activeInfo) => {
    metricsState = handleTabActivation(metricsState, activeInfo.tabId);

    // Save every 10 switches
    if (metricsState.tabSwitchCount % 10 === 0) {
        saveMetricsState(metricsState);
    }
});

// ============================================
// Idle Detection
// ============================================

chrome.idle.setDetectionInterval(300); // 5 minutes

chrome.idle.onStateChanged.addListener((newState) => {
    metricsState = handleIdleStateChange(metricsState, newState);
    saveMetricsState(metricsState);
});

// ============================================
// Check-in Alarms API
// ============================================

const CHECKIN_ALARM_NAME = 'sanctuary-checkin-alarm';
const REST_NUDGE_ALARM_NAME = 'sanctuary-rest-nudge-alarm';
const REST_NUDGE_PERIOD_MINUTES = 5;

async function ensureRestNudgeAlarm() {
    try {
        const existing = await chrome.alarms.get(REST_NUDGE_ALARM_NAME);
        if (!existing) {
            await chrome.alarms.create(REST_NUDGE_ALARM_NAME, {
                periodInMinutes: REST_NUDGE_PERIOD_MINUTES,
            });
            console.log('[Sanctuary BG] Rest nudge alarm initialized');
        }
    } catch (error) {
        console.error('[Sanctuary BG] Failed to initialize rest nudge alarm:', error);
    }
}

async function handleRestNudgeCheck() {
    if (metricsState.workRestState !== 'active') return;

    const continuousWorkMs = Date.now() - metricsState.workStartedAt;
    const twoHoursMs = 2 * 60 * 60 * 1000;

    if (continuousWorkMs >= twoHoursMs && !metricsState.needsRestNudge) {
        metricsState.needsRestNudge = true;
        await saveMetricsState(metricsState);
    }
}

// Create a check-in alarm (exported for use from sidepanel)
export async function createCheckInAlarm(intervalMinutes: number) {
    await chrome.alarms.clear(CHECKIN_ALARM_NAME);
    chrome.alarms.create(CHECKIN_ALARM_NAME, {
        delayInMinutes: intervalMinutes,
        periodInMinutes: intervalMinutes,
    });
    console.log(`[Sanctuary BG] Check-in alarm set for ${intervalMinutes} min`);
}

// Handle alarm triggers
chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === CHECKIN_ALARM_NAME) {
        console.log('[Sanctuary BG] Check-in alarm triggered');

        // Mark check-in as pending in storage
        try {
            const result = await chrome.storage.local.get(STORAGE_KEYS.CHECKIN);
            const data = result[STORAGE_KEYS.CHECKIN] as { state?: { currentSession?: { status: string }; pendingCheckIn?: boolean } } || { state: {} };

            if (data.state?.currentSession?.status === 'active') {
                if (data.state) {
                    data.state.pendingCheckIn = true;
                }
                await chrome.storage.local.set({ [STORAGE_KEYS.CHECKIN]: data });

                // Notify all tabs to trigger Halo glow
                const tabs = await chrome.tabs.query({});
                tabs.forEach(tab => {
                    if (tab.id) {
                        chrome.tabs.sendMessage(tab.id, { type: 'CHECKIN_DUE' }).catch(() => { });
                    }
                });
            }
        } catch (error) {
            console.error('[Sanctuary BG] Alarm handler error:', error);
        }
        return;
    }

    if (alarm.name === REST_NUDGE_ALARM_NAME) {
        await handleRestNudgeCheck();
    }
});

// ============================================
// Hybrid Popup/SidePanel Management
// ============================================

// Storage key for view preference
const VIEW_PREF_KEY = 'viewPreference'; // 'popup' | 'sidepanel'

/**
 * Update action behavior based on onboarding state and user preference
 * - Onboarding incomplete: Always open SidePanel
 * - Onboarding complete + Pref=Popup: Open as Popup
 * - Onboarding complete + Pref=SidePanel: Open SidePanel
 */
async function updateActionBehavior() {
    try {
        const result = await chrome.storage.local.get([STORAGE_KEYS.ONBOARDING, VIEW_PREF_KEY]);
        const onboardingData = result[STORAGE_KEYS.ONBOARDING] as { state?: { state?: string } } | undefined;
        const viewPref = result[VIEW_PREF_KEY] as string | undefined;

        const onboardingComplete = onboardingData?.state?.state === 'complete';

        if (!onboardingComplete) {
            // Onboarding not complete: Use SidePanel (no popup)
            await chrome.action.setPopup({ popup: '' });
            console.log('[Sanctuary BG] Action mode: SidePanel (onboarding)');
        } else if (viewPref === 'sidepanel') {
            // User prefers SidePanel
            await chrome.action.setPopup({ popup: '' });
            console.log('[Sanctuary BG] Action mode: SidePanel (user pref)');
        } else {
            // Default to Popup after onboarding
            await chrome.action.setPopup({ popup: 'index.html' });
            console.log('[Sanctuary BG] Action mode: Popup');
        }
    } catch (error) {
        console.error('[Sanctuary BG] updateActionBehavior error:', error);
    }
}

// Handle action click (only fires when popup is empty)
chrome.action.onClicked.addListener((tab) => {
    if (tab.id) {
        chrome.sidePanel.open({ tabId: tab.id });
    }
});

// Listen for storage changes to update action behavior
chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local') {
        if (changes[STORAGE_KEYS.ONBOARDING] || changes[VIEW_PREF_KEY]) {
            updateActionBehavior();
        }
    }
});

// ============================================
// Auto-Terminate Stale Sessions on Browser Startup
// ============================================

chrome.runtime.onStartup.addListener(async () => {
    await initMetrics();
    await ensureRestNudgeAlarm();

    try {
        const result = await chrome.storage.local.get(STORAGE_KEYS.CHECKIN);
        const data = result[STORAGE_KEYS.CHECKIN] as {
            state?: {
                currentSession?: {
                    id: string;
                    status: string;
                    lastCheckInAt: number;
                    endedAt?: number;
                };
                sessions?: Array<{ id: string; status: string; endedAt?: number }>;
                showResumePrompt?: boolean
            }
        } | undefined;

        if (data?.state?.currentSession) {
            const session = data.state.currentSession;
            // If session was active or paused when browser closed, auto-terminate it
            if (session.status === 'active' || session.status === 'paused') {
                console.log('[Sanctuary BG] Auto-terminating stale session:', session.id);

                // Mark session as ended
                const endTime = session.lastCheckInAt + (5 * 60 * 1000); // Assume ended 5 min after last check-in
                data.state.currentSession = {
                    ...session,
                    status: 'ended',
                    endedAt: endTime,
                };

                // Update the session in sessions array too
                if (data.state.sessions) {
                    data.state.sessions = data.state.sessions.map(s =>
                        s.id === session.id ? { ...s, status: 'ended', endedAt: endTime } : s
                    );
                }

                // Clear current session
                data.state.currentSession = null as unknown as typeof session;
                data.state.showResumePrompt = false;

                await chrome.storage.local.set({ [STORAGE_KEYS.CHECKIN]: data });

                // Also clear any pending alarms
                await chrome.alarms.clear(CHECKIN_ALARM_NAME);

                console.log('[Sanctuary BG] Stale session terminated successfully');
            }
        }
    } catch (error) {
        console.error('[Sanctuary BG] Error auto-terminating session:', error);
    }
});

// ============================================
// Message Handling
// ============================================

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'GET_METRICS') {
        loadFocusConfig().then((config) => {
            getComputedMetrics(metricsState, config).then(sendResponse);
        });
        return true;
    }

    if (message.type === 'GET_TAB_METRICS') {
        loadFocusConfig().then((config) => {
            getComputedMetrics(metricsState, config).then((metrics) => {
                sendResponse({
                    tabCount: metrics.tabCount,
                    tabSwitchRate: metrics.tabSwitchRate,
                    entropy: metrics.entropy,
                    focusState: metrics.focusState,
                });
            });
        });
        return true;
    }

    if (message.type === 'RESET_TAB_COUNTER' || message.type === 'RESET_CHECKIN_METRICS') {
        metricsState = resetMetrics(metricsState);
        sendResponse({ success: true });
        return false;
    }

    if (message.type === 'START_CHECKIN_ALARM') {
        const intervalMinutes = message.intervalMinutes || 10;
        createCheckInAlarm(intervalMinutes);
        sendResponse({ success: true });
        return false;
    }

    if (message.type === 'STOP_CHECKIN_ALARM') {
        chrome.alarms.clear('sanctuary-checkin-alarm');
        console.log('[Sanctuary BG] Check-in alarm stopped');
        sendResponse({ success: true });
        return false;
    }

    if (message.type === 'CLEAR_REST_NUDGE') {
        metricsState.needsRestNudge = false;
        metricsState.lastNudgeShownAt = Date.now();
        saveMetricsState(metricsState);
        sendResponse({ success: true });
        return false;
    }

    if (message.type === 'CHECK_AUDIO') {
        chrome.tabs.query({ audible: true }).then((tabs) => {
            sendResponse({ isAudible: tabs.length > 0, audibleCount: tabs.length });
        });
        return true;
    }

    if (message.type === 'OPEN_SIDE_PANEL') {
        if (sender.tab?.id) {
            chrome.sidePanel.open({ tabId: sender.tab.id }).catch((error) => {
                console.error('[Sanctuary BG] Failed to open side panel:', error);
            });
        }
        sendResponse({ success: true });
        return false;
    }

    if (message.type === 'TOGGLE_REST') {
        chrome.storage.local.get('sanctuary-energy-storage', (result) => {
            const data = (result['sanctuary-energy-storage'] || { state: {} }) as { state: { isResting?: boolean } };
            data.state.isResting = message.value;
            chrome.storage.local.set({ 'sanctuary-energy-storage': data });
        });
        sendResponse({ success: true });
        return false;
    }

    return false;
});

// ============================================
// Initialize on Load
// ============================================

initMetrics();
updateActionBehavior(); // Set hybrid popup/sidepanel based on onboarding state
ensureRestNudgeAlarm();
console.log('[Sanctuary BG] ✓ Background service worker loaded (Modular v2)');
