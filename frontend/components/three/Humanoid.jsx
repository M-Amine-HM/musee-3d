"use client";
// Low-poly humanoid visitor (primitives only). Visual only: the physics body lives in Player.jsx.
// Feet at y = 0, ~1.72 m tall, facing +z. `speedRef.current` = horizontal speed in m/s.
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";

const WALK = 4.2; // keep in sync with SPEED in Player.jsx
const NAVY = "#16213f";
const JACKET = "#1fa8bd"; // teal, a calmer tone of the DESIGN.md accent (#22D3EE)
const SKIN = "#d9a98a";
const SHOE = "#0d1220";

const mat = (color) => <meshStandardMaterial color={color} roughness={0.6} metalness={0.05} />;
const DEFAULT_PALETTE = { jacket: JACKET, trousers: NAVY, skin: SKIN, shoe: SHOE };

function Limb({ r, len, color, children }) {
  return (
    <mesh position={[0, -len / 2, 0]}>
      <capsuleGeometry args={[r, Math.max(len - 2 * r, 0.01), 4, 8]} />
      {mat(color)}
      {children}
    </mesh>
  );
}

export function HumanoidCharacter({ speedRef, reducedMotion = false, palette = DEFAULT_PALETTE }) {
  const { jacket: JACKET, trousers: NAVY, skin: SKIN, shoe: SHOE } = palette;
  const root = useRef(), torso = useRef(), head = useRef();
  const armL = useRef(), armR = useRef(), foreL = useRef(), foreR = useRef();
  const legL = useRef(), legR = useRef(), shinL = useRef(), shinR = useRef();
  const s = useRef({ w: 0, phase: 0, t: 0 });

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.1);
    const st = s.current;
    const calm = reducedMotion ? 0.4 : 1;
    const target = (speedRef?.current ?? 0) / WALK; // 0 idle, 1 walk, ~1.7 run
    st.w += (target - st.w) * (1 - Math.exp(-10 * dt));
    const w = st.w < 0.02 ? 0 : st.w;
    st.t += dt;
    st.phase += dt * (w * WALK) * 2.6;
    const p = st.phase;
    const run = Math.min(Math.max((w - 1) / 0.7, 0), 1);
    const gait = Math.min(w, 1);
    const legA = (0.5 * gait + 0.35 * run) * calm;
    const armA = (0.55 * gait + 0.45 * run) * calm;
    const knee = (0.6 * gait + 0.5 * run) * calm;
    const sp = Math.sin(p);
    const breath = Math.sin(st.t * 1.8) * (1 - gait);

    legL.current.rotation.x = legA * sp;
    legR.current.rotation.x = -legA * sp;
    shinL.current.rotation.x = knee * Math.max(0, -Math.cos(p));
    shinR.current.rotation.x = knee * Math.max(0, Math.cos(p));
    armL.current.rotation.x = -armA * sp + 0.02 * breath;
    armR.current.rotation.x = armA * sp + 0.02 * breath;
    const bend = (-0.15 - 0.9 * run) * calm;
    foreL.current.rotation.x = bend;
    foreR.current.rotation.x = bend;

    if (!reducedMotion) {
      root.current.position.y = 0.035 * gait * Math.abs(Math.cos(p)) * (1 + run * 0.6);
      torso.current.scale.set(1, 1 + 0.012 * breath, 1 + 0.02 * breath);
    } else {
      root.current.position.y = 0;
    }
    root.current.rotation.x = 0.2 * run * calm;
    head.current.rotation.x = -0.1 * run * calm;
  });

  return (
    <group ref={root}>
      {/* legs: pivot at the hip, thigh + shin + foot */}
      {[[-0.1, legL, shinL], [0.1, legR, shinR]].map(([x, lr, sr]) => (
        <group key={x} ref={lr} position={[x, 0.92, 0]}>
          <Limb r={0.075} len={0.46} color={NAVY}>
            <group ref={sr} position={[0, -0.23, 0]}>
              <Limb r={0.065} len={0.44} color={NAVY}>
                <mesh position={[0, -0.2, 0.05]}>
                  <boxGeometry args={[0.12, 0.08, 0.27]} />
                  {mat(SHOE)}
                </mesh>
              </Limb>
            </group>
          </Limb>
        </group>
      ))}
      {/* hips */}
      <RoundedBox args={[0.34, 0.2, 0.2]} radius={0.05} smoothness={2} position={[0, 0.95, 0]}>
        {mat(NAVY)}
      </RoundedBox>
      {/* torso (jacket) */}
      <group ref={torso} position={[0, 1.2, 0]}>
        <RoundedBox args={[0.4, 0.52, 0.23]} radius={0.07} smoothness={3}>
          {mat(JACKET)}
        </RoundedBox>
      </group>
      {/* arms: pivot at the shoulder, upper arm + forearm + hand */}
      {[[-0.265, armL, foreL], [0.265, armR, foreR]].map(([x, ar, fr]) => (
        <group key={x} ref={ar} position={[x, 1.4, 0]}>
          <Limb r={0.055} len={0.3} color={JACKET}>
            <group ref={fr} position={[0, -0.15, 0]}>
              <Limb r={0.048} len={0.28} color={JACKET}>
                <mesh position={[0, -0.16, 0]}>
                  <sphereGeometry args={[0.05, 10, 8]} />
                  {mat(SKIN)}
                </mesh>
              </Limb>
            </group>
          </Limb>
        </group>
      ))}
      {/* neck + head */}
      <mesh position={[0, 1.51, 0]}>
        <cylinderGeometry args={[0.045, 0.05, 0.08, 10]} />
        {mat(SKIN)}
      </mesh>
      <group ref={head} position={[0, 1.6, 0]}>
        <mesh>
          <sphereGeometry args={[0.12, 20, 16]} />
          {mat(SKIN)}
        </mesh>
        {[-0.045, 0.045].map((x) => (
          <mesh key={x} position={[x, 0.02, 0.108]}>
            <sphereGeometry args={[0.018, 8, 6]} />
            <meshBasicMaterial color="#04131a" />
          </mesh>
        ))}
      </group>
    </group>
  );
}
