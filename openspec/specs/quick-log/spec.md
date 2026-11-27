# quick-log Specification

## Purpose
Quick log menu and the five quick log forms (meal, workout, water, weight, activity): field rules, submit and cancel behavior, and the in-memory session store. Added by UX-002 (`design-system-navigation`).

## Requirements
### Requirement: Quick log menu
Pressing **+ Registrar** MUST open a bottom sheet (`AppModal`) titled "Registrar" with exactly five actions in this order, each with an icon, a label and an accessibility label: **Comida**, **Entrenamiento**, **Agua**, **Peso**, **Actividad**. The menu MUST show the number of entries registered in the current session. Selecting an action MUST close the menu and open the matching form. The form MUST open once, after the menu has closed: on iOS when the sheet reports its dismissal (a longer timer is only a safety net), on other platforms after the closing animation. The menu MUST close without navigating when the user taps the close control, taps the backdrop or presses the Android back button.

#### Scenario: Menu content
- **WHEN** the quick log menu opens
- **THEN** it lists Comida, Entrenamiento, Agua, Peso and Actividad in that order, each as an accessible button

#### Scenario: Action opens its form
- **WHEN** the user selects **Agua** in the menu
- **THEN** the menu closes and the Agua form (`/log/water`) opens

#### Scenario: iOS waits for the sheet to close
- **GIVEN** the app runs on iOS and the sheet takes longer than 350 ms to close
- **WHEN** the user selects **Agua** in the menu
- **THEN** the Agua form opens once, when the sheet reports its dismissal

#### Scenario: Dismiss the menu
- **GIVEN** the quick log menu is open on the Progreso tab
- **WHEN** the user taps the backdrop
- **THEN** the menu closes and the Progreso tab is still active with no form opened

### Requirement: Quick log form routes
Each action MUST open a dedicated route presented modally on the root stack: `/log/meal`, `/log/workout`, `/log/water`, `/log/weight`, `/log/activity`. Each form screen MUST show a title, its fields, a primary **Guardar** button, a **Cancelar** control and the notice "Los registros se guardan solo durante esta sesión". The tab bar and the register button MUST NOT be visible on a form.

#### Scenario: Form layout
- **WHEN** any quick log form opens
- **THEN** it shows its title, its fields, the **Guardar** button, the **Cancelar** control and the session-only notice

### Requirement: Form field rules
Each form MUST validate its fields with pure, unit-tested functions in `mobile/src/features/quick-log/domain/` using these rules (text values are trimmed before validation; numbers accept a comma or a dot as decimal separator; integer-only fields also accept dots as Spanish thousands separators in groups of three digits, so "1.500" is 1500 and "10.000" is 10000, while "1.5", "1,500" and a leading zero group such as "0.250" stay non-integers):

| Form | Field | Required | Rule |
| --- | --- | --- | --- |
| Comida | mealType | yes | one of `breakfast`, `lunch`, `dinner`, `snack` (Desayuno, Almuerzo, Cena, Snack) |
| Comida | description | yes | 1 to 80 characters |
| Comida | calories | no | integer 0 to 5000 kcal |
| Comida | proteinGrams | no | number 0 to 300 g, at most 1 decimal |
| Entrenamiento | workoutType | yes | one of `strength`, `cardio`, `mobility`, `other` (Fuerza, Cardio, Movilidad, Otro) |
| Entrenamiento | durationMinutes | yes | integer 1 to 600 |
| Entrenamiento | notes | no | at most 200 characters |
| Agua | amountMilliliters | yes | integer 50 to 5000; presets 250, 500 and 750 fill the field |
| Peso | weightKilograms | yes | number 20 to 400, at most 1 decimal |
| Actividad | activityType | yes | one of `walk`, `run`, `cycling`, `sport`, `other` (Caminata, Carrera, Ciclismo, Deporte, Otro) |
| Actividad | durationMinutes | yes | integer 1 to 600 |
| Actividad | steps | no | integer 0 to 100000 |

Empty optional fields MUST be accepted and stored as absent values.

#### Scenario: Valid meal
- **GIVEN** mealType `lunch`, description " Ensalada de pollo ", calories empty and proteinGrams "32,5"
- **WHEN** the meal validator runs
- **THEN** it returns a valid result with description "Ensalada de pollo", no calories and proteinGrams 32.5

#### Scenario: Weight out of range
- **GIVEN** weightKilograms "19.9"
- **WHEN** the weight validator runs
- **THEN** it returns an error for `weightKilograms` with the message "Ingresa un peso entre 20 y 400 kg"

#### Scenario: Too many decimals
- **GIVEN** weightKilograms "70.25"
- **WHEN** the weight validator runs
- **THEN** it returns an error for `weightKilograms` with the message "Usa como máximo 1 decimal"

#### Scenario: Missing required choice
- **GIVEN** the Actividad form with no activityType selected and durationMinutes "30"
- **WHEN** the activity validator runs
- **THEN** it returns an error for `activityType` only

#### Scenario: Water preset
- **WHEN** the user presses the 500 ml preset in the Agua form
- **THEN** the amount field shows "500" and the 500 ml preset reports `accessibilityState.selected=true`

#### Scenario: Thousands separator in an integer field
- **WHEN** the user enters "1.500" in the meal calories field and saves
- **THEN** the entry is stored with 1500 calories and no "Ingresa un número entero" error is shown

### Requirement: Submit behavior
Pressing **Guardar** MUST run the form validator. If the result is invalid, the form MUST stay open, show each field error below its field, and move accessibility focus to the first invalid field. If the result is valid, the form MUST add exactly one entry to the session store, close, return to the screen that was visible before the menu opened, and show a confirmation banner "Registro guardado" for 4 seconds that is also announced to screen readers. The **Guardar** button MUST be disabled while a submission is in progress so a double tap creates one entry only.

#### Scenario: Invalid submit
- **GIVEN** the Peso form with an empty weight field
- **WHEN** the user presses **Guardar**
- **THEN** the form stays open, shows "Ingresa tu peso" below the field, and the session store is unchanged

#### Scenario: Valid submit
- **GIVEN** the Agua form opened from the Hogar tab with amount "250"
- **WHEN** the user presses **Guardar**
- **THEN** one `water` entry with amountMilliliters 250 is stored, the form closes, the Hogar tab is visible and the "Registro guardado" banner is shown and announced exactly once (one `announceForAccessibility` call; the banner itself has no alert role or live region)

#### Scenario: Two field changes before a re-render
- **GIVEN** a quick log form
- **WHEN** two different fields change before the form re-renders
- **THEN** both values are kept

#### Scenario: Double tap
- **GIVEN** a valid Agua form
- **WHEN** the user presses **Guardar** twice in quick succession
- **THEN** exactly one entry is added to the session store

### Requirement: Cancel behavior
Pressing **Cancelar** or the Android back button on a form MUST close it without storing anything. If any field differs from its initial value, the app MUST first ask for confirmation ("¿Descartar este registro?") with the options **Descartar** and **Seguir editando**; choosing **Seguir editando** MUST keep the form open with its values.

#### Scenario: Cancel an untouched form
- **GIVEN** a quick log form with no field changed
- **WHEN** the user presses **Cancelar**
- **THEN** the form closes immediately and the session store is unchanged

#### Scenario: Cancel an edited form
- **GIVEN** the Comida form with a description typed
- **WHEN** the user presses **Cancelar** and then chooses **Seguir editando**
- **THEN** the form stays open with the typed description

### Requirement: In-memory session store
Submitted entries MUST be kept in an in-memory store (React context with a reducer) provided at the root layout. Each entry MUST have a unique `id`, a `kind` (`meal`, `workout`, `water`, `weight`, `activity`), a `createdAt` ISO 8601 timestamp and the validated values of its form. The store MUST expose a typed read API (`entries`, `countByKind`) so UX-004 can consume it. Entries MUST NOT be written to disk, sent over the network or logged, and MUST be empty after the app restarts. The quick log MUST NOT make any backend, Supabase or network call.

#### Scenario: Entry shape
- **WHEN** a valid Peso form with weight "72.4" is submitted
- **THEN** the store contains one entry with a unique `id`, kind `weight`, a valid ISO 8601 `createdAt` and weightKilograms 72.4

#### Scenario: Restart clears the session
- **GIVEN** the session store contains entries
- **WHEN** the app process is restarted
- **THEN** the quick log menu shows 0 entries for the session

#### Scenario: Offline
- **GIVEN** the device has no network connection
- **WHEN** the user submits any valid quick log form
- **THEN** the entry is stored and confirmed exactly as when online
