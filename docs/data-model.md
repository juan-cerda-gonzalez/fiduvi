# Data Model

## Purpose

This document describes the current data model and persistence decisions of the project.

It is an evolving source of truth and must be updated whenever an approved OpenSpec change introduces, modifies, or removes:

- persistent entities;
- database tables or collections;
- fields or attributes;
- relationships;
- indexes;
- constraints;
- enumerations;
- cache structures;
- stored files;
- events or messages that form part of a persistent data contract;
- external data contracts consumed by the project.

This document must describe only the model currently implemented or explicitly approved.

Do not document hypothetical entities, fields, relationships, or persistence technologies as if they already existed.

## Mobile client data (stage: simulated data, no backend)

The mobile app does not call the backend or Supabase yet. Data below lives on the device only.

### Session pet profile (change `design-system-navigation`, UX-002 change request 2026-11-24)

**Persistence decision:** memory only, for the current app session; empty after a restart (Hogar then shows **Configurar mascota**). Persistent storage is planned for UX-003.

Held by `PetProfileProvider` (`mobile/src/features/pet-profile/`): `petConfig: PetConfig | null`. `PetConfig` is the existing pet contract (`speciesId`, `bodyColor`, `eyeColor`, `eyeSize`, `earSize`) defined in `mobile/src/features/pet/domain/petConfig.ts`; `null` means no pet configured yet. Written only by **Guardar mascota** on `/pet-setup`.

### QuickLogEntry (change `design-system-navigation`, UX-002)

**Persistence decision:** memory only, for the current app session. Entries are not written to disk, not sent over the network and not logged; they are empty after the app restarts. Persistent local storage is planned for UX-003.

Defined in `mobile/src/features/quick-log/domain/quickLogEntry.ts`; held by `QuickLogProvider` (React context + reducer). Read API for other features: `useQuickLog()` → `entries`, `countByKind`.

| Field | Type | Rule |
| --- | --- | --- |
| `id` | string | Unique in the session: `log-<timestamp ms>-<sequence>` |
| `kind` | enum `QuickLogKind` | `meal`, `workout`, `water`, `weight`, `activity` (discriminates `values`) |
| `createdAt` | string | ISO 8601 timestamp (UTC) |
| `values` | object | Validated values of the form, by `kind` (below); optional values are absent when not entered |

`values` by kind:

| Kind | Field | Type | Required | Rule |
| --- | --- | --- | --- | --- |
| `meal` | `mealType` | enum `breakfast`, `lunch`, `dinner`, `snack` | yes | |
| `meal` | `description` | string | yes | trimmed, 1 to 80 characters |
| `meal` | `calories` | integer (kcal) | no | 0 to 5000 |
| `meal` | `proteinGrams` | number (g) | no | 0 to 300, at most 1 decimal |
| `workout` | `workoutType` | enum `strength`, `cardio`, `mobility`, `other` | yes | |
| `workout` | `durationMinutes` | integer | yes | 1 to 600 |
| `workout` | `notes` | string | no | trimmed, at most 200 characters |
| `water` | `amountMilliliters` | integer (ml) | yes | 50 to 5000 |
| `weight` | `weightKilograms` | number (kg) | yes | 20 to 400, at most 1 decimal |
| `activity` | `activityType` | enum `walk`, `run`, `cycling`, `sport`, `other` | yes | |
| `activity` | `durationMinutes` | integer | yes | 1 to 600 |
| `activity` | `steps` | integer | no | 0 to 100000 |

User input accepts a comma or a dot as decimal separator; validation lives in `mobile/src/features/quick-log/domain/validators/`.