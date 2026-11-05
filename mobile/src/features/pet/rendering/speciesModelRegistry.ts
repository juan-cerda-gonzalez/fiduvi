import { createElement } from 'react';
import type { ComponentType } from 'react';

import { DEFAULT_SPECIES_ID } from '../domain/petConfig';
import type { SpeciesId } from '../domain/petSpecies';
import { PET_MODEL_CONTRACT_VERSION } from '../domain/petModelContract';
import { GlbPetModel } from './glb/GlbPetModel';
import { PROFESSIONAL_FOX_GLB_ASSET, PROVISIONAL_FOX_GLB_ASSET, PROVISIONAL_WOLF_GLB_ASSET } from './glbAssets';
import { ENABLE_GLB_FOX, ENABLE_GLB_WOLF, ENABLE_PROFESSIONAL_FOX } from './glbFeatureFlags';
import { FoxModel } from './species/FoxModel';
import { WolfModel } from './species/WolfModel';
import type { SpeciesModelProps } from './speciesModelProps';

export type SpeciesModel = ComponentType<SpeciesModelProps>;

/**
 * How a species is rendered. A `glb` descriptor points to a bundled model that follows the asset
 * contract; its `fallback` (the procedural model of the species) is rendered if the GLB cannot be
 * loaded or fails validation.
 */
export type SpeciesModelDescriptor =
  | { readonly kind: 'procedural'; readonly component: SpeciesModel }
  | {
      readonly kind: 'glb';
      /** Asset module id from `require('.../model.glb')`. */
      readonly asset: number;
      readonly contractVersion: number;
      /** Key of the license record of the asset (see `assets/models/pets/licenses.json`). */
      readonly license: string;
      /** Final models must contain an armature; provisional models may omit it. */
      readonly isFinal: boolean;
      readonly fallback: (props: SpeciesModelProps) => React.JSX.Element;
    };

export type DescriptorOptions = {
  /** Opens the activation gate of the provisional fox GLB (see `glbFeatureFlags.ts`). */
  readonly enableGlbFox: boolean;
  /** Opens the activation gate of the provisional wolf GLB (see `glbFeatureFlags.ts`). */
  readonly enableGlbWolf: boolean;
  /** Uses the professional fox GLB instead of the provisional one (needs `enableGlbFox`). Default false. */
  readonly enableProfessionalFox?: boolean;
};

/**
 * Builds the descriptor of every species id. To add a species, add its definition in
 * `domain/petSpecies.ts`, bundle a conforming GLB and add one descriptor here; `PetScene`,
 * `PetCanvas` and `PetModel` stay unchanged. Each GLB species has its own activation gate.
 */
export function createSpeciesModelDescriptors(
  options: DescriptorOptions,
): Readonly<Record<SpeciesId, SpeciesModelDescriptor>> {
  return {
    wolf: options.enableGlbWolf
      ? {
          kind: 'glb',
          asset: PROVISIONAL_WOLF_GLB_ASSET,
          contractVersion: PET_MODEL_CONTRACT_VERSION,
          license: 'pet-provisional-wolf',
          isFinal: false,
          fallback: WolfModel,
        }
      : { kind: 'procedural', component: WolfModel },
    fox: options.enableGlbFox
      ? options.enableProfessionalFox === true
        ? {
            kind: 'glb',
            asset: PROFESSIONAL_FOX_GLB_ASSET,
            contractVersion: PET_MODEL_CONTRACT_VERSION,
            license: 'pet-fox',
            // Rigged with the contract armature, so the validator requires it like a final model.
            isFinal: true,
            fallback: FoxModel,
          }
        : {
            kind: 'glb',
            asset: PROVISIONAL_FOX_GLB_ASSET,
            contractVersion: PET_MODEL_CONTRACT_VERSION,
            license: 'pet-provisional-fox',
            isFinal: false,
            fallback: FoxModel,
          }
      : { kind: 'procedural', component: FoxModel },
  };
}

export const SPECIES_MODEL_DESCRIPTORS: Readonly<Record<SpeciesId, SpeciesModelDescriptor>> =
  createSpeciesModelDescriptors({
    enableGlbFox: ENABLE_GLB_FOX,
    enableGlbWolf: ENABLE_GLB_WOLF,
    enableProfessionalFox: ENABLE_PROFESSIONAL_FOX,
  });

/** Returns the problems of a descriptor; an empty list means it is valid. */
export function findDescriptorIssues(descriptor: SpeciesModelDescriptor): string[] {
  if (descriptor.kind === 'procedural') {
    return [];
  }
  const issues: string[] = [];
  if (descriptor.license.trim() === '') {
    issues.push('A glb descriptor requires a license reference');
  }
  if (descriptor.contractVersion < 1) {
    issues.push('A glb descriptor requires a contract version');
  }
  return issues;
}

/** Builds the component that renders a descriptor. */
export function createSpeciesModel(descriptor: SpeciesModelDescriptor): SpeciesModel {
  if (descriptor.kind === 'procedural') {
    return descriptor.component;
  }
  const source = { asset: descriptor.asset, isFinal: descriptor.isFinal };
  const { fallback } = descriptor;
  return function GlbSpeciesModel(props: SpeciesModelProps): React.JSX.Element {
    return createElement(GlbPetModel, { ...props, source, Fallback: fallback });
  };
}

function buildModels(
  descriptors: Readonly<Record<SpeciesId, SpeciesModelDescriptor>>,
): Readonly<Record<SpeciesId, SpeciesModel>> {
  return Object.fromEntries(
    Object.entries(descriptors).map(([speciesId, descriptor]) => [
      speciesId,
      createSpeciesModel(descriptor),
    ]),
  ) as Record<SpeciesId, SpeciesModel>;
}

export const SPECIES_MODELS: Readonly<Record<SpeciesId, SpeciesModel>> = buildModels(
  SPECIES_MODEL_DESCRIPTORS,
);

export function getSpeciesModel(speciesId: string): SpeciesModel {
  return (
    (SPECIES_MODELS as Readonly<Record<string, SpeciesModel | undefined>>)[speciesId] ??
    SPECIES_MODELS[DEFAULT_SPECIES_ID]
  );
}
