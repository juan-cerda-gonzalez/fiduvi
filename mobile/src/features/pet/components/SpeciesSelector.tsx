import { PET_SPECIES, SPECIES_IDS } from '../domain/petSpecies';
import type { SpeciesId } from '../domain/petSpecies';
import { SegmentedControl } from './SegmentedControl';
import type { SegmentedOption } from './SegmentedControl';

const SPECIES_OPTIONS: readonly SegmentedOption<SpeciesId>[] = SPECIES_IDS.map((speciesId) => ({
  value: speciesId,
  label: PET_SPECIES[speciesId].label,
  accessibilityLabel: `${PET_SPECIES[speciesId].label} species`,
}));

type SpeciesSelectorProps = {
  selectedSpeciesId: SpeciesId;
  onSelect: (speciesId: SpeciesId) => void;
};

export function SpeciesSelector({
  selectedSpeciesId,
  onSelect,
}: SpeciesSelectorProps): React.JSX.Element {
  return <SegmentedControl options={SPECIES_OPTIONS} selected={selectedSpeciesId} onSelect={onSelect} />;
}
