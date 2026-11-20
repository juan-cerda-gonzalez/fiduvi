import { Mesh, MeshStandardMaterial } from 'three';
import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';

import { createDefaultPetConfig } from '../../../domain/petConfig';
import { GlbPetModel, TARGET_MODEL_HEIGHT } from '../GlbPetModel';
import { createPetFixture } from '../testing/petModelFixture';
import { usePetGltf } from '../usePetGltf';
import type { PetGltfState } from '../usePetGltf';

jest.mock('../usePetGltf', () => ({ usePetGltf: jest.fn() }));

const mockedUsePetGltf = jest.mocked(usePetGltf);
const source = { asset: 1, isFinal: false };
const config = createDefaultPetConfig('fox');

function Fallback({ onReady }: { onReady?: () => void }): React.JSX.Element {
  onReady?.();
  return <group name="fallback" />;
}

async function render(ui: React.JSX.Element): Promise<ReactTestRenderer> {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(ui);
  });
  return renderer;
}

const readyState = (poseIssues: readonly string[] = []): PetGltfState => ({
  status: 'ready',
  scene: createPetFixture(),
  supportedOptions: { eyeSize: ['normal', 'large'], earSize: ['small', 'large'] },
  poseIssues,
  poseApplied: true,
});

describe('GlbPetModel', () => {
  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  it('renders nothing while loading and does not report ready', async () => {
    mockedUsePetGltf.mockReturnValue({ status: 'loading' });
    const onReady = jest.fn();
    const renderer = await render(
      <GlbPetModel config={config} source={source} Fallback={Fallback} onReady={onReady} />,
    );

    expect(renderer.toJSON()).toBeNull();
    expect(onReady).not.toHaveBeenCalled();
  });

  it('renders the loaded scene scaled to the target height and reports ready', async () => {
    const state = readyState();
    mockedUsePetGltf.mockReturnValue(state);
    const onReady = jest.fn();
    const renderer = await render(
      <GlbPetModel config={config} source={source} Fallback={Fallback} onReady={onReady} />,
    );

    const primitive = renderer.root.findByType('primitive' as never);
    expect(primitive.props.object).toBe((state as { scene: unknown }).scene);
    const group = renderer.root.findAll((node) => node.type === 'group' && node.props.scale)[0];
    // The fixture is 1.825 units tall (box top 1.825, feet at 0).
    expect(group.props.scale).toBeCloseTo(TARGET_MODEL_HEIGHT / 1.825, 2);
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('applies the configuration to the loaded scene and updates it in place', async () => {
    const state = readyState() as Extract<PetGltfState, { status: 'ready' }>;
    mockedUsePetGltf.mockReturnValue(state);
    const renderer = await render(
      <GlbPetModel config={{ ...config, bodyColor: '#A55EEA' }} source={source} Fallback={Fallback} />,
    );
    const body = (state.scene.getObjectByName('Body') as Mesh).material as MeshStandardMaterial;
    expect(`#${body.color.getHexString().toUpperCase()}`).toBe('#A55EEA');

    await act(async () => {
      renderer.update(
        <GlbPetModel config={{ ...config, bodyColor: '#1DD1A1' }} source={source} Fallback={Fallback} />,
      );
    });
    expect((state.scene.getObjectByName('Body') as Mesh).material).toBe(body);
    expect(`#${body.color.getHexString().toUpperCase()}`).toBe('#1DD1A1');
  });

  it('reports status changes with the issues so a diagnostics screen can show the real cause', async () => {
    const onStatusChange = jest.fn();
    mockedUsePetGltf.mockReturnValue({
      status: 'error',
      issues: [{ code: 'missing-model', message: 'parse failed: boom' }],
    });
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(
      <GlbPetModel config={config} source={source} Fallback={Fallback} onStatusChange={onStatusChange} />,
    );
    expect(onStatusChange).toHaveBeenCalledWith(
      'error',
      [{ code: 'missing-model', message: 'parse failed: boom' }],
      [],
      false,
    );

    onStatusChange.mockClear();
    mockedUsePetGltf.mockReturnValue(readyState(['Display pose track targets the missing node "Bone_Tail_9"']));
    await render(
      <GlbPetModel config={config} source={source} Fallback={Fallback} onStatusChange={onStatusChange} />,
    );
    expect(onStatusChange).toHaveBeenCalledWith(
      'ready',
      [],
      ['Display pose track targets the missing node "Bone_Tail_9"'],
      true,
    );
  });

  it('asks for the display pose by default and for the bind pose when requested', async () => {
    mockedUsePetGltf.mockReturnValue(readyState());
    await render(<GlbPetModel config={config} source={source} Fallback={Fallback} />);
    expect(mockedUsePetGltf).toHaveBeenLastCalledWith(source, undefined, { applyDisplayPose: true });

    await render(<GlbPetModel config={config} source={source} Fallback={Fallback} displayPose={false} />);
    expect(mockedUsePetGltf).toHaveBeenLastCalledWith(source, undefined, { applyDisplayPose: false });
  });

  it('logs display pose issues in development and still renders the model', async () => {
    mockedUsePetGltf.mockReturnValue(readyState(['Display pose track targets the missing node "Bone_Tail_9"']));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const renderer = await render(<GlbPetModel config={config} source={source} Fallback={Fallback} />);

    expect(warn).toHaveBeenCalledWith(expect.any(String), expect.stringContaining('Bone_Tail_9'));
    expect(renderer.root.findAllByType('primitive' as never)).toHaveLength(1);
  });

  it('hides the model when it is not visible', async () => {
    mockedUsePetGltf.mockReturnValue(readyState());
    const renderer = await render(
      <GlbPetModel config={config} source={source} Fallback={Fallback} visible={false} />,
    );
    const group = renderer.root.findAll((node) => node.type === 'group' && node.props.scale)[0];
    expect(group.props.visible).toBe(false);
  });

  describe('on a load or validation error', () => {
    const errorState: PetGltfState = {
      status: 'error',
      issues: [{ code: 'missing-material', message: 'Required material "mat_body" is missing' }],
    };

    it('renders the fallback model and reports ready', async () => {
      mockedUsePetGltf.mockReturnValue(errorState);
      jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      const onReady = jest.fn();
      const renderer = await render(
        <GlbPetModel config={config} source={source} Fallback={Fallback} onReady={onReady} />,
      );

      expect(renderer.root.findAll((node) => node.props.name === 'fallback').length).toBeGreaterThan(0);
      expect(onReady).toHaveBeenCalled();
    });

    it('logs the issues in development only and shows no raw error text', async () => {
      mockedUsePetGltf.mockReturnValue(errorState);
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      const renderer = await render(
        <GlbPetModel config={config} source={source} Fallback={Fallback} />,
      );

      expect(warn).toHaveBeenCalledWith(expect.any(String), expect.stringContaining('mat_body'));
      expect(JSON.stringify(renderer.toJSON())).not.toContain('mat_body');
    });
  });
});
