// Bina kisi audio file ke: browser khud barish, hawa aur bijli ki awaaz banata hai
let ctx, rain, wind, master, timer

function noise(c) {
  const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const s = c.createBufferSource()
  s.buffer = b
  s.loop = true
  return s
}

function layer(c, type, freq, out) {
  const s = noise(c), f = c.createBiquadFilter(), g = c.createGain()
  f.type = type
  f.frequency.value = freq
  g.gain.value = 0
  s.connect(f); f.connect(g); g.connect(out)
  s.start()
  return g
}

function rumble() {
  if (!ctx || ctx.state !== 'running') return
  const s = noise(ctx), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime
  f.type = 'lowpass'
  f.frequency.value = 160
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(0.9, t + 0.1)
  g.gain.exponentialRampToValueAtTime(0.001, t + 2.5)
  s.connect(f); f.connect(g); g.connect(master)
  s.start(t)
  s.stop(t + 2.6)
}

export function startSound() {
  if (ctx) return ctx.resume()
  ctx = new (window.AudioContext || window.webkitAudioContext)()
  master = ctx.createGain()
  master.gain.value = 0.6
  master.connect(ctx.destination)
  rain = layer(ctx, 'highpass', 1200, master)
  wind = layer(ctx, 'lowpass', 500, master)
}

export function stopSound() {
  clearInterval(timer)
  ctx?.suspend()
}

export function updateSound(env) {
  if (!ctx) return
  const t = ctx.currentTime
  rain.gain.setTargetAtTime(env.rain ? 0.05 + env.level * 0.25 : 0, t, 0.5)
  wind.gain.setTargetAtTime(Math.min(env.wind / 60, 1) * 0.35, t, 0.5)
  clearInterval(timer)
  if (env.thunder) timer = setInterval(rumble, 6000 + Math.random() * 5000)
}