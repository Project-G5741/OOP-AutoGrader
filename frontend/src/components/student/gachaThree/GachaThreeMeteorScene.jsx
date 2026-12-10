import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  clamp01,
  createCrystalGemGeometry,
  createRefractiveGemAssembly,
  createStarFlareTexture,
  disposeScene,
  getPalette,
} from './gachaThreeShared';

/**
 * 1. REAL-TIME 3D WEBGL METEOR FLIGHT & GENSHIN CELESTIAL SUPERNOVA CUTSCENE!
 * Zero chunky plastic blocks: uses HDR environment reflections, refractive diamond core,
 * silky additive starlight trails, anamorphic lens-flare cross, volumetric light rays,
 * and needle-sharp streaking light-spears aligned to velocity.
 */
export function GachaThreeMeteorScene({
  highestRarityKey = 'point',
  pullCount = 1,
  onComplete,
}) {
  const mountRef = useRef(null);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const palette = getPalette(highestRarityKey);
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      const fallbackTimer = window.setTimeout(() => onCompleteRef.current?.(), 600);
      return () => window.clearTimeout(fallbackTimer);
    }

    const rect = container.getBoundingClientRect();
    const initW = Math.max(320, rect.width || 800);
    const initH = Math.max(260, rect.height || 440);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // HDR Studio Environment Map so metallic gold & refractive crystal gleam like real jewelry!
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.035);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(48, initW / initH, 0.1, 180);
    camera.position.set(0, 1.1, 16);

    const starTex = createStarFlareTexture(64);

    // Subtle crisp lighting (let HDR envMap + additive energy do the heavy lifting, avoiding plastic wash)
    const ambient = new THREE.AmbientLight(0xfff5e0, 0.35);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.2);
    keyLight.position.set(7, 12, 10);
    scene.add(keyLight);

    const gateLight = new THREE.PointLight(0xfbbf24, 3.2, 32);
    gateLight.position.set(0, 0, 0);
    scene.add(gateLight);

    // 3D Starlight Field with Soft Glowing Star Sprites (NOT square pixels!)
    const starCount = 380;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      starPositions[i * 3] = (Math.random() - 0.5) * 66;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 40;
      starPositions[i * 3 + 2] = -Math.random() * 72 + 12;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      map: starTex,
      color: 0xfff9e6,
      size: 0.85,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // 3D Gyroscopic 24K Mirror-Gold Celestia Armillary Gate at Origin
    const gateGroup = new THREE.Group();
    scene.add(gateGroup);

    const goldRingMat = new THREE.MeshPhysicalMaterial({
      color: 0xfcd34d,
      emissive: 0x92400e,
      emissiveIntensity: 0.22,
      metalness: 0.94,
      roughness: 0.12,
      clearcoat: 0.8,
      envMapIntensity: 2.2,
    });
    const innerRingMat = new THREE.MeshPhysicalMaterial({
      color: 0xfef08a,
      emissive: 0xb45309,
      emissiveIntensity: 0.35,
      metalness: 0.88,
      roughness: 0.1,
      envMapIntensity: 2.4,
    });

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.055, 20, 96), goldRingMat);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.35, 0.042, 18, 84), innerRingMat);
    const ring3 = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.032, 16, 72), goldRingMat);
    ring1.rotation.set(0.55, 0.35, 0);
    ring2.rotation.set(-0.45, 0.65, 0.25);
    ring3.rotation.set(1.05, -0.25, 0.4);
    gateGroup.add(ring1, ring2, ring3);

    // Delicate Glowing Star Nodes on Outer Ring (instead of bulky octahedron studs)
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const nodeMat = new THREE.SpriteMaterial({
        map: starTex,
        color: 0xfffbeb,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const node = new THREE.Sprite(nodeMat);
      node.scale.set(0.95, 0.95, 1);
      node.position.set(Math.cos(a) * 4.2, Math.sin(a) * 4.2, 0);
      ring1.add(node);
    }

    // Incandescent Genshin Shooting Star Comet Head + Silky Additive Star-Trail Sprites
    const cometGroup = new THREE.Group();
    scene.add(cometGroup);

    const cometCoreSpriteMat = new THREE.SpriteMaterial({
      map: starTex,
      color: 0xffffff,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cometCoreSprite = new THREE.Sprite(cometCoreSpriteMat);
    cometCoreSprite.scale.set(3.8, 3.8, 1);

    const cometAuraSpriteMat = new THREE.SpriteMaterial({
      map: starTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cometAuraSprite = new THREE.Sprite(cometAuraSpriteMat);
    cometAuraSprite.scale.set(7.2, 7.2, 1);
    cometGroup.add(cometAuraSprite, cometCoreSprite);

    // Silky Glowing Comet Tail Ribbon (52 overlapping additive star-glow nodes — zero plastic beads!)
    const wakeNodes = [];
    for (let i = 0; i < 52; i += 1) {
      const ratio = 1 - i / 52;
      const wMat = new THREE.SpriteMaterial({
        map: starTex,
        color: i < 10 ? 0xffffff : 0x7dd3fc,
        transparent: true,
        opacity: ratio * 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(wMat);
      const s = 0.45 + ratio * 2.5;
      sp.scale.set(s, s, 1);
      scene.add(sp);
      wakeNodes.push({
        sprite: sp,
        mat: wMat,
        lag: (i + 1) * 0.0095,
        phase: i * 0.45,
        radius: (1 - ratio) * 0.42,
        baseOpacity: ratio * 0.78,
      });
    }

    // Companion Luminous Shooting Stars for 10x Pull
    const companions = [];
    if (pullCount > 1) {
      for (let c = 0; c < 9; c += 1) {
        const cMat = new THREE.SpriteMaterial({
          map: starTex,
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const sp = new THREE.Sprite(cMat);
        sp.scale.set(2.1, 2.1, 1);
        scene.add(sp);
        companions.push({
          sprite: sp,
          lag: 0.045 + c * 0.03,
          angle: (c / 9) * Math.PI * 2,
          orbitR: 1.35 + (c % 3) * 0.55,
        });
      }
    }

    // Central Refractive Diamond Core Assembly (Phase B)
    const coreGem = createRefractiveGemAssembly({
      radius: 1.18,
      height: 2.85,
      segments: 8,
      shellColor: palette.bright,
      attenuationColor: palette.main,
      coreColor: 0xffffff,
      starTex,
      haloScale: 6.4,
    });
    coreGem.group.visible = false;
    scene.add(coreGem.group);

    // Phase C Supernova Detonation Layers (Pure Celestial Energy + Needle Light-Spears + Stardust!)
    // 1) Anamorphic Horizontal Lens-Flare + Blinding Central Star-Cross
    const flashStarMat = new THREE.SpriteMaterial({
      map: starTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flashStarSprite = new THREE.Sprite(flashStarMat);
    scene.add(flashStarSprite);

    const anamorphicMat = new THREE.SpriteMaterial({
      map: starTex,
      color: palette.bright,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const anamorphicSprite = new THREE.Sprite(anamorphicMat);
    scene.add(anamorphicSprite);

    // 2) Twin Hairline Additive Celestial Shockwave Ripples
    const shockGeo = new THREE.RingGeometry(0.986, 1.0, 96);
    const shockMat1 = new THREE.MeshBasicMaterial({
      color: 0xfffbeb,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shockMat2 = new THREE.MeshBasicMaterial({
      color: palette.main,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shockRing1 = new THREE.Mesh(shockGeo, shockMat1);
    const shockRing2 = new THREE.Mesh(shockGeo, shockMat2);
    shockRing1.rotation.x = 0.55;
    shockRing2.rotation.set(-0.4, 0.35, 0);
    scene.add(shockRing1, shockRing2);

    // 3) 38 Ultra-Fine Optical Diffraction Light Filaments (aligned radially along velocity)
    const spearGeo = createCrystalGemGeometry(0.022, 1.95, 4);
    spearGeo.rotateX(Math.PI * 0.5);
    const lightSpears = [];
    for (let s = 0; s < 38; s += 1) {
      const sMat = new THREE.MeshBasicMaterial({
        color: s % 3 === 0 ? 0xfffbeb : s % 2 === 0 ? palette.bright : palette.main,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(spearGeo, sMat);
      mesh.visible = false;

      const theta = (s / 38) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
      const zBias = (Math.random() - 0.35) * 0.85;
      const dir = new THREE.Vector3(
        Math.cos(theta) * Math.sqrt(Math.max(0.05, 1 - zBias * zBias)),
        Math.sin(theta) * Math.sqrt(Math.max(0.05, 1 - zBias * zBias)),
        zBias,
      ).normalize();
      const speed = 13 + Math.random() * 17;
      const lenScale = 0.55 + Math.random() * 0.85;
      mesh.scale.set(1, 1, lenScale);

      scene.add(mesh);
      lightSpears.push({
        mesh,
        mat: sMat,
        vel: dir.multiplyScalar(speed),
        lenScale,
      });
    }

    // 4) 150 Exploding Glowing Stardust Embers (Additive Star-Flare Sprites with drag physics!)
    const emberCount = 150;
    const emberPositions = new Float32Array(emberCount * 3);
    const emberVelocities = [];
    for (let e = 0; e < emberCount; e += 1) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 4 + Math.random() * 16;
      emberVelocities.push({
        vx: Math.sin(phi) * Math.cos(theta) * speed,
        vy: Math.sin(phi) * Math.sin(theta) * speed,
        vz: Math.cos(phi) * speed + 3.0,
      });
    }
    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
    const emberMat = new THREE.PointsMaterial({
      map: starTex,
      color: palette.bright,
      size: 1.35,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const emberPoints = new THREE.Points(emberGeo, emberMat);
    emberPoints.visible = false;
    scene.add(emberPoints);

    // 3D Curved Comet Spline
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(19, 10.5, -34),
      new THREE.Vector3(9.5, 4.8, -16),
      new THREE.Vector3(3.2, 1.4, -5.5),
      new THREE.Vector3(0, 0, 0),
    ]);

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

    const totalMs = 2350;
    let startAt = null;
    let prevNow = null;
    let ignited = false;
    let shattered = false;
    let rafId = 0;

    const tick = (now) => {
      if (startAt === null) {
        startAt = now;
        prevNow = now;
      }
      const dt = clamp01((now - prevNow) / 1000) > 0.05 ? 0.05 : Math.max(0, (now - prevNow) / 1000);
      prevNow = now;
      const elapsed = Math.max(0, now - startAt);
      const p = clamp01(elapsed / totalMs);

      try {
        starField.position.z = p * 20;
        starField.rotation.z = p * 0.16;

        // Mid-flight Rarity Color Ignition
        if (p >= 0.33 && !ignited) {
          ignited = true;
          cometAuraSpriteMat.color.setHex(palette.main);
          cometAuraSprite.scale.set(9.2, 9.2, 1);
          gateLight.color.setHex(palette.main);
          innerRingMat.emissive.setHex(palette.emissive);
          wakeNodes.forEach((wn, idx) => {
            wn.mat.color.setHex(idx < 12 ? 0xffffff : palette.bright);
          });
        }

        const ringSpeed = p < 0.52 ? 1.1 + p * 3.2 : 4.8;
        ring1.rotation.x += dt * ringSpeed * 0.9;
        ring1.rotation.y += dt * ringSpeed * 1.1;
        ring2.rotation.y -= dt * ringSpeed * 1.35;
        ring2.rotation.z += dt * ringSpeed * 0.85;
        ring3.rotation.x -= dt * ringSpeed * 1.2;
        ring3.rotation.z -= dt * ringSpeed * 1.05;

        if (p < 0.52) {
          // PHASE A: Luminous Celestial Shooting Star hurtling into the 3D Golden Gate
          const flightT = clamp01(p / 0.52);
          const eased = clamp01(1 - Math.pow(1 - flightT, 2.15));
          const pos = curve.getPointAt(eased);

          cometGroup.position.copy(pos);
          const pulse = 1 + Math.sin(elapsed * 0.03) * 0.12;
          cometCoreSprite.scale.setScalar(3.8 * pulse);

          wakeNodes.forEach((wn) => {
            const wt = clamp01(eased - wn.lag);
            const wPos = curve.getPointAt(wt);
            const swirl = elapsed * 0.012 + wn.phase;
            wn.sprite.visible = eased - wn.lag > 0.008;
            wn.sprite.position.set(
              wPos.x + Math.cos(swirl) * wn.radius,
              wPos.y + Math.sin(swirl) * wn.radius,
              wPos.z,
            );
          });

          companions.forEach((comp) => {
            const ct = clamp01((flightT - comp.lag) / (1 - comp.lag));
            comp.sprite.visible = ct > 0 && ct < 0.99;
            if (comp.sprite.visible) {
              const ce = clamp01(1 - Math.pow(1 - ct, 2));
              const cPos = curve.getPointAt(ce);
              const ang = comp.angle + ce * 5.2;
              const spread = (1 - ce * 0.75) * comp.orbitR;
              comp.sprite.position.set(
                cPos.x + Math.cos(ang) * spread,
                cPos.y + Math.sin(ang) * spread,
                cPos.z,
              );
            }
          });

          camera.position.set(
            Math.sin(p * 3.0) * 1.3,
            1.2 - flightT * 0.9,
            16.2 - flightT * 5.0,
          );
          camera.lookAt(pos.x * 0.35, pos.y * 0.35, pos.z * 0.25);
        } else if (p < 0.75) {
          // PHASE B: Refractive Diamond Core Crystallizes & Resonates Inside the Gate
          cometGroup.visible = false;
          wakeNodes.forEach((wn) => {
            wn.sprite.visible = false;
          });
          companions.forEach((c) => {
            c.sprite.visible = false;
          });

          const coreT = clamp01((p - 0.52) / 0.23);
          coreGem.group.visible = true;
          const crystalScale = 0.38 + Math.sin(coreT * Math.PI * 0.5) * 0.88;
          coreGem.group.scale.setScalar(crystalScale);
          coreGem.group.rotation.y += dt * 7.2;
          coreGem.group.rotation.z = Math.sin(coreT * 6) * 0.14;
          coreGem.coreMat.opacity = 0.75 + coreT * 0.25;

          shockMat1.opacity = (1 - coreT) * 0.88;
          shockRing1.scale.setScalar(1.1 + coreT * 8.2);

          camera.position.set(
            Math.sin(coreT * 2.0) * 0.65,
            0.3 * (1 - coreT),
            11.2 - coreT * 3.5,
          );
          camera.lookAt(0, 0, 0);
        } else {
          // PHASE C: Genshin Anamorphic Supernova + Streaking Light-Spears + Stardust Fireworks!
          if (!shattered) {
            shattered = true;
            coreGem.group.visible = false;
            emberPoints.visible = true;
            const posAttr = emberGeo.getAttribute('position');
            for (let i = 0; i < emberCount * 3; i += 1) {
              posAttr.array[i] = 0;
            }
            posAttr.needsUpdate = true;

            lightSpears.forEach((ls) => {
              ls.mesh.visible = true;
              ls.mesh.position.set(0, 0, 0);
              ls.mesh.lookAt(ls.vel);
            });
          }

          const burstT = clamp01((p - 0.75) / 0.25);
          const fadeOut = clamp01(1 - Math.pow(burstT, 1.45));

          gateGroup.scale.setScalar(1 + burstT * 1.9);

          // Sleek Anamorphic Star-Cross Lens Flare (crisp optical bloom without whiteout)
          const flareEnv = burstT < 0.24 ? burstT / 0.24 : clamp01(1 - (burstT - 0.24) / 0.76);
          flashStarMat.opacity = flareEnv * 0.56;
          flashStarSprite.scale.setScalar(4.5 + burstT * 11.5);

          anamorphicMat.opacity = flareEnv * 0.72;
          anamorphicSprite.scale.set(14 + burstT * 26, 0.95 + flareEnv * 1.15, 1);

          // Twin Hairline Celestial Halo Ripples
          shockMat1.opacity = fadeOut * 0.72;
          shockRing1.scale.setScalar(2.0 + burstT * 13);
          shockMat2.opacity = fadeOut * 0.65;
          shockRing2.scale.setScalar(1.4 + burstT * 9.8);

          // Supersonic Optical Light Filaments
          lightSpears.forEach((ls) => {
            ls.mesh.position.addScaledVector(ls.vel, dt);
            ls.mat.opacity = fadeOut * 0.75;
            ls.mesh.scale.set(fadeOut, fadeOut, ls.lenScale * (1 + burstT * 1.4));
          });

          // Glowing Stardust Embers with Aerodynamic Drag
          const posAttr = emberGeo.getAttribute('position');
          const arr = posAttr.array;
          const drag = Math.pow(0.94, dt * 60);
          for (let e = 0; e < emberCount; e += 1) {
            const v = emberVelocities[e];
            v.vx *= drag;
            v.vy *= drag;
            v.vz *= drag;
            arr[e * 3] += v.vx * dt;
            arr[e * 3 + 1] += v.vy * dt;
            arr[e * 3 + 2] += v.vz * dt;
          }
          posAttr.needsUpdate = true;
          emberMat.opacity = fadeOut * 0.95;

          camera.position.z = 7.7 - burstT * 2.8;
          camera.lookAt(0, 0, 0);
        }

        renderer.render(scene, camera);
      } catch {
        onCompleteRef.current?.();
        return;
      }

      if (p < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        onCompleteRef.current?.();
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      scene.environment = null;
      envRT.dispose();
      starTex.dispose();
      spearGeo.dispose();
      disposeScene(scene);
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [highestRarityKey, pullCount]);

  return (
    <div
      ref={mountRef}
      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      aria-hidden="true"
    />
  );
}
