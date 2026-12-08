import * as THREE from 'three';

const THREE_RARITY_PALETTE = {
  crystal: {
    main: 0xf59e0b,
    emissive: 0xd97706,
    bright: 0xfef08a,
    deep: 0xb45309,
    ring: 0xfbbf24,
    light: 0xfffbeb,
  },
  legendary: {
    main: 0xf59e0b,
    emissive: 0xd97706,
    bright: 0xfde047,
    deep: 0xb45309,
    ring: 0xfbbf24,
    light: 0xfffbeb,
  },
  epic: {
    main: 0xa855f7,
    emissive: 0x7e22ce,
    bright: 0xe9d5ff,
    deep: 0x6b21a8,
    ring: 0xc084fc,
    light: 0xfaf5ff,
  },
  rare: {
    main: 0x10b981,
    emissive: 0x047857,
    bright: 0xa7f3d0,
    deep: 0x065f46,
    ring: 0x34d399,
    light: 0xecfdf5,
  },
  normal: {
    main: 0x38bdf8,
    emissive: 0x0284c7,
    bright: 0xbae6fd,
    deep: 0x0369a1,
    ring: 0xfcd34d,
    light: 0xf0f9ff,
  },
  point: {
    main: 0x60a5fa,
    emissive: 0x2563eb,
    bright: 0xdbeafe,
    deep: 0x1d4ed8,
    ring: 0xfbbf24,
    light: 0xfffbeb,
  },
};

export function getPalette(key) {
  return THREE_RARITY_PALETTE[key] || THREE_RARITY_PALETTE.point;
}

/**
 * Clamps any normalized progress / spline parameter strictly into [0, 1].
 */
export function clamp01(value) {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function disposeScene(scene) {
  scene.traverse((obj) => {
    if (obj.geometry) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (m.map) m.map.dispose();
        m.dispose();
      });
    }
  });
}

/**
 * Procedurally synthesizes a crisp 4-point Genshin Primogem Star Flare DataTexture
 * in pure math (64x64 RGBA) for soft additive starlight bloom, sparks, and lens flares.
 */
export function createStarFlareTexture(size = 64) {
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;

  for (let y = 0; y < size; y += 1) {
    const ny = (y - half) / half;
    for (let x = 0; x < size; x += 1) {
      const nx = (x - half) / half;
      const dist = Math.hypot(nx, ny);

      // Soft circular optical glow + sharp 4-point star spikes + subtle diagonal glints
      const core = Math.exp(-dist * dist * 8.5);
      const horiz = Math.exp(-Math.abs(ny) * 17.0) * Math.exp(-Math.abs(nx) * 2.5);
      const vert = Math.exp(-Math.abs(nx) * 17.0) * Math.exp(-Math.abs(ny) * 2.5);
      const diagA = Math.exp(-Math.abs(nx - ny) * 24.0) * Math.exp(-dist * 4.2) * 0.38;
      const diagB = Math.exp(-Math.abs(nx + ny) * 24.0) * Math.exp(-dist * 4.2) * 0.38;

      const edgeFade = clamp01(1 - Math.pow(dist, 2.4));
      const intensity = clamp01((core * 1.05 + horiz * 0.88 + vert * 0.88 + diagA + diagB) * edgeFade);

      const idx = (y * size + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = Math.round(intensity * 255);
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a multi-faceted bipyramid gemstone BufferGeometry with crisp flat-shaded normals.
 */
export function createCrystalGemGeometry(radius = 1, height = 2.35, segments = 8) {
  const upper = new THREE.ConeGeometry(radius, height * 0.42, segments);
  upper.translate(0, height * 0.21, 0);

  const lower = new THREE.ConeGeometry(radius, height * 0.58, segments);
  lower.rotateX(Math.PI);
  lower.translate(0, -height * 0.29, 0);

  const gA = upper.toNonIndexed();
  const gB = lower.toNonIndexed();
  const posA = gA.getAttribute('position').array;
  const posB = gB.getAttribute('position').array;
  const merged = new Float32Array(posA.length + posB.length);
  merged.set(posA, 0);
  merged.set(posB, posA.length);

  upper.dispose();
  lower.dispose();
  gA.dispose();
  gB.dispose();

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(merged, 3));
  out.computeVertexNormals();
  return out;
}

/**
 * Constructs a multi-layered Refractive Celestial Diamond Assembly:
 *  1) High-IOR Glass/Diamond Outer Shell (`MeshPhysicalMaterial` with IBL reflections + iridescence)
 *  2) Incandescent Additive Inner Soul Core (glowing from inside the crystal)
 *  3) Crisp Specular Facet Ridge Lines (`EdgesGeometry` with `AdditiveBlending`)
 *  4) Optical Star-Bloom Halo Sprite
 */
export function createRefractiveGemAssembly({
  radius = 1,
  height = 2.4,
  segments = 8,
  shellColor = 0xfef08a,
  attenuationColor = 0xf59e0b,
  coreColor = 0xffffff,
  starTex,
  haloScale = 4.2,
}) {
  const group = new THREE.Group();
  const gemGeo = createCrystalGemGeometry(radius, height, segments);

  // 1. Refractive Diamond Outer Prism
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: shellColor,
    emissive: attenuationColor,
    emissiveIntensity: 0.18,
    metalness: 0.06,
    roughness: 0.05,
    transmission: 0.82,
    ior: 2.38,
    thickness: radius * 2.2,
    attenuationColor: new THREE.Color(attenuationColor),
    attenuationDistance: radius * 1.8,
    iridescence: 0.52,
    iridescenceIOR: 1.75,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.5,
    flatShading: true,
  });
  const shellMesh = new THREE.Mesh(gemGeo, shellMat);
  group.add(shellMesh);

  // 2. Incandescent Inner Energy Core (burns brightly inside the refractive shell)
  const coreMat = new THREE.MeshBasicMaterial({
    color: coreColor,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const innerCore = new THREE.Mesh(gemGeo, coreMat);
  innerCore.scale.setScalar(0.5);
  group.add(innerCore);

  // 3. Razor-Sharp Specular Facet Edge Highlights
  const edgesGeo = new THREE.EdgesGeometry(gemGeo, 12);
  const edgesMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
  });
  const edgeLines = new THREE.LineSegments(edgesGeo, edgesMat);
  edgeLines.scale.setScalar(1.003);
  group.add(edgeLines);

  // 4. Soft Additive Optical Bloom Halo
  if (starTex) {
    const haloMat = new THREE.SpriteMaterial({
      map: starTex,
      color: shellColor,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const haloSprite = new THREE.Sprite(haloMat);
    haloSprite.scale.set(haloScale, haloScale, 1);
    group.add(haloSprite);
  }

  return { group, shellMat, coreMat, edgesMat };
}
