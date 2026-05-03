/**
 * Internationalization (i18n) for Sanctuary
 * Supports: English (en), Vietnamese (vi)
 */

export type Language = 'en' | 'vi';

export interface Translations {
    // General
    appName: string;
    settings: string;
    cancel: string;
    apply: string;
    save: string;
    reset: string;
    close: string;

    // Setup Flow
    setupTitle: string;
    setupSubtitle: string;
    selectInterval: string;
    whatWorking: string;
    taskPlaceholder: string;
    initialEnergy: string;
    initialMood: string;
    startSession: string;

    // Energy/Mood Labels -> Tiredness/Tension Labels
    tirednessLabel: string;
    tensionLabel: string;
    exhausted: string; // Keeping these keys generic for now
    energized: string;
    dreadingIt: string;
    excited: string;

    // Check-in Prompt
    checkIn: string;
    whatChanged: string;
    submit: string;
    skipCheckIn: string;

    // Session Controls
    sessionActive: string;
    sessionPaused: string;
    nextIn: string;
    avgEnergy: string; // Keeping key, changing value
    avgMood: string;
    pause: string;
    resume: string;
    modify: string;
    end: string;
    modifySession: string;
    newInterval: string;
    endSessionConfirm: string;

    // Data Viewer
    yourData: string;
    sessions: string;
    entries: string;
    viewRaw: string;
    exportJson: string;
    clearData: string;
    clearDataConfirm: string;

    // Resume Prompt
    resumeSession: string;
    previousSessionFound: string;
    resumeBtn: string;
    endBtn: string;

    // Intervals
    interval1m: string;
    interval2m: string;
    interval5m: string;
    interval15m: string;
    interval30m: string;
    interval45m: string;
    interval1h: string;
    interval2h: string;

    // Status
    readyToStart: string;
    sessionInProgress: string;
    resetEverything: string;
    resetConfirm: string;

    // Language
    language: string;
    english: string;
    vietnamese: string;
}

export const translations: Record<Language, Translations> = {
    en: {
        // General
        appName: '🏯 Sanctuary',
        settings: 'Settings',
        cancel: 'Cancel',
        apply: 'Apply',
        save: 'Save',
        reset: 'Reset',
        close: 'Close',

        // Setup Flow
        setupTitle: 'Start a Check-in Session',
        setupSubtitle: 'Notice your tiredness and tension as you go',
        selectInterval: 'How often should we check in?',
        whatWorking: 'What are you working on?',
        taskPlaceholder: 'e.g., Resting, Reading, Just being...',
        initialEnergy: 'How tired are you?', // Was initialEnergy
        initialMood: 'How tense are you?', // Was initialMood
        startSession: 'Begin Presence', // softened from Start Session

        // Energy/Mood Labels -> Tiredness/Tension Labels
        tirednessLabel: 'Tiredness',
        tensionLabel: 'Tension',
        exhausted: 'Tired', // 10
        energized: 'Fresh', // 1
        dreadingIt: 'At ease', // 1
        excited: 'Tense', // 10

        // Check-in Prompt
        checkIn: 'A moment to notice', // from previous refactor
        whatChanged: 'What changed? (optional)',
        submit: 'Submit',
        skipCheckIn: 'Skip this check-in',

        // Session Controls
        sessionActive: 'Session Active',
        sessionPaused: 'Session Paused',
        nextIn: 'Next in',
        avgEnergy: 'Avg Tiredness',
        avgMood: 'Avg Tension',
        pause: 'Pause',
        resume: 'Resume',
        modify: 'Modify',
        end: 'End',
        modifySession: 'Modify Session',
        newInterval: 'New interval',
        endSessionConfirm: 'End this session? Your check-in data will be saved.',

        // Data Viewer
        yourData: 'Your Data',
        sessions: 'sessions',
        entries: 'entries',
        viewRaw: 'View Raw',
        exportJson: 'Export JSON',
        clearData: 'Clear All',
        clearDataConfirm: 'Delete all check-in data? This cannot be undone.',

        // Resume Prompt
        resumeSession: 'Resume Session?',
        previousSessionFound: 'You have an unfinished session.',
        resumeBtn: 'Resume',
        endBtn: 'End Session',

        // Intervals
        interval1m: '1 min',
        interval2m: '2 min',
        interval5m: '5 min',
        interval15m: '15 min',
        interval30m: '30 min',
        interval45m: '45 min',
        interval1h: '1 hour',
        interval2h: '2 hours',

        // Status
        readyToStart: 'Ready to start',
        sessionInProgress: 'Session in progress...',
        resetEverything: '🔄 Reset Everything',
        resetConfirm: 'Reset all data and return to welcome screen?',

        // Language
        language: 'Language',
        english: 'English',
        vietnamese: 'Tiếng Việt',
    },

    vi: {
        // General
        appName: '🏯 Sanctuary',
        settings: 'Cài đặt',
        cancel: 'Hủy',
        apply: 'Áp dụng',
        save: 'Lưu',
        reset: 'Đặt lại',
        close: 'Đóng',

        // Setup Flow
        setupTitle: 'Bắt đầu phiên theo dõi',
        setupSubtitle: 'Theo dõi sự mệt mỏi và căng thẳng của bạn',
        selectInterval: 'Bao lâu nên nhắc một lần?',
        whatWorking: 'Bạn đang làm gì?',
        taskPlaceholder: 'VD: Nghỉ ngơi, Đọc sách, Thư giãn...',
        initialEnergy: 'Bạn thấy mệt không?', // Tiredness
        initialMood: 'Bạn thấy căng thẳng không?', // Tension
        startSession: 'Bắt đầu',

        // Energy/Mood Labels -> Tiredness/Tension Labels
        tirednessLabel: 'Độ mệt',
        tensionLabel: 'Độ căng thẳng',
        exhausted: 'Mệt', // 10
        energized: 'Tỉnh táo', // 1
        dreadingIt: 'Thoải mái', // 1
        excited: 'Căng thẳng', // 10

        // Check-in Prompt
        checkIn: 'Một phút để cảm nhận',
        whatChanged: 'Có gì thay đổi? (tùy chọn)',
        submit: 'Gửi',
        skipCheckIn: 'Bỏ qua lần này',

        // Session Controls
        sessionActive: 'Phiên đang chạy',
        sessionPaused: 'Đã tạm dừng',
        nextIn: 'Tiếp theo',
        avgEnergy: 'TB Độ mệt',
        avgMood: 'TB Căng thẳng',
        pause: 'Tạm dừng',
        resume: 'Tiếp tục',
        modify: 'Sửa',
        end: 'Kết thúc',
        modifySession: 'Sửa phiên',
        newInterval: 'Khoảng thời gian mới',
        endSessionConfirm: 'Kết thúc phiên? Dữ liệu sẽ được lưu.',

        // Data Viewer
        yourData: 'Dữ liệu của bạn',
        sessions: 'phiên',
        entries: 'mục',
        viewRaw: 'Xem thô',
        exportJson: 'Xuất JSON',
        clearData: 'Xóa tất cả',
        clearDataConfirm: 'Xóa toàn bộ dữ liệu? Không thể hoàn tác.',

        // Resume Prompt
        resumeSession: 'Tiếp tục phiên?',
        previousSessionFound: 'Bạn có phiên chưa hoàn thành.',
        resumeBtn: 'Tiếp tục',
        endBtn: 'Kết thúc',

        // Intervals
        interval1m: '1 phút',
        interval2m: '2 phút',
        interval5m: '5 phút',
        interval15m: '15 phút',
        interval30m: '30 phút',
        interval45m: '45 phút',
        interval1h: '1 giờ',
        interval2h: '2 giờ',

        // Status
        readyToStart: 'Sẵn sàng',
        sessionInProgress: 'Đang theo dõi...',
        resetEverything: '🔄 Đặt lại tất cả',
        resetConfirm: 'Xóa tất cả và quay về màn hình chào?',

        // Language
        language: 'Ngôn ngữ',
        english: 'English',
        vietnamese: 'Tiếng Việt',
    },
};

// Get translation function
export function t(key: keyof Translations, lang: Language): string {
    return translations[lang][key];
}

// Default language
export const DEFAULT_LANGUAGE: Language = 'en';

// Storage key for language preference
export const LANGUAGE_STORAGE_KEY = 'sanctuary-language';

// Save language preference
export async function saveLanguage(lang: Language): Promise<void> {
    await chrome.storage.local.set({ [LANGUAGE_STORAGE_KEY]: lang });
}

// Load language preference
export async function loadLanguage(): Promise<Language> {
    const result = await chrome.storage.local.get(LANGUAGE_STORAGE_KEY);
    return (result[LANGUAGE_STORAGE_KEY] as Language) || DEFAULT_LANGUAGE;
}
