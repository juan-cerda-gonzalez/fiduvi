import { act, renderHook } from '@testing-library/react-native';

import { createDefaultPetConfig } from '@/features/pet';

import { PetProfileProvider, usePetProfile } from '../PetProfileProvider';

async function renderPetProfile() {
  return renderHook(usePetProfile, {
    wrapper: ({ children }) => <PetProfileProvider>{children}</PetProfileProvider>,
  });
}

describe('PetProfileProvider', () => {
  it('starts without a configured pet', async () => {
    const { result } = await renderPetProfile();
    expect(result.current.petConfig).toBeNull();
  });

  it('stores the saved configuration', async () => {
    const { result } = await renderPetProfile();
    const config = { ...createDefaultPetConfig('fox'), bodyColor: '#FF6B6B' };
    await act(async () => {
      result.current.savePetConfig(config);
    });
    expect(result.current.petConfig).toEqual(config);
  });

  it('throws a clear error outside the provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(renderHook(usePetProfile)).rejects.toThrow('usePetProfile must be used inside PetProfileProvider');
    jest.mocked(console.error).mockRestore();
  });
});
