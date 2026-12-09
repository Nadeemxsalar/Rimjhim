import { useRef, useMemo } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

// Barish / baraf: ek hi Points object, draw-range se intensity control (bahut halka)
function Particles({ count, kind, wind, level }) {
  const ref = useRef()
  const pos = useMemo(() => {
    const a = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      a[i * 3] = (Math.random() - 0.5) * 16
      a[i * 3 + 1] = Math.random() * 9
      a[i * 3 + 2] = (Math.random() - 0.5) * 12 - 1
    }
    return a
  }, [count])

  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05)
    const g = ref.current.geometry
    const a = g.attributes.position.array
    const fall = kind === 'snow' ? 1.3 : 12
    const dx = wind * (kind === 'snow' ? 0.02 : 0.06) * dt * 6
    for (let i = 0; i < count; i++) {
      const j = i * 3
      a[j + 1] -= fall * dt
      a[j] += dx
      if (a[j + 1] < 0) a[j + 1] = 9
      if (a[j] > 8) a[j] = -8
    }
    g.attributes.position.needsUpdate = true
    g.setDrawRange(0, Math.floor(count * level))
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={pos} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        color={kind === 'snow' ? '#ffffff' : '#c4e6ff'}
        size={kind === 'snow' ? 0.09 : 0.055}
        transparent
        opacity={0.85}
        depthWrite={false}
      />
    </points>
  )
}

// Phool: tez dhoop / garmi mein murjhata hai (wilt 0 → 1)
function Flower({ x, wilt, phase = 0, height = 1.4 }) {
  const stem = useRef()
  const head = useRef()
  const w = useRef(0)
  const petal = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ff6fa5' }), [])
  const fresh = useMemo(() => new THREE.Color('#ff6fa5'), [])
  const dry = useMemo(() => new THREE.Color('#8b6b4a'), [])

  useFrame((s, dt) => {
    w.current += (wilt - w.current) * Math.min(dt * 1.5, 1)
    const t = s.clock.elapsedTime + phase
    stem.current.rotation.z = -w.current * 0.65 + Math.sin(t * 1.6) * 0.03 * (1 - w.current)
    head.current.rotation.z = -w.current * 1.0
    head.current.scale.setScalar(1 - w.current * 0.3)
    petal.color.copy(fresh).lerp(dry, w.current)
  })

  return (
    <group position={[x, 0, 0.6]}>
      <group ref={stem}>
        <mesh position={[0, height / 2, 0]}>
          <cylinderGeometry args={[0.05, 0.07, height, 6]} />
          <meshStandardMaterial color="#3f9b4b" />
        </mesh>
        <group ref={head} position={[0, height, 0]}>
          {Array.from({ length: 7 }, (_, i) => {
            const a = (i / 7) * Math.PI * 2
            return (
              <mesh key={i} position={[Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0]} scale={[1, 1, 0.35]} material={petal}>
                <sphereGeometry args={[0.2, 8, 6]} />
              </mesh>
            )
          })}
          <mesh>
            <sphereGeometry args={[0.17, 8, 6]} />
            <meshStandardMaterial color="#ffd23f" />
          </mesh>
        </group>
      </group>
    </group>
  )
}

// Windmill: hawa ki speed se ghoomta hai
function Windmill({ wind }) {
  const b = useRef()
  useFrame((_, dt) => {
    b.current.rotation.z -= Math.min(dt, 0.05) * (0.4 + Math.min(wind, 60) * 0.18)
  })
  return (
    <group position={[3, 0, -1]}>
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.18, 0.32, 2.2, 8]} />
        <meshStandardMaterial color="#f2efe9" />
      </mesh>
      <group ref={b} position={[0, 2.3, 0.28]}>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation-z={(i * Math.PI) / 2}>
            <mesh position={[0, 0.75, 0]}>
              <boxGeometry args={[0.22, 1.5, 0.04]} />
              <meshStandardMaterial color="#d9534f" />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

function Clouds({ cover, dark, wind }) {
  const g = useRef()
  const n = Math.round((cover / 100) * 6)
  const items = useMemo(
    () => Array.from({ length: 6 }, (_, i) => ({ x: -8 + i * 3.2, y: 4.4 + (i % 3) * 0.7, z: -4 - (i % 2) * 3, s: 0.8 + (i % 3) * 0.3 })),
    []
  )
  useFrame((_, dt) => {
    g.current.children.forEach((c) => {
      c.position.x += Math.min(dt, 0.05) * (0.2 + wind * 0.02)
      if (c.position.x > 9) c.position.x = -9
    })
  })
  return (
    <group ref={g}>
      {items.slice(0, n).map((c, i) => (
        <group key={i} position={[c.x, c.y, c.z]} scale={c.s}>
          {[[0, 0, 0, 1], [1, -0.1, 0, 0.75], [-1, -0.1, 0, 0.8]].map(([x, y, z, r], k) => (
            <mesh key={k} position={[x, y, z]}>
              <sphereGeometry args={[r, 10, 8]} />
              <meshStandardMaterial color={dark ? '#69737f' : '#ffffff'} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

// Sky colour smooth badalta hai, kohra, bijli, camera ka halka hilna
function Rig({ env, win }) {
  const { scene, camera, pointer } = useThree()
  const fogc = useMemo(() => new THREE.Color(env.hor), [])
  const target = useMemo(() => new THREE.Color(), [])
  const amb = useRef()
  const flash = useRef(0)

  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05)
    target.set(env.hor)
    fogc.lerp(target, Math.min(dt * 2, 1))
    if (scene.fog) scene.fog.color.copy(fogc)
    camera.position.x += (pointer.x * 1.4 - camera.position.x) * 0.04
    camera.position.y += ((win ? 1.7 : 2.3) + pointer.y * 0.4 - camera.position.y) * 0.04
    camera.position.z += ((win ? 4.8 : 7) - camera.position.z) * 0.04
    camera.lookAt(0, 1.2, 0)
    if (env.thunder && Math.random() < dt * 0.2) flash.current = 1
    flash.current *= 0.88
    amb.current.intensity = (env.day ? 0.7 : 0.25) + flash.current * 2.5
  })

  return (
    <>
      <fog attach="fog" args={[env.hor, 8, env.fog ? 14 : env.smog ? 18 : 30]} />
      <ambientLight ref={amb} />
      <directionalLight position={[-4, 6, -3]} intensity={env.sun} />
    </>
  )
}

function Stars({ show, count }) {
  const pos = useMemo(() => {
    const a = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      a[i * 3] = (Math.random() - 0.5) * 30
      a[i * 3 + 1] = 2 + Math.random() * 10
      a[i * 3 + 2] = -8 - Math.random() * 8
    }
    return a
  }, [count])
  return (
    <points visible={show}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={pos} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color="#ffffff" size={0.08} fog={false} transparent opacity={0.9} />
    </points>
  )
}

// Ped: hawa ki speed ke hisaab se jhoomte hain
function Tree({ x, z, s = 1, wind }) {
  const g = useRef()
  useFrame((st) => {
    g.current.rotation.z = Math.sin(st.clock.elapsedTime * 1.4 + x) * (0.01 + Math.min(wind, 60) * 0.0025)
  })
  return (
    <group ref={g} position={[x, 0, z]} scale={s}>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.1, 0.14, 1, 6]} />
        <meshStandardMaterial color="#6b4a2f" />
      </mesh>
      <mesh position={[0, 1.5, 0]}>
        <coneGeometry args={[0.7, 1.4, 7]} />
        <meshStandardMaterial color="#2f7d46" />
      </mesh>
      <mesh position={[0, 2.2, 0]}>
        <coneGeometry args={[0.5, 1.1, 7]} />
        <meshStandardMaterial color="#38904f" />
      </mesh>
    </group>
  )
}

// Phone slow ho to khud quality gira deta hai
function FpsGuard({ onSlow }) {
  const r = useRef({ n: -60, s: 0 })
  useFrame((_, dt) => {
    const t = r.current
    t.n++
    if (t.n > 0) t.s += dt
    if (t.n === 120) {
      if (t.s / 120 > 1 / 38) onSlow()
      t.n = 0
      t.s = 0
    }
  })
  return null
}

export default function Scene({ env, low, win, onSlow }) {
  const count = low ? 500 : 1600
  return (
    <Canvas
      dpr={[1, low ? 1 : 1.75]}
      gl={{ alpha: true, antialias: !low, powerPreference: 'high-performance' }}
      camera={{ position: [0, 2.3, 7], fov: 50 }}
    >
      <Rig env={env} win={win} />
      {!low && <FpsGuard onSlow={onSlow} />}
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[9, 32]} />
        <meshStandardMaterial color={env.ground} />
      </mesh>
      <mesh position={[-4, 5.5, -7]} visible={env.sun > 0.3}>
        <sphereGeometry args={[0.8, 16, 12]} />
        <meshBasicMaterial color="#fff2b0" />
      </mesh>
      <mesh position={[4, 5.5, -7]} visible={!env.day}>
        <sphereGeometry args={[0.6, 16, 12]} />
        <meshBasicMaterial color="#e8eeff" fog={false} />
      </mesh>
      <Stars show={!env.day} count={low ? 150 : 350} />
      <Tree x={-5} z={-2} s={1.1} wind={env.wind} />
      <Tree x={-3.4} z={-4} s={0.9} wind={env.wind} />
      <Tree x={5.4} z={-3.4} wind={env.wind} />
      <Tree x={1.4} z={-5} s={0.8} wind={env.wind} />
      <Clouds cover={env.cover} dark={env.rain || env.thunder} wind={env.wind} />
      <Flower x={-1.4} wilt={env.wilt} />
      <Flower x={-0.4} wilt={env.wilt} phase={1.3} height={1.1} />
      <Windmill wind={env.wind} />
      {(env.rain || env.snow) && (
        <Particles key={count + (env.snow ? 's' : 'r')} count={count} kind={env.snow ? 'snow' : 'rain'} wind={env.wind} level={env.level} />
      )}
    </Canvas>
  )
}