# Review Findings — professional-fox-model

## Review at 2026-11-05T16:48:43.392Z

- [ ] [UNVERIFIED] finding: Adding two colors takes the palette to 8 swatches, but the ColorPicker row in ColorPicker.tsx:45 is still a fixed row with no flexWrap or scroll, so it no longer fits on a phone. (mobile/src/features/pet/domain/petPalette.ts:14)
- [ ] [UNVERIFIED] finding: eyeSize only drives the Eye_L/Eye_R nodes, but in pet_fox.glb the eyeSize_large morph also sits on sibling nodes (Pupil, EyeShine, EyeShineSmall, Lash, Eyelid) that are never updated. (mobile/src/features/pet/rendering/glb/applyPetConfig.ts:57)
- [ ] [UNVERIFIED] finding: Pressing the already selected pose button resets production status to 'loading' without remounting GlbPetModel, so the status never returns to 'ready'. (mobile/src/features/pet/diagnostics/PetGlbDiagnosticsScreen.tsx:186)
- [ ] [UNVERIFIED] finding: The fox defaults change to FIDUVI orange and teal unconditionally, so the closed ENABLE_PROFESSIONAL_FOX gate does not keep the fox 'exactly as before' as glbFeatureFlags.ts claims. (mobile/src/features/pet/domain/petSpecies.ts:100)
- [ ] [UNVERIFIED] finding: usePetGltf keeps only applyDisplayPose(...).issues and discards `applied`, so a missing Pose_Display clip cannot be told apart from a successfully applied pose. (mobile/src/features/pet/rendering/glb/usePetGltf.ts:92)
- [ ] [UNVERIFIED] finding: Precise Box3 framing now skins every vertex in JavaScript during render on each mount, including for models with no pose. (mobile/src/features/pet/rendering/glb/GlbPetModel.tsx:35)
- [ ] [UNVERIFIED] finding: The global 30 s testTimeout patches a symptom whose cause was never found, as task 4.5 of upgrade-expo-sdk-58 records ('cause is NOT identified'). (mobile/jest.config.js:17)
- [ ] [UNVERIFIED] finding: The pet-fox record's limitations text says 'about 22.5k triangles', but the committed GLB has 23,970. (mobile/assets/models/pets/licenses.json:22)
- [ ] [UNVERIFIED] finding: isFinal: true is set on a model the license record marks provisional: true, only to make the validator require an armature, so the flag now has two meanings. (mobile/src/features/pet/rendering/speciesModelRegistry.ts:71)
- [ ] [UNVERIFIED] finding: The new Python tooling has no type annotations, which breaks the rule in C:/inetpub/wwwroot/fiduvi/CLAUDE.md: 'Type Safety: All code must be fully typed.' (mobile/tools/blender/generate_fiduvi_fox.py:81)

## Review at 2026-11-05T18:20:32.038Z

- [x] [UNVERIFIED] finding: Adding two colors takes the palette to 8 swatches, but the ColorPicker row in ColorPicker.tsx:45 is still a fixed row with no flexWrap or scroll, so it no longer fits on a phone. (mobile/src/features/pet/domain/petPalette.ts:14) — outcome: fixed
- [x] [UNVERIFIED] finding: eyeSize only drives the Eye_L/Eye_R nodes, but in pet_fox.glb the eyeSize_large morph also sits on sibling nodes (Pupil, EyeShine, EyeShineSmall, Lash, Eyelid) that are never updated. (mobile/src/features/pet/rendering/glb/applyPetConfig.ts:57) — outcome: fixed
- [x] [UNVERIFIED] finding: Pressing the already selected pose button resets production status to 'loading' without remounting GlbPetModel, so the status never returns to 'ready'. (mobile/src/features/pet/diagnostics/PetGlbDiagnosticsScreen.tsx:186) — outcome: fixed
- [ ] [UNVERIFIED] finding: The fox defaults change to FIDUVI orange and teal unconditionally, so the closed ENABLE_PROFESSIONAL_FOX gate does not keep the fox 'exactly as before' as glbFeatureFlags.ts claims. (mobile/src/features/pet/domain/petSpecies.ts:100)
- [x] [UNVERIFIED] finding: usePetGltf keeps only applyDisplayPose(...).issues and discards `applied`, so a missing Pose_Display clip cannot be told apart from a successfully applied pose. (mobile/src/features/pet/rendering/glb/usePetGltf.ts:92) — outcome: fixed
- [ ] [UNVERIFIED] finding: Precise Box3 framing now skins every vertex in JavaScript during render on each mount, including for models with no pose. (mobile/src/features/pet/rendering/glb/GlbPetModel.tsx:35)
- [ ] [UNVERIFIED] finding: The global 30 s testTimeout patches a symptom whose cause was never found, as task 4.5 of upgrade-expo-sdk-58 records ('cause is NOT identified'). (mobile/jest.config.js:17)
- [ ] [UNVERIFIED] finding: The pet-fox record's limitations text says 'about 22.5k triangles', but the committed GLB has 23,970. (mobile/assets/models/pets/licenses.json:22)
- [ ] [UNVERIFIED] finding: isFinal: true is set on a model the license record marks provisional: true, only to make the validator require an armature, so the flag now has two meanings. (mobile/src/features/pet/rendering/speciesModelRegistry.ts:71)
- [ ] [UNVERIFIED] finding: The new Python tooling has no type annotations, which breaks the rule in C:/inetpub/wwwroot/fiduvi/CLAUDE.md: 'Type Safety: All code must be fully typed.' (mobile/tools/blender/generate_fiduvi_fox.py:81)

