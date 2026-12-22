import React, { useRef, useMemo, useEffect } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';

// Extend the JSX namespace for Three.js elements
declare global {
  namespace JSX {
    interface IntrinsicElements {
      group: React.ThreeElements['group'];
      mesh: React.ThreeElements['mesh'];
      primitive: React.ThreeElements['primitive'];
      points: React.ThreeElements['points'];
      ambientLight: React.ThreeElements['ambientLight'];
      hemisphereLight: React.ThreeElements['hemisphereLight'];
      spotLight: React.ThreeElements['spotLight'];
      directionLight: React.ThreeElements['directionLight'];
      pointLight: React.ThreeElements['pointLight'];
      fog: React.ThreeElements['fog'];
      color: React.ThreeElements['color'];
      planeGeometry: React.ThreeElements['planeGeometry'];
      boxGeometry: React.ThreeElements['boxGeometry'];
      icosahedronGeometry: React.ThreeElements['icosahedronGeometry'];
      coneGeometry: React.ThreeElements['coneGeometry'];
      bufferGeometry: React.ThreeElements['bufferGeometry'];
      meshStandardMaterial: React.ThreeElements['meshStandardMaterial'];
      meshBasicMaterial: React.ThreeElements['meshBasicMaterial'];
      pointsMaterial: React.ThreeElements['pointsMaterial'];
      texture: React.ThreeElements['texture'];
    }
  }
}

// ============================================
// GEOMETRÍAS LOW-POLY
// ============================================

const createStadiumGeometry = () => {
  const geometry = new THREE.BufferGeometry();
  const positions: number[] = [];
  const indices: number[] = [];
  const colors: number[] = [];

  const rings = 8;
  const segments = 32;
  const baseRadius = 180;
  const height = 35;

  for (let r = 0; r <= rings; r++) {
    const ringHeight = (r / rings) * height;
    const ringRadius = baseRadius * (0.7 + 0.3 * (r / rings));
    for (let s = 0; s <= segments; s++) {
      const angle = (s / segments) * Math.PI * 2;
      const x = Math.cos(angle) * ringRadius;
      const z = Math.sin(angle) * ringRadius;
      positions.push(x, ringHeight, z);
      const shade = 0.15 + Math.random() * 0.08;
      colors.push(shade, shade, shade * 1.05);
    }
  }

  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segments; s++) {
      const a = r * (segments + 1) + s;
      const b = a + 1;
      const c = (r + 1) * (segments + 1) + s;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(d, c, a);
    }
  }

  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
};

const createGoalGeometry = () => {
  const group = new THREE.Group();
  const postMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
  const netMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.15,
    side: THREE.DoubleSide
  });

  const postGeo = new THREE.BoxGeometry(0.4, 2.6, 0.4);
  const leftPost = new THREE.Mesh(postGeo, postMat);
  leftPost.position.set(-3.66, 1.3, 0);
  const rightPost = new THREE.Mesh(postGeo, postMat);
  rightPost.position.set(3.66, 1.3, 0);
  group.add(leftPost, rightPost);

  const crossGeo = new THREE.BoxGeometry(7.32, 0.4, 0.4);
  const crossbar = new THREE.Mesh(crossGeo, postMat);
  crossbar.position.set(0, 2.44, 0);
  group.add(crossbar);

  const netGeo = new THREE.PlaneGeometry(7.32, 2.44, 10, 8);
  const netBack = new THREE.Mesh(netGeo, netMat);
  netBack.position.set(0, 1.22, -1.5);
  netBack.rotation.y = Math.PI;
  netBack.userData.isNet = true;
  group.add(netBack);

  const netLeft = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.44, 4, 8), netMat);
  netLeft.position.set(-4.4, 1.22, -0.75);
  netLeft.rotation.y = -Math.PI / 2;
  group.add(netLeft);

  const netRight = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.44, 4, 8), netMat);
  netRight.position.set(4.4, 1.22, -0.75);
  netRight.rotation.y = Math.PI / 2;
  group.add(netRight);

  const netTop = new THREE.Mesh(new THREE.PlaneGeometry(7.32, 1.5, 10, 4), netMat);
  netTop.position.set(0, 2.44, -0.75);
  netTop.rotation.x = -Math.PI / 2;
  group.add(netTop);

  return group;
};

const createPlayerGeometry = () => {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1a5cff,
    roughness: 0.8,
    metalness: 0.1,
    flatShading: true
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffccaa,
    roughness: 0.9,
    metalness: 0,
    flatShading: true
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x111111,
    roughness: 0.7,
    metalness: 0.2,
    flatShading: true
  });
  const numberMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const torsoGeo = new THREE.BoxGeometry(1.2, 1.6, 0.7);
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.position.y = 1.8;
  torso.castShadow = true;
  torso.receiveShadow = true;
  group.add(torso);

  const numberGeo = new THREE.PlaneGeometry(0.6, 0.7);
  const number = new THREE.Mesh(numberGeo, numberMat);
  number.position.set(0, 1.8, -0.4);
  number.rotation.y = Math.PI;
  group.add(number);

  const headGeo = new THREE.BoxGeometry(0.7, 0.7, 0.7);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.y = 2.85;
  head.castShadow = true;
  group.add(head);

  const legGeo = new THREE.BoxGeometry(0.35, 1.2, 0.35);
  const leftLeg = new THREE.Mesh(legGeo, bodyMat);
  leftLeg.position.set(-0.25, 0.6, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);
  const rightLeg = new THREE.Mesh(legGeo, bodyMat);
  rightLeg.position.set(0.25, 0.6, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  const bootGeo = new THREE.BoxGeometry(0.45, 0.25, 0.6);
  const leftBoot = new THREE.Mesh(bootGeo, bootMat);
  leftBoot.position.set(-0.25, 0.05, 0.15);
  leftBoot.castShadow = true;
  group.add(leftBoot);
  const rightBoot = new THREE.Mesh(bootGeo, bootMat);
  rightBoot.position.set(0.25, 0.05, 0.15);
  rightBoot.castShadow = true;
  group.add(rightBoot);

  const armGeo = new THREE.BoxGeometry(0.25, 1.0, 0.25);
  const leftArm = new THREE.Mesh(armGeo, skinMat);
  leftArm.position.set(-0.75, 1.6, 0);
  leftArm.castShadow = true;
  group.add(leftArm);
  const rightArm = new THREE.Mesh(armGeo, skinMat);
  rightArm.position.set(0.75, 1.6, 0);
  rightArm.castShadow = true;
  group.add(rightArm);

  return { group, leftLeg, rightLeg, leftArm, rightArm, leftBoot, rightBoot, head, torso };
};

const createPitchGeometry = () => {
  const geometry = new THREE.PlaneGeometry(200, 140, 80, 56);
  const positions = geometry.attributes.position.array;
  const colors = new Float32Array(positions.length);

  for (let i = 0; i < positions.length; i += 3) {
    positions[i + 1] = (Math.random() - 0.5) * 0.15;
    const z = positions[i + 2];
    const stripe = Math.floor((z + 70) / 5) % 2;
    const baseGreen = stripe === 0 ? 0.08 : 0.12;
    const r = baseGreen + Math.random() * 0.03;
    colors[i] = r * 0.5;
    colors[i + 1] = r;
    colors[i + 2] = r * 0.3;
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
};

const createStandsGeometry = () => {
  const geometry = new THREE.BufferGeometry();
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const rows = 12;
  const seatsPerRow = 64;
  const radius = 100;

  for (let r = 0; r < rows; r++) {
    const h = 40 + r * 2.5;
    const rowRadius = radius + r * 1.5;
    for (let s = 0; s <= seatsPerRow; s++) {
      const angle = (s / seatsPerRow) * Math.PI * 2;
      positions.push(Math.cos(angle) * rowRadius, h, Math.sin(angle) * rowRadius);
      const shade = 0.08 + Math.random() * 0.04;
      colors.push(shade, shade, shade * 1.1);
    }
  }

  for (let r = 0; r < rows - 1; r++) {
    for (let s = 0; s < seatsPerRow; s++) {
      const a = r * (seatsPerRow + 1) + s;
      const b = a + 1;
      const c = (r + 1) * (seatsPerRow + 1) + s;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(d, c, a);
    }
  }

  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
};

const createFloodlights = (scene: THREE.Scene) => {
  const lightPositions = [
    [-90, 60, -70], [90, 60, -70], [-90, 60, 70], [90, 60, 70],
    [0, 70, -80], [0, 70, 80],
  ];

  lightPositions.forEach((pos) => {
    const spotLight = new THREE.SpotLight(0x88aaff, 12000, 180, Math.PI / 4, 0.3, 1.5);
    spotLight.position.set(...pos);
    spotLight.target.position.set(0, 0, 0);
    spotLight.castShadow = true;
    spotLight.shadow.mapSize.set(1024, 1024);
    spotLight.shadow.camera.near = 10;
    spotLight.shadow.camera.far = 200;
    spotLight.shadow.bias = -0.001;
    scene.add(spotLight);
    scene.add(spotLight.target);

    const housing = new THREE.Mesh(
      new THREE.ConeGeometry(1.5, 3, 8),
      new THREE.MeshBasicMaterial({ color: 0x333333 })
    );
    housing.position.set(...pos);
    housing.rotation.x = -Math.PI / 2;
    housing.lookAt(0, 0, 0);
    scene.add(housing);
  });
};

const createDustParticles = () => {
  const count = 800;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const alphas = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = 10 + Math.random() * 90;
    const h = Math.random() * 30;
    positions[i * 3] = Math.cos(angle) * r;
    positions[i * 3 + 1] = h;
    positions[i * 3 + 2] = Math.sin(angle) * r;
    sizes[i] = 0.1 + Math.random() * 0.4;
    alphas[i] = 0.02 + Math.random() * 0.08;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));

  const material = new THREE.PointsMaterial({
    color: 0x88aaff,
    size: 0.3,
    transparent: true,
    opacity: 0.15,
    sizeAttenuation: true,
    depthWrite: false,
  });

  return new THREE.Points(geometry, material);
};

const createGrainTexture = () => {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const val = Math.random() * 255;
    data[i * 4] = val;
    data[i * 4 + 1] = val;
    data[i * 4 + 2] = val;
    data[i * 4 + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
};

// ============================================
// COMPONENTES REACT
// ============================================

const Stadium: React.FC = () => {
  const dustRef = useRef<THREE.Points | null>(null);

  useFrame(({ clock }) => {
    if (dustRef.current) {
      dustRef.current.rotation.y += 0.0001;
      const positions = dustRef.current.geometry.attributes.position.array;
      for (let i = 0; i < positions.length; i += 3) {
        positions[i + 1] += Math.sin(clock.getElapsedTime() * 0.5 + i) * 0.001;
        if (positions[i + 1] > 35) positions[i + 1] = 0;
      }
      dustRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  const pitchGeo = useMemo(() => createPitchGeometry(), []);
  const stadiumGeo = useMemo(() => createStadiumGeometry(), []);
  const standsGeo = useMemo(() => createStandsGeometry(), []);
  const dust = useMemo(() => createDustParticles(), []);

  return (
    <>
      <mesh geometry={pitchGeo} position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <meshStandardMaterial
          color={0x0d2818}
          roughness={0.95}
          metalness={0.02}
          flatShading
          vertexColors
        />
      </mesh>

      <mesh geometry={stadiumGeo} position={[0, 0, 0]} receiveShadow castShadow>
        <meshStandardMaterial vertexColors roughness={0.9} metalness={0.1} flatShading />
      </mesh>

      <mesh geometry={standsGeo} position={[0, 0, 0]} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} metalness={0.05} flatShading />
      </mesh>

      <primitive object={dust} ref={dustRef} />
    </>
  );
};

const Goal: React.FC<{ position?: [number, number, number] }> = ({ position = [0, 0, -52] }) => {
  const netBackRef = useRef<THREE.Mesh | null>(null);
  const goalGroup = useMemo(() => createGoalGeometry(), []);

  useFrame(({ clock }) => {
    if (netBackRef.current) {
      const time = clock.getElapsedTime();
      const positions = netBackRef.current.geometry.attributes.position.array;
      for (let i = 0; i < positions.length; i += 3) {
        positions[i + 1] += Math.sin(time * 3 + positions[i] * 2) * 0.003;
        positions[i] += Math.cos(time * 2 + positions[i + 2] * 2) * 0.002;
      }
      netBackRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <group position={position}>
      {goalGroup.children.map((child, i) => (
        <mesh
          key={i}
          geometry={child.geometry}
          material={child.material}
          position={child.position.toArray()}
          rotation={child.rotation.toArray()}
          castShadow
          receiveShadow
          ref={child.userData.isNet ? netBackRef : undefined}
        />
      ))}
    </group>
  );
};

const AnimatedPlayer: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const player = useMemo(() => createPlayerGeometry(), []);
  const { group, leftLeg, rightLeg, leftArm, rightArm, head, torso } = player;

  useFrame(() => {
    const kickProgress = Math.max(0, Math.min(1, (frame - 60) / 60));
    const followThrough = Math.max(0, Math.min(1, (frame - 90) / 30));
    const prep = Math.max(0, Math.min(1, (frame - 30) / 30));
    const swing = Math.sin(kickProgress * Math.PI);

    if (kickProgress > 0) {
      if (rightLeg) {
        rightLeg.rotation.x = -prep * 0.5 + swing * 1.8;
        rightLeg.position.y = 0.6 + prep * 0.3;
      }
      if (leftLeg) {
        leftLeg.rotation.x = -prep * 0.3;
        leftLeg.rotation.z = prep * 0.15;
      }
      if (leftArm) {
        leftArm.rotation.x = prep * 0.8 - swing * 0.5;
        leftArm.rotation.z = -0.3;
      }
      if (rightArm) {
        rightArm.rotation.x = -prep * 0.4 + swing * 0.3;
        rightArm.rotation.z = 0.3;
      }
      if (torso) {
        torso.rotation.x = prep * 0.3;
      }
      if (head) {
        head.rotation.x = -prep * 0.2;
      }
    }
    if (followThrough > 0) {
      if (rightLeg) {
        rightLeg.rotation.x = 1.8 - followThrough * 0.5;
      }
      if (torso) {
        torso.rotation.x = 0.3 + followThrough * 0.2;
      }
    }
  });

  return (
    <group position={[-10, 0, -30]} rotation={[0, 0, 0]}>
      <primitive object={group} />
    </group>
  );
};

const Ball: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const ballRef = useRef<THREE.Mesh | null>(null);

  useFrame(() => {
    if (!ballRef.current) return;

    const kickStart = 60;
    const kickEnd = 120;
    const ballStartZ = -30;
    const ballEndZ = -52;

    let progress = 0;
    if (frame >= kickStart) {
      progress = Math.min(1, (frame - kickStart) / (kickEnd - kickStart));
    }

    const easeOut = 1 - Math.pow(1 - progress, 3);
    const x = -10 + progress * 10;
    const y = 0.22 + Math.sin(progress * Math.PI) * 2.5;
    const z = ballStartZ + (ballEndZ - ballStartZ) * easeOut;

    ballRef.current.position.set(x, y, z);
    ballRef.current.rotation.x += 0.15;
    ballRef.current.rotation.z += 0.05;

    if (progress > 0.95) {
      ballRef.current.scale.setScalar(1 - (progress - 0.95) * 20);
    }
  });

  return (
    <mesh ref={ballRef} castShadow receiveShadow>
      <icosahedronGeometry args={[0.22, 1]} />
      <meshStandardMaterial color={0xffffff} roughness={0.4} metalness={0.1} flatShading />
    </mesh>
  );
};

const CameraRig: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const { camera } = useThree();

  useFrame(() => {
    const progress = frame / (5 * fps);

    const startPos = new THREE.Vector3(-10, 3.5, -20);
    const endPos = new THREE.Vector3(-2, 2.5, -25);
    const pos = new THREE.Vector3().lerpVectors(startPos, endPos, progress);
    camera.position.copy(pos);

    const playerPos = new THREE.Vector3(-10, 1.8, -30);
    const ballPos = new THREE.Vector3(-5, 2, -45);
    const lookAt = new THREE.Vector3().lerpVectors(playerPos, ballPos, progress);
    camera.lookAt(lookAt);

    if (frame > 85 && frame < 95) {
      camera.position.x += (Math.random() - 0.5) * 0.15;
      camera.position.y += (Math.random() - 0.5) * 0.1;
    }
  });

  return null;
};

const Floodlights: React.FC = () => {
  const { scene } = useThree();
  useEffect(() => {
    createFloodlights(scene);
  }, [scene]);
  return null;
};

const GrainOverlay: React.FC<{ frame: number }> = ({ frame }) => {
  const { camera } = useThree();
  const grainRef = useRef<THREE.Mesh | null>(null);
  const texture = useMemo(() => createGrainTexture(), []);

  useFrame(() => {
    if (grainRef.current) {
      grainRef.current.position.copy(camera.position);
      grainRef.current.position.add(new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion));
      grainRef.current.rotation.copy(camera.rotation);
      const time = frame / 30;
      grainRef.current.material.opacity = 0.06 + Math.sin(time * 13) * 0.015;
    }
  });

  return (
    <mesh ref={grainRef} position={[0, 0, -1]}>
      <planeGeometry args={[2, 2]} />
      <meshBasicMaterial
        transparent
        opacity={0.06}
        depthWrite={false}
        side={THREE.DoubleSide}
        map={texture}
      />
    </mesh>
  );
};

// ============================================
// ESCENA PRINCIPAL - usando ThreeCanvas de @remotion/three
// ============================================

export const Scene3D_Stadium: React.FC<{
  from: number;
  durationInFrames: number;
}> = ({ from, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = frame - from;

  if (localFrame < 0 || localFrame >= durationInFrames) {
    return null;
  }

  return (
    <ThreeCanvas
      width={1080}
      height={1920}
      camera={{ position: [-10, 3.5, -20], fov: 45 }}
      shadows
      dpr={1.5}
      style={{ width: '100%', height: '100%' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.1;
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
      }}
    >
      <color attach="background" args={['#061020']} />
      <fog attach="fog" args={['#061020', 30, 180]} />

      <ambientLight color="#1a2a4a" intensity={0.4} />
      <hemisphereLight groundColor="#0a1525" skyColor="#2a4a7a" intensity={0.6} />

      <Floodlights />
      <Stadium />
      <Goal position={[0, 0, -52]} />
      <AnimatedPlayer frame={localFrame} fps={fps} />
      <Ball frame={localFrame} fps={fps} />
      <CameraRig frame={localFrame} fps={fps} />
      <GrainOverlay frame={localFrame} />
    </ThreeCanvas>
  );
};