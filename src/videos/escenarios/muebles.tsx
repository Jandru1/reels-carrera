// Muebles externos CC0 (sin contorno de tinta) para los interiores: KayKit Furniture Bits (glTF)
// y Kenney Furniture Kit 2.0 (GLB). Se cargan con GLTFLoader, se clonan por uso y se centran por su
// caja de límites: en horizontal por el centro y en vertical por la base ("suelo") o por el centro
// ("centro", para cuadros y estantes de pared). Créditos y licencias en assets/audio/CREDITOS.md.
import React, { useEffect, useState } from "react";
import * as THREE from "three";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type Anclaje = "suelo" | "centro";

const cache = new Map<string, Promise<THREE.Group>>();

const cargar = (archivo: string) => {
  let p = cache.get(archivo);
  if (!p) {
    p = new Promise<THREE.Group>((resolve, reject) => {
      new GLTFLoader().load(
        staticFile(archivo),
        (g) => resolve(g.scene),
        undefined,
        (e: unknown) =>
          reject(new Error(`Mueble CC0: no se pudo cargar public/${archivo}: ${e instanceof Error ? e.message : String(e)}`)),
      );
    });
    cache.set(archivo, p);
  }
  return p;
};

export const Mueble: React.FC<{
  /** archivo dentro de public/, p. ej. "muebles/kaykit/couch_pillows.gltf" o "muebles/kenney/bench.glb" */
  archivo: string;
  posicion?: [number, number, number];
  /** giro en radianes alrededor del eje vertical (0 = orientación original del modelo) */
  yaw?: number;
  escala?: number;
  anclaje?: Anclaje;
  /** sombra falsa: mancha oscura suave en el suelo bajo el mueble (da peso y contacto) */
  sombra?: boolean;
}> = ({ archivo, posicion = [0, 0, 0], yaw = 0, escala = 1, anclaje = "suelo", sombra = true }) => {
  const [handle] = useState(() => delayRender(`Mueble ${archivo}`));
  const [obj, setObj] = useState<THREE.Object3D | null>(null);
  const [radio, setRadio] = useState(0);

  useEffect(() => {
    let alive = true;
    cargar(archivo)
      .then((src) => {
        if (!alive) return;
        const c = src.clone(true);
        const box = new THREE.Box3().setFromObject(c);
        const centro = box.getCenter(new THREE.Vector3());
        const tam = box.getSize(new THREE.Vector3());
        c.position.set(-centro.x, anclaje === "suelo" ? -box.min.y : -centro.y, -centro.z);
        // el nodo raíz queda centrado en x/z y apoyado en y = 0
        const env = new THREE.Group();
        env.add(c);
        setRadio(Math.max(tam.x, tam.z) * 0.42);
        setObj(env);
        continueRender(handle);
      })
      .catch((e: unknown) => {
        if (alive) cancelRender(e instanceof Error ? e : new Error(String(e)));
      });
    return () => {
      alive = false;
    };
  }, [archivo, handle, anclaje]);

  return (
    <group position={posicion} rotation={[0, yaw, 0]} scale={escala}>
      {obj && <primitive object={obj} dispose={null} />}
      {sombra && anclaje === "suelo" && radio > 0 && (
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[radio, 24]} />
          <meshBasicMaterial color="#000" transparent opacity={0.18} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};
