// Escenario: grada de piedra pequeña junto al campo del pueblo, con sitio para personas sentadas.
// Parámetros: hora ("atardecer" | "noche") y publico (espectadores sentados en los escalones).
import React, { useMemo } from "react";
import * as THREE from "three";
import { CampoPueblo, CampoPuebloProps } from "./CampoPueblo";
import { crowdColors, cv, EscenarioProps, mat, rng, tex } from "./comun";

export const GRADA = {
  x0: -5, ancho: 10,
  zFrente: 14.9, fondoFila: 0.95, altoFila: 0.42, filas: 3,
};

/** Punto de asiento de una fila (0 = más cercana al campo) */
export const asientoGrada = (fila: number, x: number) => ({
  x, z: GRADA.zFrente + fila * GRADA.fondoFila + 0.26, seatTop: GRADA.altoFila * (fila + 1),
});

const piedraCanvas = () => {
  const [c, g] = cv(256, 256);
  const r = rng(17);
  g.fillStyle = "#8d857a"; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const y = row * 32, off = row % 2 ? 24 : 0;
    for (let i = -1; i < 6; i++) {
      const x = i * 56 + off, w = 52, h = 28;
      const v = 128 + Math.floor(r() * 46);
      g.fillStyle = `rgb(${v + 14},${v + 4},${v - 10})`;
      g.fillRect(x + 2, y + 2, w - 2, h - 2);
      g.globalAlpha = 0.18;
      for (let k = 0; k < 12; k++) { g.fillStyle = r() < 0.5 ? "#4f4a44" : "#d8cfc2"; g.fillRect(x + 2 + r() * (w - 6), y + 2 + r() * (h - 6), 2 + r() * 4, 2 + r() * 3); }
      g.globalAlpha = 1;
    }
  }
  return c;
};

/** Zona de la grada que se deja vacía; con `arropado` se llenan todos los sitios de alrededor */
export type HuecoGrada = { x: number; filas: number[]; radio: number; arropado?: boolean; cojines?: boolean };

export const GradaPueblo: React.FC<EscenarioProps & Pick<CampoPuebloProps, "mostrarBalon" | "red" | "diaPartido"> & { libres?: HuecoGrada[] }> = ({ libres,  hora = "atardecer", publico = false, mostrarBalon = true, red = 0, diaPartido = false }) => {
  const stoneMat = useMemo(() => new THREE.MeshStandardMaterial({ map: tex(piedraCanvas(), 3, 1), roughness: 0.95 }), []);
  const stoneMatSide = useMemo(() => new THREE.MeshStandardMaterial({ map: tex(piedraCanvas(), 4, 2), roughness: 0.95 }), []);

  const crowd = useMemo(() => {
    if (!publico) return null;
    const g = new THREE.Group();
    const r = rng(63);
    for (let f = 0; f < GRADA.filas; f++) {
      const top = GRADA.altoFila * (f + 1);
      for (let i = 0; i < 14; i++) {
        const salta = r() < 0.3;
        const x = GRADA.x0 + 0.5 + i * 0.68 + (r() - 0.5) * 0.2;
        const z = GRADA.zFrente + f * GRADA.fondoFila + 0.42;
        if (libres?.some((h) => h.filas.includes(f) && Math.abs(x - h.x) < h.radio)) continue;
        if (salta && !libres?.some((h) => h.arropado && Math.abs(x - h.x) < h.radio + 1.8)) continue;
        const col = crowdColors[Math.floor(r() * crowdColors.length)];
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.36, 4, 10), mat(col, 0.9));
        body.position.set(x, top + 0.48, z); g.add(body);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), mat(r() < 0.5 ? "#eec9a4" : "#c9956d", 0.75));
        head.position.set(x, top + 0.98, z); g.add(head);
        const legs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.45), mat("#39405a", 0.9));
        legs.position.set(x, top + 0.13, z - 0.26); g.add(legs);
      }
    }
    // cojines rojos vacíos en el hueco: sitios guardados para alguien que no ha venido
    for (const h of libres ?? []) {
      if (!h.cojines) continue;
      for (const lado of [-0.34, 0.34]) {
        const cojin = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.44), mat("#c8352e", 0.85));
        cojin.position.set(h.x + lado, GRADA.altoFila + 0.13, GRADA.zFrente + 0.3);
        cojin.castShadow = true; g.add(cojin);
      }
    }
    return g;
  }, [publico, libres]);

  const w = GRADA.ancho;
  return (
    <group>
      <CampoPueblo hora={hora} publico={false} mostrarBalon={mostrarBalon} red={red} diaPartido={diaPartido} />
      {/* escalones de piedra: filas que suben alejándose del campo */}
      {Array.from({ length: GRADA.filas }, (_, f) => {
        const h = GRADA.altoFila * (f + 1);
        const zc = GRADA.zFrente + f * GRADA.fondoFila + GRADA.fondoFila / 2;
        return (
          <group key={f}>
            <mesh position={[GRADA.x0 + w / 2, h / 2, zc]} material={stoneMat} castShadow receiveShadow>
              <boxGeometry args={[w, h, GRADA.fondoFila]} />
            </mesh>
            {/* losa de asiento algo más clara */}
            <mesh position={[GRADA.x0 + w / 2, h + 0.03, zc - 0.06]} material={mat("#a69d90", 0.9)}>
              <boxGeometry args={[w + 0.1, 0.06, GRADA.fondoFila - 0.1]} />
            </mesh>
          </group>
        );
      })}
      {/* muretes laterales */}
      {[GRADA.x0 - 0.12, GRADA.x0 + w + 0.12].map((x, i) => (
        <mesh key={i} position={[x, 0.72, GRADA.zFrente + 1.35]} material={stoneMatSide}>
          <boxGeometry args={[0.24, 1.44, 2.9]} />
        </mesh>
      ))}
      {/* barandilla metálica simple en la trasera */}
      <mesh position={[GRADA.x0 + w / 2, 1.42, GRADA.zFrente + GRADA.filas * GRADA.fondoFila - 0.04]} material={mat("#5a606b", 0.5, 0.5)}>
        <boxGeometry args={[w, 0.05, 0.05]} />
      </mesh>
      {crowd && <primitive object={crowd} dispose={null} />}
    </group>
  );
};
