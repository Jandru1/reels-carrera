// PRUEBA (sin aprobar): dos ayudas para que los muñecos no "floten" ni se pierdan en el fondo.
// "sombra_pies": mancha suave bajo cada pie y bajo el balón. "borde_luz": filo cálido en el contorno del muñeco.
import * as THREE from "three";

export const esMuneco = (o: THREE.Object3D) => {
  for (let p = o.parent; p; p = p.parent) if ((p as THREE.Bone).isBone) return true;
  return false;
};

export const conBorde = (m: THREE.Material) => {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float filo = smoothstep(0.58, 0.72, 1.0 - abs(dot(normal, normalize(vViewPosition))));
       filo *= smoothstep(-0.2, 0.5, dot(normal.xy, vec2(0.8, 0.6)));
       outgoingLight += vec3(1.0, 0.72, 0.38) * filo * 0.75;
       #include <opaque_fragment>`,
    );
  };
  m.customProgramCacheKey = () => "borde_luz";
};

const mancha = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(30,12,8,1)");
  g.addColorStop(0.45, "rgba(30,12,8,0.65)");
  g.addColorStop(1, "rgba(30,12,8,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
};

export const crearSombras = () => {
  const tex = mancha();
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const grupo = new THREE.Group();
  const p = new THREE.Vector3();
  const poner = (i: number, radio: number, alto: number) => {
    let d = grupo.children[i] as THREE.Mesh | undefined;
    if (!d) {
      d = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      grupo.add(d);
    }
    d.visible = true;
    d.position.set(p.x, 0.014, p.z);
    d.scale.setScalar(radio * 2);
    (d.material as THREE.MeshBasicMaterial).opacity = 0.7 * Math.max(0, 1 - alto / 0.6);
  };
  return (scene: THREE.Scene) => {
    if (grupo.parent !== scene) scene.add(grupo);
    grupo.children.forEach((d) => (d.visible = false));
    scene.updateMatrixWorld();
    let i = 0;
    scene.traverseVisible((o) => {
      if ((o as THREE.Bone).isBone && /(Left|Right)Foot$/.test(o.name)) {
        o.getWorldPosition(p);
        if (p.y < 0.7) poner(i++, 0.27, Math.max(0, p.y - 0.12));
        return;
      }
      const m = o as THREE.Mesh;
      const g = m.geometry as THREE.SphereGeometry | undefined;
      if (!m.isMesh || !g?.parameters || esMuneco(m)) return;
      const r = g.parameters.radius * m.getWorldScale(p).x;
      if (r < 0.09 || r > 0.16) return;
      m.getWorldPosition(p);
      if (p.y < 0.8) poner(i++, r * 1.9, Math.max(0, p.y - r));
    });
  };
};
