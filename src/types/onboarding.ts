/**
 * Onboarding Types
 * State machine and questionnaire types
 */

// ============================================
// Onboarding State Machine
// ============================================

export type OnboardingState =
    | 'fresh_install'
    | 'welcome'
    | 'permissions'
    | 'questionnaire'
    | 'calibration'
    | 'complete';

export interface OnboardingData {
    state: OnboardingState;
    permissionsGranted: boolean;
    calibration: CalibrationState;
}

// ============================================
// Calibration State
// ============================================

export interface CalibrationState {
    isActive: boolean;
    checkInsCompleted: number;    // 0-6
    startedAt: number | null;
    nextCheckInDue: number | null;
}

// ============================================
// Permission Types
// ============================================

export interface PermissionStatus {
    tabs: boolean;
    // idle is automatically granted, no need to track
}
