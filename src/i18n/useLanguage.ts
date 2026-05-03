/**
 * useLanguage Hook
 * Manages language preference with Zustand store for shared state + Chrome storage persistence
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
    type Language,
    type Translations,
    translations,
    DEFAULT_LANGUAGE
} from './translations';

// Chrome storage adapter
const chromeStorage = {
    getItem: async (name: string): Promise<string | null> => {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
            const result = await chrome.storage.local.get(name);
            return result[name] ? JSON.stringify(result[name]) : null;
        }
        return localStorage.getItem(name);
    },
    setItem: async (name: string, value: string): Promise<void> => {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
            await chrome.storage.local.set({ [name]: JSON.parse(value) });
        } else {
            localStorage.setItem(name, value);
        }
    },
    removeItem: async (name: string): Promise<void> => {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
            await chrome.storage.local.remove(name);
        } else {
            localStorage.removeItem(name);
        }
    },
};

// Zustand store for language state (shared across all components)
interface LanguageState {
    lang: Language;
    setLanguage: (lang: Language) => void;
}

const useLanguageStore = create<LanguageState>()(
    persist(
        (set) => ({
            lang: DEFAULT_LANGUAGE,
            setLanguage: (lang) => set({ lang }),
        }),
        {
            name: 'sanctuary-language',
            storage: createJSONStorage(() => chromeStorage),
        }
    )
);

// Hook that provides translations based on current language
interface UseLanguageReturn {
    lang: Language;
    t: Translations;
    setLanguage: (lang: Language) => void;
}

export function useLanguage(): UseLanguageReturn {
    const lang = useLanguageStore((s) => s.lang);
    const setLanguage = useLanguageStore((s) => s.setLanguage);

    return {
        lang,
        t: translations[lang],
        setLanguage,
    };
}

export default useLanguage;
