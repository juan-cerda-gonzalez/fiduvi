# Review Findings — design-system-navigation

## Review at 2026-11-26T20:59:58.716Z — source: record-review

- [ ] [CONFIRMED] correctness: If animation changes from set to undefined, useFrame returns early and nothing resets the hop position or the transforms applyPetMotion wrote, so the pet stays frozen mid-hop or mid-pose (mobile/src/features/pet/rendering/PetScene.tsx:34)

## Review at 2026-11-26T20:59:58.884Z — source: record-review

- [ ] [CONFIRMED] correctness: The back control calls router.back() unconditionally, with no canGoBack() guard and no fallback route (mobile/src/components/navigation/SecondaryHeader.tsx:18)
- [ ] [CONFIRMED] correctness: Tapping the pet advances the step but does not restart the 6000 ms setInterval, so the next automatic step can fire right after a tap (mobile/src/app/(tabs)/index.tsx:34)
- [ ] [CONFIRMED] efficiency: Unmounting PetCanvas whenever Hogar loses focus releases the shared model cache, so every return to Hogar reloads and re-parses the GLB (mobile/src/app/(tabs)/index.tsx:71)
- [ ] [CONFIRMED] correctness: The 350 ms fallback timer runs on iOS too, so it can push the native modal form before the RN Modal slide-out has finished, racing onDismiss (mobile/src/features/quick-log/components/QuickLogMenuHost.tsx:47)
- [ ] [CONFIRMED] correctness: setField builds nextInput from the input captured at render time instead of a functional update, so two setField calls before a re-render lose the first change (mobile/src/features/quick-log/components/useQuickLogForm.ts:87)
- [ ] [CONFIRMED] correctness: The isReduceMotionEnabled() promise can resolve after a reduceMotionChanged event and overwrite the newer value with a stale one (mobile/src/utils/useReduceMotion.ts:11)
- [ ] [CONFIRMED] efficiency: Every frame does a full root.traverse() with lookups per node, and computePetMotion allocates several new objects per frame (mobile/src/features/pet/rendering/animation/applyPetMotion.ts:60)
- [ ] [CONFIRMED] correctness: The validator limits the description to 80 characters, but MealForm's TextField allows maxLength={120} (mobile/src/features/quick-log/domain/validators/mealValidator.ts:10)
- [ ] [CONFIRMED] simplification: The extra SafeAreaProvider duplicates the one ExpoRoot already mounts (mobile/src/app/_layout.tsx:23)
- [ ] [CONFIRMED] simplification: listSourceFiles, IMPORT_PATTERN and the import scan are copied from src/test/architectureBoundaries.test.ts, and the canGoBack()/replace('/') leave logic is duplicated (mobile/src/features/quick-log/__tests__/architectureBoundaries.test.ts:9)

## Review at 2026-11-26T20:59:59.044Z — source: record-review

- [ ] [CONFIRMED] correctness: settings.json was never updated: no SubagentStop hook, gate-git.js only matches the Bash tool, and record-review.js is not allow-listed, although _preconditions.md says all three are in place (.claude/settings.json:1)
- [ ] [CONFIRMED] security: record-review.js accepts [] or findings without verdict CONFIRMED and appends a new latest section, and Gate C reads only the latest section, so findings can be cleared without approval (ai-specs/hooks/lib/record-review-cli.js:38)
- [ ] [CONFIRMED] security: The recording instructions make verdict optional and a missing verdict defaults to UNVERIFIED, so findings recorded through this path never block Gate C (ai-specs/hooks/require-review-record.js:44)
- [ ] [CONFIRMED] security: An explicit OPENSPEC_CHANGE is accepted if it is any active change, not checked against the changes the branch touches, so the gate can be pointed at a different change with a clean review (ai-specs/hooks/gate-git.js:55)
- [ ] [CONFIRMED] correctness: readChangeFromCommand matches OPENSPEC_CHANGE= anywhere in the command string, including inside a quoted commit message or heredoc (ai-specs/hooks/gate-git.js:35)
- [ ] [CONFIRMED] correctness: An explicit change name now requires a successful openspec list --json, so /archive <name> fails closed when the CLI is unavailable (ai-specs/hooks/lib/change-context.js:80)
- [ ] [CONFIRMED] correctness: A Spanish thousands separator in integer fields ('1.500', '10.000') is rejected as a decimal (not an integer) (mobile/src/features/quick-log/domain/fieldRules.ts:15)
- [ ] [CONFIRMED] accessibility: The greeting overlay has accessibilityLiveRegion polite and its text changes every 6 seconds, so TalkBack announces a phrase every 6 s for as long as Hogar is focused (mobile/src/app/(tabs)/index.tsx:76)
- [ ] [CONFIRMED] accessibility: The save confirmation is announced twice: by announceForAccessibility and by the banner View with accessibilityRole alert (mobile/src/features/quick-log/components/SavedBanner.tsx:24)
- [ ] [CONFIRMED] efficiency: applyPetMotion runs root.traverse() over the whole skinned model graph on every frame to find 8 named bones (mobile/src/features/pet/rendering/animation/applyPetMotion.ts:58)

## Review at 2026-11-26T21:08:28.999Z — source: record-review

- [ ] [CONFIRMED] security: findingLine writes the finding summary into review-findings.md raw, without stripping newlines. The allow-listed record-review.js can therefore forge a trusted 'Review at ... source: resolve-review' section header, which breaks the 'record-review can only ADD findings' rule and lets Gate C pass over earlier unresolved CONFIRMED findings. (ai-specs/hooks/lib/review-findings.js:23)
- [ ] [CONFIRMED] correctness: The hook fails open when the subagent start time cannot be read. With startedAt === null, any older recorded review counts as 'already recorded during this review'. (ai-specs/hooks/require-review-record.js:75)
- [ ] [CONFIRMED] correctness: highKnees produces 6 knee lifts, but the spec requires 4 alternating knee lifts. (mobile/src/features/pet/rendering/animation/petMotion.ts:174)
- [ ] [CONFIRMED] correctness: The input maxLength (120 for the description, 240 for workout notes in WorkoutForm.tsx:45) does not match the validator and spec limits (80 and 200), so the input lets the user type text the form will reject. (mobile/src/features/quick-log/components/forms/MealForm.tsx:37)
- [ ] [CONFIRMED] security: --change is used as given and passed to path.join. Because record-review.js is allow-listed, a crafted change name writes review-findings.md outside openspec/changes with no approval. (ai-specs/hooks/lib/record-review-cli.js:44)
- [ ] [CONFIRMED] correctness: The 3D canvas is unmounted whenever Hogar loses focus, including when a quick-log form opens as a modal over it. On iOS, Hogar stays visible behind the modal sheet, so the user sees the greeting bubble over an empty pet area. (mobile/src/app/(tabs)/index.tsx:62)
- [ ] [CONFIRMED] efficiency: Every frame does a full scene-graph traversal plus several fresh objects (the PetMotion and Sided objects from computePetMotion), even while the pet is idle. (mobile/src/features/pet/rendering/animation/applyPetMotion.ts:54)
- [ ] [CONFIRMED] efficiency: The new PowerShell PreToolUse hook has no if filter, so every PowerShell tool call starts a Node process for gate-git.js. The Bash entries are filtered with if: Bash(git commit *). (.claude/settings.json:29)
- [ ] [CONFIRMED] correctness: GROUPED_INTEGER_PATTERN accepts a leading-zero group, so '0.250' in an integer field is read as 250 rather than rejected as a non-integer. (mobile/src/utils/parseDecimal.ts:21)
- [ ] [CONFIRMED] simplification: sessionEntryCount re-adds up the per-kind counts from countByKind, when the context already exposes entries, whose length is the same number. (mobile/src/features/quick-log/components/QuickLogMenuHost.tsx:32)

## Review at 2026-11-27T14:15:33.938Z — source: resolve-review

- [x] [CONFIRMED] correctness: If animation changes from set to undefined, useFrame returns early and nothing resets the hop position or the transforms applyPetMotion wrote, so the pet stays frozen mid-hop or mid-pose (mobile/src/features/pet/rendering/PetScene.tsx:34) — outcome: skipped
- [x] [CONFIRMED] correctness: The back control calls router.back() unconditionally, with no canGoBack() guard and no fallback route (mobile/src/components/navigation/SecondaryHeader.tsx:18) — outcome: fixed
- [x] [CONFIRMED] correctness: Tapping the pet advances the step but does not restart the 6000 ms setInterval, so the next automatic step can fire right after a tap (mobile/src/app/(tabs)/index.tsx:34) — outcome: fixed
- [x] [CONFIRMED] efficiency: Unmounting PetCanvas whenever Hogar loses focus releases the shared model cache, so every return to Hogar reloads and re-parses the GLB (mobile/src/app/(tabs)/index.tsx:71) — outcome: skipped
- [x] [CONFIRMED] correctness: The 350 ms fallback timer runs on iOS too, so it can push the native modal form before the RN Modal slide-out has finished, racing onDismiss (mobile/src/features/quick-log/components/QuickLogMenuHost.tsx:47) — outcome: fixed
- [x] [CONFIRMED] correctness: setField builds nextInput from the input captured at render time instead of a functional update, so two setField calls before a re-render lose the first change (mobile/src/features/quick-log/components/useQuickLogForm.ts:87) — outcome: fixed
- [x] [CONFIRMED] correctness: The isReduceMotionEnabled() promise can resolve after a reduceMotionChanged event and overwrite the newer value with a stale one (mobile/src/utils/useReduceMotion.ts:11) — outcome: fixed
- [x] [CONFIRMED] efficiency: Every frame does a full root.traverse() with lookups per node, and computePetMotion allocates several new objects per frame (mobile/src/features/pet/rendering/animation/applyPetMotion.ts:60) — outcome: skipped
- [x] [CONFIRMED] correctness: The validator limits the description to 80 characters, but MealForm's TextField allows maxLength={120} (mobile/src/features/quick-log/domain/validators/mealValidator.ts:10) — outcome: skipped
- [x] [CONFIRMED] simplification: The extra SafeAreaProvider duplicates the one ExpoRoot already mounts (mobile/src/app/_layout.tsx:23) — outcome: no_change_needed
- [x] [CONFIRMED] simplification: listSourceFiles, IMPORT_PATTERN and the import scan are copied from src/test/architectureBoundaries.test.ts, and the canGoBack()/replace('/') leave logic is duplicated (mobile/src/features/quick-log/__tests__/architectureBoundaries.test.ts:9) — outcome: fixed
- [x] [CONFIRMED] correctness: settings.json was never updated: no SubagentStop hook, gate-git.js only matches the Bash tool, and record-review.js is not allow-listed, although _preconditions.md says all three are in place (.claude/settings.json:1) — outcome: fixed
- [x] [CONFIRMED] security: record-review.js accepts [] or findings without verdict CONFIRMED and appends a new latest section, and Gate C reads only the latest section, so findings can be cleared without approval (ai-specs/hooks/lib/record-review-cli.js:38) — outcome: fixed
- [x] [CONFIRMED] security: The recording instructions make verdict optional and a missing verdict defaults to UNVERIFIED, so findings recorded through this path never block Gate C (ai-specs/hooks/require-review-record.js:44) — outcome: fixed
- [x] [CONFIRMED] security: An explicit OPENSPEC_CHANGE is accepted if it is any active change, not checked against the changes the branch touches, so the gate can be pointed at a different change with a clean review (ai-specs/hooks/gate-git.js:55) — outcome: fixed
- [x] [CONFIRMED] correctness: readChangeFromCommand matches OPENSPEC_CHANGE= anywhere in the command string, including inside a quoted commit message or heredoc (ai-specs/hooks/gate-git.js:35) — outcome: fixed
- [x] [CONFIRMED] correctness: An explicit change name now requires a successful openspec list --json, so /archive <name> fails closed when the CLI is unavailable (ai-specs/hooks/lib/change-context.js:80) — outcome: fixed
- [x] [CONFIRMED] correctness: A Spanish thousands separator in integer fields ('1.500', '10.000') is rejected as a decimal (not an integer) (mobile/src/features/quick-log/domain/fieldRules.ts:15) — outcome: fixed
- [x] [CONFIRMED] accessibility: The greeting overlay has accessibilityLiveRegion polite and its text changes every 6 seconds, so TalkBack announces a phrase every 6 s for as long as Hogar is focused (mobile/src/app/(tabs)/index.tsx:76) — outcome: fixed
- [x] [CONFIRMED] accessibility: The save confirmation is announced twice: by announceForAccessibility and by the banner View with accessibilityRole alert (mobile/src/features/quick-log/components/SavedBanner.tsx:24) — outcome: fixed
- [x] [CONFIRMED] efficiency: applyPetMotion runs root.traverse() over the whole skinned model graph on every frame to find 8 named bones (mobile/src/features/pet/rendering/animation/applyPetMotion.ts:58) — outcome: skipped
- [x] [CONFIRMED] security: findingLine writes summaries raw, so the allow-listed record-review.js can forge a trusted resolve-review section header through a newline (ai-specs/hooks/lib/review-findings.js:23) — outcome: fixed
- [x] [CONFIRMED] correctness: The hook fails open when the subagent start time cannot be read: any older recorded review counts as recorded during this review (ai-specs/hooks/require-review-record.js:75) — outcome: fixed
- [x] [CONFIRMED] correctness: highKnees produces 6 knee lifts, but the spec requires 4 alternating knee lifts (mobile/src/features/pet/rendering/animation/petMotion.ts:174) — outcome: fixed
- [x] [CONFIRMED] correctness: The input maxLength (120 description, 240 workout notes) does not match the validator limits (80 and 200) (mobile/src/features/quick-log/components/forms/MealForm.tsx:37) — outcome: skipped
- [x] [CONFIRMED] security: --change is passed to path.join as given, so the allow-listed record-review.js can write review-findings.md outside openspec/changes (ai-specs/hooks/lib/record-review-cli.js:44) — outcome: fixed
- [x] [CONFIRMED] correctness: The canvas unmounts when a modal form opens over Hogar, so the bubble points at an empty pet area and the GLB reloads on return (mobile/src/app/(tabs)/index.tsx:62) — outcome: fixed
- [x] [CONFIRMED] efficiency: Every frame does a full scene-graph traversal plus several fresh objects, even while the pet is idle (mobile/src/features/pet/rendering/animation/applyPetMotion.ts:54) — outcome: skipped
- [x] [CONFIRMED] efficiency: The PowerShell PreToolUse hook has no if filter, so every PowerShell call starts a Node process for gate-git.js (.claude/settings.json:29) — outcome: skipped
- [x] [CONFIRMED] correctness: GROUPED_INTEGER_PATTERN accepts a leading-zero group, so '0.250' in an integer field is read as 250 (mobile/src/utils/parseDecimal.ts:21) — outcome: fixed
- [x] [CONFIRMED] simplification: sessionEntryCount re-adds the per-kind counts when entries.length gives the same number (mobile/src/features/quick-log/components/QuickLogMenuHost.tsx:32) — outcome: fixed

