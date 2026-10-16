type PlaceholderPetProps = {
  bodyColor: string;
};

/**
 * Placeholder pet built from primitives. It can be replaced later by a GLB-based component
 * exposing the same props contract.
 */
export function PlaceholderPet({ bodyColor }: PlaceholderPetProps): React.JSX.Element {
  return (
    <group>
      <mesh>
        <sphereGeometry args={[0.9, 32, 32]} />
        <meshStandardMaterial color={bodyColor} />
      </mesh>
      <mesh position={[-0.3, 0.25, 0.8]}>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshStandardMaterial color="#1F2937" />
      </mesh>
      <mesh position={[0.3, 0.25, 0.8]}>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshStandardMaterial color="#1F2937" />
      </mesh>
      <mesh position={[-0.55, 0.85, 0]} rotation={[0, 0, 0.4]}>
        <coneGeometry args={[0.25, 0.5, 16]} />
        <meshStandardMaterial color={bodyColor} />
      </mesh>
      <mesh position={[0.55, 0.85, 0]} rotation={[0, 0, -0.4]}>
        <coneGeometry args={[0.25, 0.5, 16]} />
        <meshStandardMaterial color={bodyColor} />
      </mesh>
    </group>
  );
}
