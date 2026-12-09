import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

// Optimized Rain / Snow: updates only active particles
function Particles({ count, kind, wind, level }) {
  const ref = useRef()
  const pos = useMemo(() => {
    const a = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      a[i * 3] = (Math.random() - 0.5) * 16
      a[i * 3 + 1] = Math.random() * 9.5
      a[i * 3 + 2] = (Math.random() - 0.5) * 12 - 1
    }
    return a
  }, [count])

  useFrame((_, dt) => {
    if (!ref.current) return
    dt = Math.min(dt, 0.05)
    const g = ref.current.geometry
    const a = g.attributes.position.array
    const active = Math.max(0, Math.min(count, Math.floor(count * level)))
    const fall = kind === 'snow' ? 1.35 : 13
    const dx = wind * (kind === 'snow' ? 0.022 : 0.062) * dt * 6
    for (let i = 0; i < active; i++) {
      const j = i * 3
      a[j + 1] -= fall * dt
      a[j] += dx
      if (a[j + 1] < 0) a[j + 1] = 9.5
      if (a[j] > 8) a[j] = -8
      if (a[j] < -8) a[j] = 8
    }
    g.attributes.position.needsUpdate = true
    g.setDrawRange(0, active)
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={pos} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        color={kind === 'snow' ? '#ffffff' : '#c4e6ff'}
        size={kind === 'snow' ? 0.095 : 0.058}
        transparent
        opacity={0.85}
        depthWrite={false}
      />
    </points>
  )
}

// Night Fireflies on clear, warm, calm evenings
function Fireflies({ show, low }) {
  const ref = useRef()
  const count = low ? 18 : 40
  const base = useMemo(() => {
    const a = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      a[i * 3] = (Math.random() - 0.5) * 9
      a[i * 3 + 1] = 0.4 + Math.random() * 2.2
      a[i * 3 + 2] = (Math.random() - 0.5) * 5 - 1
    }
    return a
  }, [count])
  const pos = useMemo(() => new Float32Array(base), [base])

  useFrame((st) => {
    if (!show || !ref.current) return
    const t = st.clock.elapsedTime
    const a = ref.current.geometry.attributes.position.array
    for (let i = 0; i < count; i++) {
      const j = i * 3
      a[j] = base[j] + Math.sin(t * 0.9 + i) * 0.35
      a[j + 1] = base[j + 1] + Math.cos(t * 1.3 + i * 1.7) * 0.25
    }
    ref.current.geometry.attributes.position.needsUpdate = true
  })

  if (!show) return null
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={pos} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color="#ffe875" size={0.12} transparent opacity={0.9} depthWrite={false} fog={false} />
    </points>
  )
}

// Flowers wilt under extreme heat/UV + proper GPU cleanup
function Flower({ x, z = 0.6, wilt, wind, phase = 0, height = 1.4, color = '#ff6fa5' }) {
  const stem = useRef()
  const head = useRef()
  const w = useRef(0)
  const petal = useMemo(() => new THREE.MeshStandardMaterial({ color }), [color])
  const fresh = useMemo(() => new THREE.Color(color), [color])
  const dry = useMemo(() => new THREE.Color('#8b6b4a'), [])

  useEffect(() => () => petal.dispose(), [petal])

  useFrame((s, dt) => {
    dt = Math.min(dt, 0.05)
    w.current += (wilt - w.current) * Math.min(dt * 1.5, 1)
    const t = s.clock.elapsedTime + phase
    const sway = (0.03 + Math.min(wind, 50) * 0.0025) * (1 - w.current * 0.6)
    stem.current.rotation.z = -w.current * 0.65 + Math.sin(t * 1.8) * sway
    head.current.rotation.z = -w.current * 1.0
    head.current.scale.setScalar(1 - w.current * 0.3)
    petal.color.copy(fresh).lerp(dry, w.current)
  })

  return (
    <group position={[x, 0, z]}>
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
      <mesh position={[0, 2.32, 0]}>
        <coneGeometry args={[0.24, 0.36, 8]} />
        <meshStandardMaterial color="#d9534f" />
      </mesh>
      <group ref={b} position={[0, 2.26, 0.28]}>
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
    () => Array.from({ length: 6 }, (_, i) => ({ x: -8 + i * 3.2, y: 4.5 + (i % 3) * 0.65, z: -4 - (i % 2) * 3, s: 0.8 + (i % 3) * 0.3 })),
    []
  )
  useFrame((_, dt) => {
    if (!g.current) return
    dt = Math.min(dt, 0.05)
    g.current.children.forEach((c) => {
      c.position.x += dt * (0.2 + wind * 0.02)
      if (c.position.x > 9.5) c.position.x = -9.5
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

// Dynamic Sun/Moon Orbital Path synced with selected hour
function Celestial({ env }) {
  const sunRef = useRef()
  const moonRef = useRef()

  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05)
    const dayRatio = Math.max(0, Math.min(1, (env.hour - 6) / 12))
    const angle = dayRatio * Math.PI
    const targetSunX = -Math.cos(angle) * 5.2
    const targetSunY = 1.6 + Math.sin(angle) * 4.4

    if (sunRef.current) {
      sunRef.current.position.x += (targetSunX - sunRef.current.position.x) * Math.min(dt * 3, 1)
      sunRef.current.position.y += (targetSunY - sunRef.current.position.y) * Math.min(dt * 3, 1)
    }

    const nightHour = env.hour >= 18 ? env.hour - 18 : env.hour + 6
    const nightRatio = Math.max(0, Math.min(1, nightHour / 12))
    const mAngle = nightRatio * Math.PI
    const targetMoonX = -Math.cos(mAngle) * 4.8
    const targetMoonY = 2.0 + Math.sin(mAngle) * 3.8

    if (moonRef.current) {
      moonRef.current.position.x += (targetMoonX - moonRef.current.position.x) * Math.min(dt * 3, 1)
      moonRef.current.position.y += (targetMoonY - moonRef.current.position.y) * Math.min(dt * 3, 1)
    }
  })

  return (
    <>
      <group ref={sunRef} position={[-3.5, 5.2, -7.5]} visible={env.sun > 0.25}>
        <mesh>
          <sphereGeometry args={[0.78, 16, 12]} />
          <meshBasicMaterial color={env.golden ? '#ffbe6b' : '#fff2b0'} fog={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[1.3, 16, 12]} />
          <meshBasicMaterial color={env.golden ? '#ff8b4d' : '#ffe484'} transparent opacity={0.22} depthWrite={false} fog={false} />
        </mesh>
      </group>

      <group ref={moonRef} position={[3.5, 5.2, -7.8]} visible={!env.day}>
        <mesh>
          <sphereGeometry args={[0.6, 16, 12]} />
          <meshBasicMaterial color="#eaf1ff" fog={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[1.0, 16, 12]} />
          <meshBasicMaterial color="#9fc5ff" transparent opacity={0.18} depthWrite={false} fog={false} />
        </mesh>
      </group>
    </>
  )
}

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
    camera.position.x += (pointer.x * 1.3 - camera.position.x) * 0.04
    camera.position.y += ((win ? 1.7 : 2.3) + pointer.y * 0.38 - camera.position.y) * 0.04
    camera.position.z += ((win ? 4.8 : 7.2) - camera.position.z) * 0.04
    camera.lookAt(0, 1.25, 0)
    if (env.thunder && Math.random() < dt * 0.22) flash.current = 1
    flash.current *= 0.88
    amb.current.intensity = (env.day ? 0.72 : 0.28) + flash.current * 2.5
  })

  return (
    <>
      <fog attach="fog" args={[env.hor, 8, env.fog ? 14 : env.smog ? 18 : 30]} />
      <ambientLight ref={amb} />
      <directionalLight
        position={[-4, 6, -2]}
        intensity={env.day ? Math.max(0.4, env.sun) : 0.3}
        color={env.golden ? '#ffc085' : env.day ? '#fff9eb' : '#9dc2ff'}
      />
    </>
  )
}

function Stars({ show, count }) {
  const pos = useMemo(() => {
    const a = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      a[i * 3] = (Math.random() - 0.5) * 30
      a[i * 3 + 1] = 2.2 + Math.random() * 10
      a[i * 3 + 2] = -8 - Math.random() * 8
    }
    return a
  }, [count])
  return (
    <points visible={show}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={pos} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color="#ffffff" size={0.08} fog={false} transparent opacity={0.9} depthWrite={false} />
    </points>
  )
}

function Tree({ x, z, s = 1, wind, snow }) {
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
        <meshStandardMaterial color={snow ? '#cfe0eb' : '#2f7d46'} />
      </mesh>
      <mesh position={[0, 2.2, 0]}>
        <coneGeometry args={[0.5, 1.1, 7]} />
        <meshStandardMaterial color={snow ? '#edf5fa' : '#38904f'} />
      </mesh>
    </group>
  )
}

function FpsGuard({ onSlow }) {
  const r = useRef({ n: -60, s: 0 })
  useFrame((_, dt) => {
    const t = r.current
    t.n++
    if (t.n > 0) t.s += dt
    if (t.n === 120) {
      if (t.s / 120 > 1 / 36) onSlow()
      t.n = 0
      t.s = 0
    }
  })
  return null
}

export default function Scene({ env, low, win, onSlow }) {
  const count = low ? 450 : 1400
  const clearNight = !env.day && !env.rain && !env.fog && env.cover < 75
  const showFireflies = clearNight && env.wind < 22 && (env.temp ?? 20) >= 12

  return (
    <Canvas
      dpr={[1, low ? 1 : 1.5]}
      gl={{ alpha: true, antialias: !low, powerPreference: low ? 'low-power' : 'default' }}
      camera={{ position: [0, 2.3, 7.2], fov: 50 }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (e) => e.preventDefault(), false)
      }}
    >
      <Rig env={env} win={win} />
      {!low && <FpsGuard onSlow={onSlow} />}
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[10, 32]} />
        <meshStandardMaterial color={env.ground} />
      </mesh>

      <Celestial env={env} />
      <Stars show={clearNight} count={low ? 140 : 320} />
      <Fireflies show={showFireflies} low={low} />

      <Tree x={-5} z={-2} s={1.1} wind={env.wind} snow={env.snow} />
      <Tree x={-3.4} z={-4} s={0.9} wind={env.wind} snow={env.snow} />
      <Tree x={5.4} z={-3.4} wind={env.wind} snow={env.snow} />
      <Tree x={1.4} z={-5} s={0.8} wind={env.wind} snow={env.snow} />
      <Clouds cover={env.cover} dark={env.rain || env.thunder} wind={env.wind} />

      <Flower x={-1.4} wilt={env.wilt} wind={env.wind} color="#ff6fa5" />
      <Flower x={-0.4} wilt={env.wilt} wind={env.wind} phase={1.3} height={1.1} color="#ffb347" />
      <Windmill wind={env.wind} />

      {(env.rain || env.snow) && (
        <Particles
          key={count + (env.snow ? 's' : 'r')}
          count={count}
          kind={env.snow ? 'snow' : 'rain'}
          wind={env.wind}
          level={env.level}
        />
      )}
    </Canvas>
  )
}