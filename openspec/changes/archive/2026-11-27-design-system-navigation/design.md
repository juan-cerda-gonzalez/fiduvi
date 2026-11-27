## Context

### Current state (navigation audit)

| Item | Current | Notes |
| --- | --- | --- |
| Root layout | `src/app/_layout.tsx`: `GestureHandlerRootView` + `Stack` with `headerShown: false` | No `SafeAreaProvider` declared explicitly (Expo Router provides one) |
| Routes | `src/app/index.tsx` (pet canvas + customization panel), `src/app/pet-diagnostics.tsx` (temporary, dev-only link) | No tabs, no secondary screens |
| Styling | `StyleSheet` with literals in `src/features/pet/components/*` (`#1F2937`, `#FFFFFF`, `fontSize: 13/15`) | No tokens, no theme folder |
| Icons | none; `expo-symbols` installed (iOS SF Symbols) | `@expo/vector-icons` not installed |
| Shared state / storage | none; pet config is `useState` in `index.tsx` | No AsyncStorage |
| Tests | Jest 30, RNTL 14 (async API), `jest-expo` 58; architecture boundary test in `src/features/pet/__tests__/` | `expo-router/testing-library` available in `expo-router` 58.0.30 |
| Config | `app.json` `userInterfaceStyle: automatic`, `typedRoutes` and `reactCompiler` enabled | |

### Constraints

- Expo SDK 58, React Native 0.88.1, React 19.3, Expo Router 58; must run in **Expo Go** (no development build).
- `three` pinned to `0.170.0`; the pet rendering module, GLB assets and `PetConfig` contract must not change.
- Simulated data only; no backend, Supabase or network.
- Strict TypeScript, TDD, English identifiers, Spanish UI text.
- Only a physical iPhone is available; Android is NOT VALIDATED.

## Goals / Non-Goals

**Goals:**
- One source of visual truth (tokens) and a small typed component library that UX-003/004/005 reuse.
- A four-tab navigation shell with a central register button, a quick log menu, five working forms and four secondary screens.
- Standard empty/loading/error states and an accessibility/safe-area baseline enforced by tests where possible.
- Zero regression of the 3D pet.

**Non-Goals:**
- Persistence, onboarding, dashboard metrics, workout logic, dark mode, custom fonts, tablets/landscape, E2E framework setup.

## Decisions

### D1. Expo Router `(tabs)` group with a custom tab bar

Structure:

```text
src/app/
├── _layout.tsx                 # Root Stack: providers (gesture, safe area, quick log session, banner)
├── (tabs)/
│   ├── _layout.tsx             # <Tabs tabBar={(props) => <AppTabBar {...props} />} />
│   ├── index.tsx               # Hogar (pet)
│   ├── training.tsx            # Entrenar
│   ├── nutrition.tsx           # Nutrición
│   └── progress.tsx            # Progreso
├── settings.tsx                # secondary (Hogar)
├── training/routines.tsx       # secondary (Entrenar)
├── nutrition/history.tsx       # secondary (Nutrición)
├── progress/measurements.tsx   # secondary (Progreso)
├── log/meal.tsx | workout.tsx | water.tsx | weight.tsx | activity.tsx   # presentation: 'modal'
└── pet-diagnostics.tsx         # unchanged
```

`AppTabBar` (`src/components/navigation/AppTabBar.tsx`) renders the four tab items from the navigator state and inserts the **+ Registrar** button between the second and third items. The button calls `openQuickLogMenu()` from the quick log context instead of navigating, so it is never a route and never changes the active tab.

- **Why**: Expo Router is the project router; a `(tabs)` group keeps `/` as Hogar so existing deep links and the diagnostics link keep working. A custom `tabBar` is the supported way to add a non-tab central button.
- **Alternatives**: a fake fifth tab with `tabPress` prevented (fragile, shows as a tab to screen readers); a floating action button over the screens (overlaps content, extra safe-area handling); `NativeTabs` (platform tab bar, cannot host a custom central button).
- **Note on `training/routines.tsx`**: Expo Router resolves `/training` to the tab and `/training/routines` to the root-stack file because the `(tabs)` group is a separate segment. A navigation test must assert both routes resolve as expected; if they collide, the secondary routes move under `src/app/(secondary)/` with distinct paths (decision recorded in the README).

### D2. Quick log menu as a root-level modal sheet, forms as modal routes

The menu is an `AppModal` (React Native `Modal`, `transparent`, `animationType="slide"`, `onRequestClose` for Android back) rendered once by a `QuickLogMenuHost` in the root layout and controlled by context (`isMenuOpen`, `openQuickLogMenu`, `closeQuickLogMenu`). Selecting an action closes the sheet and calls `router.push('/log/<kind>')`. Form routes use `presentation: 'modal'` in the root Stack so the tab bar is not visible.

- **Why**: one menu instance for all tabs; RN `Modal` is in core and Expo Go, handles the Android back button and focus trapping.
- **Alternatives**: `@gorhom/bottom-sheet` (extra dependency, Reanimated config); the menu as a route (`/log`) with `presentation: 'transparentModal'` (works, but animation and backdrop tap need more code and the menu appears in history).

### D3. Design tokens and primitives

`src/theme/`:
- `colors.ts`: brand (`orange500 #F36B2B`, `teal500 #19A595`, `cream100 #F7E7D9`, `brown900 #4A2E24`) plus derived shades, and semantic roles. `primary` for filled buttons and text links is a darker orange shade (target around `#B8430F`) chosen so white text and text on white reach 4.5:1; the brand `#F36B2B` is used for large accents, illustrations and the register button background with a dark icon only if the pair passes 3:1. Exact shades are fixed during implementation by the contrast test.
- `typography.ts`: system font; scale `display 32/40`, `title 24/30`, `subtitle 18/24`, `body 16/22`, `label 14/20`, `caption 12/16` (size/lineHeight), weights `400/600/700`.
- `spacing.ts` (also exports `radius`: `sm 8`, `md 12`, `lg 16`, `pill 999`), `sizes.ts` (`touchTarget 44`, icon `sm 16 / md 24 / lg 32`; also exports `elevation`: iOS shadow + Android `elevation`).
- `contrastPairs.ts` + `contrast.ts` (pure WCAG luminance/ratio functions) used by the contrast test.
- `index.ts` exporting a frozen `theme` object.

No runtime theme provider (light only, D6): components import `theme` directly. This keeps primitives simple; a provider can be introduced with dark mode later without changing call sites if components read through a `useTheme()` hook from day one. **Decision**: expose `useTheme()` returning the static light theme, and use it in primitives.

`src/components/ui/`: the primitives listed in the spec, one file each, plus `index.ts`. `src/components/navigation/`: `AppTabBar`, `TabBarItem`, `RegisterButton`.

- **Alternatives**: a styling library (NativeWind, Tamagui, Restyle) — rejected: extra dependency and Babel/Metro config for a small token set; the standards prefer `StyleSheet` + tokens.

### D4. Icons through `@expo/vector-icons` (Ionicons)

`AppIcon` maps a closed `AppIconName` union (`home`, `training`, `nutrition`, `progress`, `add`, `close`, `meal`, `workout`, `water`, `weight`, `activity`, `settings`, `chevronRight`, `back`, `alert`, `empty`, `check`) to Ionicons glyphs. Installed with `npm install @expo/vector-icons@<version in node_modules/expo/bundledNativeModules.json>` (Windows `npx expo install` issue recorded in the frontend standards).

- **Why**: included in Expo Go, cross-platform, MIT. `expo-symbols` is iOS-first and would need a separate Android mapping.

### D5. Quick log feature

```text
src/features/quick-log/
├── domain/
│   ├── quickLogEntry.ts        # entry kinds and typed values (discriminated union)
│   ├── validators/*.ts         # one pure validator per form, returns { ok: true, values } | { ok: false, errors }
│   └── quickLogReducer.ts      # add entry, pure, id + clock injected
├── state/
│   └── QuickLogProvider.tsx    # context: entries, countByKind, addEntry, menu open state
├── components/
│   ├── QuickLogMenu.tsx, QuickLogMenuHost.tsx
│   ├── forms/MealForm.tsx ... ActivityForm.tsx
│   ├── QuickLogFormLayout.tsx  # title, notice, Guardar/Cancelar, keyboard handling
│   └── SavedBanner.tsx
└── index.ts
```

- Validators are pure and independent from React Native (boundary test like the pet feature).
- Decimal parsing (comma or dot separator, decimal count) lives in `src/utils/parseDecimal.ts`, not in `quick-log/domain/`, because the shared `NumberField` primitive also uses it and `src/components/ui/` must not import a feature (decided during `/apply`, 2026-11-23).
- `id` generation and `now()` are injected into the reducer so tests are deterministic; production uses `Date.now()` + a counter-based id (`log-<timestamp>-<n>`) — no `crypto` dependency needed.
- Submission guard: a `isSubmitting` ref set before validation and reset only if validation fails, so a second tap is ignored.
- Discard confirmation uses `Alert.alert` (native dialog, accessible on both platforms).
- Keyboard: `KeyboardAvoidingView` (`behavior="padding"` on iOS, default on Android) inside `Screen` with `keyboardShouldPersistTaps="handled"`.
- Banner: `SavedBanner` rendered by the root layout, shown 4 s via a timer cleaned up on unmount, announced with `AccessibilityInfo.announceForAccessibility`.

- **Why in-memory**: persistence is explicitly scheduled for UX-003; adding AsyncStorage now would create a storage schema before the onboarding data model exists.

### D6. Light scheme only

`app.json` `userInterfaceStyle` → `light`; `StatusBar style="dark"`. Avoids half-themed screens until a dark palette is designed.

### D7. Home tab and pet setup (revised 2026-11-24, user change request)

First version (validated on the iPhone 2026-11-23): `(tabs)/index.tsx` held the pet config in `useState` and showed `PetCanvas` + `PetCustomizationPanel`, with the canvas mounted on hidden tabs.

Revised after the device run, at the user's request:
- **Session pet profile**: `src/features/pet-profile/PetProfileProvider.tsx` (context, in memory) exposes `petConfig: PetConfig | null` and `savePetConfig(config)`. Provided in the root layout. No persistence until UX-003; the pet feature itself is not changed.
- **Hogar**: `petConfig === null` → `EmptyState` with **Configurar mascota**; otherwise `PetCanvas` + `SpeechBubble` ("¡Hola! Qué bueno verte") + **Editar mascota** `NavigationLink`. The greeting is text over the current static display pose; a 3D wave needs a new GLB clip and is out of scope.
- **`/pet-setup`** (root stack, `SecondaryScreen`-style header): local draft `useState` initialized from `petConfig ?? createDefaultPetConfig(DEFAULT_SPECIES_ID)`; preview `PetCanvas` + `PetCustomizationPanel`; **Guardar mascota** saves and goes back. Back discards the draft without confirmation (a pet draft is cheap to redo, unlike a typed log entry).
- **One canvas at a time**: Hogar mounts `PetCanvas` only while focused (`useIsFocused`). Alternatives considered: keeping it mounted (two GL contexts while `/pet-setup` is open, and GPU work on hidden tabs, the risk recorded in the first version) or pausing the frame loop (requires changing the pet rendering module, out of scope). The remount reuses the GLB cache (`petModelCache`); its cost is checked on the iPhone.

### D10. Energetic greeting animated in code (user change request 2026-11-24, second round)

The user rejected the static greeting ("no mueve la mano") and asked for an energetic, motivating, interactive pet. Decisions (user-approved: code animation, inside UX-002, all four motivation elements):

- **Pure motion function** `src/features/pet/rendering/animation/petMotion.ts`: `computePetMotion({ greetingElapsed, time, reduceMotion }) → { hop, armRaise, armWave, handWave, tailWag }` (numbers, radians and model units). Greeting 2.6 s: arm raise eases to 130° in 0.35 s, waves ±15° (arm) and ±25° (hand) at 2 Hz, lowers by 2.6 s; two hops in 0.8 s (≤ 0.12). Idle: bounce ≤ 0.02 at 1.5 Hz and tail wag ≤ 0.35 rad at 1.6 Hz. Reduced motion zeroes hop, bounce and tail.
- **Axes measured on the real GLBs** (Node, `parseGlb` + `applyDisplayPose`, 2026-11-24): `Bone_UpperArm_R` local **+Z** raises the hand above the head on the professional fox, provisional fox and provisional wolf; `Bone_Tail_1` local **Z** wags sideways. These are asserted by tests on the GLB files, so a future model that breaks them fails CI.
- **Applying motion** `applyPetMotion(root, motion)`: finds the bones by contract name, captures each bone's display-pose quaternion once per instance (`WeakMap`), and writes `rest × axisAngle(delta)`; missing bones (procedural fallback) are skipped. Hop and bounce move a wrapper group in `PetScene`, so they also work on the procedural model.
- **State**: a mutable `PetAnimation` object (like `PetRotation`) holds the greeting start time; `PetScene` reads it in `useFrame` (no React state per frame). `PetCanvas` gains opt-in props `animated` (default false: setup preview and diagnostics unchanged), `greetingKey` (each change replays the greeting; it also plays on mount) and `onPetPress` (tap gesture competing with the pan gesture via `useCompetingGestures`). Reduced motion is read with `AccessibilityInfo.isReduceMotionEnabled` + `reduceMotionChanged`.
- **Hogar**: phrases in `strings.home.greetings` rotate every 6 s while focused and on each tap; **¡Vamos a entrenar!** opens `/log/workout`; haptics through `src/utils/haptics.ts` (`expo-haptics` light impact, skipped on web, errors swallowed), played on the first greeting of the Hogar screen instance and on each tap.
- **Alternatives**: a Blender clip + `AnimationMixer` (more natural, needs new GLB, art pass and device validation of skinned animation in Expo Go); rejected for now by the user. Animating via Reanimated/Animated in React Native views cannot move 3D bones.
- **Risks**: [per-frame bone writes cost] → 3 bones and one group per frame, no allocations in the loop (reused quaternions); [axis differs on a future model] → GLB tests; [motion sickness] → reduced motion honored; [haptics annoying] → only first greeting per Hogar instance and explicit taps.

### D11. Exercise greetings (user change request 2026-11-24, third round)

The user asked that the pet greet by doing exercises, raising arms and/or legs depending on the exercise. Defaults taken (no blocking question; listed in the report): four exercises in a fixed rotation — `wave` (warm-up, the D10 wave), `jumpingJacks`, `highKnees`, `overheadPress`; 3.2 s each; Hogar advances to the next one every 6 s while focused and on each tap; the bubble names the exercise.

- **Pose model**: `computePetMotion({ exercise, elapsed, time, reduceMotion })` returns side-symmetric semantic values (positive = outward/up/forward): `hop`, `armRaise {left,right}`, `armSwing {left,right}`, `handWave`, `legSpread {left,right}`, `legLift {left,right}`, `kneeBend {left,right}`, `tailWag`. Each exercise is a pure function of its elapsed time multiplied by an ease-in (0.25 s) / ease-out (0.35 s) envelope, so every greeting starts and ends in the display pose.
- **Axes measured on the three bundled GLBs (2026-11-24)** and applied in `applyPetMotion` with the side sign: arm raise `UpperArm_R` +Z / `UpperArm_L` −Z; arm swing forward −X (both); leg spread `UpperLeg_R` +Z / `UpperLeg_L` −Z; leg lift forward −X (both); knee bend `LowerLeg_*` +X; hand wave `Hand_R` +Z; tail `Tail_1` Z. Asserted per exercise on every GLB (`applyPetMotion.test.ts`).
- **State**: `PetAnimation.requestGreeting(exercise)` stores the exercise with the start time; `PetCanvas` gains `exercise` (default `wave`).
- **Hands visible (revised 2026-11-24 after the iPhone run)**: the user saw the raised arms disappear behind the face. Measured: on the professional fox the head spans x −0.205..0.188 and the shoulder is at x −0.125, so any hand above the head bottom (y 0.567) stays inside the head silhouette; the forearm is too short to lift the hand beside the head. Arm raises are capped at 95° (hands beside the head, at or slightly above shoulder height), the overhead press became **lateral raises**, and a test samples every exercise on every GLB and fails if a hand enters the `Head` bounding box.
- **Limits**: no ground contact solving (feet lift slightly when legs spread; hops hide it); no squats (would need hip lowering with foot locking).
- **Alternative**: Blender-authored exercise clips + `AnimationMixer` (more natural; needs an art pass per exercise). Still deferred by the user's earlier choice of code animation.

### D8. Pet components token migration

Replace literals in `ColorPicker`, `OptionToggle`, `PetCustomizationPanel`, `SegmentedControl`, `SpeciesSelector` with tokens. Visual intent preserved (`#1F2937` → `textPrimary`/`border`), existing component tests must stay green unchanged except where they assert a literal color. The pet's 3D palette (`petPalette.ts`) is product data, not UI styling, and is not touched.

### D9. Strings

`src/i18n/es.ts` exports a nested `as const` object; a `t`-free approach (direct typed property access, e.g. `strings.tabs.home`) gives compile-time key checking without an i18n library. Plural/number formatting uses `Intl.NumberFormat('es-CL')`.

## Configuration

- `app.json`: `userInterfaceStyle: "light"`.
- `package.json`: add `@expo/vector-icons`.
- Jest: if `@expo/vector-icons` font loading fails in tests, mock it in `jest.setup` (documented).
- No environment variables, no secrets.

## External integrations

None. No backend, Supabase, health APIs or analytics.

## Validation

- Form validation: pure validators (D5) with the rules in the `quick-log` spec; errors are Spanish user-facing strings from `es.ts`.
- Design validation: contrast test, token-usage test (no hex/fontSize literals outside `src/theme/`), boundary test.

## Error handling

- Form errors are inline per field; no exceptions thrown for user input.
- A route-level `ErrorBoundary` export in the root layout renders `ErrorState` with a retry that calls the boundary's `retry`, so an unexpected render error never shows a raw stack in production builds.
- The pet keeps its own load/validation fallback (unchanged).

## Security and privacy

- No credentials, tokens or network. Weight and activity are personal health-adjacent data: kept only in memory, never logged (`console.*` of entries forbidden), never sent anywhere.
- The diagnostics link remains gated by `__DEV__`.

## Observability

No analytics or remote logging in this stage. Development-only `console.warn` is allowed for unexpected navigation states and must not include entry values.

## Retry, timeout, caching

Not applicable (no network). The pet GLB cache is unchanged.

## Test strategy

- **Unit (pure)**: contrast functions and declared pairs; spacing scale; number parsing; each validator (valid, required, ranges, decimals, trimming); reducer (add, ids, countByKind).
- **Component (RNTL 14, async API)**: each primitive (variants, states, accessibility props, clamping, modal exits), `AppTabBar` (order, selection, register button not a tab), `QuickLogMenu`, each form (invalid submit, valid submit, double tap, cancel with/without changes, presets).
- **Navigation (`expo-router/testing-library` `renderRouter`)**: launch on Hogar, tab switching, register → menu → form → save → back to origin tab with banner, secondary screens and back, `/training` vs `/training/routines` resolution, `/pet-diagnostics` reachable.
- **Static**: token-usage test, architecture boundary test (`components/ui` no `expo-router`; pet no navigation/quick-log imports), `tsc --noEmit`, `expo lint`.
- **Pet regression**: full existing suite (`npm test`) stays green.
- **Layout**: render tab screens, menu and forms with mocked window 320x568 and 430x932 and safe-area insets; assert no fixed widths exceed the window (style inspection).
- **Device (Expo Go, iPhone)**: checklist in tasks; Android NOT VALIDATED.
- **E2E**: Maestro/Detox not configured → not applicable in this change; a headless web run is a development smoke check only.

## Deployment / environment

JS-only change plus a dependency included in Expo Go: no native rebuild, no EAS profile change. Run with `npx expo start` (or `--tunnel ngrok`) and Expo Go SDK 58.

## Risks / Trade-offs

- [GL canvas keeps rendering on hidden tabs → FPS/battery] → measure on iPhone with the Hogar tab hidden; if a problem is observed, propose pausing the R3F frameloop on blur as a follow-up change (pet module change needs its own approval).
- [Pet pan gesture vs. tab bar / sheet gestures] → sheet is a modal; device checklist rotates the pet after each navigation path.
- [`/training` tab and `/training/routines` stack route collision] → navigation test; fallback layout recorded in D1.
- [`@expo/vector-icons` font loading in Jest] → mock in setup.
- [RN `Modal` + Expo Router modal on iOS: opening a route while the sheet is dismissing can drop the push] → close the sheet first and push on iOS `onDismiss` (1 s safety timer) or after 350 ms where `onDismiss` does not exist; covered by the device checklist.
- [In-memory data lost on restart] → explicit notice in each form; persistence in UX-003.
- [Darker primary shifts the brand look] → brand orange kept for large accents; reviewed with the user on the device screenshots.

## Migration Plan

1. Add tokens and primitives (no visible change).
2. Migrate pet components to tokens (visual parity).
3. Introduce `(tabs)` and move `index.tsx` into `(tabs)/index.tsx` (same `/` URL).
4. Add register button, menu, forms, secondary screens.
Rollback: revert the branch; no data migration, no native changes.

## Change request after the iPhone run (2026-11-23 / 2026-11-24)

The user asked to move pet customization to its own screen, show **Configurar mascota** on Hogar when no pet exists, and greet the user with the pet when it exists. On 2026-11-23 it was first deferred to UX-003; on 2026-11-24 the user decided to implement it in UX-002 with in-memory storage (design D7). Persistence across restarts stays in UX-003; a 3D greeting animation stays out of scope.

### D12. Bubble beside the pet (user report 2026-11-24, iPhone)

The phrase sat in its own row above the canvas, about 200 pt above the pet's ears, so the user looking at the pet did not notice it. The `SpeechBubble` is now overlaid on the canvas (`position: absolute`, `pointerEvents="none"` so the tap still reaches the pet) with its bottom at about one third of the canvas height, just above the head; it gains an accent border and an opt-in `animateOnChange` pop (React Native `Animated` spring scale 0.8 → 1 plus fade, native driver; skipped with reduce motion). Alternatives rejected: a bigger bubble in the old row (still outside the focus area), drawing the text in the 3D scene (no text support in the current renderer, not accessible).

### D13. Code review fixes (2026-11-25)

Applied: back control fallback to Hogar (`leaveScreen`, shared by the header, the pet setup screen and the quick log forms), rotation timer restarted by a tap (`useExerciseRotation`), iOS form opening tied to `onDismiss`, functional field updates with errors derived from the input, reduce motion race, shared `src/test/utils/sourceFiles.ts` for the source-scanning tests, which now also detect side-effect imports (`import 'three'`).

Rejected: keeping the GLB source in memory while Hogar is hidden (disposal on unmount is required by `pet-3d-viewer`); removing the root `SafeAreaProvider` (explicit by design, task 5.1); input `maxLength` equal to the validator limit (the 40-character margin lets the form show the "too long" message); caching the animated bones (no measured frame cost).

### D14. Second code review fixes (2026-11-26)

Applied: the Hogar bubble is no longer a live region (TalkBack announced a phrase every 6 s forever); a tap on the pet announces the new phrase once. `SavedBanner` keeps the single `announceForAccessibility` call and drops `accessibilityRole="alert"`, which could announce the confirmation a second time. Integer fields accept Spanish thousands separators ("1.500" → 1500) through `parseGroupedInteger` in `src/utils/parseDecimal.ts`; decimal fields keep the dot or comma as decimal separator, because "72.5" kg is common and a grouped decimal value has no use in these forms.

Rejected again: caching the animated bones (per-frame `traverse`), still without a measured frame cost.

### D15. Third code review fixes (2026-11-27)

Applied: the high knees spec now states the 6 alternating lifts (3 per leg) that the code produces and the user validated on the iPhone (the spec said 4); the Hogar bubble renders only with the canvas, so it no longer points at an empty area behind a modal form; a grouped integer cannot start with a zero group ("0.250" is not 250 ml); the menu entry count reads `entries.length`.

Rejected again: the GLB reload when Hogar loses focus (one canvas at a time, `pet-3d-viewer` disposal), caching the animated bones (no measured frame cost), input `maxLength` 120/240 against the 80/200 validator limits (kept so the form can show the "too long" message; pending the user's confirmation).

## Open Questions

None. Q1 and Q2 were confirmed by the user on 2026-11-24 (task 12.3), together with the "Registro guardado" banner shown briefly over the title:
- Q1. Darker accessible primary orange vs. using brand `#F36B2B` everywhere with dark text — default: darker primary (accessibility requirement wins).
- Q2. Spanish locale for number formatting — default `es-CL` (team location); change only affects formatting.
