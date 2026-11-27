## Source

Direct story **UX-002 — Design system and main navigation** (priority P0), provided in the `/new` input together with UX-003, UX-004 and UX-005. Jira was not queried: the input is a complete story and the `UX-xxx` identifiers are labels of that story set. On 2026-11-23 the user decided that this change covers **UX-002 only**; UX-003 (onboarding), UX-004 (home dashboard) and UX-005 (workouts and routines) will each get their own `/new` and build on this change.

Stage decision carried from the input: the whole frontend experience is built with simulated data; the backend (separate API-first repository) and Supabase are not consumed in this stage.

## Why

FIDUVI is today a single screen (`src/app/index.tsx`) that shows the 3D pet and its customization panel, with hard-coded colors in each component and no navigation. The product combines training, nutrition, body measurements, progress and a virtual pet, so every following story (UX-003, UX-004, UX-005) needs a shared visual language and a navigation shell to plug into. Building them first prevents each feature from inventing its own colors, buttons and routes.

## Problem

- There is no design system: colors, font sizes and spacing are literals repeated in `src/features/pet/components/*` (for example `#1F2937`, `fontSize: 13`).
- There is no tab navigation, no secondary screens and no global entry point to register an activity.
- There are no shared components for cards, progress bars, indicators, form fields, modals, or empty/loading/error states.
- The existing 3D pet (Three.js, species customization, GLB loading) is the only feature and must keep working when the app gains a navigation shell.

## Objective

Deliver a reusable, accessible design system and the main navigation of FIDUVI: four bottom tabs (Home, Train, Nutrition, Progress), a global **+ Registrar** button that opens a quick log menu (Meal, Workout, Water, Weight, Activity), and functional forms and secondary screens that work in Expo Go without a backend, while the existing 3D pet keeps rendering on the Home tab.

## What Changes

- **Navigation audit**: document the current route structure (`_layout.tsx` Stack, `index.tsx`, temporary `pet-diagnostics.tsx`) and the target structure in `mobile/README.md`.
- **Design tokens** (`src/theme/`): colors (FIDUVI palette derived from the fox reference), typography scale (system fonts), spacing scale, radius, elevation, minimum touch target, icon sizes; contrast-checked against WCAG 2.1 AA.
- **UI primitives** (`src/components/ui/`): `Screen` (safe areas + scroll), `AppText`, `Button` (primary, secondary, ghost, destructive; loading and disabled), `Card`, `IconButton`, `TextField`/`NumberField` with error messages, `ChipSelector`, `AppModal`/bottom sheet, `ProgressBar`, `MetricIndicator`, and the state components `EmptyState`, `LoadingState`, `ErrorState` (with retry).
- **Iconography**: `@expo/vector-icons` (Ionicons set, bundled with Expo Go) behind a typed `AppIcon` wrapper with a fixed icon-name map.
- **Bottom tab navigation** (Expo Router `(tabs)` group): Hogar, Entrenar, Nutrición, Progreso, with a custom tab bar that places the **+ Registrar** button in the center.
- **Quick log menu**: a bottom sheet opened by **+ Registrar** with five actions: Comida, Entrenamiento, Agua, Peso, Actividad.
- **Quick log forms**: one functional form per action (validation, submit, confirmation, cancel) that stores entries in an in-memory session store with simulated data only.
- **Secondary screens**: one secondary route reachable from each tab (settings, routines, meal history, measurements) showing a designed empty state.
- **Home tab** (updated 2026-11-24 by a user change request after the iPhone run): without a pet it shows a **Configurar mascota** empty state; with a pet it shows the existing `PetCanvas` in its current display pose with a greeting bubble "¡Hola! Qué bueno verte" and an **Editar mascota** link. The dev-only diagnostics link stays.
- **Energetic exercise greeting** (user change requests 2026-11-24, second and third rounds): on Hogar the pet greets by exercising (wave, jumping jacks, high knees, lateral raises), hops and wags its tail (animation in code, `pet-greeting-animation`), the bubble rotates energetic phrases, a **¡Vamos a entrenar!** button opens the workout form, tapping the pet replays the greeting, and a light haptic plays (new dependency `expo-haptics`, in Expo Go).
- **Pet setup screen** `/pet-setup` (same change request): the existing `PetCanvas` preview and `PetCustomizationPanel` move here, with **Guardar mascota**. The saved pet lives in an in-memory session pet profile until UX-003 adds local persistence.
- **Pet components migration**: the literal colors and font sizes in `src/features/pet/components/*` are replaced by design tokens without behavior change.
- **Localized strings**: user-facing text in Spanish centralized in one strings module; identifiers stay in English.

No **BREAKING** changes: `PetConfig`, the pet rendering module, the GLB loader and the diagnostics route keep their contracts.

## Scope

- Design tokens, UI primitives, icon wrapper and screen-state components.
- Expo Router tab group, custom tab bar, central register button, quick log bottom sheet.
- Five quick log forms with validation and in-memory storage of submitted entries.
- Four placeholder tab screens (Train, Nutrition, Progress with empty states; Home with the pet) and four secondary screens.
- Accessibility (roles, labels, states, 44x44 pt targets, font scaling), safe areas, layouts from 320 pt to 430 pt wide in portrait.
- Unit and component tests, navigation tests with `expo-router/testing-library`, documentation.

## Out of Scope

- Onboarding, goal configuration and persistent pet storage (UX-003), home dashboard indicators and progress-based pet messages (UX-004; UX-002 only shows a fixed welcome greeting), Blender-authored animation clips and an animation mixer (the greeting is code-driven), routines, sessions and history (UX-005), nutrition and progress features.
- Persistence across app restarts (AsyncStorage or SQLite): entries live only for the app session in this change. Persistent storage is introduced by UX-003.
- Backend, Supabase, authentication, network calls.
- Dark mode (the app is forced to the light scheme in this change), tablets and landscape layouts, custom fonts.
- Changes to the 3D rendering module, GLB assets, `three` version or species logic.
- Maestro/Detox E2E setup (not configured in the project).
- Android device validation (no device available; recorded as NOT VALIDATED).

## Capabilities

### New Capabilities

- `design-system`: design tokens, contrast rules, typed UI primitives, icon wrapper, empty/loading/error state components, accessibility and responsive rules every screen must follow.
- `app-navigation`: four-tab bottom navigation, central register button, secondary screens, Home tab hosting the existing 3D pet, preservation of the diagnostics route, Android back behavior.
- `pet-greeting-animation` (user change requests 2026-11-24): opt-in code-driven pet animation — exercise greetings (wave, jumping jacks, high knees, lateral raises) moving arms and legs, energetic idle bounce, tail wag, reduced-motion support, tap on the pet — written on top of the display pose without a new GLB.
- `quick-log`: quick log menu with five actions, one functional form per action, validation rules, in-memory session store of simulated entries and submit feedback.

### Modified Capabilities

None. The `pet-3d-viewer` and `pet-species-generator` requirements are unchanged; their behavior is only relocated into the Home tab, which is covered by the `app-navigation` spec.

## Impact

- **Code**: `mobile/src/app/` (new `(tabs)` group, `log/` and secondary routes, root layout), new `mobile/src/theme/`, `mobile/src/components/ui/`, `mobile/src/features/quick-log/`, `mobile/src/i18n/`; token migration in `mobile/src/features/pet/components/*`.
- **Dependencies**: `expo-haptics` (MIT, SDK 58 bundled `~58.0.7`, in Expo Go; added by the 2026-11-24 change request); `@expo/vector-icons` (MIT, version from `node_modules/expo/bundledNativeModules.json`, included in Expo Go, no native rebuild). `react-native-safe-area-context` and `expo-router` are already installed.
- **Config**: `app.json` `userInterfaceStyle` set to `light`.
- **Docs**: `mobile/README.md` (navigation audit, design system usage, validation evidence), `docs/frontend-standards.md` only if a convention changes.

## Dependencies

- Prior work merged in `main`: PET-002, PET-003, PET-004 and the Expo SDK 58 upgrade (3D pet stack the Home tab reuses).
- Downstream: UX-003, UX-004 and UX-005 depend on this change.
- Device: physical iPhone with Expo Go SDK 58 for the device run; no Android device.

## Risks

- **3D canvas inside a tab navigator**: tab screens stay mounted, so the GL context keeps running while another tab is visible and could affect frame rate or battery → keep the existing canvas untouched in this change, measure on the iPhone, and record the result; pausing the canvas on blur is a follow-up if the measurement shows a problem.
- **Gesture conflict** between the pet pan rotation and the tab/sheet gestures → the quick log sheet is a modal, and device validation includes rotating the pet after navigating between tabs.
- **Brand orange contrast**: `#F36B2B` on white is about 3.0:1, below AA for normal text → tokens define a darker accessible primary for text and filled buttons, enforced by a contrast unit test.
- **Data loss perception**: quick log entries disappear on restart → the forms show that registered data is kept for the current session only, and persistence is scheduled in UX-003.

## Assumptions

- User-facing text is Spanish (the story labels are Spanish); identifiers, code and docs stay in English.
- "Functional forms, even if initially empty" means forms validate input, accept submission and confirm it, storing entries in memory; no screen yet reads those entries beyond a session counter (UX-004 will).
- One secondary screen per tab is enough to prove "navigation to secondary screens".
- Expo Go on a physical iPhone is the accepted device runtime (same approved risk as previous changes).
