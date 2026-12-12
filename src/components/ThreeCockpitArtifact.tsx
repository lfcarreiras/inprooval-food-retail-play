"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export type ArtifactVariant =
  | "control"
  | "cliente"
  | "loja"
  | "cafetaria"
  | "pizzaria"
  | "armazem"
  | "entreposto"
  | "administrativo"
  | "fabrica"
  | "observador";

export type ArtifactAlert = "ok" | "warning" | "critical";

interface ThreeCockpitArtifactProps {
  variant: ArtifactVariant;
  alertLevel?: ArtifactAlert;
  activity?: number; // 0..1 normalized intensity
  className?: string;
  label?: string;
  watermark?: boolean;
}

const PALETTE = {
  navy: 0x0f172a,
  cyan: 0x0ea5e9,
  emerald: 0x10b981,
  amber: 0xf59e0b,
  red: 0xef4444,
};

export function ThreeCockpitArtifact({
  variant,
  alertLevel = "ok",
  activity = 0.25,
  className = "w-32 h-16 sm:w-40 sm:h-20",
  label,
  watermark = false,
}: ThreeCockpitArtifactProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const liveRef = useRef({ alertLevel, activity });

  useEffect(() => {
    liveRef.current = { alertLevel, activity };
  }, [alertLevel, activity]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
    } catch {
      return;
    }

    const width = container.clientWidth || 160;
    const height = container.clientHeight || 80;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0, watermark ? 3.9 : 5.2);

    const root = new THREE.Group();
    scene.add(root);

    const accentMaterial = new THREE.PointsMaterial({
      size: 0.085,
      color: PALETTE.cyan,
      transparent: true,
      opacity: 0.9,
    });
    const wireMaterial = new THREE.MeshBasicMaterial({
      color: PALETTE.navy,
      wireframe: true,
      transparent: true,
      opacity: 0.26,
    });
    const coreMaterial = new THREE.PointsMaterial({
      size: 0.075,
      color: PALETTE.emerald,
      transparent: true,
      opacity: 0.85,
    });

    const buildTorusPoints = (radius: number, tube: number, radialSegs: number, tubularSegs: number) => {
      const geo = new THREE.TorusGeometry(radius, tube, radialSegs, tubularSegs);
      return new THREE.Points(geo, accentMaterial);
    };

    let secondary: THREE.Object3D | null = null;

    switch (variant) {
      case "control": {
        // Inspired directly by inprooval.pt hero: dual interlocking particle rings + emerald core
        const ring1 = new THREE.Points(new THREE.TorusGeometry(1.15, 0.18, 8, 36), new THREE.PointsMaterial({ size: 0.065, color: PALETTE.navy, transparent: true, opacity: 0.78 }));
        ring1.position.x = -0.55;
        const ring2 = buildTorusPoints(1.15, 0.18, 8, 36);
        ring2.position.x = 0.55;
        ring2.rotation.x = 0.35;
        const core = new THREE.Points(new THREE.SphereGeometry(0.32, 10, 10), coreMaterial);
        core.position.x = 0.55;
        root.add(ring1, ring2, core);
        secondary = ring2;
        break;
      }
      case "cliente": {
        const basket = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 1), wireMaterial);
        const orbit = buildTorusPoints(1.45, 0.05, 6, 32);
        orbit.rotation.x = Math.PI / 2.6;
        root.add(basket, orbit);
        secondary = orbit;
        break;
      }
      case "loja": {
        // 36 SKU shelf matrix (6x6 grid in 3D space)
        const positions: number[] = [];
        for (let r = 0; r < 6; r++) {
          for (let c = 0; c < 6; c++) {
            positions.push((c - 2.5) * 0.42, (r - 2.5) * 0.32, Math.sin(r + c) * 0.15);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
        const gridPts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.14, color: PALETTE.cyan }));
        const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.0, 0.4), wireMaterial);
        root.add(gridPts, frame);
        secondary = gridPts;
        break;
      }
      case "cafetaria": {
        const slot1 = buildTorusPoints(0.85, 0.12, 8, 28);
        slot1.position.x = -0.75;
        const slot2 = new THREE.Points(new THREE.TorusGeometry(0.85, 0.12, 8, 28), coreMaterial);
        slot2.position.x = 0.75;
        root.add(slot1, slot2);
        secondary = slot2;
        break;
      }
      case "pizzaria": {
        const ovenRing = buildTorusPoints(1.25, 0.22, 10, 32);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 8), wireMaterial);
        root.add(ovenRing, dome);
        secondary = ovenRing;
        break;
      }
      case "armazem": {
        const rack = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.5, 1.4), wireMaterial);
        const pts = new THREE.Points(new THREE.BoxGeometry(1.5, 1.2, 1.1, 3, 3, 2), accentMaterial);
        root.add(rack, pts);
        secondary = pts;
        break;
      }
      case "entreposto": {
        const helix1 = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.5, 8, 2, true), wireMaterial);
        const helix2 = buildTorusPoints(1.15, 0.08, 6, 30);
        helix2.rotation.x = Math.PI / 3;
        root.add(helix1, helix2);
        secondary = helix2;
        break;
      }
      case "administrativo": {
        // Hourglass / approval gate
        const topCone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.0, 8, 1, true), wireMaterial);
        topCone.position.y = 0.55;
        topCone.rotation.x = Math.PI;
        const botCone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.0, 8, 1, true), wireMaterial);
        botCone.position.y = -0.55;
        const flow = new THREE.Points(new THREE.OctahedronGeometry(0.65, 1), accentMaterial);
        root.add(topCone, botCone, flow);
        secondary = flow;
        break;
      }
      case "fabrica": {
        const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.85, 0.24, 48, 8), wireMaterial);
        const pts = new THREE.Points(new THREE.TorusKnotGeometry(0.85, 0.24, 48, 8), accentMaterial);
        root.add(knot, pts);
        secondary = pts;
        break;
      }
      case "observador": {
        const radar = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 0), wireMaterial);
        const pts = new THREE.Points(new THREE.DodecahedronGeometry(1.25, 0), new THREE.PointsMaterial({ size: 0.16, color: PALETTE.cyan }));
        root.add(radar, pts);
        secondary = pts;
        break;
      }
    }

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = clock.getDelta();
      const { alertLevel: al, activity: act } = liveRef.current;

      const speedMul = 0.35 + act * 1.4 + (al === "critical" ? 0.6 : al === "warning" ? 0.3 : 0);
      root.rotation.y += dt * 0.55 * speedMul;
      root.rotation.x = Math.sin(clock.elapsedTime * 0.7) * 0.18;

      if (secondary) {
        secondary.rotation.z -= dt * 0.4 * speedMul;
      }

      const targetHex =
        al === "critical" ? PALETTE.red : al === "warning" ? PALETTE.amber : PALETTE.cyan;
      accentMaterial.color.setHex(targetHex);
      if (variant === "loja" && secondary instanceof THREE.Points) {
        (secondary.material as THREE.PointsMaterial).color.setHex(
          al === "critical" ? PALETTE.red : al === "warning" ? PALETTE.amber : PALETTE.emerald
        );
      }

      renderer?.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || 160;
      const h = container.clientHeight || 80;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      renderer?.dispose();
    };
  }, [variant]);

  return (
    <div
      className={
        watermark
          ? `pointer-events-none overflow-hidden ${className}`
          : `relative rounded-xl border border-slate-200/80 bg-[#fafafb] overflow-hidden shrink-0 ${className}`
      }
      title={watermark ? undefined : label || "Artefacto 3D em tempo real"}
      aria-hidden={watermark ? true : undefined}
      aria-label={watermark ? undefined : label || "Artefacto 3D em tempo real"}
    >
      <div ref={containerRef} className="w-full h-full" />
      {!watermark && label && (
        <span className="pointer-events-none absolute bottom-1 right-1.5 text-[9px] font-mono uppercase tracking-wider text-slate-400">
          {label}
        </span>
      )}
    </div>
  );
}
