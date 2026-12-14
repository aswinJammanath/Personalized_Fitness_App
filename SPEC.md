# Product Specification — Personalized_Fitness_app

## 1. Product Vision
An AI-powered personal fitness coach web application that curates personalized workout options based on user goals, equipment, and daily readiness, and uses the device camera + real-time audio cues during workouts to count reps, evaluate posture/form, and deliver immediate spoken and visual feedback.

## 2. Recommended Tech Stack (Zero-Backend / Local-First MVP)
- **Frontend:** React + TypeScript + Vite + Tailwind CSS
- **State & Persistence:** LocalStorage / IndexedDB via a clean repository abstraction (`src/services/storage/`)
- **Computer Vision (On-Device):** `@mediapipe/tasks-vision` (`PoseLandmarker`) running client-side at 30+ FPS (no video uploaded to external servers)
- **Audio Coaching:** Browser Web Speech API (`speechSynthesis`) for voice cues + Web Audio API (`AudioContext`) for rep/timer chimes
- **Testing:** Vitest + React Testing Library (including deterministic JSON keypoint fixtures for form-analysis unit tests)

## 3. Core Modules & Phased Roadmap

### Phase 1: Curated Personal Coach & Workout Planner (MVP Core)
1. **User Profile & Onboarding (`src/features/onboarding/`):**
   - Inputs: Primary goal (`fat_loss`, `hypertrophy`, `strength`, `mobility`), experience level (`beginner`, `intermediate`, `advanced`), available equipment (`bodyweight`, `dumbbells`, `barbell`, `resistance_bands`, `full_gym`), session duration (`15`, `30`, `45`, `60` mins), and injury/joint constraints (`knee`, `lower_back`, `shoulder`, `none`).
2. **Curated Workout Recommendation Engine (`src/features/coach/`):**
   - Generates **3 curated workout options** per session (e.g., *Recommended Balanced*, *Express High-Intensity*, *Low-Impact / Recovery*) filtered strictly by user equipment and injury constraints.
   - Each option displays target muscle groups, estimated duration, calorie/effort level, and exercise list with sets, reps/duration, rest intervals, and form tips.
   - Allows swapping individual exercises with equipment-safe alternatives.
3. **Active Session Runner & History (`src/features/session/`):**
   - Step-by-step guided workout player with rest timer, set logging, and persistent workout history + streak tracking.

### Phase 2: Camera Form Analyzer & Real-Time Audio Coach
4. **Live Camera Pose Overlay (`src/features/camera-coach/`):**
   - Requests webcam permission (`navigator.mediaDevices.getUserMedia`) with a clear privacy notice (all processing stays on-device) and graceful fallback to manual logging if camera is denied/unavailable.
   - Renders live video feed + `<canvas>` skeleton overlay color-coded by form status (**Green** = good alignment, **Amber** = minor drift, **Red** = form error).
5. **Rule-Based Biomechanics & Rep Counter (`src/features/biomechanics/`):**
   - Pure TypeScript angle & state-machine analyzers for core movements (starting with **Squats**, **Push-ups**, **Lunges**, **Plank**, and **Overhead Press**):
     - Tracks rep phases (`IDLE` $\rightarrow$ `DESCENDING` $\rightarrow$ `BOTTOM` $\rightarrow$ `ASCENDING` $\rightarrow$ `REP_COMPLETE`).
     - Detects specific form faults (e.g., shallow squat depth, knee valgus/cave, hip sag in plank, flared elbows) with confidence thresholds and frame debouncing (must persist $\ge 8$ frames before triggering an error).
6. **Audio Feedback & Voice Coach (`src/features/audio-coach/`):**
   - Speaks concise corrective cues via Web Speech API (e.g., *"Lower your hips slightly"*, *"Chest up"*) with a **4-second cooldown** per cue type so audio never overlaps or spams.
   - Plays crisp Web Audio API tones for valid rep completion, set completion, and rest-timer countdown (`3-2-1-Go`).
   - Includes a global **Audio Mode** toggle (`Voice + Chimes`, `Chimes Only`, `Muted`).
7. **Post-Workout Form Summary (`src/features/analytics/`):**
   - Displays total valid reps vs. flagged reps, overall Form Score (`0–100%`), and top 2 actionable posture improvements for the next session.

## 4. Technical & Architectural Rules
- **Domain Types First:** All core interfaces (`UserProfile`, `Exercise`, `WorkoutPlan`, `PoseLandmark`, `FormRuleResult`, `WorkoutSessionLog`) must live in `src/types/` before feature UI is built.
- **Pure Logic Separation:** All workout curation rules, joint-angle geometry, and rep state machines must be pure TypeScript functions in `src/features/coach/engine/` and `src/features/biomechanics/analyzers/` with zero React/DOM imports so they can be unit-tested cleanly.
- **No Stubs or Placeholders:** Every curated workout option, exercise swap, audio cue, and form rule in merged PRs must execute real logic against real state.

## 5. Definition of Done (DoD)
- All acceptance criteria in the Paperclip ticket are satisfied.
- `npm run build`, `npm run typecheck`, and `npm test` pass with zero errors.
- Unit tests cover workout filtering/injury exclusions and biomechanics angle/rep calculations.
- QA Engineer has approved the PR and Senior Dev has squash-merged into `main`.