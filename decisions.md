# Architectural Decision Records (ADR)

This file documents significant architectural decisions and their context.

## ADR-003: Canonical State Writes + MV3-Safe Scheduling for Reliability-Critical Flows

- **Problem**:
	- Critical user flows had multiple non-canonical write paths and lifecycle-unsafe scheduling.
	- Specific issues:
		1. Quick check-in bypassed store actions and wrote raw storage payloads.
		2. Onboarding bootstrapped malformed/incomplete session shape via handcrafted storage object.
		3. Rest-nudge periodic logic used `setInterval` in MV3 service worker.
		4. AI insights mount check executed side effect in `useState` initializer.
- **Decision**:
	- Enforce canonical write paths through zustand store actions for Check-In state.
	- Use Check-In store session creator from onboarding (`startSession`) instead of handwritten storage schema.
	- Replace interval-driven periodic worker logic with alarms-based scheduling and startup alarm validation.
	- Move mount-time async checks to `useEffect` and keep state initializers pure.
- **Original Version vs Changed Version**:
	- **SessionControls quick check-in**:
		- Original: manual `chrome.storage.local` read/mutate/write.
		- Changed: `recordCheckIn(...)` + `setPendingCheckIn(false)` via store.
	- **Onboarding finish flow**:
		- Original: handcrafted `sanctuary-checkin-storage` payload with partial session fields.
		- Changed: `useCheckInStore.getState().startSession(...)` to guarantee canonical session schema.
	- **Background rest nudge**:
		- Original: `setInterval` loop every 5 minutes.
		- Changed: `chrome.alarms`-based periodic check with startup re-ensure.
	- **AIInsightsPanel mount check**:
		- Original: side effect inside `useState` initializer.
		- Changed: side effect in `useEffect` with cleanup guard.
- **Status**: ACCEPTED
- **Date**: 2026-03-30

## ADR-002: Shift to Hybrid ML + AI Architecture

- **Problem**: The deterministic state machine was too rigid and couldn't learn user habits or provide nuanced, personalized feedback based on historical Check-In data.
- **Decision**: Introduce a local Machine Learning layer (Random Forest) for predicting tiredness and tension dynamically based on browsing features (entropy, tab switch rates), and intergrate Generative AI (Gemini 2.0 Flash) to act as a personalized "Spirit Guide" offering actionable session insights in an "Asian Mom" persona.
- **Status**: ACCEPTED
- **Date**: 2026-02-26

## ADR-001: Adoption of Standardized Documentation Protocol

- **Problem**: Lack of consistent history and rationale for project changes leads to "Context Amnesia".
- **Decision**: Adopt a standardized documentation protocol including `changelog.md` for tracking changes and `decisions.md` for recording architectural decisions.
- **Status**: ACCEPTED
- **Date**: 2026-02-12
