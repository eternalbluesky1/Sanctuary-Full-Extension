/**
 * Check-in Feature Module
 * Exports all check-in related components and store
 */

export { useCheckInStore, getSessionEntries, getRecentStats } from './useCheckInStore';
export type { CheckInSession, CheckInEntry, IntervalOption, SessionStatus } from './useCheckInStore';
export { INTERVAL_OPTIONS, TIREDNESS_LABELS, TENSION_LABELS } from './useCheckInStore';

export { SetupFlow } from './SetupFlow';
export { CheckInPrompt } from './CheckInPrompt';
export { SessionControls } from './SessionControls';
export { DataViewer } from './DataViewer';
export { ResumePrompt } from './ResumePrompt';
export { SessionAnalytics } from './SessionAnalytics';
export { AIInsightsPanel } from './AIInsightsPanel';

