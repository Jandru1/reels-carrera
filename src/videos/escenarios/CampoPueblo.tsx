// Escenario: campo del pueblo (adaptado del campo de la prueba B como componente reutilizable).
// Parámetros: hora ("atardecer" | "noche") y publico (espectadores sencillos en la banda).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Field } from "../pruebaB3D/scene";
import { crowdColors, EscenarioProps, Hora, mat, rng } from "./comun";

export type CampoPuebloProps = EscenarioProps & {
  /** false: oculta el balón propio del campo (el motor pone el suyo si hay interacción) */
  mostrarBalon?: boolean;
  /** abombamiento de la red tras el gol (0 = reposo) */
  red?: number;
  /** campo de césped del club nuevo (escenario CampoClub) */
  club?: boolean;
  /** detalles de día de partido: banquillo con petos y botellas, bolsas, nevera y conos de calentamiento */
  diaPartido?: boolean;
};

/** Banquillo de la banda + bolsas, nevera, petos, botellas y conos (día de partido) */
export const DiaPartido: React.FC = () => {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    // banquillo: dos tablones de madera y patas metálicas, mirando al campo (-z), en la banda (z ~ 12,98)
    const madera = mat("#b98a52", 0.85), metal = mat("#3a3d45", 0.6);
    const bx = 6.6, bz = 12.98;
    const tablon = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), madera);
      m.position.set(x, y, z); m.rotation.x = rx; grp.add(m);
    };
    tablon(2.6, 0.07, 0.34, bx, 0.44, bz);
    tablon(2.6, 0.24, 0.05, bx, 0.72, bz + 0.17, -0.14);
    for (const dx of [-1.1, 0, 1.1]) {
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.05), metal); p1.position.set(bx + dx, 0.21, bz - 0.12); grp.add(p1);
      const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.78, 0.05), metal); p2.position.set(bx + dx, 0.39, bz + 0.16); grp.add(p2);
      const p3 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.3), metal); p3.position.set(bx + dx, 0.05, bz); grp.add(p3);
    }
    // botellas de agua, petos y toalla sobre el asiento
    const botellas = [[5.65, "#ff8a1e"], [5.9, "#2f7de0"], [7.25, "#d43a3a"]];
    for (const [x, col] of botellas) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.24, 10), mat(col as string, 0.5)); b.position.set(x as number, 0.6, bz); grp.add(b);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 8), mat("#f3f1e8", 0.5)); t.position.set(x as number, 0.74, bz); grp.add(t);
    }
    for (let i = 0; i < 3; i++) {
      const peto = new THREE.Mesh(new THREE.BoxGeometry(0.36 - i * 0.03, 0.045, 0.28 - i * 0.02), mat(i % 2 ? "#ff7a1a" : "#ff9a3c", 0.9));
      peto.position.set(6.75, 0.5 + i * 0.045, bz); peto.rotation.y = 0.15 * (i - 1); grp.add(peto);
    }
    const toalla = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.035, 0.2), mat("#f3f1e8", 0.95)); toalla.position.set(7.62, 0.49, bz); grp.add(toalla);
    // bolsas deportivas y nevera en el suelo, junto a los extremos del banquillo
    const bolsa = (x: number, z: number, col: string, ry: number) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.28), mat(col, 0.85)); b.position.set(x, 0.13, z); b.rotation.y = ry; grp.add(b);
      const asa = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 6, 12, Math.PI), mat("#1b1c22", 0.7)); asa.position.set(x, 0.26, z); asa.rotation.y = ry; grp.add(asa);
    };
    bolsa(4.95, 13.15, "#1d2c52", 0.2);
    bolsa(8.3, 13.08, "#a51d3c", -0.15);
    const nevera = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.3), mat("#f0efe8", 0.6)); nevera.position.set(8.95, 0.15, 13.12); grp.add(nevera);
    const tapa = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.32), mat("#2f7de0", 0.5)); tapa.position.set(8.95, 0.31, 13.12); grp.add(tapa);
    // conos de calentamiento repartidos por el campo
    const conos: Array<[number, number]> = [[3.1, 8.5], [3.7, 11.3], [6.6, 7.9], [7.4, 9.0], [7.9, 12.05]];
    for (const [x, z] of conos) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.24), mat("#ff7a1a", 0.7)); base.position.set(x, 0.015, z); grp.add(base);
      const cono = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 12), mat("#ff7a1a", 0.7)); cono.position.set(x, 0.16, z); grp.add(cono);
      const banda = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.07, 0.055, 12), mat("#f3f1e8", 0.7)); banda.position.set(x, 0.165, z); grp.add(banda);
    }
    return grp;
  }, []);
  return <primitive object={g} dispose={null} />;
};

export const CampoPueblo: React.FC<CampoPuebloProps> = ({ hora = "atardecer", publico = false, mostrarBalon = true, red = 0, diaPartido = false, club = false }) => {
  const field = useMemo(() => new Field({ hora, club }), [hora, club]);
  const { scene } = useThree();
  useMemo(() => {
    scene.fog = new THREE.Fog(field.fogColor, field.fogNear, field.fogFar);
  }, [scene, field]);
  field.ball.visible = mostrarBalon;
  field.ballShadow.visible = mostrarBalon;
  field.setNet(red, 1.6, 1.5);

  const crowd = useMemo(() => {
    if (!publico) return null;
    const g = new THREE.Group();
    const r = rng(41);
    for (let i = 0; i < 16; i++) {
      const x = -11 + i * 1.45 + (r() - 0.5) * 0.5;
      const z = 14.7 + (r() - 0.5) * 0.5;
      const col = crowdColors[Math.floor(r() * crowdColors.length)];
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.55, 4, 10), mat(col, 0.9));
      body.position.set(x, 0.78, z); g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), mat("#ecc4a0", 0.7));
      head.position.set(x, 1.38, z); g.add(head);
      for (const s of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 8), mat("#3a3f52", 0.9));
        leg.position.set(x + s * 0.09, 0.3, z); g.add(leg);
      }
    }
    return g;
  }, [publico]);

  return (
    <group>
      <primitive object={field.root} dispose={null} />
      {crowd && <primitive object={crowd} dispose={null} />}
      {diaPartido && <DiaPartido />}
    </group>
  );
};
