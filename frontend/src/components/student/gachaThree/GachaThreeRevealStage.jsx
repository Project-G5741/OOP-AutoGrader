import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  clamp01,
  createRefractiveGemAssembly,
  createStarFlareTexture,
  disposeScene,
  getPalette,
} from './gachaThreeShared';

/**
 * 2. REAL-TIME 3D WEBGL REVEAL STAGE:
 * Uses RoomEnvironment HDR IBL so gold gleams like 24K mirror-gold and crystals
 * refract like true faceted Swarovski/Primogem diamonds, surrounded by soft
 * additive twinkling stardust motes (zero plastic beads!).
 */
export function GachaThreeRevealStage({
  rarityKey = 'point',
  itemMode = 'mascot', // 'crystal' | 'points' | 'mascot'
  pointsAmount = 20,
}) {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return undefined;
    }

    const palette = getPalette(rarityKey);
    const rect = container.getBoundingClientRect();
    const initW = Math.max(320, rect.width || 800);
    const initH = Math.max(260, rect.height || 440);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.035);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const starTex = createStarFlareTexture(64);

    const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.1, 100);
    camera.position.set(0, 1.35, 10.5);
    camera.lookAt(0, 0.15, 0);

    const ambient = new THREE.AmbientLight(0xfffbeb, 0.42);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
    keyLight.position.set(5, 8, 7);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(palette.main, 3.4, 24);
    rimLight.position.set(-4, 3, 4);
    scene.add(rimLight);

    // Floating 3D 24K Mirror-Gold Rune Rings Hovering Directly Above the Painted Celestia Altar
    const daisGroup = new THREE.Group();
    daisGroup.position.set(0, -1.55, 0);
    scene.add(daisGroup);

    const goldTrimMat = new THREE.MeshPhysicalMaterial({
      color: 0xfcd34d,
      emissive: 0x92400e,
      emissiveIntensity: 0.22,
      metalness: 0.95,
      roughness: 0.11,
      clearcoat: 0.9,
      envMapIntensity: 2.3,
    });
    const rarityGlowMat = new THREE.MeshBasicMaterial({
      color: palette.bright,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });

    const daisGoldRim = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.042, 18, 84), goldTrimMat);
    daisGoldRim.rotation.x = Math.PI * 0.5;
    const daisRuneRing = new THREE.Mesh(new THREE.TorusGeometry(1.98, 0.024, 14, 72), rarityGlowMat);
    daisRuneRing.rotation.x = Math.PI * 0.5;
    daisRuneRing.position.y = 0.06;
    daisGroup.add(daisGoldRim, daisRuneRing);

    // Delicate 3D Gyroscopic Filigree Rings
    const haloGroup = new THREE.Group();
    haloGroup.position.set(0, 0.48, -0.85);
    scene.add(haloGroup);

    const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(2.82, 0.032, 18, 84), goldTrimMat);
    outerHalo.rotation.set(0.32, 0.25, 0);
    const innerHalo = new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.024, 16, 72), rarityGlowMat);
    innerHalo.rotation.set(-0.38, -0.3, 0.2);
    haloGroup.add(outerHalo, innerHalo);

    // Softly Twinkling Additive Starlight Motes Orbiting in 3D Depth (NO plastic blocks!)
    const orbitGroup = new THREE.Group();
    orbitGroup.position.set(0, 0.45, 0);
    scene.add(orbitGroup);

    const orbiters = [];
    for (let i = 0; i < 22; i += 1) {
      const mMat = new THREE.SpriteMaterial({
        map: starTex,
        color: i % 2 === 0 ? 0xffffff : palette.bright,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mMat);
      const sz = 0.36 + (i % 4) * 0.14;
      sp.scale.set(sz, sz, 1);
      orbitGroup.add(sp);
      orbiters.push({
        sprite: sp,
        mat: mMat,
        baseSize: sz,
        angle: (i / 22) * Math.PI * 2,
        radius: 2.35 + (i % 3) * 0.58,
        yAmp: 0.55 + (i % 4) * 0.22,
        speed: 0.42 + (i % 3) * 0.16,
      });
    }

    // Centerpiece 3D Hero Object (Refractive Diamond Crystal OR Proof-Gold & Cut-Gem Medallion)
    const heroGroup = new THREE.Group();
    heroGroup.position.set(0, 0.62, 0.55);
    heroGroup.scale.setScalar(0.05);
    scene.add(heroGroup);

    if (itemMode === 'crystal') {
      const gem = createRefractiveGemAssembly({
        radius: 0.96,
        height: 2.4,
        segments: 8,
        shellColor: 0xfef08a,
        attenuationColor: 0xd97706,
        coreColor: 0xffffff,
        starTex,
        haloScale: 4.8,
      });
      const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.025, 16, 64), goldTrimMat);
      orbitRing.rotation.set(1.15, 0.3, 0);
      heroGroup.add(gem.group, orbitRing);
    } else if (itemMode === 'points') {
      const isGoldCoin = pointsAmount >= 150;
      const isMidCoin = pointsAmount >= 60 && pointsAmount < 150;

      const coinMetalMat = new THREE.MeshPhysicalMaterial({
        color: isGoldCoin ? 0xfcd34d : 0xfde68a,
        emissive: 0x92400e,
        emissiveIntensity: 0.15,
        metalness: 0.96,
        roughness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        envMapIntensity: 2.4,
      });
      const coinInlayMat = new THREE.MeshPhysicalMaterial({
        color: isGoldCoin ? 0xb45309 : isMidCoin ? 0x0369a1 : 0x1e40af,
        metalness: 0.35,
        roughness: 0.16,
        clearcoat: 1.0,
        iridescence: 0.4,
        envMapIntensity: 1.9,
      });
      const jewelCrystalMat = new THREE.MeshPhysicalMaterial({
        color: isGoldCoin ? 0xfef08a : 0xbae6fd,
        emissive: isGoldCoin ? 0xd97706 : 0x0284c7,
        emissiveIntensity: 0.28,
        metalness: 0.08,
        roughness: 0.04,
        transmission: 0.72,
        ior: 2.35,
        thickness: 1.2,
        clearcoat: 1.0,
        envMapIntensity: 2.5,
        flatShading: true,
      });

      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.22, 64), coinMetalMat);
      body.rotation.x = Math.PI * 0.5;

      const facePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.245, 64), coinInlayMat);
      facePlate.rotation.x = Math.PI * 0.5;

      const outerBezel = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.075, 20, 64), coinMetalMat);
      const innerBeadRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.022, 14, 56), coinMetalMat);
      innerBeadRing.position.z = 0.125;
      const innerBeadRingBack = innerBeadRing.clone();
      innerBeadRingBack.position.z = -0.125;

      // Cut Refractive Star-Crystal Inlaid on Both Sides of the Proof Gold Medallion
      const vSpire = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), jewelCrystalMat);
      vSpire.scale.set(0.32, 1.18, 0.36);
      const hSpire = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), jewelCrystalMat);
      hSpire.scale.set(1.18, 0.32, 0.36);

      const glintSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: starTex,
          color: 0xffffff,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      glintSprite.scale.set(2.4, 2.4, 1);

      heroGroup.add(body, facePlate, outerBezel, innerBeadRing, innerBeadRingBack, vSpire, hSpire, glintSprite);
    }

    const onResize = () => {
      if (!container) return;
      const r = container.getBoundingClientRect();
      const w = Math.max(320, r.width);
      const h = Math.max(260, r.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let startAt = null;
    let prevNow = null;
    let rafId = 0;

    const tick = (now) => {
      if (startAt === null) {
        startAt = now;
        prevNow = now;
      }
      const dt = Math.min(0.05, Math.max(0, (now - prevNow) / 1000));
      prevNow = now;
      const t = Math.max(0, (now - startAt) / 1000);

      const introT = clamp01(t / 0.56);
      const springScale =
        introT < 1
          ? 1 - Math.pow(1 - introT, 3) * Math.cos(introT * Math.PI * 1.35)
          : 1;
      heroGroup.scale.setScalar(Math.max(0.05, springScale));

      if (itemMode !== 'mascot') {
        heroGroup.rotation.y = (1 - introT) * Math.PI * 1.4 + t * 1.05;
        heroGroup.position.y = 0.62 + Math.sin(t * 2.2) * 0.11;
      }

      daisGroup.rotation.y = t * 0.22;
      outerHalo.rotation.z = t * 0.34;
      outerHalo.rotation.y = 0.25 + Math.sin(t * 0.8) * 0.16;
      innerHalo.rotation.z = -t * 0.48;
      innerHalo.rotation.x = -0.38 + Math.cos(t * 0.9) * 0.14;

      orbiters.forEach((o, idx) => {
        const ang = o.angle + t * o.speed;
        o.sprite.position.set(
          Math.cos(ang) * o.radius,
          Math.sin(t * 1.5 + idx) * o.yAmp,
          Math.sin(ang) * o.radius * 0.65,
        );
        const tw = 0.65 + 0.35 * Math.sin(t * 4.2 + idx * 1.3);
        o.mat.opacity = tw * 0.9;
        o.sprite.scale.setScalar(o.baseSize * (0.85 + tw * 0.3));
      });

      try {
        renderer.render(scene, camera);
      } catch {
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      scene.environment = null;
      envRT.dispose();
      starTex.dispose();
      disposeScene(scene);
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [rarityKey, itemMode, pointsAmount]);

  return (
    <div
      ref={mountRef}
      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      aria-hidden="true"
    />
  );
}
