# Sanctuary Chrome Extension

> Your digital Asian Mom spirit companion — gentle reminders to rest and take care of yourself.

---

## What is Sanctuary?

Sanctuary is a Chrome extension that acts as a caring, watchful presence while you work. Inspired by the loving (sometimes nagging) energy of an Asian mom, it tracks your mental and physical energy levels and gently reminds you when it's time to take a break.

---

## User Experience

### Onboarding Flow

When you first install Sanctuary, you're greeted with a choice:

| Option | What Happens |
|--------|--------------|
| **🥚 Grow with me** | Enter "Egg Mode" — the Spirit learns your patterns over time |
| **⏰ I know my rhythm** | Set your wake/sleep times and jump straight into Active mode |

### The Spirit

A central emoji-based character that responds to your energy state:

| Mood | Emoji | Trigger |
|------|-------|---------|
| Happy | 😊 | Balanced energy |
| Focus | 🎧 | Audio playing in browser |
| Warn | 😤 | Sharp mind + tired body (burnout risk) |
| Tired | 😔 | Low body energy |
| Resting | 😴 | Rest mode activated |
| Egg | 🥚 | Growing/learning mode |

### The Cartesian Grid

A 200×200px interactive grid where you click to report how you feel:

```
          Mind Sharp (+1)
               ↑
Body Tired ←   ●   → Body Fresh
   (-1)        ↓        (+1)
          Mind Foggy (-1)
```

Click anywhere to set your current mind/body state.

### The Overlay (Content Script)

When your body energy drops below -0.8 and you're not resting, a small 😔 spirit appears in the bottom-right of any webpage. Clicking it opens **The Tea Room** — a modal showing others who are resting, inviting you to join them.

---

## Features

### ✅ 2D Energy Tracking

- **Mind axis**: -1 (foggy) to +1 (sharp)
- **Body axis**: -1 (tired) to +1 (fresh)
- Persisted to Chrome storage

### ✅ Mood-Based Spirit Animations

- Framer Motion animations respond to your state
- Breathing, floating, shaking effects

### ✅ Audio Detection

- Detects when you're listening to music/meetings
- Spirit enters "Focus" mode (wearing headphones)

### ✅ Onboarding Flow

- New users see welcome screen
- Profile form for wake/sleep customization
- Egg mode for gradual onboarding

### ✅ On-Page Overlay

- Content script runs on all webpages
- Shadow DOM isolation (CSS won't break)
- Tea Room modal for social resting

### ✅ Persistent Storage

- User mode, energy state, and preferences saved
- Syncs across extension contexts

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Framework** | React 19 + TypeScript |
| **Build Tool** | Vite 7 |
| **Styling** | TailwindCSS v4 |
| **State Management** | Zustand (with Chrome storage persistence) |
| **Animation** | Framer Motion |
| **Icons** | Lucide React |
| **Extension API** | Chrome Manifest V3 |

---

## Data Flow & Processing Architecture

### Current Model: Hybrid ML + GenAI Architecture

The app has evolved from a purely deterministic system into an intelligent companion architecture, powered by local Machine Learning and conversational GenAI to offer a highly personalized experience.

```
┌─────────────────┐ 1  ┌──────────────────┐ 2  ┌──────────────────┐
│   User Input    │───▶│   Zustand Store  │───▶│ Feature Extractor│
│ (Check-Ins etc) │    │   (Checkin data) │    │ (Tab Events etc) │
└─────────────────┘    └──────────────────┘    └────────┬─────────┘
                                                        │
┌─────────────────┐ 4  ┌──────────────────┐ 3           │
│  Gemini 2.0 API │◀───│  Random Forest   │◀────────────┘
│ (Spirit Guide)  │    │ (Predict State)  │
└────────┬────────┘    └──────────────────┘
         │
         │ 5
         ▼
┌─────────────────┐
│   Spirit Mood   │
│   + Animation   │
└─────────────────┘
```

### State Shape

```typescript
interface CheckInState {
  // Core user check-in history
  sessions: CheckInSession[];
  
  // Active session tracking
  currentSession: CheckInSession | null;
  
  // Real-time grid inputs
  energyState: {
    mind: number;  // -1 = foggy, +1 = sharp
    body: number;  // -1 = tired, +1 = fresh
  };
}
```

### 1. Data Sources & Feature Extraction

The extension continuously collects telemetry to build up a rich 14-dimensional feature vector:

| Source | Data | Use | Update Frequency |
|--------|------|-----|------------------|
| **Cartesian Grid** | `tiredness`, `tension`, `reflection` | Explicit user ground-truth labels | Intermittent (User Prompts) |
| **Tab Activity** | `switch_rate`, `idle_ratio` | Identifies active work vs. idle viewing | Continuous |
| **Time Rhythm** | `time_sin`, `day_segment` | Maps biological circadian rhythm | Continuous |
| **Shannon Entropy** | Tab distribution entropy | Detects scattered focus vs deep work | Continuous |

### 2. Random Forest Predictive Layer (`src/ml/`)

A local Random Forest implementation learns your specific habits over time. It requires a minimum of 10 check-in samples to auto-train.

- Once trained, it dynamically predicts your `tiredness` and `tension` scores behind the scenes, effectively providing the system a "sense" of how burnt out you likely are based on browsing behavior.
- It includes a **Data Confidence Score** to mitigate "OS Blind Spots" (e.g., distinguishing between reading a long article vs. using a non-browser desktop app).

### 3. Generative AI Spirit Guide (`src/services/gemini.ts`)

The `gemini-2.0-flash` model interprets both your recent Check-in history and ML-derived states to act as your companion.

- **Personality**: An affectionate but strict "Asian Mom" that gently nags you to rest, hydrate, and maintain posture.
- **Session Insights**: Offers contextual, actionable end-of-session advice based on detected tension/fatigue spikes and your written reflections.

### Base Mood Derivation Logic

While Gemini provides verbal feedback, the core Spirit visual state still relies on deterministic priorities over the predicted/current state:

```typescript
function getMoodFromEnergy(state: predictedScore): SpiritMood {
  // Priority 1: User is resting
  if (isResting) return 'resting';
  
  // Priority 2: Audio playing (focus mode)
  if (isAudioDetected) return 'focus';
  
  // Priority 3: Tension/Fatigue overlap (burnout risk)
  if (tension > 7 && tiredness > 7) return 'warn';
  
  // Priority 4: Exhaustion
  if (tiredness > 7) return 'tired';
  
  // Default: Happy
  return 'happy';
}
```

### Cross-Context Communication

```
┌─────────────────────────────────────────────────────────────┐
│                     CHROME STORAGE                          │
│              (sanctuary-energy-storage)                     │
└─────────────────────────────────────────────────────────────┘
        ▲                    ▲                    ▲
        │ read/write         │ read/write         │ read only
        │                    │                    │
┌───────┴───────┐    ┌───────┴───────┐    ┌──────┴────────┐
│   Side Panel  │    │  Background   │    │Content Script │
│  (React App)  │    │  (Service Wkr)│    │  (Overlay)    │
└───────────────┘    └───────────────┘    └───────────────┘
```

- **Side Panel**: Primary React 19 UI (Check-ins, Onboarding, ML Insights, Spirit animations).
- **Background**: Service worker that collects tab metrics, switch rates, audio queries, and runs the random forest extraction models, saving to Chrome local storage.
- **Content Script**: Read-only overlay (The Tea Room) that renders when extreme fatigue is predicted or reported, triggering social resting features.

### Content Script Trigger Logic

The overlay appears when:

- ML Prediction or Manual Input identifies extreme exhaustion (Fatigue > 8.5)
- User is **not** currently resting

---

## File Structure

```
src/
├── App.tsx                    # Entry point → SidePanel
├── SidePanel.tsx              # Main orchestrator (conditional rendering)
├── index.css                  # TailwindCSS + custom theme
│
├── features/
│   ├── monitor/
│   │   ├── useEnergyStore.ts  # Zustand store (energy, userMode)
│   │   └── index.ts
│   ├── interaction/
│   │   ├── CartesianGrid.tsx  # 2D click input
│   │   └── index.ts
│   ├── spirit/
│   │   ├── SpiritContainer.tsx # Mood logic + animations
│   │   └── index.ts
│   └── onboarding/
│       ├── WelcomeView.tsx    # First-time user welcome
│       ├── ProfileForm.tsx    # Wake/sleep input
│       └── index.ts
│
├── content/
│   ├── index.tsx              # Content script entry (storage listener)
│   └── Overlay.tsx            # Tea Room modal (Shadow DOM)
│
├── hooks/
│   ├── useAudioDetection.ts   # Detects audible tabs
│   ├── useChromeStorage.ts    # Generic storage hook
│   └── index.ts
│
└── utils/
    └── index.ts               # cn() helper, formatDuration()

public/
├── manifest.json              # Chrome MV3 manifest
├── background.js              # Service worker (alarms, sidePanel)
└── icons/                     # Extension icons (TODO)
```

---

## Chrome Extension Architecture

### Manifest V3 Permissions

- `sidePanel` — Render in side panel
- `storage` — Persist user data
- `tabs` — Detect audio playback
- `alarms` — Future: scheduled reminders

### Entry Points

| Context | File | Purpose |
|---------|------|---------|
| **Side Panel** | `index.html` | Main React app |
| **Background** | `background.js` | Service worker |
| **Content Script** | `content.js` | On-page overlay |

---

## Development

### Setup

```bash
# Install dependencies
npm install

# Development server (side panel only)
npm run dev

# Build for production
npm run build

# Build main app only
npm run build:main

# Build content script only
npm run build:content
```

### Loading in Chrome

1. Run `npm run build`
2. Open `chrome://extensions`
3. Enable "Developer mode"
4. Click "Load unpacked" → Select `dist/` folder
5. Open any webpage → Right-click → Open side panel

---

## Design System

### Colors (Cyber-Sanctuary)

| Token | Hex | Usage |
|-------|-----|-------|
| `sanctuary` | `#0f172a` | Background |
| `sanctuary-light` | `#1e293b` | Cards, surfaces |
| `accent-warm` | `#f59e0b` | Warnings, amber |
| `accent-rest` | `#10b981` | Positive, rest |
| `spirit-tired` | `#3b82f6` | Tired state |
| `spirit-critical` | `#ef4444` | Critical state |

### Typography

- **Font**: JetBrains Mono (monospace)
- **Sizes**: 10px (labels) to 24px (headers)

---

## Future Roadmap

- [ ] Real pixel art Spirit sprites
- [ ] Social sync (see who else is resting)
- [ ] Scheduled break reminders via alarms
- [ ] Data insights (energy patterns over time)
- [ ] Custom Vietnamese mom phrases
- [ ] Extension icons (16/48/128px PNGs)
