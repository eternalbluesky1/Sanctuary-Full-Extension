/**
 * Storage Abstraction
 * Chrome storage adapter with fallback to localStorage
 * Enables testability by abstracting Chrome-specific APIs
 */

// ============================================
// Storage Interface
// ============================================

export interface StorageAdapter {
    get<T>(key: string): Promise<T | null>;
    set<T>(key: string, value: T): Promise<void>;
    remove(key: string): Promise<void>;
    getMultiple<T extends Record<string, unknown>>(keys: string[]): Promise<Partial<T>>;
}

// ============================================
// Chrome Storage Implementation
// ============================================

export const chromeStorage: StorageAdapter = {
    async get<T>(key: string): Promise<T | null> {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
            return new Promise((resolve) => {
                chrome.storage.local.get(key, (result) => {
                    resolve((result[key] ?? null) as T | null);
                });
            });
        }
        // Fallback to localStorage
        const item = localStorage.getItem(key);
        return item ? (JSON.parse(item) as T) : null;
    },

    async set<T>(key: string, value: T): Promise<void> {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
            return new Promise((resolve) => {
                chrome.storage.local.set({ [key]: value }, resolve);
            });
        }
        localStorage.setItem(key, JSON.stringify(value));
    },

    async remove(key: string): Promise<void> {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
            return new Promise((resolve) => {
                chrome.storage.local.remove(key, resolve);
            });
        }
        localStorage.removeItem(key);
    },

    async getMultiple<T extends Record<string, unknown>>(keys: string[]): Promise<Partial<T>> {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
            return new Promise((resolve) => {
                chrome.storage.local.get(keys, (result) => {
                    resolve(result as Partial<T>);
                });
            });
        }
        const result: Partial<T> = {};
        for (const key of keys) {
            const item = localStorage.getItem(key);
            if (item) {
                (result as Record<string, unknown>)[key] = JSON.parse(item);
            }
        }
        return result;
    },
};

// ============================================
// Memory Storage Implementation (for testing)
// ============================================

export function createMemoryStorage(): StorageAdapter {
    const store = new Map<string, unknown>();

    return {
        async get<T>(key: string): Promise<T | null> {
            return (store.get(key) as T) ?? null;
        },

        async set<T>(key: string, value: T): Promise<void> {
            store.set(key, value);
        },

        async remove(key: string): Promise<void> {
            store.delete(key);
        },

        async getMultiple<T extends Record<string, unknown>>(keys: string[]): Promise<Partial<T>> {
            const result: Partial<T> = {};
            for (const key of keys) {
                const value = store.get(key);
                if (value !== undefined) {
                    (result as Record<string, unknown>)[key] = value;
                }
            }
            return result;
        },
    };
}

// ============================================
// Storage Keys
// ============================================

export const STORAGE_KEYS = {
    CHECKIN: 'sanctuary-checkin-storage',
    ONBOARDING: 'sanctuary-onboarding-storage',
    METRICS: 'sanctuary-metrics-storage',
    ML_STATE: 'sanctuary-ml-state',
    CONTEXT_PROFILE: 'sanctuary-context-profile',
    QUESTIONNAIRE: 'sanctuary-questionnaire',
    API_KEY: 'sanctuary-gemini-api-key',
    FOCUS_CONFIG: 'sanctuary-focus-config',
} as const;

// ============================================
// Default Export
// ============================================

export default chromeStorage;
