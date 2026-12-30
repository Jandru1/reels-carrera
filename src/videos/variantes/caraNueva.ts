// PRUEBA (sin aprobar): cara, mechones y barba "estilo plastilina". Solo se usa si cfg.nuevo = true.
import * as THREE from "three";
import { RigBuilder, ellipsoid, hairShell } from "./rig";
import type { Expr } from "./muneco";

type V3 = [number, number, number];
/** trazo de grosor variable (cejas, boca, mechones): radios = grosor en cada tramo, de principio a fin */
export const trazo = (pts: V3[], radios: number[], seg = 20, lados = 8) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(c, seg, 1, lados, false);
  const pos = g.getAttribute("position") as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, k = t * (radios.length - 1), a = Math.floor(k), f = k - a;
    const r = radios[a] + ((radios[Math.min(a + 1, radios.length - 1)] ?? 0) - radios[a]) * f;
    const o = c.getPointAt(t);
    for (let j = 0; j <= lados; j++) {
      const n = i * (lados + 1) + j;
      v.fromBufferAttribute(pos, n).sub(o).multiplyScalar(r).add(o);
      pos.setXYZ(n, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
};

// cierre = cuánto tapa el párpado; ladeo = inclinación del párpado; cejas = altura [interior, centro, exterior]
type Cara = { cierre: number; ladeo: number; cejas: [number, number, number]; curva: number; abre: number; ancho: number };
const CARAS: Record<Expr, Cara> = {
  neutral: { cierre: 0.13, ladeo: 0, cejas: [0, 0.008, 0], curva: 0.006, abre: 0, ancho: 0.034 },
  alegre: { cierre: 0.1, ladeo: 0, cejas: [0.004, 0.015, 0.004], curva: 0.02, abre: 0.3, ancho: 0.046 },
  sonrisa: { cierre: 0.5, ladeo: 0, cejas: [0.012, 0.024, 0.01], curva: 0.022, abre: 0.6, ancho: 0.05 },
  celebracion: { cierre: 0.12, ladeo: 0, cejas: [0.012, 0.022, 0.01], curva: 0.008, abre: 1, ancho: 0.044 },
  triste: { cierre: 0.3, ladeo: -0.28, cejas: [0.018, 0.006, -0.012], curva: -0.016, abre: 0, ancho: 0.032 },
  preocupacion: { cierre: 0.16, ladeo: -0.16, cejas: [0.022, 0.012, -0.006], curva: -0.009, abre: 0.12, ancho: 0.028 },
  sorpresa: { cierre: 0.02, ladeo: 0, cejas: [0.026, 0.038, 0.022], curva: 0, abre: 0.8, ancho: 0.022 },
  enfado: { cierre: 0.3, ladeo: 0.3, cejas: [-0.022, -0.006, 0.01], curva: -0.012, abre: 0, ancho: 0.034 },
  concentrado: { cierre: 0.4, ladeo: 0.14, cejas: [-0.012, -0.004, 0.004], curva: -0.002, abre: 0, ancho: 0.032 },
  ambicion: { cierre: 0.34, ladeo: 0.1, cejas: [-0.006, 0.006, 0.012], curva: 0.012, abre: 0, ancho: 0.038 },
  ilusion: { cierre: 0.06, ladeo: -0.06, cejas: [0.018, 0.026, 0.012], curva: 0.018, abre: 0.45, ancho: 0.038 },
  chuleria: { cierre: 0.46, ladeo: 0, cejas: [-0.002, 0.012, 0.012], curva: 0.012, abre: 0, ancho: 0.038 },
};

export type Ctx = {
  b: RigBuilder; head: THREE.Object3D; hz: (x: number, y: number) => number; mix: (a: string, b: string, t: number) => string;
  piel: string; iris: string; ceja: string; expr: Expr; gaze: { x?: number; y?: number }; grosorCeja: number;
};

export const caraNueva = ({ b, head, hz, mix, piel, iris, ceja, expr, gaze, grosorCeja }: Ctx) => {
  const c = CARAS[expr];
  const pestana = "#3a241f";
  for (const s of [1, -1] as const) {
    b.add(head, ellipsoid(0.024, 0.044, 0.034), piel, [0.155 * s, 0.176, -0.006], [0, -0.2 * s, 0]);
    b.add(head, ellipsoid(0.01, 0.023, 0.012), mix(piel, "#c2705c", 0.28), [0.171 * s, 0.176, 0.004], [0, -0.2 * s, 0]);
    const ex = 0.061 * s, ey = 0.184, ew = 0.031, eh = 0.033, ed = 0.019;
    const ojo = new THREE.Group();
    ojo.position.set(ex, ey, hz(ex, ey) - 0.008);
    ojo.rotation.y = 0.22 * s;
    head.add(ojo);
    b.add(ojo, ellipsoid(ew, eh, ed), "#f6f2ea");
    const gx = gaze.x ?? 0, gy = (gaze.y ?? 0) - 0.002;
    b.add(ojo, ellipsoid(0.0172, 0.0182, 0.004), iris, [gx - 0.001 * s, gy, ed - 0.002]);
    b.add(ojo, ellipsoid(0.0092, 0.01, 0.003), "#15141c", [gx - 0.001 * s, gy, ed + 0.001]);
    b.add(ojo, ellipsoid(0.0042, 0.0045, 0.002), "#ffffff", [gx - 0.007, gy + 0.007, ed + 0.0035]);
    // párpados: casquetes de piel sobre el globo del ojo
    const parpado = (cierre: number, arriba: boolean, ladeo: number) => {
      const th = Math.acos(Math.max(-0.99, Math.min(0.99, (1 - 2 * cierre) / 1.13)));
      const g = new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, th);
      g.scale(ew * 1.13, eh * 1.13 * (arriba ? 1 : -1), ed * 1.28);
      const lid = new THREE.Group();
      lid.rotation.z = ladeo * s;
      ojo.add(lid);
      const m = b.add(lid, g, piel);
      if (!arriba) (m.material as THREE.Material).side = THREE.DoubleSide;
      const borde: V3[] = [-1.25, -0.65, 0, 0.65, 1.25].map((a) => [
        ew * 1.13 * Math.sin(th) * Math.sin(a), (arriba ? 1 : -1) * eh * 1.13 * Math.cos(th), ed * 1.28 * Math.sin(th) * Math.cos(a) + 0.0006,
      ]);
      b.add(lid, trazo(borde, arriba ? [0.0012, 0.0034, 0.0012] : [0.0006, 0.0012, 0.0006]), arriba ? pestana : mix(piel, "#a85a4c", 0.35));
    };
    parpado(c.cierre, true, c.ladeo);
    parpado(0.1, false, 0);
    // cejas finas, más gruesas por dentro
    const sube = expr === "chuleria" && s === 1 ? 0.014 : 0;
    const pts: V3[] = [0.022, 0.06, 0.1].map((x, i) => {
      const y = 0.239 + c.cejas[i] + sube;
      return [x * s, y, hz(x * s, y) + 0.006];
    });
    b.add(head, trazo(pts, [0.0072 * grosorCeja, 0.0066 * grosorCeja, 0.0022]), ceja);
  }
  // nariz redonda, algo sonrosada en la punta
  b.add(head, ellipsoid(0.011, 0.028, 0.014), piel, [0, 0.166, hz(0, 0.166) - 0.001], [-0.3, 0, 0]);
  b.add(head, ellipsoid(0.024, 0.022, 0.026), mix(piel, "#de7565", 0.14), [0, 0.143, hz(0, 0.143) + 0.008]);
  // boca: una línea que sonríe o se preocupa; abierta, con dientes
  const y0 = 0.094, w = c.ancho;
  const linea = mix(piel, "#4f201c", 0.72);
  const yb = (x: number) => y0 + c.curva * ((x / w) ** 2 - 0.45);
  const enCara = (x: number, y: number, d: number): V3 => [x, y, hz(x, y) + d];
  if (expr === "sorpresa") {
    // boca redonda en O
    b.add(head, ellipsoid(0.021, 0.026, 0.008), mix(piel, "#a85a4c", 0.45), enCara(0, y0 - 0.006, 0.001));
    b.add(head, ellipsoid(0.0145, 0.019, 0.007), "#4d1b1d", enCara(0, y0 - 0.006, 0.005));
    return;
  }
  if (c.abre > 0.1) {
    const alto = 0.007 + 0.019 * c.abre;
    const forma = new THREE.Shape();
    forma.moveTo(-w, yb(w));
    forma.quadraticCurveTo(0, yb(0) - (yb(w) - yb(0)), w, yb(w));
    forma.quadraticCurveTo(0, yb(0) - 2.4 * alto, -w, yb(w));
    const g = new THREE.ShapeGeometry(forma, 24);
    const p = g.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setZ(i, hz(p.getX(i), p.getY(i)) + 0.0045);
    g.computeVertexNormals();
    b.add(head, g, "#4d1b1d");
    b.add(head, ellipsoid(w * 0.62, 0.0048, 0.006), "#fffaf0", enCara(0, yb(0) - 0.0045, 0.004));
    b.add(head, ellipsoid(w * 0.42, alto * 0.24, 0.005), "#c65a5e", enCara(0, yb(0) - alto * 0.86, 0.004));
  }
  b.add(head, trazo([-w, -w / 2, 0, w / 2, w].map((x) => enCara(x, yb(x), 0.006)), [0.0016, 0.0038, 0.0042, 0.0038, 0.0016]), linea);
  if (c.abre <= 0.1) b.add(head, ellipsoid(w * 0.46, 0.0052, 0.006), mix(piel, "#c4655a", 0.34), enCara(0, yb(0) - 0.012, 0.001));
  for (const s of [1, -1]) b.add(head, trazo([enCara(s * w * 1.02, yb(w) + 0.006, 0.004), enCara(s * w * 1.1, yb(w) - 0.001, 0.004)], [0.0014, 0.0014], 4), mix(piel, "#8a4a3e", 0.4));
};

const azar = (n: number) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;

/** peinado "plastilina": casco pegado al cráneo y mechones que siguen una misma dirección, igual para todos */
export type Flujo = { dir: [number, number, number]; largo: number; alza: number; tupe: number; n: number; grueso: number; puntas?: boolean };
export const peloNuevo = (
  b: RigBuilder, head: THREE.Object3D, color: string, claro: string, RX: number, RY: number, RZ: number, CY: number, CZ: number,
  linea: (phi: number) => number, flujo: Flujo,
) => {
  b.add(head, hairShell(RX + 0.008, RY + 0.01, RZ + 0.009, 0, CY + 0.004, CZ, linea), color);
  const r = azar(41);
  const R = new THREE.Vector3(RX + 0.01, RY + 0.012, RZ + 0.011);
  const d = new THREE.Vector3(...flujo.dir).normalize();
  const N = flujo.n;
  for (let i = 0; i < N; i++) {
    const uy = 1 - (i / N) * 1.6, rad = Math.sqrt(Math.max(0, 1 - uy * uy)), th = i * 2.39996;
    const u = new THREE.Vector3(rad * Math.sin(th), uy, rad * Math.cos(th));
    const phi = Math.atan2(u.x, u.z);
    if (u.y * R.y < linea(phi) + 0.022) continue;
    // dirección del mechón, pegada a la superficie
    const tg = d.clone().add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.45));
    tg.addScaledVector(u, -tg.dot(u)).normalize();
    const frente = Math.max(0, u.z) * Math.max(0, u.y); // zona del tupé
    const largo = flujo.largo * (0.8 + r() * 0.4);
    const punto = (k: number, sube: number): V3 => {
      const q = u.clone().multiply(R).addScaledVector(tg, largo * k);
      const e = Math.hypot(q.x / R.x, q.y / R.y, q.z / R.z);
      q.multiplyScalar(1 / e);
      const n = new THREE.Vector3(q.x / (R.x * R.x), q.y / (R.y * R.y), q.z / (R.z * R.z)).normalize();
      q.addScaledVector(n, sube);
      return [q.x, CY + 0.004 + q.y, CZ + q.z];
    };
    const alza = flujo.alza + flujo.tupe * frente * frente * 3;
    b.add(head, trazo([punto(-0.45, -0.002), punto(0.05, alza * 0.7), punto(0.55, alza)], [flujo.grueso * 0.6, flujo.grueso * (1 + r() * 0.25), 0.0012], 12, 8), i % 7 === 0 ? claro : color);
  }
  if (flujo.puntas) {
    // tupé de puntas (la seña de «tú»): mechones grandes que suben desde la frente hacia un lado
    const sobre = (x: number, th: number, k: number): V3 => {
      const c = Math.sqrt(Math.max(0, 1 - (x / R.x) ** 2));
      return [x * (1 + k), CY + 0.004 + (R.y + k) * c * Math.cos(th), CZ + (R.z + k) * c * Math.sin(th)];
    };
    [[-0.085, 0.022], [-0.052, 0.04], [-0.018, 0.052], [0.018, 0.056], [0.054, 0.046], [0.088, 0.028]].forEach(([x, h], i) => {
      const base = sobre(x - 0.02, 0.68, -0.004), medio = sobre(x, 0.6, 0.022), fin = sobre(x + 0.035, 0.42, 0.02 + h * 0.5);
      fin[1] += h * 0.55;
      b.add(head, trazo([base, medio, fin], [0.016, 0.021, 0.001], 16, 10), i % 3 === 1 ? claro : color);
    });
  }
};

/** barba con relieve: cientos de matitas sobre la mandíbula ("corta") o mechones largos ("completa") */
export const barbaVolumen = (b: RigBuilder, head: THREE.Object3D, hz: (x: number, y: number) => number, color: string, completa: boolean) => {
  const r = azar(7);
  const n = completa ? 750 : 2600;
  let puestos = 0;
  for (let i = 0; i < 24000 && puestos < n; i++) {
    const x = (r() - 0.5) * 0.25, y = 0.012 + r() * 0.13;
    const ax = Math.abs(x);
    const techo = 0.092 + 0.058 * Math.min(1, Math.max(0, (ax - 0.035) / 0.07));
    const boca = Math.hypot(x / 0.052, (y - 0.09) / 0.024) < 1;
    const bigote = ax < 0.052 && y > 0.108 && y < 0.126 - ax * 0.12;
    const z = hz(x, y);
    if ((!(y < techo) && !bigote) || boca || z < 0.035) continue;
    puestos++;
    const nrm = new THREE.Vector3(x / 0.025, (y - 0.175) / 0.04, (z - 0.005) / 0.029).normalize();
    const largo = completa ? 0.01 + r() * 0.012 : 0.0028;
    const g = completa ? 0.0085 : 0.0015;
    const a: V3 = [x, y, z - 0.002];
    const fin: V3 = [x + nrm.x * largo * 0.6, y + nrm.y * largo * 0.6 - (completa ? largo * 0.75 : 0.003), z + nrm.z * largo * 0.7];
    b.add(head, trazo([a, fin], [g, completa ? g * 0.75 : 0.0009], 3, 5), color);
    if (completa) b.add(head, ellipsoid(g * 0.75, g * 0.75, g * 0.75, 7, 6), color, fin);
  }
};
