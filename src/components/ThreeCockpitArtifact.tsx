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
  variant?: ArtifactVariant;
  alertLevel?: ArtifactAlert;
  activity?: number;
  className?: string;
  label?: string;
  watermark?: boolean;
}

const COUNT = 2400;
const MAX_LINES = 1400;

export function ThreeCockpitArtifact({
  className = "fixed inset-0 w-screen h-screen opacity-45 z-0",
  label,
  watermark = true,
}: ThreeCockpitArtifactProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    camera.position.set(0, 0, 7.2);

    const group = new THREE.Group();
    scene.add(group);

    // Shape 0: Inprooval Dual Interlocking Rings + Core
    const dualRings = new Float32Array(COUNT * 3);
    // Shape 1: Fibonacci Sphere
    const sphere = new Float32Array(COUNT * 3);
    // Shape 2: Torus Knot
    const torusKnot = new Float32Array(COUNT * 3);
    // Shape 3: Double Helix
    const helix = new Float32Array(COUNT * 3);

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < COUNT; i++) {
      // 0. Dual Interlocking Rings + Center Core
      if (i < 1050) {
        const a = (i / 1050) * Math.PI * 2;
        const r = 1.35 + (Math.random() - 0.5) * 0.22;
        dualRings.set([Math.cos(a) * r - 0.68, Math.sin(a) * r, (Math.random() - 0.5) * 0.22], i * 3);
      } else if (i < 2100) {
        const a = ((i - 1050) / 1050) * Math.PI * 2;
        const r = 1.35 + (Math.random() - 0.5) * 0.22;
        dualRings.set([Math.cos(a) * r + 0.68, Math.sin(a) * r * 0.94, Math.sin(a) * 0.35 + (Math.random() - 0.5) * 0.22], i * 3);
      } else {
        const t = 1 - ((i - 2100) / 299) * 2;
        const rad = Math.sqrt(Math.max(0, 1 - t * t));
        const phi = goldenAngle * i;
        dualRings.set([Math.cos(phi) * rad * 0.38, t * 0.38, Math.sin(phi) * rad * 0.38], i * 3);
      }

      // 1. Fibonacci Sphere
      const y = 1 - (i / (COUNT - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      sphere.set([Math.cos(theta) * radiusAtY * 1.75, 1.75 * y, Math.sin(theta) * radiusAtY * 1.75], i * 3);

      // 2. Torus Knot
      const p = (i / COUNT) * Math.PI * 2;
      const knotR = Math.cos(3 * p) + 2.2;
      torusKnot.set(
        [
          knotR * Math.cos(2 * p) * 0.62 + (Math.random() - 0.5) * 0.2,
          knotR * Math.sin(2 * p) * 0.62 + (Math.random() - 0.5) * 0.2,
          -(0.62 * Math.sin(3 * p)) + (Math.random() - 0.5) * 0.2,
        ],
        i * 3
      );

      // 3. Double Helix
      const strand = i % 3;
      const hAngle = (i / COUNT) * 7 * Math.PI;
      if (strand < 2) {
        const offset = strand === 0 ? 0 : Math.PI;
        helix.set([0.95 * Math.cos(hAngle + offset), (i / COUNT) * 4.2 - 2.1, 0.95 * Math.sin(hAngle + offset)], i * 3);
      } else {
        const bridge = 2 * Math.random() - 1;
        helix.set([0.95 * Math.cos(hAngle) * bridge, (i / COUNT) * 4.2 - 2.1, 0.95 * Math.sin(hAngle) * bridge], i * 3);
      }
    }

    const shapes = [dualRings, sphere, torusKnot, helix];
    const palette = [0x0ea5e9, 0x0f172a, 0x10b981, 0x0284c7];

    const pos = new Float32Array(COUNT * 3);
    const vel = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT * 3; i++) {
      pos[i] = (Math.random() - 0.5) * 9;
    }

    const col = new Float32Array(COUNT * 3);
    const shadeOffsets = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      shadeOffsets[i] = i % 7 === 0 ? -0.35 : 0.4 * (i % 4 === 0 ? 1 : 0);
    }

    const pointsGeo = new THREE.BufferGeometry();
    pointsGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    pointsGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const pointsMat = new THREE.PointsMaterial({
      size: 0.032,
      vertexColors: true,
      sizeAttenuation: true,
    });
    group.add(new THREE.Points(pointsGeo, pointsMat));

    const linePos = new Float32Array(MAX_LINES * 6);
    const lineCol = new Float32Array(MAX_LINES * 6);
    const linesGeo = new THREE.BufferGeometry();
    linesGeo.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
    linesGeo.setAttribute("color", new THREE.BufferAttribute(lineCol, 3));
    const linesMat = new THREE.LineBasicMaterial({ vertexColors: true });
    group.add(new THREE.LineSegments(linesGeo, linesMat));

    const c1 = new THREE.Color();
    const c2 = new THREE.Color();
    const cMix = new THREE.Color();
    const cWhite = new THREE.Color(1, 1, 1);
    const cBlack = new THREE.Color(0, 0, 0);
    const cTemp = new THREE.Color();
    let lastHex = -1;

    // Pointer interaction via Raycaster (global pointermove so it reacts even behind the card)
    const pointerNdc = new THREE.Vector2(9, 9);
    const raycaster = new THREE.Raycaster();
    const hitPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const worldHit = new THREE.Vector3();
    const invMatrix = new THREE.Matrix4();
    const localHit = new THREE.Vector3();

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerNdc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
    };
    const onPointerLeave = () => pointerNdc.set(9, 9);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer?.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = w / h < 1 ? 8.8 : 6.8;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);
    handleResize();

    let isVisible = true;
    const io = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
    });
    io.observe(container);

    const holdMs = 5400;
    const morphMs = 2600;
    const cycleMs = holdMs + morphMs;
    const startTime = performance.now();
    let rafId = 0;

    const renderFrame = (now: number) => {
      const elapsed = Math.max(0, now - startTime);
      const idx = Math.floor(elapsed / cycleMs);
      const mod = elapsed % cycleMs;
      const sA = shapes[idx % shapes.length];
      const sB = shapes[(idx + 1) % shapes.length];
      const rawT = mod < holdMs ? 0 : (mod - holdMs) / morphMs;
      const smoothT = rawT * rawT * (3 - 2 * rawT);

      c1.setHex(palette[idx % palette.length]);
      c2.setHex(palette[(idx + 1) % palette.length]);
      cMix.copy(c1).lerp(c2, smoothT);

      const curHex = cMix.getHex();
      if (curHex !== lastHex) {
        lastHex = curHex;
        for (let i = 0; i < COUNT; i++) {
          const off = shadeOffsets[i];
          cTemp.copy(cMix).lerp(off < 0 ? cBlack : cWhite, Math.abs(off));
          col.set([cTemp.r, cTemp.g, cTemp.b], i * 3);
        }
        pointsGeo.attributes.color.needsUpdate = true;
      }

      const springK = 0.012 + 0.03 * (1 - Math.sin(smoothT * Math.PI));
      const turbulence = 0.0016 + 0.006 * Math.sin(smoothT * Math.PI);

      group.rotation.y = 12e-5 * elapsed;
      group.rotation.x = 0.25 * Math.sin(9e-5 * elapsed);
      group.updateMatrixWorld();

      raycaster.setFromCamera(pointerNdc, camera);
      const hasHit = pointerNdc.x < 5 && raycaster.ray.intersectPlane(hitPlane, worldHit);
      if (hasHit) {
        invMatrix.copy(group.matrixWorld).invert();
        localHit.copy(worldHit).applyMatrix4(invMatrix);
      }

      const tWave = 4e-4 * elapsed;
      for (let i = 0; i < COUNT; i++) {
        const k = i * 3;
        const tx = sA[k] + (sB[k] - sA[k]) * smoothT;
        const ty = sA[k + 1] + (sB[k + 1] - sA[k + 1]) * smoothT;
        const tz = sA[k + 2] + (sB[k + 2] - sA[k + 2]) * smoothT;

        const px = pos[k];
        const py = pos[k + 1];
        const pz = pos[k + 2];

        let vx = vel[k] + (tx - px) * springK + Math.sin(1.7 * py + tWave + i) * turbulence;
        let vy = vel[k + 1] + (ty - py) * springK + Math.sin(1.9 * pz + 1.3 * tWave) * turbulence;
        let vz = vel[k + 2] + (tz - pz) * springK + Math.sin(1.5 * px + 0.7 * tWave) * turbulence;

        if (hasHit) {
          const dx = px - localHit.x;
          const dy = py - localHit.y;
          const dz = pz - localHit.z;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < 0.95) {
            const push = (0.95 - d2) * 0.035;
            vx += dx * push;
            vy += dy * push;
            vz += dz * push;
          }
        }

        vx *= 0.9;
        vy *= 0.9;
        vz *= 0.9;
        vel[k] = vx;
        vel[k + 1] = vy;
        vel[k + 2] = vz;
        pos[k] = px + vx;
        pos[k + 1] = py + vy;
        pos[k + 2] = pz + vz;
      }
      pointsGeo.attributes.position.needsUpdate = true;

      let segCount = 0;
      const maxDistSq = 0.44 * 0.44;
      for (let i = 0; i < 240 && segCount < MAX_LINES; i++) {
        const a = i * 10 * 3;
        for (let j = i + 1; j < 240 && segCount < MAX_LINES; j++) {
          const b = j * 10 * 3;
          const dx = pos[a] - pos[b];
          const dy = pos[a + 1] - pos[b + 1];
          const dz = pos[a + 2] - pos[b + 2];
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > maxDistSq) continue;
          const fade = 0.45 + (d2 / maxDistSq) * 0.55;
          cTemp.copy(cMix).lerp(cWhite, fade);
          linePos.set([pos[a], pos[a + 1], pos[a + 2], pos[b], pos[b + 1], pos[b + 2]], segCount * 6);
          lineCol.set([cTemp.r, cTemp.g, cTemp.b, cTemp.r, cTemp.g, cTemp.b], segCount * 6);
          segCount++;
        }
      }
      linesGeo.setDrawRange(0, segCount * 2);
      linesGeo.attributes.position.needsUpdate = true;
      linesGeo.attributes.color.needsUpdate = true;

      renderer?.render(scene, camera);
    };

    const tick = (now: number) => {
      if (isVisible) renderFrame(now);
      rafId = requestAnimationFrame(tick);
    };

    if (reducedMotion) {
      pos.set(shapes[0]);
      renderFrame(startTime);
    } else {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      pointsGeo.dispose();
      linesGeo.dispose();
      pointsMat.dispose();
      linesMat.dispose();
      renderer?.dispose();
    };
  }, []);

  return (
    <div
      className={
        watermark
          ? `pointer-events-none overflow-hidden ${className}`
          : `relative rounded-xl border border-slate-200/80 bg-[#fafafb] overflow-hidden shrink-0 ${className}`
      }
      aria-hidden={watermark ? true : undefined}
      aria-label={watermark ? undefined : label || "Artefacto 3D em tempo real"}
    >
      <div ref={containerRef} className="w-full h-full block" />
    </div>
  );
}
