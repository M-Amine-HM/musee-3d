"use client";
import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";
import * as THREE from "three";

function NeuralInstallation({ onSelect, color }) {
  const group = useRef();
  const nodes = useMemo(() => Array.from({ length: 24 }, (_, i) => {
    const a = i * Math.PI * (3 - Math.sqrt(5)), y = 1.8 - (i / 23) * 3.6, radius = Math.sqrt(1 - (y / 1.8) ** 2) * 2.15;
    return [Math.cos(a) * radius, y, Math.sin(a) * radius];
  }), []);
  const links = useMemo(() => {
    const output = [];
    nodes.forEach((point, i) => nodes.slice(i + 1).forEach((next, j) => {
      if (new THREE.Vector3(...point).distanceTo(new THREE.Vector3(...next)) < 1.05) output.push({ point, next, key: `${i}-${i + j + 1}` });
    }));
    return output;
  }, [nodes]);
  useFrame((_, dt) => { if (group.current) group.current.rotation.y += dt * 0.08; });
  return <group ref={group} position={[-7, 2.2, 0]} onClick={(e) => { e.stopPropagation(); onSelect("intelligence"); }}>
    <mesh><icosahedronGeometry args={[2.25, 2]} /><meshPhysicalMaterial color="#142e3b" emissive={color} emissiveIntensity={.18} roughness={.24} metalness={.45} wireframe transparent opacity={.26} /></mesh>
    {links.map(({ point, next, key }) => <Line key={key} start={point} end={next} color={color} />)}
    {nodes.map((point, i) => <mesh key={i} position={point}><sphereGeometry args={[i % 5 === 0 ? .095 : .052, 12, 12]} /><meshStandardMaterial color="#d9fbff" emissive={color} emissiveIntensity={1.8} /></mesh>)}
    <mesh><sphereGeometry args={[.34, 24, 24]} /><meshPhysicalMaterial color="#c6faff" emissive={color} emissiveIntensity={1.3} roughness={.1} metalness={.2} transmission={.35} /></mesh>
  </group>;
}

function Line({ start, end, color }) {
  const ref = useRef();
  const geometry = useMemo(() => { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...start), new THREE.Vector3(...end)]); return g; }, [start, end]);
  return <line ref={ref} geometry={geometry}><lineBasicMaterial color={color} transparent opacity={.33} /></line>;
}

function CloudInstallation({ onSelect }) {
  return <group position={[-2.2, .2, -7]} onClick={(e) => { e.stopPropagation(); onSelect("cloud"); }}>
    {[0, 1, 2].map((ring) => <mesh key={ring} position={[0, 1 + ring * .18, 0]} rotation={[Math.PI / 2, 0, ring * .4]}><torusGeometry args={[1.45 + ring * .48, .045, 10, 96]} /><meshStandardMaterial color="#91b8ff" emissive="#518dff" emissiveIntensity={.85} metalness={.8} roughness={.24} /></mesh>)}
    {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[(i % 3 - 1) * .72, .25 + Math.floor(i / 3) * .62, (i % 2) * .45]}><boxGeometry args={[.43, .43, .43]} /><meshPhysicalMaterial color="#233f5a" emissive="#397aff" emissiveIntensity={.2} metalness={.7} roughness={.22} transmission={.14} /></mesh>)}
    <mesh position={[0, -.08, 0]}><cylinderGeometry args={[2.05, 2.35, .18, 64]} /><meshStandardMaterial color="#6689a5" metalness={.85} roughness={.25} /></mesh>
  </group>;
}

function RobotInstallation({ onSelect }) {
  const arm = useRef();
  useFrame((state) => { if (arm.current) arm.current.rotation.z = Math.sin(state.clock.elapsedTime * .55) * .28; });
  return <group position={[5, 0, -4]} onClick={(e) => { e.stopPropagation(); onSelect("robotics"); }}>
    <mesh position={[0, .12, 0]}><cylinderGeometry args={[1.35, 1.55, .3, 64]} /><meshStandardMaterial color="#576b7c" metalness={.9} roughness={.22} /></mesh>
    <mesh position={[0, 1.65, 0]}><boxGeometry args={[.72, 1.1, .58]} /><meshPhysicalMaterial color="#c7d6de" metalness={.8} roughness={.23} /></mesh>
    <mesh position={[0, 2.45, 0]}><sphereGeometry args={[.48, 32, 20]} /><meshPhysicalMaterial color="#d8e5eb" metalness={.64} roughness={.18} /></mesh>
    <mesh position={[0, 2.45, .43]}><boxGeometry args={[.4, .085, .035]} /><meshBasicMaterial color="#55e8f4" /></mesh>
    <group ref={arm} position={[-.48, 1.9, 0]}><mesh position={[-.55, -.32, 0]} rotation={[0, 0, -.42]}><capsuleGeometry args={[.14, .8, 6, 12]} /><meshStandardMaterial color="#aebfc9" metalness={.82} /></mesh><mesh position={[-.98, -.66, 0]}><sphereGeometry args={[.19, 18, 14]} /><meshStandardMaterial color="#f0bd75" metalness={.7} /></mesh><mesh position={[-1.19, -.85, 0]} rotation={[0, 0, .5]}><capsuleGeometry args={[.07, .35, 4, 10]} /><meshStandardMaterial color="#d3dee4" metalness={.8} /></mesh></group>
    <mesh position={[.58, 1.18, 0]} rotation={[0, 0, -.2]}><capsuleGeometry args={[.13, .65, 5, 10]} /><meshStandardMaterial color="#91a6b4" metalness={.82} /></mesh>
  </group>;
}

function QuantumInstallation({ onSelect }) {
  const ref = useRef();
  useFrame((state) => { if (ref.current) ref.current.rotation.y += .0015; });
  return <group ref={ref} position={[7, 2, 4]} onClick={(e) => { e.stopPropagation(); onSelect("quantum"); }}>
    {[0, 1, 2].map((i) => <mesh key={i} rotation={[.6 + i * .8, .3 + i * .55, .2]}><torusGeometry args={[1.45 + i * .25, .025, 10, 90]} /><meshStandardMaterial color="#c6a4ff" emissive="#9d70ff" emissiveIntensity={1.25} metalness={.65} /></mesh>)}
    <Float speed={1.2} rotationIntensity={.25} floatIntensity={.45}><mesh><icosahedronGeometry args={[.72, 2]} /><meshPhysicalMaterial color="#ded0ff" emissive="#9d70ff" emissiveIntensity={.65} transmission={.55} roughness={.1} metalness={.18} /></mesh></Float>
    {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[Math.sin(i * 1.8) * 2, Math.cos(i * 2.4) * 1.3, Math.cos(i * 1.2) * 1.2]}><sphereGeometry args={[.045, 10, 8]} /><meshBasicMaterial color="#d5c2ff" /></mesh>)}
  </group>;
}

function Architecture({ active, entered, exhibitions, onSelect }) {
  const { camera } = useThree();
  const destination = useRef(new THREE.Vector3(0, 6.7, 21));
  const target = useRef(new THREE.Vector3(-1.1, 2.5, -1.3));
  const targetDestination = useRef(new THREE.Vector3(-1.1, 2.5, -1.3));
  const selected = exhibitions.find((item) => item.id === active);
  useEffect(() => {
    if (selected) { destination.current.set(selected.position[0] * .76, selected.position[1] + 1.05, selected.position[2] + 5.4); targetDestination.current.set(...selected.position); }
    else if (entered) { destination.current.set(0, 4.1, 17); targetDestination.current.set(0, 1.7, 0); }
    else { destination.current.set(0, 6.7, 21); targetDestination.current.set(-1.1, 2.5, -1.3); }
  }, [selected, entered]);
  useFrame((_, dt) => {
    const alpha = 1 - Math.exp(-dt * 1.05);
    camera.position.lerp(destination.current, alpha);
    target.current.lerp(targetDestination.current, alpha);
    camera.lookAt(target.current);
  });
  return <>
    <color attach="background" args={["#080e15"]} />
    <fog attach="fog" args={["#080e15", 23, 58]} />
    <ambientLight intensity={.55} />
    <hemisphereLight args={["#b8e6ff", "#151c26", .8]} />
    <spotLight position={[0, 12, 2]} angle={.55} penumbra={.8} intensity={170} color="#d7f5ff" castShadow shadow-mapSize={[1024, 1024]} />
    <pointLight position={[-7, 6, 0]} intensity={48} color="#47cce8" distance={14} />
    <pointLight position={[-2, 5, -7]} intensity={40} color="#6898ff" distance={13} />
    <pointLight position={[5, 5, -4]} intensity={42} color="#e9bb7f" distance={12} />
    <pointLight position={[7, 5, 4]} intensity={34} color="#a882ff" distance={12} />

    {/* Reflective gallery floor and concentric architectural inlays */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.14, 0]} receiveShadow><circleGeometry args={[19, 128]} /><meshPhysicalMaterial color="#131c25" metalness={.78} roughness={.24} clearcoat={.8} /></mesh>
    {[10.8, 13.5, 17.8].map((r, i) => <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, -.12 + i * .005, 0]}><ringGeometry args={[r - .012, r + .012, 128]} /><meshBasicMaterial color={i === 1 ? "#528896" : "#425360"} transparent opacity={.48} /></mesh>)}
    {/* Curved outer shell */}
    <mesh position={[0, 5.2, 0]} rotation={[0, 0, 0]}><cylinderGeometry args={[19, 19, 10.4, 128, 1, true, Math.PI / 4, Math.PI * 1.5]} /><meshStandardMaterial color="#17232e" metalness={.68} roughness={.34} side={THREE.BackSide} /></mesh>
    {[0, 1, 2].map((i) => <mesh key={i} position={[0, 8.3 + i * .56, 0]}><torusGeometry args={[13.4 + i * .35, .045, 8, 128]} /><meshStandardMaterial color="#54727d" metalness={.88} roughness={.26} emissive={i === 1 ? "#267b8e" : "#13242b"} emissiveIntensity={.25} /></mesh>)}
    {/* Glass ribs repeat around the perimeter */}
    {Array.from({ length: 24 }, (_, i) => { const angle = (i / 24) * Math.PI * 2; if (angle < .8 || angle > Math.PI * 2 - .8) return null; return <mesh key={i} position={[Math.sin(angle) * 18.65, 5, Math.cos(angle) * 18.65]} rotation={[0, angle, .035]}><boxGeometry args={[.12, 10, .16]} /><meshPhysicalMaterial color="#91b7c2" metalness={.74} roughness={.2} transmission={.12} /></mesh>; })}
    {/* Central lightwell */}
    <mesh position={[0, 10.3, 0]}><cylinderGeometry args={[7.3, 4.8, .18, 96]} /><meshPhysicalMaterial color="#bdd7dc" metalness={.35} roughness={.12} transmission={.65} transparent opacity={.42} /></mesh>
    <mesh position={[0, 10.38, 0]}><circleGeometry args={[5.8, 96]} /><meshBasicMaterial color="#a7e5f1" transparent opacity={.12} side={THREE.DoubleSide} /></mesh>
    <Sparkles count={entered ? 32 : 55} scale={[25, 9, 25]} size={1.2} speed={.1} opacity={.22} color="#9adce8" />
    <NeuralInstallation onSelect={onSelect} color={exhibitions[0].color} />
    <CloudInstallation onSelect={onSelect} />
    <RobotInstallation onSelect={onSelect} />
    <QuantumInstallation onSelect={onSelect} />
    {exhibitions.map((e) => <GalleryMarker key={e.id} exhibition={e} active={active === e.id} onSelect={onSelect} />)}
    <mesh position={[0, -.18, 0]}><cylinderGeometry args={[3.2, 3.7, .16, 64]} /><meshStandardMaterial color="#334653" metalness={.78} roughness={.22} /></mesh>
    <mesh position={[0, .52, 0]}><cylinderGeometry args={[.35, .6, 1.25, 48]} /><meshPhysicalMaterial color="#bcebf0" emissive="#4ccbdc" emissiveIntensity={.38} metalness={.38} roughness={.14} transmission={.38} /></mesh>
  </>;
}

function GalleryMarker({ exhibition, active, onSelect }) {
  const ref = useRef();
  const [x, y, z] = exhibition.position;
  useFrame((state) => { if (ref.current) ref.current.material.opacity = active ? .9 : .36 + Math.sin(state.clock.elapsedTime * 1.5 + Number(exhibition.number)) * .08; });
  return <group position={[x, .1, z]} onClick={(e) => { e.stopPropagation(); onSelect(exhibition.id); }}>
    <mesh ref={ref} position={[0, .025, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.05, 1.14, 64]} /><meshBasicMaterial color={exhibition.color} transparent opacity={.5} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, .035, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[.96, 48]} /><meshBasicMaterial color={exhibition.color} transparent opacity={active ? .1 : .035} side={THREE.DoubleSide} /></mesh>
  </group>;
}

export default function TechnologyMuseumScene({ active, entered, exhibitions, onSelect }) {
  return <Canvas dpr={[1, 1.6]} camera={{ position: [0, 9, 27], fov: 48, near: .1, far: 90 }} gl={{ antialias: true, powerPreference: "high-performance" }} shadows aria-label="Interactive three-dimensional technology museum">
    <Architecture active={active} entered={entered} exhibitions={exhibitions} onSelect={onSelect} />
  </Canvas>;
}
