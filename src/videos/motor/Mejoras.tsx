// PRUEBA (sin aprobar): solo sombras proyectadas por el sol. Se activa con "mejoras": true en el guion.
// El brillo, los rayos, el polvo, la maleza, las piedras y la textura del suelo se quitaron (no convencían).
import * as THREE from "three";
import { getInputProps } from "remotion";
import { useFrame } from "@react-three/fiber";

export const hayMejoras = () => !!(getInputProps() as { guion?: { mejoras?: boolean } }).guion?.mejoras;

export const Mejoras: React.FC<{ foco: [number, number, number] }> = ({ foco }) => {
  useFrame(({ gl, scene }) => {
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFShadowMap;
    let sol: THREE.DirectionalLight | undefined;
    scene.traverse((o) => {
      const luz = o as THREE.DirectionalLight;
      if (luz.isDirectionalLight && (luz.userData.sol || (!sol && luz.position.z > 50))) { sol = luz; luz.userData.sol = true; }
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const g = m.geometry as THREE.PlaneGeometry;
      const suelo = g.type === "PlaneGeometry" && g.parameters.width > 15;
      if (suelo) m.receiveShadow = true;
      else if (!(m.material as THREE.Material).transparent) m.castShadow = true;
    });
    if (!sol) return;
    const [x, , z] = foco;
    sol.position.set(x + 9, 11, z + 17);
    sol.target.position.set(x, 0, z);
    sol.target.updateMatrixWorld();
    sol.castShadow = true;
    sol.shadow.mapSize.set(4096, 4096);
    const c = sol.shadow.camera as THREE.OrthographicCamera;
    c.left = -18; c.right = 18; c.top = 18; c.bottom = -18; c.near = 1; c.far = 60;
    c.updateProjectionMatrix();
    sol.shadow.bias = -0.0004;
    sol.shadow.normalBias = 0.02;
  });
  return null;
};
