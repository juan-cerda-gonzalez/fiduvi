## Why

FIDUVI is a gamified fitness app (Android and iOS) built around an evolving 3D virtual pet. No mobile project exists yet, and the 3D stack (Three.js, React Three Fiber, Expo GL) is a documented decision gate in `docs/frontend-standards.md`: it is not validated until it runs on physical iOS and Android devices. This change delivers the smallest vertical slice that proves the stack and fixes the module boundaries before any pet feature is built.

Source: story PET-001 (enriched), provided directly. No Jira issue was queried.

## What Changes

- Create the Expo + TypeScript mobile project in `mobile/` (Expo Router, development build, not Expo Go).
- Integrate `three`, `@react-three/fiber` (native entry point) and `expo-gl`, after a device proof of concept (PoC) with a go/no-go decision.
- Render a placeholder pet built from primitive geometries (body, eyes, ears) with basic lighting.
- Rotate the pet with a one-finger drag gesture.
- Change the pet body color in real time from a preset swatch picker.
- Establish a modular `pet` feature (`domain/`, `rendering/`, `components/`) decoupled from business logic, with documented extension points for GLB models, animations, accessories and evolutions.
- Add unit and component tests, an architecture-boundary check, and device smoke evidence.

## Capabilities

### New Capabilities
- `mobile-app-foundation`: Expo + TypeScript project baseline, dependency policy, quality gates, and the 3D stack PoC decision gate.
- `pet-3d-viewer`: 3D placeholder pet rendering, touch rotation, real-time body color change, lifecycle handling, and module decoupling.

### Modified Capabilities
<!-- None. The only existing spec (`activities-management`) is backend-only and unaffected. -->

## Impact

- New directory `mobile/` (new Expo app); no changes to `backend/`.
- New dependencies, all free and open source: `expo`, `react-native`, `three`, `@react-three/fiber`, `expo-gl`, plus gesture, test and lint tooling. Licenses are listed in the PR.
- Documentation: `mobile/README.md`, and the 3D section of `docs/frontend-standards.md` updated with validated versions and acceptance evidence.
- Out of scope: GLB models, animations, accessories, evolutions, persistence, backend, authentication, health or step tracking.

## Risks

- R3F native / Expo GL may be incompatible with the chosen Expo SDK or underperform on devices. Mitigation: PoC gate; fall back to a documented alternative (2D fallback or native engine) with approval.
- Gesture handling may conflict with the UI overlay. Mitigation: dedicated gesture area, covered in the device smoke test.
- Graphics context loss on background/foreground. Mitigation: explicit lifecycle spec and test.

## Assumptions

- The app lives in `mobile/` at the repository root (to be confirmed, see design open questions).
- Expo Router is used, as recommended by `docs/frontend-standards.md`.
- At least one physical device per platform is available for validation.
