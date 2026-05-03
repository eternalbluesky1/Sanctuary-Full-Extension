# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

## [v0.1.1] Critical Reliability Fixes (2026-03-30)

- **Status**: STABLE
- **Context**: Four reliability-critical issues were identified in session recording, onboarding session bootstrapping, MV3 background scheduling, and React lifecycle usage.

### Fix 1: Check-In Write Path Uses Canonical Store (No Direct Storage Mutation)

- **Files**: `src/features/checkin/SessionControls.tsx`
- **Original Version**:
	- Quick check-in submit path manually read/wrote `chrome.storage.local`.
	- It manually pushed entries and could write `sessionId: 'unknown'` if data shape was missing.
	- It bypassed `useCheckInStore.recordCheckIn`, creating schema drift risk.
- **Changed Version**:
	- Quick check-in now calls `recordCheckIn(...)` from the Check-In store.
	- Pending check-in is cleared via `setPendingCheckIn(false)`.
	- Optional tab metrics are fetched and passed into the canonical store action.
	- Tab counter reset remains intact after submit.
- **Outcome**:
	- Single source of truth for check-in writes.
	- Session update and entry creation logic now always follow store contract.

### Fix 2: Onboarding Session Bootstrap Uses Canonical Session Creator

- **Files**: `src/features/onboarding/useOnboardingStore.ts`
- **Original Version**:
	- `finishOnboarding()` wrote a handcrafted session blob directly to `chrome.storage.local`.
	- Bootstrapped session omitted fields expected elsewhere (for example `taskDescription`, `initialTiredness`, `initialTension`, `startedAt`).
- **Changed Version**:
	- `finishOnboarding()` now calls `useCheckInStore.getState().startSession(10, 'Onboarding starter session', 5, 5)`.
	- Manual direct write of `sanctuary-checkin-storage` was removed from onboarding.
- **Outcome**:
	- Onboarding-created sessions now match the canonical Check-In session shape.
	- Eliminates malformed session risk and downstream consumer mismatch.

### Fix 3: MV3 Periodic Nudge Uses Alarms API Instead of setInterval

- **Files**: `src/background/index.ts`
- **Original Version**:
	- 2-hour rest-nudge check ran in a `setInterval(..., 5 min)` loop.
	- This depended on continuous worker lifetime, which is not reliable in MV3 service workers.
- **Changed Version**:
	- Added `REST_NUDGE_ALARM_NAME` + `ensureRestNudgeAlarm()` and `handleRestNudgeCheck()`.
	- Added rest-nudge handling to `chrome.alarms.onAlarm`.
	- Removed the `setInterval` nudge loop completely.
	- Rest-nudge alarm is ensured on startup and service-worker initialization.
- **Outcome**:
	- Periodic nudge checks are now MV3-lifecycle-safe and resilient to worker suspension.

### Fix 4: API Key Mount Check Moved to useEffect (No Side Effects in useState Initializer)

- **Files**: `src/features/checkin/AIInsightsPanel.tsx`
- **Original Version**:
	- Component performed async API key check inside `useState(() => { ... })` initializer.
	- This mixed side effects into initializer semantics.
- **Changed Version**:
	- Replaced initializer side effect with `useEffect(..., [])` mount effect.
	- Added mounted-flag cleanup to avoid post-unmount state set.
- **Outcome**:
	- Lifecycle behavior now follows React hook expectations.
	- Reduces Strict Mode and mount/unmount edge case risk.

## [v0.1.0] Project Standardization (2026-02-12)

- **Status**: STABLE
- **Context**: Project lacked standardized documentation for tracking changes and architectural decisions.
- **Change**: Added `changelog.md` and `decisions.md` to project root.
- **Outcome**: Established a clear history and decision log for future development.
