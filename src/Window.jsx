import { useEffect, useRef } from 'react'

// Khidki mode: frame + sheeshe par phisalti boondein (half-resolution canvas, halka)
export default function Window({ rain, low }) {
  const ref = useRef()
  useEffect(() => {
    if (!rain) return
    const c = ref.current, x = c.getContext('2d')
    let w, h, raf
    const fit = () => { w = c.width = (innerWidth / 2) | 0; h = c.height = (innerHeight / 2) | 0 }
    fit()
    addEventListener('resize', fit)
    const drops = Array.from({ length: low ? 18 : 42 }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 2 + Math.random() * 4, v: 0 }))
    const loop = () => {
      x.clearRect(0, 0, w, h)
      for (const d of drops) {
        if (Math.random() < 0.012) d.v = 0.6 + Math.random() * 1.6
        d.y += d.v
        d.v *= 0.97
        if (d.y > h + 10) { d.y = -10; d.x = Math.random() * w }
        const g = x.createRadialGradient(d.x - d.r * 0.3, d.y - d.r * 0.3, 0, d.x, d.y, d.r)
        g.addColorStop(0, 'rgba(255,255,255,.6)')
        g.addColorStop(1, 'rgba(255,255,255,.08)')
        x.fillStyle = g
        x.beginPath()
        x.ellipse(d.x, d.y, d.r, d.r * 1.3, 0, 0, 7)
        x.fill()
      }
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', fit) }
  }, [rain, low])

  return (
    <div className="win" aria-hidden="true">
      <canvas ref={ref} />
      <i className="mh" />
      <i className="mv" />
    </div>
  )
}