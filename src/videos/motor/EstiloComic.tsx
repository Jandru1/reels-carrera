// Estilo oficial de los vídeos: "cómic" (colores planos y vivos + línea de contorno) sobre el campo de tierra.
// Con la propiedad de entrada estilo="comic-cesped" el campo sale verde; con estilo="clasico", el aspecto anterior.
import React, { useMemo } from "react";
import * as THREE from "three";
import { getInputProps } from "remotion";
import { useFrame } from "@react-three/fiber";
import { conBorde, crearSombras, esMuneco } from "./Relieve";

const degradado = (suave = false) => {
  const niveles = suave ? [120, 138, 158, 180, 202, 220, 234, 242] : [140, 190, 235, 235];
  const t = new THREE.DataTexture(new Uint8Array(niveles.flatMap((v) => [v, v, v, 255])), niveles.length, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = suave ? THREE.LinearFilter : THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
};

// tierra -> césped a franjas; las líneas de tiza se conservan
const cesped = (tex: THREE.Texture, franjas: boolean) => {
  const img = tex.image as HTMLCanvasElement;
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const x = c.getContext("2d")!;
  x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const max = Math.max(p[i], p[i + 1], p[i + 2]), min = Math.min(p[i], p[i + 1], p[i + 2]);
    if (max > 190 && max - min < 45) continue; // tiza
    const banda = franjas && Math.floor(((i / 4) % c.width) / (c.width / 12)) % 2 ? 1.14 : 1;
    const l = (0.85 + 0.15 * (max / 170)) * banda;
    p[i] = 76 * l; p[i + 1] = 165 * l; p[i + 2] = 70 * l;
  }
  x.putImageData(d, 0, 0);
  const t = tex.clone();
  t.image = c;
  t.needsUpdate = true;
  return t;
};

// PRUEBA (sin aprobar): desenfoque del fondo. Lee la imagen ya terminada (con su contorno) y emborrona
// solo lo que queda más lejos que el punto enfocado; lo enfocado sale idéntico.
const desenfoque = () => {
  const mat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { t: { value: null }, d: { value: null }, px: { value: new THREE.Vector2() }, near: { value: 0.05 }, far: { value: 700 }, foco: { value: 5 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `varying vec2 vUv; uniform sampler2D t, d; uniform vec2 px; uniform float near, far, foco;
      float radio(vec2 uv){ float z = texture2D(d, uv).x; float dist = near * far / (far - z * (far - near));
        return smoothstep(foco * 1.25, foco * 2.6, dist); }
      void main(){
        float c = radio(vUv);
        vec3 suma = texture2D(t, vUv).rgb; float peso = 1.0;
        for (int i = 1; i < 48; i++) {
          float r = sqrt(float(i) / 48.0) * 11.0 * c, a = float(i) * 2.39996;
          vec2 uv = vUv + vec2(cos(a), sin(a)) * r * px;
          float w = 0.02 + radio(uv); // lo enfocado no mancha el fondo
          suma += texture2D(t, uv).rgb * w; peso += w;
        }
        gl_FragColor = vec4(suma / peso, 1.0);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const sc = new THREE.Scene();
  sc.add(quad);
  return { mat, sc };
};

const Activo: React.FC<{ verde: boolean; suave?: boolean; foco?: [number, number, number] }> = ({ verde, suave, foco }) => {
  const df = useMemo(() => (foco ? desenfoque() : null), [!!foco]);
  const copia = React.useRef<THREE.FramebufferTexture | null>(null);
  const r = useMemo(() => {
    const grad = degradado(suave);
    const rt = new THREE.WebGLRenderTarget(2, 2, { depthTexture: new THREE.DepthTexture(2, 2) });
    // contorno: salto brusco de profundidad (en una superficie plana da cero)
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      uniforms: { d: { value: rt.depthTexture }, px: { value: new THREE.Vector2() }, near: { value: 0.05 }, far: { value: 700 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `varying vec2 vUv; uniform sampler2D d; uniform vec2 px; uniform float near, far;
        float w(vec2 o){ float z = texture2D(d, vUv + o * px).x; return (far - z * (far - near)) / (near * far); }
        float borde(float k){ float c = w(vec2(0.0));
          float l = abs(w(vec2(-k,0.0)) + w(vec2(k,0.0)) - 2.0*c) + abs(w(vec2(0.0,-k)) + w(vec2(0.0,k)) - 2.0*c);
          return smoothstep(0.018, 0.04, l / c) * step(1.0 / 38.0, c); }
        void main(){
          float e = ${suave ? "0.8 * borde(1.6)" : "max(borde(1.5), borde(3.5))"};
          gl_FragColor = vec4(0.07, 0.04, 0.09, e);
        }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    quad.frustumCulled = false;
    const sc = new THREE.Scene();
    sc.add(quad);
    return { grad, rt, mat, sc, cam: new THREE.OrthographicCamera(), hechos: new WeakMap<THREE.Material, THREE.Material>() };
  }, []);

  const pies = useMemo(() => crearSombras(), []);
  const conFilo = useMemo(() => new WeakMap<THREE.Material, THREE.Material>(), []);
  useFrame(({ gl, scene, camera }) => {
    const g = (getInputProps() as { guion?: { borde_luz?: boolean; sombra_pies?: boolean } }).guion;
    if (g?.sombra_pies) pies(scene);
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.toneMappingExposure = 0.95;
    if (verde && scene.fog) (scene.fog as THREE.Fog).color.set("#a9d3f2");
    scene.traverse((o) => {
      const luz = o as THREE.DirectionalLight;
      if (luz.isLight) {
        // luz más blanca y algo más baja: que no queme ni tiña de naranja
        if (!luz.userData.comic) {
          luz.userData.comic = true;
          luz.color.lerp(new THREE.Color("#ffffff"), 0.6);
          luz.userData.base = luz.intensity;
        }
        luz.intensity = luz.userData.base * 0.72;
        return;
      }
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mm = m.material as any;
      if (mm.isShaderMaterial) {
        if (verde && !mm.userData.azul && mm.fragmentShader.includes("vec3 hor")) {
          mm.userData.azul = true;
          mm.fragmentShader = mm.fragmentShader
            .replace(/vec3 hor = vec3\([^)]*\)/, "vec3 hor = vec3(0.66, 0.84, 0.96)")
            .replace(/vec3 mid = vec3\([^)]*\)/, "vec3 mid = vec3(0.33, 0.64, 0.93)")
            .replace(/vec3 top = vec3\([^)]*\)/, "vec3 top = vec3(0.10, 0.37, 0.80)")
            .replace(/vec3 low = vec3\([^)]*\)/, "vec3 low = vec3(0.50, 0.68, 0.80)");
          mm.needsUpdate = true;
        }
        return;
      }
      if (!mm.isMeshStandardMaterial || mm.userData.comic) return;
      const filo = !!g?.borde_luz && esMuneco(m);
      const hechos = filo ? conFilo : r.hechos;
      let nuevo = hechos.get(mm) as THREE.MeshToonMaterial | undefined;
      if (!nuevo) {
        const geo = m.geometry as THREE.PlaneGeometry;
        const suelo = geo.type === "PlaneGeometry" && mm.map && geo.parameters.width > 15 && geo.parameters.height > 15;
        const color = mm.color.clone();
        const hsl = { h: 0, s: 0, l: 0 };
        color.getHSL(hsl);
        if (!suelo && hsl.s > 0.08) color.setHSL(hsl.h, Math.min(1, hsl.s * 1.12), hsl.l);
        nuevo = new THREE.MeshToonMaterial({
          color, gradientMap: r.grad, map: suelo && verde ? cesped(mm.map, geo.parameters.width < 100) : mm.map,
          alphaMap: mm.alphaMap, transparent: mm.transparent, opacity: mm.opacity, side: mm.side,
          vertexColors: mm.vertexColors, depthWrite: mm.depthWrite,
          polygonOffset: mm.polygonOffset, polygonOffsetFactor: mm.polygonOffsetFactor, polygonOffsetUnits: mm.polygonOffsetUnits,
        });
        nuevo.userData.comic = true;
        if (filo) conBorde(nuevo);
        hechos.set(mm, nuevo);
      }
      m.material = nuevo;
    });
    const s = gl.getDrawingBufferSize(new THREE.Vector2());
    if (r.rt.width !== s.x || r.rt.height !== s.y) r.rt.setSize(s.x, s.y);
    const cam = camera as THREE.PerspectiveCamera;
    r.mat.uniforms.px.value.set(1 / s.x, 1 / s.y);
    r.mat.uniforms.near.value = cam.near;
    r.mat.uniforms.far.value = cam.far;
    // las redes, brillos y demás piezas transparentes no llevan contorno
    const ocultos: THREE.Object3D[] = [];
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.visible && (m.material as THREE.Material).transparent) { m.visible = false; ocultos.push(m); }
    });
    gl.setRenderTarget(r.rt);
    gl.render(scene, camera);
    ocultos.forEach((o) => (o.visible = true));
    gl.setRenderTarget(null);
    gl.render(scene, camera);
    const auto = gl.autoClear;
    gl.autoClear = false;
    gl.render(r.sc, r.cam);
    if (df && foco) {
      if (!copia.current || copia.current.image.width !== s.x || copia.current.image.height !== s.y) {
        copia.current?.dispose();
        copia.current = new THREE.FramebufferTexture(s.x, s.y);
      }
      gl.copyFramebufferToTexture(copia.current);
      const dir = cam.getWorldDirection(new THREE.Vector3());
      const u = df.mat.uniforms;
      u.t.value = copia.current;
      u.d.value = r.rt.depthTexture;
      u.px.value.set(1 / s.x, 1 / s.y).multiplyScalar(s.x / 1080);
      u.near.value = cam.near;
      u.far.value = cam.far;
      u.foco.value = Math.max(1, new THREE.Vector3(...foco).sub(cam.position).dot(dir));
      gl.render(df.sc, r.cam);
    }
    gl.autoClear = auto;
  }, 1);
  return null;
};

export const EstiloComic: React.FC<{ suave?: boolean; foco?: [number, number, number] }> = ({ suave, foco }) => {
  const props = getInputProps() as { estilo?: string; guion?: { desenfoque?: boolean } };
  return props.estilo === "clasico" ? null : <Activo verde={props.estilo === "comic-cesped"} suave={suave} foco={props.guion?.desenfoque ? foco : undefined} />;
};
