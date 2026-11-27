# design-system Specification

## Purpose
Design tokens (colors, typography, spacing, sizes), WCAG contrast rules and the typed, token-only UI primitives shared by every screen, including empty, loading and error states. Added by UX-002 (`design-system-navigation`).

## Requirements
### Requirement: Design tokens
The app MUST define its visual language in typed, read-only design tokens under `mobile/src/theme/`: a color palette with semantic roles (`primary`, `onPrimary`, `secondary`, `background`, `surface`, `textPrimary`, `textSecondary`, `border`, `success`, `warning`, `danger`, `info`), a typography scale (`display`, `title`, `subtitle`, `body`, `label`, `caption`) using the platform system font, a spacing scale on a 4 pt base (`xs`=4, `sm`=8, `md`=12, `lg`=16, `xl`=24, `xxl`=32), radius values, elevation values, icon sizes and a minimum touch target of 44 pt. The palette MUST derive from the FIDUVI fox reference (orange `#F36B2B`, teal `#19A595`, cream `#F7E7D9`, dark brown `#4A2E24`). Screens and shared components MUST NOT contain literal color hex values or literal font sizes; they MUST read them from the tokens.

#### Scenario: Tokens are the single source of visual values
- **GIVEN** the source files under `mobile/src/app/`, `mobile/src/components/` and `mobile/src/features/*/components/`
- **WHEN** the token-usage test scans them for hex color literals and numeric `fontSize` literals
- **THEN** no file outside `mobile/src/theme/` contains one

#### Scenario: Spacing scale is on a 4 pt base
- **WHEN** the spacing tokens are read
- **THEN** every value is a positive multiple of 4

### Requirement: Accessible color contrast
Every text/background token pair used for normal text MUST have a contrast ratio of at least 4.5:1, and every pair used for large text (at least 18 pt regular or 14 pt bold), icons and control borders MUST have at least 3:1, computed with the WCAG 2.1 relative luminance formula. The pairs to check MUST be declared in the theme module so the test covers all of them.

#### Scenario: Declared pairs meet WCAG AA
- **GIVEN** the list of declared text/background pairs in the theme
- **WHEN** the contrast unit test computes each ratio
- **THEN** each normal-text pair is at least 4.5:1 and each large-text or UI pair is at least 3:1

#### Scenario: Brand orange is not used for normal text on white
- **GIVEN** the brand orange `#F36B2B` (about 3.0:1 on white)
- **WHEN** it is assigned to a normal-text role on the `background` or `surface` color
- **THEN** the contrast test fails

### Requirement: Light color scheme
The app MUST render with the light color scheme regardless of the device setting, configured through `userInterfaceStyle: "light"` in `app.json`. Dark mode MUST NOT be partially applied.

#### Scenario: Device in dark mode
- **GIVEN** the device system appearance is set to dark
- **WHEN** the app is opened
- **THEN** every screen uses the light token colors and the status bar content stays readable

### Requirement: Typed UI primitives
The app MUST provide reusable, fully typed components in `mobile/src/components/ui/`: `Screen`, `AppText`, `Button`, `IconButton`, `Card`, `TextField`, `NumberField`, `ChipSelector`, `AppModal`, `ProgressBar`, `MetricIndicator`, `AppIcon`, `EmptyState`, `LoadingState` and `ErrorState`, `SpeechBubble`. Each component MUST style itself only with design tokens and MUST be exported from one barrel file.

#### Scenario: Speech bubble
- **WHEN** `SpeechBubble` is rendered with a message
- **THEN** it shows the message text with token colors, an accent border, and exposes it to screen readers as text (no button role)
- **AND WHEN** `animateOnChange` is true and the message changes **THEN** the bubble pops in again (scale and fade); with reduce motion enabled it shows the new message without animating

#### Scenario: Button variants and states
- **WHEN** `Button` is rendered with variant `primary`, `secondary`, `ghost` or `destructive`
- **THEN** it shows its label with the variant token colors and has `accessibilityRole="button"`
- **AND WHEN** `loading` is true **THEN** it shows an activity indicator, reports `accessibilityState.busy=true` and does not call `onPress`
- **AND WHEN** `disabled` is true **THEN** it reports `accessibilityState.disabled=true` and does not call `onPress`

#### Scenario: Text field with validation error
- **WHEN** `TextField` or `NumberField` receives an `errorMessage`
- **THEN** the message is rendered below the input, announced through the input's accessibility hint, and the input border uses the `danger` token
- **AND** the error is also conveyed by text, not by color alone

#### Scenario: Number field rejects non-numeric input
- **WHEN** the user types a value that is not a decimal number in `NumberField`
- **THEN** the component reports `null` through `onValueChange` and keeps the raw text visible for correction

#### Scenario: Progress bar clamps its value
- **WHEN** `ProgressBar` receives a progress lower than 0 or greater than 1
- **THEN** it renders 0% or 100% respectively and exposes `accessibilityRole="progressbar"` with `accessibilityValue` `{ min: 0, max: 100, now }` using the clamped value

#### Scenario: Metric indicator
- **WHEN** `MetricIndicator` receives a label, a current value, an optional target and a unit
- **THEN** it renders the label, the value with its unit, and a `ProgressBar` only when a target greater than 0 is given
- **AND** its accessibility label reads the label, value, unit and target as one sentence

#### Scenario: Modal closes from every exit
- **GIVEN** `AppModal` is open
- **WHEN** the user taps the close control, taps the backdrop, or presses the Android back button
- **THEN** `onClose` is called exactly once

### Requirement: Iconography
Icons MUST come from the Ionicons set of `@expo/vector-icons` and MUST be rendered only through the `AppIcon` wrapper, which accepts a closed, typed set of app icon names mapped to Ionicons glyphs. Decorative icons MUST be hidden from accessibility; icons that are the only content of a control MUST be wrapped by a control with an accessibility label.

#### Scenario: Unknown icon name
- **WHEN** code passes an icon name outside the `AppIconName` union
- **THEN** TypeScript type checking fails

#### Scenario: Decorative icon
- **WHEN** `AppIcon` is rendered without `accessibilityLabel`
- **THEN** it is marked `accessible={false}` and `importantForAccessibility="no-hide-descendants"`

### Requirement: Empty, loading and error states
Every screen that shows data MUST be able to render one of three standard states through the shared components: `EmptyState` (icon, title, description, optional primary action), `LoadingState` (activity indicator with an accessibility label) and `ErrorState` (title, user-facing message, and a retry action that calls `onRetry`). Error states MUST NOT display stack traces, error codes or internal messages.

#### Scenario: Empty state with action
- **WHEN** `EmptyState` is rendered with an action label and handler
- **THEN** a primary `Button` with that label is shown and pressing it calls the handler

#### Scenario: Error state retry
- **WHEN** the user presses the retry action of `ErrorState`
- **THEN** `onRetry` is called once and the message shown is the localized user-facing text passed in, not an `Error` object message

#### Scenario: Loading state is announced
- **WHEN** `LoadingState` is rendered
- **THEN** it exposes an accessibility label and `accessibilityState.busy=true`

### Requirement: Accessibility baseline
Every interactive element MUST have an `accessibilityRole` and an `accessibilityLabel` (Spanish, user-facing), selected/checked/disabled state MUST be exposed through `accessibilityState`, every touch target MUST be at least 44x44 pt (directly or through `hitSlop`), and text MUST scale with the system font size (`allowFontScaling` not disabled) with `maxFontSizeMultiplier` no lower than 1.5.

#### Scenario: Touch target size
- **WHEN** an interactive primitive (`Button`, `IconButton`, `ChipSelector` option, tab item) is rendered
- **THEN** its style `minHeight` and `minWidth`, or its size plus `hitSlop`, is at least 44 pt

#### Scenario: Selected chip
- **WHEN** a `ChipSelector` option is selected
- **THEN** it reports `accessibilityState.selected=true` and its selected style differs by more than color (border weight or check icon)

### Requirement: Safe areas and adaptive layout
Every screen MUST render inside `Screen`, which applies safe area insets (top, left, right, and bottom when no tab bar is present) through `react-native-safe-area-context`, and MUST lay out without horizontal overflow or clipped controls on portrait widths from 320 pt to 430 pt. Content taller than the viewport MUST scroll, and forms MUST keep the focused input and the submit button reachable while the keyboard is open.

#### Scenario: Narrow phone
- **GIVEN** a window width of 320 pt and height of 568 pt
- **WHEN** each tab screen, the quick log menu and each quick log form are rendered
- **THEN** no element is wider than the window and every action button is reachable by scrolling

#### Scenario: Keyboard open on a form
- **WHEN** the user focuses the last input of a quick log form
- **THEN** the input and the submit button remain visible above the keyboard or reachable by scrolling

### Requirement: Localized user-facing strings
All user-facing text MUST come from a single typed Spanish strings module (`mobile/src/i18n/es.ts`); components MUST NOT hard-code user-facing text. Code identifiers, logs and test names MUST stay in English.

#### Scenario: Missing string key
- **WHEN** a component references a string key that does not exist in the strings module
- **THEN** TypeScript type checking fails
