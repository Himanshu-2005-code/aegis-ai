'use client';

import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

// The 7 real Aegis pipeline stages - same list PipelineVisualization (the
// CSS fallback) uses, so the 3D and non-3D views never say different things.
export const PIPELINE_STAGES = [
  'GitHub Repository',
  'Pull Request',
  'Changed Files / Diff',
  'Rule Engine + AI Review',
  'Findings',
  'Developer Review',
  'GitHub Comment',
];

// A single warm-amber gradient rather than a rainbow of unrelated hues -
// each stage is a step along one accent, not a different "brand color".
const NODE_COLORS = ['#ffe27a', '#ffd24a', '#ffb81c', '#ff9f1a', '#ff851a', '#ff6a1a', '#ff4d3d'];
const SPACING = 1.6;

function nodePosition(index: number, count: number): [number, number, number] {
  return [index * SPACING - ((count - 1) * SPACING) / 2, 0, 0];
}

function PipelineNode({
  position,
  color,
  label,
  phase,
}: {
  position: [number, number, number];
  color: string;
  label: string;
  phase: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 2 + phase) * 0.08);
    }
  });

  return (
    <group position={position}>
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.28, 32, 32]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} roughness={0.3} />
      </mesh>
      <Html center distanceFactor={8} position={[0, -0.55, 0]} style={{ pointerEvents: 'none' }}>
        <div className="w-24 text-center text-[9px] font-medium leading-tight text-paper/80">{label}</div>
      </Html>
    </group>
  );
}

function PipelineConnections({ count }: { count: number }) {
  const points = Array.from({ length: count }, (_, i) => new THREE.Vector3(...nodePosition(i, count)));

  return (
    <>
      {points.slice(0, -1).map((point, i) => {
        const next = points[i + 1];
        const mid = point.clone().lerp(next, 0.5);
        const length = point.distanceTo(next);
        return (
          <mesh key={i} position={mid} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.015, 0.015, length, 8]} />
            <meshBasicMaterial color="#ff6a1a" transparent opacity={0.4} />
          </mesh>
        );
      })}
    </>
  );
}

function PipelineGroup() {
  return (
    <group>
      <PipelineConnections count={PIPELINE_STAGES.length} />
      {PIPELINE_STAGES.map((label, index) => (
        <PipelineNode
          key={label}
          position={nodePosition(index, PIPELINE_STAGES.length)}
          color={NODE_COLORS[index % NODE_COLORS.length]}
          label={label}
          phase={index}
        />
      ))}
    </group>
  );
}

export default function PipelineScene() {
  return (
    <div className="h-64 w-full sm:h-72">
      <Canvas camera={{ position: [0, 2.2, 7], fov: 45 }} dpr={[1, 1.5]}>
        <ambientLight intensity={0.6} />
        <pointLight position={[5, 5, 5]} intensity={1.2} />
        <PipelineGroup />
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          autoRotate
          autoRotateSpeed={0.6}
          maxPolarAngle={Math.PI / 2 + 0.3}
          minPolarAngle={Math.PI / 2 - 0.3}
        />
      </Canvas>
    </div>
  );
}
