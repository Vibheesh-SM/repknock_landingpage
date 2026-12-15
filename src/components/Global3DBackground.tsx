import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from 'framer-motion';
import { GOLDEN_PALETTE } from '../lib/goldenPalette';

gsap.registerPlugin(ScrollTrigger);

/**
 * Helper to create a faceted dark obsidian mesh overlaid with a clean
 * triangulated wireframe (matching the low-poly glowing orange/white dumbbell).
 */
function createTriangulatedPart(
  geometry: THREE.BufferGeometry,
  coreMaterial: THREE.Material,
  wireColor: number,
  track: <T extends { dispose: () => void }>(item: T) => T,
  wireOpacity = 0.95
): THREE.Group {
  const group = new THREE.Group();

  const solid = new THREE.Mesh(geometry, coreMaterial);
  group.add(solid);

  const wireMat = track(
    new THREE.MeshBasicMaterial({
      color: wireColor,
      wireframe: true,
      transparent: wireOpacity < 1,
      opacity: wireOpacity,
    })
  );
  const wire = new THREE.Mesh(geometry, wireMat);
  wire.scale.setScalar(1.008);
  group.add(wire);

  return group;
}

/**
 * Clean 3D WebGL scene featuring the single iconic low-poly triangulated
 * wireframe dumbbell styled with the Golden Ratio palette (#050509, #FF5500, #FFAA00, #F5F6FA).
 */
export function Global3DBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(GOLDEN_PALETTE.voidHex);
    scene.fog = new THREE.FogExp2(GOLDEN_PALETTE.voidHex, 0.045);

    const camera = new THREE.PerspectiveCamera(
      44,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 0.4, 9.2);

    // Subtle UnrealBloom post-processing for luminous wireframe glow (phi-scaled params)
    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.618, // phi^-1 bloom strength
      0.55,  // soft glow radius
      0.236  // phi^-3 threshold so obsidian stays deep while wireframes glow
    );
    composer.addPass(bloomPass);

    const outputPass = new OutputPass();
    composer.addPass(outputPass);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const obsidianCoreMat = track(
      new THREE.MeshBasicMaterial({
        color: GOLDEN_PALETTE.voidHex,
      })
    );

    // =========================================================================
    // SINGLE ICONIC TRIANGULATED WIREFRAME DUMBBELL (Primary #FF5500 + #F5F6FA + #FFAA00)
    // =========================================================================
    const dumbbell = new THREE.Group();
    dumbbell.position.set(2.3, 0.1, 0);
    dumbbell.rotation.set(0.25, -0.45, Math.PI / 5);

    const barGeoLeft = track(new THREE.CylinderGeometry(0.18, 0.18, 1.75, 6, 2));
    barGeoLeft.rotateZ(Math.PI / 2);
    const barLeft = createTriangulatedPart(barGeoLeft, obsidianCoreMat, GOLDEN_PALETTE.inkHex, track, 0.92);
    barLeft.position.x = -0.875;
    dumbbell.add(barLeft);

    const barGeoRight = track(new THREE.CylinderGeometry(0.18, 0.18, 1.75, 6, 2));
    barGeoRight.rotateZ(Math.PI / 2);
    const barRight = createTriangulatedPart(barGeoRight, obsidianCoreMat, GOLDEN_PALETTE.orangeHex, track, 0.95);
    barRight.position.x = 0.875;
    dumbbell.add(barRight);

    const innerPlateGeo = track(new THREE.CylinderGeometry(1.18, 1.38, 0.42, 6, 1));
    innerPlateGeo.rotateZ(Math.PI / 2);

    const outerPlateGeo = track(new THREE.CylinderGeometry(1.38, 1.05, 0.42, 6, 1));
    outerPlateGeo.rotateZ(Math.PI / 2);

    const collarGeo = track(new THREE.CylinderGeometry(0.45, 0.55, 0.34, 6, 1));
    collarGeo.rotateZ(Math.PI / 2);

    const leftInner = createTriangulatedPart(innerPlateGeo, obsidianCoreMat, GOLDEN_PALETTE.orangeHex, track, 0.95);
    leftInner.position.x = -1.25;
    dumbbell.add(leftInner);

    const leftOuter = createTriangulatedPart(outerPlateGeo, obsidianCoreMat, GOLDEN_PALETTE.inkHex, track, 0.95);
    leftOuter.position.x = -1.67;
    dumbbell.add(leftOuter);

    const leftCollar = createTriangulatedPart(collarGeo, obsidianCoreMat, GOLDEN_PALETTE.amberHex, track, 0.9);
    leftCollar.position.x = -2.02;
    dumbbell.add(leftCollar);

    const rightInner = createTriangulatedPart(innerPlateGeo, obsidianCoreMat, GOLDEN_PALETTE.orangeHex, track, 0.95);
    rightInner.position.x = 1.25;
    rightInner.rotation.z = Math.PI;
    dumbbell.add(rightInner);

    const rightOuter = createTriangulatedPart(outerPlateGeo, obsidianCoreMat, GOLDEN_PALETTE.orangeHex, track, 0.95);
    rightOuter.position.x = 1.67;
    rightOuter.rotation.z = Math.PI;
    dumbbell.add(rightOuter);

    const rightCollar = createTriangulatedPart(collarGeo, obsidianCoreMat, GOLDEN_PALETTE.inkHex, track, 0.95);
    rightCollar.position.x = 2.02;
    rightCollar.rotation.z = Math.PI;
    dumbbell.add(rightCollar);

    scene.add(dumbbell);

    // Subtle dark floor grid far below (Ember + Golden-Angle Slate)
    const grid = new THREE.GridHelper(32, 24, GOLDEN_PALETTE.emberHex, GOLDEN_PALETTE.gridSlateHex);
    grid.position.y = -3.1;
    scene.add(grid);

    const particleCount = 60;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 2] = -2 - Math.random() * 8;
    }
    const particleGeo = track(new THREE.BufferGeometry());
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = track(
      new THREE.PointsMaterial({
        color: GOLDEN_PALETTE.orangeHex,
        size: 0.045,
        transparent: true,
        opacity: GOLDEN_PALETTE.alpha.phi2,
      })
    );
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const state = {
      scrollProgress: 0,
      targetMouseX: 0,
      targetMouseY: 0,
      mouseX: 0,
      mouseY: 0,
    };

    const scrollTrigger = ScrollTrigger.create({
      trigger: document.documentElement,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1,
      refreshPriority: -1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        state.scrollProgress = self.progress;
      },
    });

    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    const handlePointerMove = (e: PointerEvent) => {
      if (!isFinePointer || shouldReduceMotion) return;
      state.targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      state.targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      composer.setSize(window.innerWidth, window.innerHeight);
      bloomPass.setSize(window.innerWidth, window.innerHeight);
      ScrollTrigger.refresh();
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();

    const tick = () => {
      const t = shouldReduceMotion ? 0 : clock.getElapsedTime();
      // Fallback-safe normalized scroll across full document height (including pinSpacing)
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const liveScroll = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      const p = shouldReduceMotion ? 0 : (state.scrollProgress || liveScroll);

      state.mouseX += (state.targetMouseX - state.mouseX) * 0.05;
      state.mouseY += (state.targetMouseY - state.mouseY) * 0.05;

      // Synchronized with the 4 page beats across the full pinned + unpinned scroll:
      // 0.00 -> 0.16: Panel 1 (Left)  -> Dumbbell on Right (+2.35)
      // 0.16 -> 0.42: Panel 2 (Right) -> Dumbbell glides to Left (-2.35)
      // 0.42 -> 0.66: Panel 3 (Left)  -> Dumbbell glides to Right (+2.25)
      // 0.66 -> 1.00: Waitlist & FAQ  -> Dumbbell settles Center-Back (0, z=-2.2)
      let targetX = 2.35;
      let targetZ = 0;
      if (p < 0.16) {
        const k = p / 0.16;
        targetX = 2.35 - k * 0.2;
      } else if (p < 0.42) {
        const k = (p - 0.16) / 0.26;
        const ease = 0.5 - Math.cos(k * Math.PI) / 2;
        targetX = 2.15 - ease * 4.5;
      } else if (p < 0.66) {
        const k = (p - 0.42) / 0.24;
        const ease = 0.5 - Math.cos(k * Math.PI) / 2;
        targetX = -2.35 + ease * 4.6;
      } else {
        const k = (p - 0.66) / 0.34;
        const ease = 0.5 - Math.cos(k * Math.PI) / 2;
        targetX = 2.25 * (1 - ease);
        targetZ = -2.2 * ease;
      }

      dumbbell.position.x = targetX;
      dumbbell.position.z = targetZ;
      dumbbell.position.y = 0.1 + Math.sin(t * 1.1) * 0.14;

      dumbbell.rotation.y = -0.45 + t * 0.22 + p * Math.PI * 3.0;
      dumbbell.rotation.x = 0.25 + Math.sin(p * Math.PI * 2) * 0.4;
      dumbbell.rotation.z = Math.PI / 5 + Math.cos(p * Math.PI * 1.5) * 0.3;

      camera.position.x = state.mouseX * 0.35;
      camera.position.y = 0.4 - state.mouseY * 0.25;
      camera.lookAt(0, 0, 0);

      particles.rotation.y = t * 0.015 + p * 0.3;

      composer.render();
    };

    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      scrollTrigger.kill();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      for (const item of disposables) {
        item.dispose();
      }
      bloomPass.dispose();
      composer.dispose();
      renderer.dispose();
    };
  }, [shouldReduceMotion]);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#050509]">
      <canvas ref={canvasRef} className="w-full h-full block" aria-hidden="true" />

      {/* Outer-corner diagonal lightning shards (61.8% #FF5500 / 23.6% #F5F6FA / 14.6% #FFAA00) */}
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full opacity-75"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <polygon points="1440,0 1230,125 1440,55" fill={GOLDEN_PALETTE.orange} />
        <polygon points="1440,110 1280,175 1440,145" fill={GOLDEN_PALETTE.ink} />
        <polyline
          points="1160,210 1245,140 1210,135 1350,35"
          fill="none"
          stroke={GOLDEN_PALETTE.orange}
          strokeWidth="2"
        />
        <polygon points="1180,80 1205,65 1195,95" fill={GOLDEN_PALETTE.amber} />

        <polygon points="0,900 185,785 0,845" fill={GOLDEN_PALETTE.orange} />
        <polygon points="0,810 130,750 0,780" fill={GOLDEN_PALETTE.ink} />
        <polyline
          points="240,700 155,765 190,775 55,865"
          fill="none"
          stroke={GOLDEN_PALETTE.orange}
          strokeWidth="2"
        />
      </svg>

      {/* Directional readability scrim (phi-scaled opacity stops) */}
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,5,9,0.854)_0%,rgba(5,5,9,0.236)_46%,rgba(5,5,9,0.236)_66%,rgba(5,5,9,0.854)_100%)]" />
    </div>
  );
}
