"use client"

import { useRef, useMemo, useState } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { MeshDistortMaterial, Float } from "@react-three/drei"
import * as THREE from "three"
import { useColor } from "@/context/color-context"
import { THEME_COLORS } from "@/lib/constants"
import { useTheme } from "next-themes"
import { useGameMode } from "@/context/game-mode"

/** Signal red and gunmetal for gaming mode. */
const GAME_COLORS = { primary: "#ff4655", accent: "#3d5468" }

function FloatingMesh({ 
  position, 
  color, 
  speed, 
  factor, 
  scale,
  light,
}: { 
  position: [number, number, number], 
  color: string, 
  speed: number, 
  factor: number, 
  scale: number,
  light: boolean,
}) {
  const meshRef = useRef<THREE.Mesh>(null)
  const [hovered, setHover] = useState(false)

  useFrame((state) => {
    if (!meshRef.current) return
    // Subtle rotation
    const t = state.clock.getElapsedTime()
    meshRef.current.rotation.x = Math.cos(t / 4) * Math.PI / 8
    meshRef.current.rotation.y = Math.sin(t / 4) * Math.PI / 8
    meshRef.current.rotation.z = (1 + Math.sin(t / 1.5)) / 20
    
    // Scale on hover
    const targetScale = hovered ? scale * 1.5 : scale
    meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1)
  })

  return (
    <Float
        speed={speed} // Animation speed
        rotationIntensity={factor} // XYZ rotation intensity
        floatIntensity={factor} // Up/down float intensity
    >
      <mesh 
        ref={meshRef} 
        position={position} 
        onPointerOver={() => setHover(true)}
        onPointerOut={() => setHover(false)}
      >
        <icosahedronGeometry args={[1, 0]} />
        {/* Dark: glossy metal. Light: soft frosted tint (metal turns muddy grey on white). */}
        <MeshDistortMaterial
          color={hovered ? (light ? color : "#ffffff") : color}
          distort={0.4}
          speed={2}
          roughness={light ? 0.45 : 0}
          metalness={light ? 0 : 0.5}
          transparent
          opacity={light ? (hovered ? 0.45 : 0.22) : 0.5}
        />
      </mesh>
    </Float>
  )
}

export default function FloatingShapes() {
  const { colorTheme } = useColor()
  const { resolvedTheme } = useTheme()
  const light = resolvedTheme === "light"
  const { on: game } = useGameMode()

  // Generate random shapes
  const shapes = useMemo(() => {
    const activePalette = game ? GAME_COLORS : THEME_COLORS[colorTheme] || THEME_COLORS.cyber
    
    return Array.from({ length: 15 }).map((_, i) => ({
    width: 1,
    position: [
      (Math.random() - 0.5) * 15, // Spread x
      (Math.random() - 0.5) * 10,  // Spread y
      (Math.random() - 0.5) * 5    // Spread z
    ] as [number, number, number],
    // Primary vs Accent based on index
    color: i % 2 === 0 
      ? activePalette.primary
      : activePalette.accent,
    scale: 0.2 + Math.random() * 0.5,
    speed: 1 + Math.random(),
    factor: 0.5 + Math.random(),
  }))}, [colorTheme, game])

  return (
    <div className="absolute inset-0 pointer-events-none z-0">
        {/* pointer-events-none ensures clicks pass through to content, but we might want to enable them for individual meshes if we want interaction. 
            However, for a background, it's safer to let clicks pass through unless we manage z-index carefully. 
            Actually, R3F handles pointer events on meshes even with pointer-events-none on container if configured, 
            but standard DOM overlay prevents it. 
            Let's allow pointer events on the container but maybe z-index low?
            If we want hover effects on shapes, the container must capture pointer events.
            But the text is in front. 
            We'll place this behind the text.
        */}
      <Canvas eventSource={typeof window !== 'undefined' ? document.body : undefined}>
        <ambientLight intensity={light ? 2 : 1} />
        <pointLight position={[10, 10, 10]} intensity={1.5} />
        <pointLight position={[-10, -10, -10]} intensity={0.5} />
        
        {shapes.map((props, i) => (
          <FloatingMesh key={i} {...props} light={light} />
        ))}
      </Canvas>
    </div>
  )
}
