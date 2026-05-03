/**
 * Content Script Bridge for Sanctuary
 * Mounts the Halo component for voluntary check-ins
 * Replaces forced check-in popups with persistent Halo indicator
 */

import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { Halo } from './Halo';

// Storage keys
const CHECKIN_STORAGE_KEY = 'sanctuary-checkin-storage';

// State tracking
let haloMounted = false;
let shadowRoot: ShadowRoot | null = null;
let reactRoot: Root | null = null;

interface CheckInStorageState {
    currentSession: {
        id: string;
        status: 'active' | 'paused' | 'ended';
        intervalMinutes: number;
        lastCheckInAt: number;
    } | null;
    pendingCheckIn?: boolean;
}

interface CheckInStorageData {
    state: CheckInStorageState;
    version?: number;
}

// Check if extension context is still valid
function isContextValid(): boolean {
    try {
        return !!chrome.runtime?.id;
    } catch {
        return false;
    }
}

// Check if there's an active session (Halo should be visible)
function hasActiveSession(data: CheckInStorageData | undefined): boolean {
    if (!data?.state?.currentSession) return false;
    return data.state.currentSession.status === 'active';
}

// Mount the Halo component
function mountHalo() {
    if (haloMounted || !isContextValid()) {
        return;
    }

    try {
        // Remove any existing container
        let container = document.getElementById('sanctuary-halo-container');
        if (container) {
            container.remove();
        }

        container = document.createElement('div');
        container.id = 'sanctuary-halo-container';
        document.body.appendChild(container);

        shadowRoot = container.attachShadow({ mode: 'open' });

        const styles = document.createElement('style');
        styles.textContent = `
            * { margin: 0; padding: 0; box-sizing: border-box; }
            :host { all: initial; }
        `;
        shadowRoot.appendChild(styles);

        const mountPoint = document.createElement('div');
        shadowRoot.appendChild(mountPoint);

        reactRoot = createRoot(mountPoint);
        reactRoot.render(<Halo />);

        haloMounted = true;
        console.log('[Sanctuary] Halo mounted');
    } catch (error) {
        console.error('[Sanctuary] Halo mount error:', error);
        cleanup();
    }
}

// Cleanup resources
function cleanup() {
    unmountHalo();
}

// Unmount the Halo
function unmountHalo() {
    try {
        if (reactRoot) {
            reactRoot.unmount();
            reactRoot = null;
        }
    } catch {
        // Ignore unmount errors
    }

    const container = document.getElementById('sanctuary-halo-container');
    if (container) {
        container.remove();
    }

    haloMounted = false;
    shadowRoot = null;
}

// Initialize
function init() {
    const protocol = window.location.protocol;
    if (protocol === 'chrome-extension:' || protocol === 'edge:' || protocol === 'about:') {
        return;
    }

    if (!isContextValid()) return;

    try {
        // Listen for storage changes
        chrome.storage.onChanged.addListener((changes, areaName) => {
            if (!isContextValid()) {
                cleanup();
                return;
            }
            if (areaName !== 'local') return;

            if (changes[CHECKIN_STORAGE_KEY]) {
                const newValue = changes[CHECKIN_STORAGE_KEY].newValue as CheckInStorageData | undefined;

                if (hasActiveSession(newValue)) {
                    mountHalo();
                } else {
                    unmountHalo();
                }
            }
        });

        // Check initial state
        chrome.storage.local.get(CHECKIN_STORAGE_KEY, (result) => {
            if (chrome.runtime.lastError) return;
            const data = result[CHECKIN_STORAGE_KEY] as CheckInStorageData | undefined;
            if (hasActiveSession(data)) {
                // Small delay to ensure page is ready
                setTimeout(mountHalo, 300);
            }
        });

        // Listen for messages from background
        chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
            if (!isContextValid()) return false;

            if (message.type === 'MOUNT_HALO') {
                mountHalo();
                sendResponse({ success: true });
            } else if (message.type === 'UNMOUNT_HALO') {
                unmountHalo();
                sendResponse({ success: true });
            }
            return false;
        });

        console.log('[Sanctuary] Content script ready (Halo mode)');
    } catch (error) {
        console.log('[Sanctuary] Init error:', error);
    }
}

init();
