# app-navigation Specification

## Purpose
Main navigation of the mobile app: the four tabs (Hogar, Entrenar, Nutrición, Progreso), the global Registrar button, secondary screens, the Hogar pet state with exercise greetings, and the pet setup screen. Added by UX-002 (`design-system-navigation`).

## Requirements
### Requirement: Bottom tab navigation
The app MUST open on a bottom tab navigator implemented with an Expo Router `(tabs)` group that contains exactly four sections, in this order: **Hogar** (route `/`), **Entrenar** (`/training`), **Nutrición** (`/nutrition`) and **Progreso** (`/progress`). Each tab item MUST show an icon and its label, MUST expose `accessibilityRole="tab"` with `accessibilityState.selected` for the active tab, and MUST be at least 44x44 pt. The tab bar MUST sit above the bottom safe area inset.

#### Scenario: App launch
- **WHEN** the app is opened
- **THEN** the Hogar tab is active and the four tab items are visible in the order Hogar, Entrenar, Nutrición, Progreso

#### Scenario: Switching tabs
- **GIVEN** the Hogar tab is active
- **WHEN** the user taps Entrenar, then Nutrición, then Progreso, then Hogar
- **THEN** each tap shows that section's screen, marks only that tab as selected, and does not stack duplicate screens

#### Scenario: Tab bar respects the home indicator
- **GIVEN** a device with a bottom safe area inset greater than 0
- **WHEN** the tab bar is rendered
- **THEN** its bottom padding is at least the inset value

### Requirement: Section screens
The Entrenar, Nutrición and Progreso tab screens MUST render a section title and an `EmptyState` that explains the section is coming soon and offers an action to register the related entry (Entrenar → Entrenamiento form, Nutrición → Comida form, Progreso → Peso form). Each tab screen MUST also offer a visible link to its secondary screen.

#### Scenario: Empty section action
- **GIVEN** the Nutrición tab is active
- **WHEN** the user presses the empty state action
- **THEN** the Comida quick log form opens

### Requirement: Secondary screens
The app MUST provide one secondary screen per section, pushed on the root stack above the tabs with a header that has a back control: Hogar → **Ajustes** (`/settings`), Entrenar → **Rutinas** (`/training/routines`), Nutrición → **Historial de comidas** (`/nutrition/history`), Progreso → **Mediciones** (`/progress/measurements`). Each secondary screen MUST render a designed `EmptyState`. Returning MUST restore the tab that opened the screen.

#### Scenario: Open and return from a secondary screen
- **GIVEN** the Entrenar tab is active
- **WHEN** the user opens Rutinas and then presses the header back control
- **THEN** the Rutinas screen closes and the Entrenar tab is active again

#### Scenario: Android hardware back from a secondary screen
- **GIVEN** a secondary screen is open on Android
- **WHEN** the user presses the hardware back button
- **THEN** the secondary screen closes and the app does not exit

### Requirement: Global register button
The tab bar MUST contain a central **+ Registrar** button placed between Entrenar and Nutrición, visible on all four tab screens and hidden on secondary screens and quick log forms. It MUST expose `accessibilityRole="button"`, the accessibility label "Registrar" and a hint that it opens the quick log menu, and MUST NOT be a tab (pressing it never changes the active tab).

#### Scenario: Register button opens the menu
- **GIVEN** any of the four tabs is active
- **WHEN** the user presses **+ Registrar**
- **THEN** the quick log menu opens and the active tab does not change

### Requirement: Home tab shows the pet state
The Hogar tab MUST depend on the session pet profile (an in-memory `PetConfig | null` held by a pet profile provider at the root layout; empty after an app restart until UX-003 adds local persistence):
- **No pet configured**: Hogar MUST show an `EmptyState` titled "Aún no tienes mascota" with a primary **Configurar mascota** action that opens `/pet-setup`, and MUST NOT render the 3D canvas or the customization panel.
- **Pet configured**: Hogar MUST render the `PetCanvas` with the saved configuration and `animated` enabled (exercise greetings and energetic idle; see `pet-greeting-animation`), a speech bubble naming the exercise the pet is doing, a primary **¡Vamos a entrenar!** button that opens the workout quick log form (`/log/workout`), and an **Editar mascota** link that opens `/pet-setup`. Hogar MUST NOT render the customization panel.
  - **Exercise sequence**: the pet MUST greet with the exercises in the order `wave`, `jumpingJacks`, `highKnees`, `lateralRaises` and then repeat. On arrival on Hogar it MUST play the current exercise; every 6 seconds while Hogar is focused it MUST advance to the next exercise and play it. The 6 seconds MUST count from the last change of exercise, so a tap on the pet restarts them.
  - **Phrases**: the bubble MUST show the phrase of the current exercise: `wave` "¡Hola! Qué bueno verte", `jumpingJacks` "¡Saltos de tijera conmigo!", `highKnees` "¡Rodillas arriba, vamos!", `lateralRaises` "¡Brazos arriba, con energía!".
  - **Bubble beside the pet** (user report 2026-11-24, iPhone: the phrase above the canvas went unnoticed while looking at the pet): the bubble MUST be overlaid on the canvas just above the pet's head, with its tail pointing at the pet, MUST NOT block taps on the pet, and MUST pop in (scale and fade, under 400 ms) each time the phrase changes; with reduce motion enabled it MUST appear without the pop.
  - **Hidden behind a modal**: the bubble MUST be rendered only while the canvas is, so when a form opens as a modal over Hogar the pet area behind the sheet is empty instead of showing a bubble pointing at nothing.
  - **Screen readers** (code review 2026-11-25): the rotating bubble MUST NOT be a live region, so the automatic change every 6 seconds is not announced; the phrase stays readable as text, and a tap on the pet MUST announce the new phrase once with `AccessibilityInfo.announceForAccessibility`.
  - **Tap the pet**: a tap MUST advance to the next exercise and play it immediately (new `greetingKey`) and trigger a light haptic impact.
  - **Haptics**: a light haptic impact MUST also play on the first greeting each time the Hogar screen instance shows the saved pet. Haptics MUST be skipped on web and MUST never throw.

The 3D canvas on Hogar MUST be mounted only while the Hogar tab is focused (unmounted when another tab or a stacked screen is visible), so at most one 3D canvas exists at a time. The pet rendering module MAY only gain the opt-in animation of `pet-greeting-animation`; its other behavior, the `PetConfig` contract and the GLB assets MUST NOT change. The dev-only `DiagnosticsLink` MUST stay on the Hogar tab and the `/pet-diagnostics` route MUST stay reachable in development builds.

#### Scenario: First launch without a pet
- **GIVEN** no pet has been saved in this session
- **WHEN** the Hogar tab is shown
- **THEN** it shows "Aún no tienes mascota" and the **Configurar mascota** button, and no 3D canvas and no customization panel are rendered

#### Scenario: Configure pet from Home
- **GIVEN** no pet has been saved
- **WHEN** the user presses **Configurar mascota**
- **THEN** the `/pet-setup` screen opens

#### Scenario: Greeting with a configured pet
- **GIVEN** a pet was saved with body color Coral
- **WHEN** the Hogar tab is shown
- **THEN** the animated 3D canvas renders that configuration, the bubble "¡Hola! Qué bueno verte" is visible, the **¡Vamos a entrenar!** button and the **Editar mascota** link are shown, and one light haptic impact plays

#### Scenario: Next exercise every 6 seconds
- **GIVEN** the Hogar tab shows the configured pet waving ("¡Hola! Qué bueno verte")
- **WHEN** 6 seconds pass
- **THEN** the pet does jumping jacks and the bubble shows "¡Saltos de tijera conmigo!"

#### Scenario: Tap the pet
- **GIVEN** the Hogar tab shows the configured pet waving
- **WHEN** the user taps the pet
- **THEN** the pet starts the next exercise (jumping jacks), the bubble shows its phrase and a light haptic impact plays

#### Scenario: A tap restarts the 6 seconds
- **GIVEN** the pet has been waving for 5.9 seconds
- **WHEN** the user taps the pet and 5.9 more seconds pass
- **THEN** the pet is still on the exercise started by the tap, and it advances 0.1 seconds later

#### Scenario: Go train
- **WHEN** the user presses **¡Vamos a entrenar!**
- **THEN** the workout quick log form `/log/workout` opens

#### Scenario: Pet survives tab switches
- **GIVEN** a configured pet is shown on Hogar
- **WHEN** the user switches to another tab and back to Hogar
- **THEN** the canvas is unmounted while Hogar is hidden and is shown again with the same configuration, and the pet still rotates with a one-finger drag

#### Scenario: Restart forgets the pet in this stage
- **GIVEN** a pet was saved
- **WHEN** the app process is restarted
- **THEN** Hogar shows the no-pet state again

#### Scenario: Diagnostics route in development
- **GIVEN** a development build (`__DEV__` is true)
- **WHEN** the user presses the diagnostics link on the Hogar tab
- **THEN** the `/pet-diagnostics` screen opens

### Requirement: Back control without history
The back control of the screens pushed above the tabs MUST return to the previous screen and, when there is no previous screen (deep link or web reload), MUST open Hogar.

#### Scenario: Deep link to a secondary screen
- **GIVEN** the app was opened directly on `/settings`
- **WHEN** the user presses the back control
- **THEN** the Hogar tab is shown

### Requirement: Pet setup screen
The app MUST provide a **Configurar mascota** screen at `/pet-setup`, pushed on the root stack above the tabs (no tab bar, no register button), with a back control, the existing `PetCanvas` as a live preview, the existing `PetCustomizationPanel`, the notice "La mascota se guarda solo durante esta sesión" and a primary **Guardar mascota** button. The screen MUST start from the saved pet configuration, or from the default configuration (`createDefaultPetConfig(DEFAULT_SPECIES_ID)`) when none is saved. Changes MUST update the preview in real time but MUST NOT change the saved pet until **Guardar mascota** is pressed. **Guardar mascota** MUST save the configuration in the session pet profile and return to Hogar. Leaving with the back control or the Android back button MUST discard unsaved changes without confirmation.

#### Scenario: Save a new pet
- **GIVEN** the setup screen opened from the Hogar no-pet state
- **WHEN** the user selects body color Coral and presses **Guardar mascota**
- **THEN** the app returns to Hogar, which shows the pet with body color Coral and the greeting bubble

#### Scenario: Edit starts from the saved pet
- **GIVEN** a pet saved with body color Coral
- **WHEN** the user opens **Editar mascota**
- **THEN** the setup screen shows the Coral body color as selected

#### Scenario: Leave without saving
- **GIVEN** a pet saved with body color Coral and the setup screen open
- **WHEN** the user selects another body color and presses the back control
- **THEN** Hogar still shows the pet with body color Coral

### Requirement: Navigation module boundaries
Route files under `mobile/src/app/` MUST stay thin: they compose screens and components and MUST NOT contain validation or domain logic. Reusable components in `mobile/src/components/ui/` MUST NOT import `expo-router`; navigation is passed in through props or handled by screens. The pet feature MUST NOT import from `src/app/`, `src/components/navigation/` or `src/features/quick-log/`.

#### Scenario: Boundary test
- **WHEN** the architecture boundary test scans `src/components/ui/` and `src/features/pet/`
- **THEN** it finds no import of `expo-router` in `src/components/ui/` and no import of the navigation or quick log modules in `src/features/pet/`

### Requirement: Expo Go compatibility
The navigation shell, design system and quick log MUST run in Expo Go SDK 58 without a development build: they MUST only use dependencies included in Expo Go (`expo-router`, `react-native-safe-area-context`, `react-native-screens`, `react-native-gesture-handler`, `@expo/vector-icons`).

#### Scenario: Launch in Expo Go on iPhone
- **WHEN** the app is opened in Expo Go SDK 58 on a physical iPhone
- **THEN** the four tabs, the register button, the quick log menu, the forms, the secondary screens, the pet setup screen and the 3D pet on Hogar work without a red error screen
