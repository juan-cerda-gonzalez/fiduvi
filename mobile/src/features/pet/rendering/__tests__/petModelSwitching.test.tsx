import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';

import { createDefaultPetConfig, switchSpecies } from '../../domain/petConfig';
import type { SpeciesModelProps } from '../speciesModelProps';
import { PetModel } from '../PetModel';

const mockReadyCallbacks: Record<string, () => void> = {};
const mockMounts: string[] = [];
const mockUnmounts: string[] = [];

jest.mock('../speciesModelRegistry', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  const makeModel = (name: string, readyImmediately: boolean) =>
    function TestModel({ onReady, visible = true }: SpeciesModelProps): React.JSX.Element {
      useEffect(() => {
        mockMounts.push(name);
        if (readyImmediately) {
          onReady?.();
        } else if (onReady) {
          mockReadyCallbacks[name] = onReady;
        }
        return () => {
          mockUnmounts.push(name);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, []);
      return <group name={name} visible={visible} />;
    };
  const models: Record<string, ReturnType<typeof makeModel>> = {
    wolf: makeModel('wolf', true),
    fox: makeModel('fox', false),
  };
  return { getSpeciesModel: (speciesId: string) => models[speciesId] };
});

function visibleModels(renderer: ReactTestRenderer): string[] {
  return renderer.root
    .findAll((node) => node.type === 'group' && node.props.visible === true)
    .map((node) => node.props.name as string);
}

describe('PetModel species switching', () => {
  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    mockMounts.length = 0;
    mockUnmounts.length = 0;
    Object.keys(mockReadyCallbacks).forEach((key) => delete mockReadyCallbacks[key]);
  });

  it('keeps the previous species visible while the new one is loading', async () => {
    const wolf = createDefaultPetConfig('wolf');
    let renderer!: ReactTestRenderer;
    await act(async () => {
      renderer = create(<PetModel config={wolf} />);
    });
    expect(visibleModels(renderer)).toEqual(['wolf']);

    await act(async () => {
      renderer.update(<PetModel config={switchSpecies(wolf, 'fox')} />);
    });

    expect(visibleModels(renderer)).toEqual(['wolf']);
    expect(mockMounts).toContain('fox');
    expect(mockUnmounts).not.toContain('wolf');
  });

  it('shows the new species and disposes the previous one when it is ready', async () => {
    const wolf = createDefaultPetConfig('wolf');
    let renderer!: ReactTestRenderer;
    await act(async () => {
      renderer = create(<PetModel config={wolf} />);
    });
    await act(async () => {
      renderer.update(<PetModel config={switchSpecies(wolf, 'fox')} />);
    });

    await act(async () => {
      mockReadyCallbacks.fox();
    });

    expect(visibleModels(renderer)).toEqual(['fox']);
    expect(mockUnmounts).toContain('wolf');
    expect(mockMounts.filter((name) => name === 'fox')).toHaveLength(1);
  });

  it('cancels a pending species when the user switches again', async () => {
    const wolf = createDefaultPetConfig('wolf');
    let renderer!: ReactTestRenderer;
    await act(async () => {
      renderer = create(<PetModel config={wolf} />);
    });
    await act(async () => {
      renderer.update(<PetModel config={switchSpecies(wolf, 'fox')} />);
    });
    await act(async () => {
      renderer.update(<PetModel config={wolf} />);
    });

    expect(visibleModels(renderer)).toEqual(['wolf']);
    expect(mockUnmounts).toContain('fox');
  });
});
