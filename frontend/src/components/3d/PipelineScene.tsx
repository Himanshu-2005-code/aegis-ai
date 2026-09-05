'use client';

import React from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';

// The 7 real Aegis pipeline stages - same list PipelineVisualization (the
// CSS fallback) uses, so the 3D and non-3D views never say different things.
export const PIPELINE_STAGES = [
  'GitHub Repository',
  'Pull Request',
  'Changed Files / Diff',
  'AI Multi-Agent Analysis',
  'Findings',
  'Developer Review',
  'GitHub Comment',
];

const NODE_COLORS = ['#38bdf8', '#38bdf8', '#a78bfa', '#f472b6', '#fb923c', '#34d399', '#22d3ee'];
const SPACING = 1.6;

function nodePosition(index: number, count: number): [number, number, number] {
  return [index * SPACING - ((count - 1) * SPACING) / 2, 0, 0];
}

function PipelineNode({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <mesh position={position}>
      <sphereGeometry args={[0.28, 32, 32]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} roughness={0.3} />
    </mesh>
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
            <meshBasicMaterial color="#5eead4" transparent opacity={0.4} />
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
      </Canvas>
    </div>
  );
}
