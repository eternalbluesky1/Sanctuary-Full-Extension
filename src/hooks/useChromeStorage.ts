import { useState, useEffect, useCallback } from 'react';

type StorageKey = string;
type StorageValue = unknown;

interface ChromeStorageOptions<T> {
    key: StorageKey;
    defaultValue: T;
    area?: 'local' | 'sync';
}

/**
 * Hook for syncing state with chrome.storage
 * Works in extension context, falls back to localStorage in development
 */
export function useChromeStorage<T extends StorageValue>({
    key,
    defaultValue,
    area = 'local',
}: ChromeStorageOptions<T>): [T, (value: T | ((prev: T) => T)) => void, boolean] {
    const [value, setValue] = useState<T>(defaultValue);
    const [isLoading, setIsLoading] = useState(true);

    // Load initial value
    useEffect(() => {
        const loadValue = async () => {
            try {
                if (typeof chrome !== 'undefined' && chrome.storage?.[area]) {
                    const result = await chrome.storage[area].get(key);
                    if (result[key] !== undefined) {
                        setValue(result[key] as T);
                    }
                } else {
                    // Fallback to localStorage for development
                    const stored = localStorage.getItem(key);
                    if (stored) {
                        setValue(JSON.parse(stored) as T);
                    }
                }
            } catch (error) {
                console.error(`Failed to load ${key} from storage:`, error);
            } finally {
                setIsLoading(false);
            }
        };

        loadValue();
    }, [key, area]);

    // Listen for external changes
    useEffect(() => {
        if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
            const handleChange = (
                changes: { [key: string]: chrome.storage.StorageChange },
                areaName: string
            ) => {
                if (areaName === area && changes[key]) {
                    setValue(changes[key].newValue as T);
                }
            };

            chrome.storage.onChanged.addListener(handleChange);
            return () => chrome.storage.onChanged.removeListener(handleChange);
        }
    }, [key, area]);

    // Update function
    const updateValue = useCallback(
        async (newValue: T | ((prev: T) => T)) => {
            const resolvedValue =
                typeof newValue === 'function'
                    ? (newValue as (prev: T) => T)(value)
                    : newValue;

            setValue(resolvedValue);

            try {
                if (typeof chrome !== 'undefined' && chrome.storage?.[area]) {
                    await chrome.storage[area].set({ [key]: resolvedValue });
                } else {
                    // Fallback to localStorage
                    localStorage.setItem(key, JSON.stringify(resolvedValue));
                }
            } catch (error) {
                console.error(`Failed to save ${key} to storage:`, error);
            }
        },
        [key, area, value]
    );

    return [value, updateValue, isLoading];
}

export default useChromeStorage;
