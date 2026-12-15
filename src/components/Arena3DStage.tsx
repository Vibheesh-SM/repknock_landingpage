import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Flame, ShieldCheck, Trophy } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface Arena3DStageProps {
  onJoinWaitlist: () => void;
}

const STAGES = [
  {
    index: '01',
    tag: 'The Arena',
    headline: 'Every battle starts on the floor.',
    sub: 'Drop into a 120-second 1v1 push-up arena calibrated directly to your floor plane.',
  },
  {
    index: '02',
    tag: 'On-Device AI Judge',
    headline: 'Tracked rep by rep. Built for speed.',
    sub: 'Real-time 60 FPS pose estimation verifies full 90° elbow depth before a rep counts.',
  },
  {
    index: '03',
    tag: 'Live 1v1 Matchups',
    headline: '1v1 live matchups. Zero excuses.',
    sub: 'Side-by-side live telemetry, win streaks, and gym-level rankings updated every rep.',
  },
  {
    index: '04',
    tag: 'Beta Access',
    headline: 'Lock in your spot before launch.',
    sub: 'Reserve your callsign for early beta access and the inaugural Sunday Arena.',
  },
];

export function Arena3DStage({ onJoinWaitlist }: Arena3DStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(0);
  const shouldReduceMotion = useReducedMotion();
  const [activeStage, setActiveStage] = useState(shouldReduceMotion ? 3 : 0);
  const [repCount, setRepCount] = useState(24);
  const [elbowDeg, setElbowDeg] = useState(90);

  // Three.js 3D WebGL Scene
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050507, 0.055);

    const camera = new THREE.PerspectiveCamera(
      50,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 3.6, 10.5);

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambient);

    const orangeLight = new THREE.PointLight(0xff5500, 18, 25);
    orangeLight.position.set(0, 3.2, 2);
    scene.add(orangeLight);

    const rimLight = new THREE.DirectionalLight(0xff9900, 1.8);
    rimLight.position.set(4, 6, 4);
    scene.add(rimLight);

    // 1. 3D Arena Floor Grid + Glowing Ring
    const floorGroup = new THREE.Group();
    const grid = new THREE.GridHelper(32, 32, 0xff5500, 0x1e2028);
    grid.position.y = -1.6;
    floorGroup.add(grid);

    const arenaRingGeo = new THREE.RingGeometry(2.3, 2.45, 64);
    const arenaRingMat = new THREE.MeshBasicMaterial({
      color: 0xff5500,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const arenaRing = new THREE.Mesh(arenaRingGeo, arenaRingMat);
    arenaRing.rotation.x = -Math.PI / 2;
    arenaRing.position.y = -1.58;
    floorGroup.add(arenaRing);
    scene.add(floorGroup);

    // 2. Central Kinetic Wireframe Core + Orbit Rings (Pose AI Engine)
    const coreGroup = new THREE.Group();
    coreGroup.position.set(0, 0.35, 0);

    const icosaGeo = new THREE.IcosahedronGeometry(1.15, 1);
    const icosaWire = new THREE.Mesh(
      icosaGeo,
      new THREE.MeshStandardMaterial({
        color: 0xff5500,
        emissive: 0xff5500,
        emissiveIntensity: 0.65,
        wireframe: true,
      })
    );
    coreGroup.add(icosaWire);

    const innerCoreGeo = new THREE.OctahedronGeometry(0.62, 0);
    const innerCore = new THREE.Mesh(
      innerCoreGeo,
      new THREE.MeshStandardMaterial({
        color: 0xf4f4f5,
        emissive: 0xff9900,
        emissiveIntensity: 0.35,
        metalness: 0.8,
        roughness: 0.2,
      })
    );
    coreGroup.add(innerCore);

    const orbitGeo = new THREE.TorusGeometry(1.85, 0.025, 16, 100);
    const orbitMat = new THREE.MeshBasicMaterial({
      color: 0xff9900,
      transparent: true,
      opacity: 0.7,
    });
    const orbitRing1 = new THREE.Mesh(orbitGeo, orbitMat);
    orbitRing1.rotation.x = Math.PI / 3;
    coreGroup.add(orbitRing1);

    const orbitRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.018, 16, 100),
      new THREE.MeshBasicMaterial({ color: 0xf4f4f5, transparent: true, opacity: 0.35 })
    );
    orbitRing2.rotation.y = Math.PI / 4;
    coreGroup.add(orbitRing2);

    scene.add(coreGroup);

    // 3. Left & Right 1v1 Challenger Energy Monoliths
    const pillarGeo = new THREE.BoxGeometry(0.9, 2.6, 0.9);
    const leftPillarMat = new THREE.MeshStandardMaterial({
      color: 0xff5500,
      emissive: 0xff5500,
      emissiveIntensity: 0.4,
      wireframe: true,
    });
    const leftPillar = new THREE.Mesh(pillarGeo, leftPillarMat);
    leftPillar.position.set(-4.2, -3.5, -0.8);
    scene.add(leftPillar);

    const rightPillarMat = new THREE.MeshStandardMaterial({
      color: 0xff9900,
      emissive: 0xff9900,
      emissiveIntensity: 0.35,
      wireframe: true,
    });
    const rightPillar = new THREE.Mesh(pillarGeo, rightPillarMat);
    rightPillar.position.set(4.2, -3.5, -0.8);
    scene.add(rightPillar);

    // 4. Floating Particle Field
    const particleCount = 160;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 22;
      positions[i * 3 + 1] = (Math.random() - 0.3) * 10;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xff7722,
      size: 0.06,
      transparent: true,
      opacity: 0.65,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();

    const renderTick = () => {
      const t = shouldReduceMotion ? 0 : clock.getElapsedTime();
      const p = shouldReduceMotion ? 0.65 : progressRef.current;

      // Smooth 3D camera sweep driven by scroll progress (0.0 -> 1.0)
      camera.position.x = Math.sin(p * Math.PI * 1.1) * 1.4;
      camera.position.y = 3.8 - p * 2.1;
      camera.position.z = 11.0 - p * 3.6;
      camera.lookAt(0, 0.25, 0);

      // Core rotation & scroll-driven scale
      const coreScale = 0.72 + Math.min(1, p * 2.2) * 0.38;
      coreGroup.scale.setScalar(coreScale);
      icosaWire.rotation.y = t * 0.25 + p * Math.PI * 2.2;
      icosaWire.rotation.x = p * Math.PI * 0.8;
      innerCore.rotation.y = -t * 0.4 - p * Math.PI * 1.5;
      orbitRing1.rotation.z = t * 0.3 + p * Math.PI * 2;
      orbitRing2.rotation.x = -t * 0.2 + p * Math.PI * 1.5;

      // Challenger monoliths rise during phase 3 (0.45 -> 0.85)
      const pillarLift = Math.min(1, Math.max(0, (p - 0.4) / 0.35));
      leftPillar.position.y = -3.5 + pillarLift * 3.3;
      rightPillar.position.y = -3.5 + pillarLift * 3.3;
      leftPillar.rotation.y = p * Math.PI + t * 0.15;
      rightPillar.rotation.y = -p * Math.PI - t * 0.15;

      particles.rotation.y = t * 0.03 + p * 0.4;

      renderer.render(scene, camera);
    };

    gsap.ticker.add(renderTick);

    return () => {
      gsap.ticker.remove(renderTick);
      window.removeEventListener('resize', handleResize);
      icosaGeo.dispose();
      innerCoreGeo.dispose();
      orbitGeo.dispose();
      arenaRingGeo.dispose();
      pillarGeo.dispose();
      particleGeo.dispose();
      arenaRingMat.dispose();
      orbitMat.dispose();
      leftPillarMat.dispose();
      rightPillarMat.dispose();
      particleMat.dispose();
      renderer.dispose();
    };
  }, [shouldReduceMotion]);

  // GSAP ScrollTrigger Choreography
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        '(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
        () => {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: containerRef.current,
              start: 'top top',
              end: '+=320%',
              pin: true,
              scrub: 1,
              onUpdate: (self) => {
                const p = self.progress;
                progressRef.current = p;

                if (p < 0.25) setActiveStage(0);
                else if (p < 0.55) setActiveStage(1);
                else if (p < 0.85) setActiveStage(2);
                else setActiveStage(3);

                const telemetryP = Math.min(1, Math.max(0, (p - 0.2) / 0.5));
                setRepCount(Math.round(14 + telemetryP * 38));
                setElbowDeg(Math.round(165 - Math.abs(Math.sin(telemetryP * Math.PI * 3)) * 75));
              },
            },
          });

          // Smooth HUD panel reveals across scroll timeline
          tl.fromTo(
            '.hud-pose-card',
            { autoAlpha: 0, y: 24 },
            { autoAlpha: 1, y: 0, duration: 0.3 },
            0.22
          )
            .fromTo(
              '.hud-challenger-left',
              { autoAlpha: 0, x: -32 },
              { autoAlpha: 1, x: 0, duration: 0.28 },
              0.52
            )
            .fromTo(
              '.hud-challenger-right',
              { autoAlpha: 0, x: 32 },
              { autoAlpha: 1, x: 0, duration: 0.28 },
              0.52
            )
            .fromTo(
              '.hud-cta-bar',
              { autoAlpha: 0, y: 20 },
              { autoAlpha: 1, y: 0, duration: 0.2 },
              0.82
            );
        }
      );

      return () => mm.revert();
    },
    { scope: containerRef }
  );

  const stage = STAGES[activeStage];

  return (
    <section
      id="arena-3d-stage"
      ref={containerRef}
      className="relative w-full h-screen min-h-[640px] bg-[#050507] overflow-hidden border-b border-white/10"
    >
      {/* 3D WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      {/* Ambient radial vignette for clean text legibility */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_25%,#050507_92%)]" />

      {/* Clean Foreground HUD Layer */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 h-full flex flex-col justify-between py-8 sm:py-12">
        {/* Top Stage Headline & Progress Dots */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-mono-code text-[#FF9900] mb-4 backdrop-blur-md">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF5500]" />
              <span>
                {stage.index} / {stage.tag}
              </span>
            </div>
            <h1 className="font-display text-4xl sm:text-6xl font-extrabold text-white tracking-tight leading-[1.03]">
              {stage.headline}
            </h1>
            <p className="mt-3 text-zinc-400 text-base sm:text-lg max-w-xl leading-relaxed">
              {stage.sub}
            </p>
          </div>

          {/* Stage Indicator Pills */}
          <div className="flex items-center gap-2">
            {STAGES.map((s, idx) => (
              <div
                key={s.index}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === activeStage ? 'w-10 bg-[#FF5500]' : 'w-3 bg-white/15'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Middle Floating 3D Telemetry Cards */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center my-auto py-4">
          {/* Left Challenger */}
          <div
            className="md:col-span-4 hud-challenger-left rounded-2xl bg-[#0B0C10]/80 backdrop-blur-xl border border-white/10 p-5"
            style={{ willChange: 'transform, opacity' }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono-code text-xs text-zinc-400">@ARJUN_99</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono-code text-[#FF9900] bg-[#FF5500]/15 px-2.5 py-0.5 rounded-full border border-[#FF5500]/30">
                <Flame className="w-3 h-3 text-[#FF5500]" /> 14 win streak
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="font-mono-code text-3xl font-bold text-white">{repCount}</span>
              <span className="text-xs text-zinc-500 font-mono-code">REPS / 120s</span>
            </div>
            <div className="mt-3 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-[#FF5500] to-[#FF9900]" />
            </div>
          </div>

          {/* Center AI Pose Telemetry */}
          <div
            className="md:col-span-4 hud-pose-card rounded-2xl bg-[#0B0C10]/75 backdrop-blur-xl border border-[#FF5500]/35 p-5 text-center shadow-[0_0_40px_-12px_rgba(255,85,0,0.35)]"
            style={{ willChange: 'transform, opacity' }}
          >
            <div className="inline-flex items-center gap-2 text-xs font-mono-code text-[#FF9900] mb-2">
              <ShieldCheck className="w-4 h-4 text-[#FF5500]" />
              <span>On-device pose lock</span>
            </div>
            <div className="font-mono-code text-4xl font-extrabold text-white tracking-tight">
              {elbowDeg}°
            </div>
            <p className="text-xs text-zinc-400 mt-1">
              Elbow extension threshold • Zero cloud video
            </p>
          </div>

          {/* Right Challenger */}
          <div
            className="md:col-span-4 hud-challenger-right rounded-2xl bg-[#0B0C10]/80 backdrop-blur-xl border border-white/10 p-5"
            style={{ willChange: 'transform, opacity' }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono-code text-xs text-zinc-400">@KABIR_FIT</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono-code text-zinc-300 bg-white/5 px-2.5 py-0.5 rounded-full border border-white/10">
                <Trophy className="w-3 h-3 text-[#FF9900]" /> Rank #04
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="font-mono-code text-3xl font-bold text-white">
                {Math.max(10, repCount - 4)}
              </span>
              <span className="text-xs text-zinc-500 font-mono-code">REPS / 120s</span>
            </div>
            <div className="mt-3 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div className="h-full w-3/4 rounded-full bg-white/40" />
            </div>
          </div>
        </div>

        {/* Bottom CTA & Scroll Prompt */}
        <div className="hud-cta-bar flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-white/10">
          <p className="text-xs font-mono-code text-zinc-400">
            Scroll to rotate &amp; assemble the 3D arena
          </p>

          <motion.button
            type="button"
            onClick={onJoinWaitlist}
            whileHover={shouldReduceMotion ? undefined : { scale: 1.02, y: -1 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#FF5500] hover:bg-[#E04B00] text-white text-sm font-semibold shadow-[0_8px_24px_-6px_rgba(255,85,0,0.55)] cursor-pointer"
            style={{ willChange: 'transform' }}
          >
            <span>Join waitlist</span>
            <ArrowRight className="w-4 h-4" />
          </motion.button>
        </div>
      </div>
    </section>
  );
}
