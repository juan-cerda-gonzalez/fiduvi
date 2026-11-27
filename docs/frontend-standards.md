---
description: React Native + Expo development standards for new and existing Android/iOS projects, including stack compatibility, architecture, security, native modules, graphics, testing, CI and SDD gates.
globs: ["**/app.config.{js,ts}", "**/expo-env.d.ts", "**/metro.config.{js,cjs}", "**/app/**/_layout.tsx", "**/src/app/**/_layout.tsx"]
alwaysApply: false
---

# React Native Mobile Project Configuration and Best Practices

## Table of Contents
- [Overview](#overview)
- [Standard Activation and Precedence](#standard-activation-and-precedence)
- [Project Detection and Initialization Strategy](#project-detection-and-initialization-strategy)
- [Technology Stack](#technology-stack)
  - [Supported Baseline Snapshot](#supported-baseline-snapshot)
- [Project Structure](#project-structure)
- [Coding Standards](#coding-standards)
- [Architecture and State Management](#architecture-and-state-management)
- [UI/UX Standards](#uiux-standards)
- [Navigation Standards](#navigation-standards)
- [Native Platform Integrations](#native-platform-integrations)
- [Optional 3D and Graphics Features](#optional-3d-and-graphics-features)
- [Testing Standards](#testing-standards)
- [Configuration and Security Standards](#configuration-and-security-standards)
- [Build, Distribution, and Updates](#build-distribution-and-updates)
- [Performance Best Practices](#performance-best-practices)
- [Development Workflow](#development-workflow)
- [Migration Strategy](#migration-strategy)
- [Definition of Done](#definition-of-done)

## Overview

This document defines the engineering standard for **React Native mobile applications targeting Android and iOS**, with **Expo and TypeScript** as the preferred baseline for new projects.

It applies to:
- existing React Native applications that must be extended without unnecessary architectural changes;
- new cross-platform mobile applications initialized under an approved OpenSpec change.

**Scope and terminology:** React Native delivers native mobile interfaces from a shared JavaScript/TypeScript codebase. It is a cross-platform/native solution, **not** a WebView-based hybrid application. Use React Native native components, not HTML/CSS or React DOM components. This standard does not replace the separate React web standard.

**Harness rule:** Select this standard only when the project is explicitly declared as React Native/Expo or when inspection confirms a React Native project. Do not select it merely because a project contains React or TypeScript. Resolve any overlapping globs using project-type routing rather than filename matching alone.

## Standard Activation and Precedence

**Important:** Frontmatter `globs` and `alwaysApply` do not, by themselves, implement Specboot routing. Whether the Harness loads this document depends on its actual selection/copying mechanism. Verify it in the repository and add a routing test; do not assume it works merely because this Markdown file exists.

- **New projects:** Explicitly declare `frontend: react-native` (or the existing equivalent project-type field in the Harness). Choose the React Native standard before generating implementation plans or code. Do not invent a new configuration key without adapting the real loader.
- **Existing projects:** Inspect `package.json` and configuration. `react-native` is the decisive dependency; `expo` indicates Expo integration. A project with `react`, `react-dom` or `.tsx` alone is not proof of React Native.
- **Ambiguous or mixed monorepos:** Scope standard selection per application/workspace. React web rules apply to web packages; native rules apply to mobile packages. Shared portable TypeScript packages may follow platform-neutral rules.
- **Conflicts:** Explicit approved requirements and existing application constraints take precedence over optional library choices. **Security, privacy, platform policy, and applicable quality gates are never silently waived.** Record exceptions and obtain approval.
- **Regression checks:** Test selection against (a) React web-only project, (b) Expo app, (c) bare React Native app, and (d) monorepo containing web and mobile apps. Fail if web conventions are injected into native code or vice versa.

The narrow globs in this file are hints for Expo-oriented projects, **not** reliable project detection or a replacement for the Harness router. Some bare React Native projects will not match these globs; explicit routing must still work.

## Project Detection and Initialization Strategy

Before implementing a change, inspect the repository and the approved OpenSpec change.

### Existing Mobile Application

- Inspect `package.json`, lockfile, `app.json` / `app.config.ts`, native folders, navigation, state, storage, testing, and build setup.
- Preserve the existing package manager, supported versions, routing, state solution, native workflow, and architecture unless an approved change requires migration.
- Determine whether the app uses Expo managed/prebuild/development builds or bare React Native; do not convert workflows implicitly.
- Review Android and iOS platform-specific behavior and existing native modules before adding dependencies.
- Prefer reuse of existing components, hooks, services, design tokens, and tests.
- Record any proposed migration, compatibility risk, or breaking change in the OpenSpec plan.

### New Mobile Application

When an approved OpenSpec change requires a new application:

1. Initialize an Expo application with TypeScript using the currently supported official template. Ensure the template generated the intended Expo SDK; `@latest` on a creation CLI does not guarantee the newest SDK in every transition window.
2. Select the latest **stable, mutually compatible** Expo SDK, React Native, React, Node.js, and TypeScript versions. Do not independently install the latest version of every package.
3. Prefer Expo Router for a new app, unless requirements justify another navigation solution.
4. Establish project structure, strict typing, linting, formatting, environment handling, and test setup.
5. Verify startup in the selected workflow and establish Android/iOS development-build feasibility; complete device/build coverage according to the defined acceptance gates and available build infrastructure.
6. Record validated versions in `package.json`, lockfile, and project documentation.

Example initialization (confirm current CLI/template guidance before running):

```bash
npx create-expo-app@latest my-mobile-app
cd my-mobile-app
npx expo install --check
npx expo-doctor
```

Do not use Create React App, React DOM, Bootstrap, React Router DOM, or Cypress as the default native-mobile stack.

## Technology Stack

### Version Policy

This standard is **version-policy driven**, not tied to a permanently hard-coded version matrix:
- For new applications, resolve the current stable Expo SDK compatibility matrix at project creation time.
- Install Expo-managed native packages using `npx expo install` rather than independent `npm install <latest>`; run the Expo compatibility check after dependency changes.
- Keep the React, React Native, and Expo versions supported by the selected Expo SDK.
- Commit exactly one lockfile from the selected package manager; keep CI installation reproducible and record compatibility exceptions.
- For existing applications, preserve current supported versions unless migration is approved.
- Update this standard and the executable scaffold together when changing baseline dependencies.

### Supported Baseline Snapshot

This is a **dated official compatibility reference**, not proof that native modules have been tested on the project's physical devices, and not an instruction to freeze all future projects on old versions.

| Component | Official compatibility reference (2026-10-30) | Policy |
| --- | --- | --- |
| Expo SDK | **58 (stable)** | Project baseline since the change `upgrade-expo-sdk-58`; Expo Go from the stores supports only SDK 58 |
| React Native | **0.88.x** | Installed through the SDK 58 compatibility matrix (0.88.1); strict TypeScript API is the default |
| React | **19.3.0** | Keep paired with Expo SDK 58 |
| Gesture Handler | **~3.3.0** | Use the hook API (`usePanGesture`); the old builder types carry the `Legacy` prefix |
| Node.js | **22.13+ (22 line), 24.3+ (24 line) or 26+** | Satisfy Expo SDK 58's Node minimum and pin CI toolchain |
| TypeScript | **Expo-template-compatible version** | Use the version supported by the project; strict mode |
| Android minimum | **Android 7+ (SDK-dependent)** | Confirm policy and device support requirements before release |
| iOS minimum | **iOS 16.4+ (SDK-dependent)** | Confirm product device coverage and build toolchain |

Authoritative references:
- Expo SDK matrix: https://docs.expo.dev/versions/latest/
- Expo SDK 58 changelog: https://expo.dev/changelog/sdk-58
- Creating an Expo project: https://docs.expo.dev/get-started/create-a-project/

**Upgrade rule:** On each new project, verify the current stable matrix. Update this snapshot and any executable scaffold **in the same approved change** if a newer compatible baseline is selected. Record actual resolved versions and validation date in the application docs. Avoid manually forcing React Native versions ahead of the chosen stable Expo SDK.

### Core Technologies

| Concern | Preferred baseline | Notes |
| --- | --- | --- |
| Mobile framework | React Native with Expo | Android and iOS |
| Language | TypeScript | Strict mode for new code |
| UI | React Native core components | `View`, `Text`, `Pressable`, `TextInput`, `FlatList` |
| Navigation | Expo Router | Preferred for new Expo apps |
| Styling | React Native `StyleSheet` + design tokens | Existing libraries may be retained |
| Icons | `@expo/vector-icons` (Ionicons) | Included in Expo Go; FIDUVI uses it only through the typed `AppIcon` wrapper (since UX-002) |
| Haptics | `expo-haptics` | Included in Expo Go; FIDUVI uses it only through `src/utils/haptics.ts` (skipped on web, never throws) (since UX-002) |
| Local state | React hooks | Default for component-local state |
| Shared client state | Zustand, when justified | Optional, not mandatory |
| Remote/server state | TanStack Query, when justified | Optional caching and synchronization |
| HTTP | `fetch` or existing approved client | Typed service boundary |
| Local preferences | AsyncStorage or equivalent | Non-sensitive data only |
| Structured local data | Expo SQLite, when justified | Migrations required |
| Secure secrets/tokens | Expo SecureStore or platform secure storage | Never plaintext storage |
| Unit/component tests | Jest + React Native Testing Library | Match Expo-compatible preset |
| End-to-end tests | Maestro or Detox | Select per project and CI needs |
| Static checks | ESLint, TypeScript, formatter | Expo-compatible configuration |
| Build/release | EAS Build or existing native CI | Native signing and store distribution |

### Optional Feature Libraries

Add only when the approved change needs them:
- `react-native-reanimated` for advanced animations;
- `react-native-gesture-handler` where gesture interactions require it; configure its root/provider requirements according to the installed version;
- `expo-notifications` for push/local notifications;
- camera, location, biometrics, media, and sensor modules;
- platform health-data adapters (Apple HealthKit / Android Health Connect), with granular permissions and reconciliation of queried records;
- Three.js / React Three Fiber native renderer / Expo GL for 3D rendering, **only after a device proof of concept**. These are optional and should not be treated as universally compatible with every Expo SDK.

Check Expo SDK and native-module compatibility before selecting optional packages. Some features require a custom development build and cannot be validated in Expo Go.

## Project Structure

Suggested baseline for a **new** Expo Router application (adapt to the actual scaffold):

```text
mobile/
├── app/                         # Expo Router routes (or src/app/, choose one)
│   ├── _layout.tsx
│   └── index.tsx
├── src/
│   ├── components/              # Reusable, presentation-focused components
│   ├── features/                # Feature-specific UI, hooks, domain logic
│   ├── hooks/                   # Shared hooks
│   ├── services/                # API and external integration adapters
│   ├── store/                   # Shared client state, when needed
│   ├── storage/                 # Persistence adapters and migrations
│   ├── theme/                   # Design tokens, spacing, typography, colors
│   ├── types/                   # Shared TypeScript types
│   └── utils/                   # Pure reusable helpers
├── assets/                      # Images, fonts, and optional 3D models
├── __tests__/                   # Shared/integration tests when appropriate
├── app.config.ts                # Expo configuration (or app.json, as selected)
├── package.json
├── tsconfig.json
├── eas.json                     # If EAS Build profiles are used
└── README.md
```

Guidelines:
- Keep route files thin; move business logic into features/domain services.
- Colocate feature-specific tests and UI when that improves maintainability.
- Do not create unused folders or dependencies solely to match this example.
- Add `android/` and `ios/` only when generated or required by the selected workflow; decide whether they are committed or regenerated through Continuous Native Generation and document that policy. Since SDK 57, note that `expo prebuild` cleans/regenerates native directories by default; do not keep manual changes exclusively in disposable native files.
- Prefer a single route root (`app/` or `src/app/`), not both; follow Expo Router precedence rules.

## Coding Standards

### Naming Conventions

- Use English for identifiers, filenames, comments, technical logs, and commit messages.
- Components/types/interfaces: `PascalCase` (`PetPreview`, `PetConfig`).
- Functions/variables: `camelCase` (`loadProfile`, `selectedColor`).
- Constants: `UPPER_SNAKE_CASE` for immutable module-level constants (`MAX_RETRIES`).
- Hooks: `use` prefix (`usePetConfiguration`).
- Component filenames: `PascalCase.tsx`; utilities/services: `camelCase.ts`.
- User-facing text must be localizable; product language is not constrained to English.

### Component Conventions

- Use function components and hooks for new code.
- Use TypeScript props; avoid `any` and unsafe assertions.
- Keep components small and focused; separate domain logic from rendering.
- Prefer composition over deep prop drilling or inheritance.
- Never use DOM elements (`div`, `span`, `button`) or browser-only APIs in native UI.

```tsx
import { Pressable, StyleSheet, Text, View } from 'react-native';

type PetColorPickerProps = {
  selectedColor: string;
  onColorChange: (color: string) => void;
};

export function PetColorPicker({
  selectedColor,
  onColorChange,
}: PetColorPickerProps) {
  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Choose blue pet color"
        accessibilityState={{ selected: selectedColor === '#3478F6' }}
        onPress={() => onColorChange('#3478F6')}
        style={styles.button}
      >
        <Text>Blue</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  button: { minHeight: 44, minWidth: 44, justifyContent: 'center' },
});
```

### Async Operations and Errors

- Show explicit loading, empty, success, and error states when relevant.
- Cancel or ignore obsolete asynchronous results on unmount or parameter changes.
- Avoid unhandled promise rejections.
- Present actionable, localized user-facing messages; keep internal diagnostic detail out of the UI.
- Never log tokens, credentials, sensitive personal information, or full health records.

## Architecture and State Management

### Separation of Concerns

- **UI layer:** screens, navigation, visual components, accessibility.
- **Application layer:** use cases and orchestration.
- **Domain layer:** pure rules, models, validation, transformations.
- **Infrastructure layer:** API clients, storage, health/native modules, analytics.

Keep domain logic platform-independent where practical. Native APIs should be wrapped behind typed adapters so they can be mocked and tested.

### State Ownership

- Use `useState` / `useReducer` for local UI state.
- Use context for stable, broadly shared dependencies or small global concerns.
- Use a shared store only when multiple screens/features genuinely need synchronized client state.
- Use a server-state solution only when remote caching, retries, invalidation, or synchronization justify it.
- Avoid duplicating remote data in client stores without a clear reason.
- Persist only the minimal state required; use schema/versioned migrations for durable records, including rollback or safe-reset handling when migration fails.

### Service Layer Architecture

- Centralize network and platform calls in typed services/adapters.
- Use environment-specific API base URLs; never assume `localhost` from a physical device points to the development machine.
- Use timeouts, cancellation, appropriate retry/backoff, and clear error mapping.
- Validate external data at trust boundaries when appropriate.
- Handle offline and connectivity transitions for flows that require them; document retry, queue, conflict and idempotency policies when writes synchronize later.
- Keep secrets and privileged API operations on a trusted backend; mobile binaries are inspectable.

```ts
export type UserProfile = { id: string; displayName: string };

export interface ProfileRepository {
  getProfile(userId: string): Promise<UserProfile>;
}

export async function loadProfile(
  repository: ProfileRepository,
  userId: string,
): Promise<UserProfile> {
  if (!userId.trim()) throw new Error('User ID is required');
  return repository.getProfile(userId);
}
```

## UI/UX Standards

### Native Design

- Use `View`, `Text`, `Pressable`, `TextInput`, `ScrollView`, `FlatList`, and other React Native primitives.
- Respect platform conventions while maintaining a consistent product design system.
- Use design tokens for colors, typography, spacing, radius, and elevation.
- Respect safe areas using current supported APIs (such as `react-native-safe-area-context`), notches, status bars, keyboard behavior, and dynamic text scaling.
- Support portrait/landscape or tablet layouts when product requirements call for them.
- Do not assume CSS layout, HTML semantics, hover interactions, or browser events.
- Use `FlatList` / `SectionList` for large lists rather than mapping large collections into `ScrollView`.

### Forms

- Use controlled inputs where appropriate; validate user input and disable duplicate submissions.
- Handle keyboard appearance and dismissal, focus, and error messages.
- Use native-appropriate selectors and date/time pickers where needed.
- Make touch targets comfortably sized (at least 44x44 pt on iOS where practical; follow current platform recommendations for Android).

### Accessibility

- Use `accessibilityRole`, `accessibilityLabel`, `accessibilityHint`, and `accessibilityState` where appropriate.
- Verify VoiceOver and TalkBack flows for critical screens.
- Support dynamic font sizes, sufficient contrast, and reduced motion preferences.
- Do not communicate status using color alone.
- Provide text alternatives for meaningful images and controls.

### Localization

- Externalize user-facing strings and formatting rules.
- Use locale-aware dates, numbers, and units.
- Keep technical identifiers in English while allowing Spanish and other UI languages.

## Navigation Standards

- For new Expo applications, prefer Expo Router and file-based routing.
- Use typed route parameters where supported.
- Keep navigation logic outside reusable presentation components.
- Use native stack/tab patterns appropriate to the product.
- Handle Android back behavior, deep links, authentication boundaries, and route restoration when required; avoid accidental protected-screen exposure via cached navigation state.
- Avoid passing large mutable objects through navigation params; pass stable IDs and retrieve state through appropriate services.
- Preserve an existing React Navigation setup unless a migration is explicitly approved.

## Native Platform Integrations

### Permissions and Privacy

- Request permissions only when a feature requires them, with a clear explanation.
- Handle granted, denied, limited, revoked, and unavailable states where applicable.
- Avoid requesting permissions at first launch without context.
- Follow platform policies and applicable privacy requirements for health, camera, location, notifications, and other sensitive data.
- Minimize collection, storage, and retention of personal data.
- Declare only required permissions in platform manifests/config plugins. Verify iOS usage descriptions, Android manifest declarations, app-store disclosures, and any health-specific policy before shipping.
- Respect consent withdrawal and feature degradation: a denied permission must not crash the app or block unrelated features.

### Platform Adapters

- Encapsulate native integrations behind typed interfaces.
- Use `Platform.select` or platform-specific files (`.ios.ts`, `.android.ts`) when behavior differs.
- Test on real Android and iOS devices for hardware, permissions, sensors, rendering, and performance-sensitive features.
- Document whether a feature works in Expo Go or requires a development build/native configuration.

### Background and Offline Behavior

- Do not assume JavaScript runs continuously in the background.
- Use platform-supported background APIs only when requirements and permissions justify them.
- Design synchronization to be idempotent, resilient to app termination, and tolerant of delayed data.
- Reconcile data using stable identifiers/timestamps where available to prevent double counting.
- For health/activity metrics, define the source of truth, aggregation windows, local calendar/time-zone handling, daylight-saving transitions, duplicate records, late sync and permission revocation. Keep raw health records out of diagnostics/analytics by default.

## Optional 3D and Graphics Features

3D rendering is **not part of the mandatory baseline**. Introduce it only for approved features that need it.

When required:

1. Evaluate Three.js, React Three Fiber native renderer, Expo GL, and related package compatibility for the selected Expo SDK. The native package/import path varies by React Three Fiber major version (historically `@react-three/fiber/native`, with a separate `@react-three/native` package documented for v10); confirm the installed stable version before importing.
2. Build a small **iOS and Android device** proof of concept before committing to a production 3D architecture; install necessary graphics/native modules in a development build instead of relying on Expo Go.
3. Validate Android and iOS rendering, gesture handling, background/foreground lifecycle, graphics-context recovery, memory use, sustained frame rate, battery use, and GLB/glTF asset loading.
4. Keep rendering components separate from character configuration, domain progression, and persistence.
5. Use optimized assets (geometry, texture resolution, materials, draw calls, animation clips); avoid expensive per-frame React state updates and unsupported Metro asset assumptions. Document the asset/GLB bundling approach. Do not overwrite Metro default `assetExts` / `sourceExts` when extending the resolver: merge the arrays from Expo defaults.
6. Dispose of graphics resources and pause/reduce work when scenes are inactive.
7. Consider modular meshes, materials, and morph targets for parameter-driven avatar customization; do not assume Three.js generates production-quality characters automatically. Keep the model rig, naming conventions, skinning and animation compatibility under an explicit asset contract.
8. Record the actual dependency versions and acceptance results: gesture correctness, scene teardown, color/material changes, 3D asset load, and performance on at least one representative physical device per platform.
9. If compatibility or performance is insufficient, document alternatives (such as a native rendering engine or a 2D fallback) and obtain approval before changing the stack.

References: https://r3f.docs.pmnd.rs/getting-started/installation and https://docs.expo.dev/versions/latest/sdk/gl-view/.

**Decision gate:** Three.js, React Three Fiber native and Expo GL are candidates, not guaranteed dependencies. Never make them mandatory for unrelated mobile projects or mark the 3D stack "validated" without both-platform evidence.

### Recorded 3D Validation Evidence

Evidence from the OpenSpec change `init-project` (2026-10-15). Details and commands live in `mobile/README.md`.

| Platform | Runtime | Stack | Result |
| --- | --- | --- | --- |
| iOS | Expo Go, iPhone 12 Pro Max, iOS 26.6.2 | Expo SDK 57, RN 0.86.3, `three` **0.170.0**, `@react-three/fiber` 9.8.2 (`@react-three/fiber/native`), `expo-gl` ~57.0.2 | PASS: scene renders, one-finger drag rotates, color changes in real time |
| Android | none | same | **NOT VALIDATED** (no physical device) |
| Web | headless browser | same | Development only; does not count as device validation |

Evidence from the OpenSpec change `multispecies-pet-generator` (PET-002, 2026-10-19). No dependency was added; versions are unchanged (`three` **0.170.0**, `@react-three/fiber` 9.8.2, `expo-gl` ~57.0.2). Details live in `mobile/README.md`.

| Platform | Runtime | Result |
| --- | --- | --- |
| Automated | Jest, 124 tests; `tsc`, `expo lint`, `expo install --check`, `expo-doctor` | PASS: species switching, validation, registry, resource disposal and boundary rules covered |
| Web | headless Chromium, 390x844 | Development only: wolf and fox render and every customization option applies; does not count as device validation |
| iOS | Expo, physical device (model, OS and runtime not provided) | Reported working well by the user; itemized checks not recorded. Sustained frame rate **NOT MEASURED** |
| Android | none | **NOT VALIDATED** (no physical device; risk accepted by the user) |

Constraints recorded from this evidence:
- **Pin `three` to an exact, device-verified version.** `three@0.186.1` failed on iOS in Expo Go at module load (`TypeError: undefined is not a function`), which also broke `@react-three/fiber/native`. Upgrade only after re-validating on a physical device.
- iOS validation used **Expo Go** instead of a development build (approved risk for this change). Sustained frame rate, background/foreground recovery and scene teardown were not yet measured; this stack is **not fully validated** until those results and an Android device result are recorded.
- On Windows, `npx expo install` can fail with `spawn npm ENOENT`; install with `npm install` using the versions in `node_modules/expo/bundledNativeModules.json`.

Evidence from the OpenSpec change `pet-3d-glb-models` (PET-003, 2026-10-20). No dependency was added; versions are unchanged (`three` **0.170.0**, `@react-three/fiber` 9.8.2, `expo-gl` ~57.0.2, `expo-asset` ~57.0.20). A `mobile/metro.config.js` now appends `glb` to the Expo default `assetExts`. The asset contract and the Blender production rules live in `docs/pet-model-production-spec.md`; implementation details live in `mobile/README.md`.

| Platform | Runtime | Result |
| --- | --- | --- |
| Automated | Jest 23 suites / 220 tests, `tsc`, `expo lint`, `expo install --check`, `expo-doctor` (18/18) | PASS: contract, validator, binder, cache lifecycle, descriptors, species switching, licenses, Metro config, provisional GLBs parsed with `GLTFLoader` in Node (textures stubbed) |
| iOS | Expo Go | **NOT VALIDATED** for GLB: GLB rendering, embedded PNG decoding and morph targets not yet run on a device |
| Android | none | **NOT VALIDATED** (no physical device) |

Constraints recorded from this change:
- Embedded PNG/JPEG texture decoding by `GLTFLoader` in Expo Go is unproven (it relies on Blob URLs and a texture loader); a device spike must pass before textured final models are accepted. If it fails, document the limitation and request approval before adding a development build.
- Final professional models are an art dependency (fox first, wolf second); the provisional GLBs are pipeline fixtures only, and the professional visual objective is **NOT MET** until the final models are integrated and validated.
- Polygon, texture, memory and FPS budgets are hypotheses until measured on identified devices.

Evidence from the OpenSpec change `upgrade-expo-sdk-58` (2026-10-30, patch versions updated 2026-11-05). Platform upgrade only: Expo SDK 58 (`expo` 58.0.23), RN 0.88.1, React 19.3.0, `react-native-gesture-handler` 3.3.0, `expo-gl` 58.0.4, `expo-asset` 58.0.20, `expo-file-system` 58.0.13; `three` stays **0.170.0** and `@react-three/fiber` stays 9.8.2. Details live in `mobile/README.md`.

| Platform | Runtime | Result |
| --- | --- | --- |
| Automated | Jest 36 suites / 428 tests, `tsc`, `expo lint`, `expo install --check`, `expo-doctor` (20/20), `expo export --platform ios` | PASS: GLBs bundled with MD5 equal to the sources; pan rotation callbacks covered with the Gesture Handler 3 hook API |
| iOS | Expo Go SDK 58, iPhone | **PENDING**: device run not yet recorded on SDK 58 |
| Android | none | **NOT VALIDATED** (no physical device) |

Constraints recorded from this change:
- The SDK 58 test tooling is part of the upgrade: Jest 30, `@testing-library/react-native` 14 (async `render`, `renderHook`, `fireEvent`, `act`) with `test-renderer` 1.3, and `@react-native/jest-preset` 0.88.1 (peer of `jest-expo` 58).
- On this Windows setup `npx expo install --fix` installed `expo` but then failed with `ERESOLVE` because it updates packages one by one; install the full SDK set (from `node_modules/expo/bundledNativeModules.json`) in one `npm install`, never with `--force` or `--legacy-peer-deps`, and restore exact pins (`react`, `react-native`, `react-native-reanimated`, `react-native-worklets`) if npm rewrites them to `^`.
- `npx expo start --tunnel` needs `expo login` on SDK 58; `--tunnel ngrok` keeps the legacy tunnel.

Evidence from the OpenSpec change `professional-fox-model` (PET-004, 2026-11-05 and 2026-11-09). `pet_fox.glb` is shown on the main screen since the `ENABLE_PROFESSIONAL_FOX` gate was opened on 2026-11-09; no dependency was added. Details live in `mobile/README.md`.

| Platform | Runtime | Result |
| --- | --- | --- |
| Automated | Jest 36 suites / 441 tests, `tsc`, `expo lint`, `expo export --platform ios`; `expo install --check` and `expo-doctor` (20/20) on the same dependencies before the v14 model | PASS: asset contract, proportions, neck clearance, budgets, color borders, display pose, color binding; GLBs bundled with MD5 equal to the sources |
| iOS | Expo Go SDK 58, iPhone 12 Pro Max, iOS 26.6.2 | **PASS (2026-11-09, user statement)**: load, texture, skinned display pose without tears, rotation, body and eye color, eye and ear size; frame rate, load time and memory NOT MEASURED |
| Android | none | **NOT VALIDATED** (no physical device) |

Evidence from the OpenSpec change `design-system-navigation` (UX-002, 2026-11-23). Not a 3D change, but the pet now renders inside the Hogar tab of a tab navigator; the pet module and the 3D versions are unchanged. One dependency added: `@expo/vector-icons` 15.0.2 (SDK 58 bundled version, in Expo Go). Details live in `mobile/README.md`.

| Platform | Runtime | Result |
| --- | --- | --- |
| Automated | Jest 64 suites / 739 tests, `tsc`, `expo lint`, `expo export --platform ios` | PASS (2026-11-24, including the pet setup and exercise greetings change requests); existing pet suites unchanged and green |
| Dependencies | `expo install --check`, `expo-doctor` | **FAIL, pre-existing**: 19/20, 13 SDK 58 patch releases newer than installed (not caused by UX-002; separate update change) |
| Web | headless Chromium 390x844 and 320x568 | Development only: 32/32 smoke checks, 0 console errors |
| iOS | Expo Go SDK 58, iPhone 12 Pro Max, iOS 26.6.2 | **PASS (2026-11-23, user statement)**: tab navigation, register menu, forms and the 3D pet in the Hogar tab after tab switches; VoiceOver NOT TESTED; frame rate NOT MEASURED. Change request 2026-11-24 (pet setup screen, Hogar canvas mounted only while focused): **PENDING** device run |
| Android | none | **NOT VALIDATED** (no physical device) |

Constraints recorded from this change:
- `AccessibilityInfo.sendAccessibilityEvent` is not implemented by react-native-web; call it only when it exists.
- Pet exercise greetings (wave, jumping jacks, high knees, lateral raises) are code-driven on top of the display pose (`rendering/animation/`); it depends on the bone axes recorded in `docs/pet-model-production-spec.md` and must stay allocation-free inside `useFrame`.
- `renderRouter` (expo-router/testing-library) hangs with Jest fake timers; shorten intervals with a module mock and use real timers instead.
- In Expo Router 58 the custom `tabBar` receives `{ state, descriptors, emitter, navigateToTab, insets }` (`BottomTabBarProps` from `expo-router/tabs`), not the classic React Navigation `navigation` prop.

Example separation:

```text
src/features/avatar/
├── domain/
│   └── avatarConfig.ts
├── components/
│   └── AvatarCustomizer.tsx
├── rendering/
│   └── AvatarScene.tsx
└── storage/
    └── avatarRepository.ts
```

## Testing Standards

### Unit Tests

- Test pure business rules, validation, transformations, and state transitions.
- Cover success, failure, boundary conditions, and idempotency where relevant.
- Mock platform adapters rather than requiring device APIs in pure unit tests.

### Component Tests

- Use React Native Testing Library with a compatible Jest preset. From v14 its `render`, `renderHook`, `fireEvent` and `act` are async: always `await` them.
- Test observable behavior, accessibility labels, interactions, loading, and error states.
- Avoid asserting implementation details or excessive snapshots.

### End-to-End Tests

- Choose Maestro or Detox based on device/CI requirements and project maturity.
- Test critical journeys on Android and iOS; include permission-denied and offline scenarios where relevant.
- Use stable selectors and deterministic fixtures.
- Do not claim a 3D rendering feature is validated solely from Jest or simulator snapshots; perform device smoke/performance tests.

### Test Organization

```text
src/features/profile/
├── ProfileScreen.tsx
├── profileService.ts
└── __tests__/
    ├── ProfileScreen.test.tsx
    └── profileService.test.ts
```

## Configuration and Security Standards

### TypeScript Configuration

- Extend the Expo-generated TypeScript configuration; enable strict mode.
- Preserve Expo/Metro-supported module settings; do not copy web-specific compiler targets or Cypress types.
- Configure aliases only when bundler, TypeScript, tests, and tooling resolve them consistently.

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true
  }
}
```

### ESLint and Formatting

- Use Expo-compatible ESLint rules and a consistent formatter.
- Enforce hooks rules, TypeScript safety, and import consistency.
- Run lint and type checking in CI.

### Environment Configuration

- Keep development, staging, and production settings explicit.
- Use `EXPO_PUBLIC_` variables only for values safe to embed in the client bundle.
- Never put private API keys, signing secrets, credentials, or privileged service tokens in client environment variables.
- Use secure CI/build secrets and backend-side secret management.
- Treat all client-side configuration as publicly inspectable.

### Data Protection

- Store authentication tokens only in an appropriate secure storage mechanism.
- Never store sensitive information in AsyncStorage or unencrypted logs.
- Validate backend TLS and authentication; do not disable certificate checks to make development easier.
- Apply data minimization, deletion, and retention policies to personal data.

## Build, Distribution, and Updates

### Native Application Identity

- Define and protect stable Android application ID (`android.package`) and iOS bundle identifier (`ios.bundleIdentifier`), display name, deep-link scheme, icons, version and build numbers.
- Keep dev/staging/production environments isolated, with appropriate package IDs, service endpoints, app schemes, signing and analytics configurations where applicable.
- Pin the expected Node/package-manager versions and lockfile in CI; use reproducible install commands. Document required Android SDK, Xcode/macOS, and supported device/OS baseline.
- On Windows/Linux, do not require local iOS Xcode commands; plan iOS cloud builds and real-device distribution through an approved workflow.

### Development and Release Builds

- Use development builds (`expo-dev-client`) when testing custom native modules, graphics capabilities, or functionality not supported in Expo Go.
- Maintain explicit development, preview/staging and production build profiles (for example in `eas.json` when EAS Build is selected).
- Add or modify native modules/config plugins only with appropriate build and device verification. Check provisioning, signing, entitlements and platform permissions.
- Test at least one release/production-like build before deployment. Debug mode and Expo Go are not acceptable substitutes for release smoke tests.
- Treat dependency changes that alter native code or config plugins as **new binary** changes. Rebuild the development client and native release binary as needed.

### Over-the-Air Updates

- JavaScript/assets updates may be delivered via a compatible OTA mechanism when configured, but native module, permission, SDK or native configuration changes require a new native binary.
- Define runtime compatibility (for example `runtimeVersion` when using EAS Update) and rollout/rollback policies; never push an update into incompatible native runtimes.
- Check the current Apple/Google store policies and applicable legal requirements before each release; do not hard-code their submission requirements as eternal constants.

## Performance Best Practices

### Rendering

- Avoid unnecessary rerenders; memoize only where profiling demonstrates benefit.
- Keep animations on appropriate native/UI threads when supported.
- Optimize images, lists, fonts, and startup work.
- Avoid blocking the JS thread with heavy synchronous computations.
- Profile both release and development builds; development-mode performance is not representative.

### Memory and App Lifecycle

- Clean up subscriptions, timers, event listeners, and native resources.
- Respond correctly to app foreground/background transitions.
- Avoid retaining large decoded assets or graphics resources when screens are inactive.

### Network and Storage

- Cache responsibly, paginate large responses, and handle intermittent connectivity.
- Batch writes where useful and design schema migrations for persisted data.
- Measure cold start, screen responsiveness, memory, and frame rate on representative devices.

## Development Workflow

### OpenSpec / Harness Workflow

1. Identify project type and inspect existing implementation.
2. Read the approved OpenSpec change, acceptance criteria, and architecture constraints.
3. Validate dependency and native-module compatibility before implementation.
4. Produce a small implementation plan and document risks.
5. Implement incrementally with tests and platform checks; do not treat a web-only or simulator-only run as proof of all native behavior.
6. Update specifications, architecture decisions, dependency documentation, and operational instructions when changed.
7. Request review before merging; do not bypass existing Harness quality gates.
8. Verify the Harness-selected standard and application target are recorded in the plan/traceability artifacts. If project-type discovery is ambiguous, stop implementation and resolve routing rather than applying web defaults.

### Git Workflow

- Use small, focused feature branches, with descriptive English commits.
- Follow repository branch naming conventions; use a `-mobile` suffix only if the repository uses platform-specific suffixes.
- Review dependency changes, permissions, and platform-specific impact in pull requests.
- Avoid committing generated credentials, provisioning profiles, signing keys, or local environment files.

### Development Scripts

Scripts vary by scaffold; document the actual commands in `package.json` and README. Common checks include:

```bash
npx expo start
npx expo run:android
npx expo run:ios
npx expo install --check
npx expo-doctor
npx tsc --noEmit
npm run lint
npm test
```

`expo run:ios` requires a supported macOS/Xcode environment. Native device builds and store distribution require appropriate signing/provisioning; EAS may provide cloud build options. Do not assume every command is available on every development machine. Run scripts using the repository's chosen package manager; the `npm` commands above are examples, not a mandate to switch package managers.

For Android/iOS native work, use development builds and a repeatable smoke-test checklist. Before releasing, verify `npx expo install --check`, `npx expo-doctor`, and the lockfile match the chosen SDK.

### Quality Gates

**Always required for changes that affect application code:**
- Type checking, linting, Expo compatibility checks and relevant tests pass in CI.
- Exactly one lockfile and documented, compatible dependencies are committed.
- Approved acceptance criteria and SDD traceability are demonstrated; architecture/specification artifacts are updated when the change affects them.
- Sensitive data is excluded from logs/build artifacts; permissions and security implications are reviewed.

**Conditional gates (must be explicitly planned when applicable):**
- On native/config-plugin/SDK changes: rebuild development clients, validate both platforms and check store permissions/signing.
- On graphics/gestures/sensors/health changes: perform physical-device validation on iOS and Android and record devices/OS versions and outcomes.
- On persistence/offline changes: test migrations, corruption/failure recovery, retries and data reconciliation.
- Before release: run Android and iOS release-build smoke tests and verify environment, app identity, deep links, accessibility and store policy compliance.

**No false green:** If platform hardware or build infrastructure is unavailable, record the missing verification as **not validated** with an explicit blocker or approved risk; do not claim the gate passed.

## Migration Strategy

### JavaScript to TypeScript

- Use TypeScript for all new code.
- Migrate existing JavaScript incrementally under approved scope.
- Introduce types at service and native-adapter boundaries first.

### Expo / React Native Upgrades

- Treat SDK upgrades as planned changes with dependency compatibility checks.
- Follow official Expo upgrade guidance, update native modules, and test both platforms.
- Never combine an unrelated feature change with a major framework migration without approval.

### Web to Native

- Reuse portable domain logic and TypeScript types where appropriate.
- Rewrite DOM-specific UI, CSS, browser storage, web navigation, and browser-only dependencies for native equivalents.
- Do not assume a React web project can be converted to React Native by changing package versions.

## Definition of Done

A mobile change is complete when:

- The approved OpenSpec acceptance criteria are satisfied.
- Architecture and platform conventions are respected.
- TypeScript, linting, and relevant automated tests pass.
- Both Android and iOS are covered by the agreed validation plan; native-sensitive functionality requires recorded physical-device evidence, and missing validation is clearly marked as an unresolved gate.
- Permissions, security, offline behavior, and accessibility have been considered where relevant.
- Documentation and executable scaffold/dependency configuration remain consistent.
- Known limitations and follow-up work are documented.

This standard provides the default foundation for maintainable, secure, and testable React Native applications. Preserve existing application conventions unless an approved OpenSpec change explicitly authorizes migration, without silently waiving security, privacy, accessibility, or applicable quality gates.

**Scope note:** This is a reusable engineering **rule document**, not a ready-to-run React Native project scaffold. Creating this file does **not** automatically register a new project type in Specboot; the loader/router and corresponding tests must be updated separately.
