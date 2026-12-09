export const DEFAULT_PLACE = { name: 'Moradabad', region: 'Uttar Pradesh, IN', lat: 28.8386, lon: 78.7733 }

export const DEMO_PRESETS = {
  live: null,
  sunny: { t: '2026-06-15T14:00', code: 0, temp: 40, feels: 44, hum: 26, wind: 11, precip: 0, rainProb: 0, cloud: 8, day: 1, uv: 10, dir: 290, pressure: 1006, visibility: 10000, dew: 16 },
  monsoon: { t: '2026-07-20T16:00', code: 63, temp: 26, feels: 29, hum: 90, wind: 22, precip: 4.5, rainProb: 92, cloud: 94, day: 1, uv: 2, dir: 140, pressure: 1001, visibility: 4200, dew: 24 },
  storm: { t: '2026-08-12T20:00', code: 95, temp: 22, feels: 21, hum: 95, wind: 48, precip: 7.2, rainProb: 98, cloud: 100, day: 0, uv: 0, dir: 210, pressure: 993, visibility: 2100, dew: 21 },
  snow: { t: '2026-12-24T11:00', code: 73, temp: -2, feels: -7, hum: 82, wind: 19, precip: 2.8, rainProb: 85, cloud: 88, day: 1, uv: 2, dir: 350, pressure: 1018, visibility: 2800, dew: -4 },
  night: { t: '2026-10-15T22:00', code: 0, temp: 21, feels: 21, hum: 58, wind: 7, precip: 0, rainProb: 5, cloud: 10, day: 0, uv: 0, dir: 45, pressure: 1015, visibility: 15000, dew: 12 },
}

export const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

export const ls = {
  get: (k, d) => {
    try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d }
  },
  set: (k, v) => {
    try { localStorage.setItem(k, JSON.stringify(v)) } catch {}
  },
}

export const isRainCode = (c) => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95

export const weatherLabel = (c) =>
  c === 0 ? 'Clear Sky'
  : c === 1 ? 'Mainly Clear'
  : c === 2 ? 'Partly Cloudy'
  : c === 3 ? 'Overcast'
  : c === 45 || c === 48 ? 'Dense Fog'
  : (c >= 51 && c <= 57) ? 'Light Drizzle'
  : (c >= 61 && c <= 67) || (c >= 80 && c <= 82) ? 'Rain Showers'
  : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'Snowfall'
  : c >= 95 ? 'Thunderstorm'
  : 'Changing Weather'

export function buildEnv(w, aqiVal) {
  const c = w.code
  const hour = w.t ? Number(w.t.slice(11, 13)) : (w.day ? 13 : 22)
  const rain = isRainCode(c)
  const snow = (c >= 71 && c <= 77) || c === 85 || c === 86
  const fog = c === 45 || c === 48
  const day = !!w.day
  const wet = rain || snow
  const golden = day && !wet && !fog && (hour <= 6 || hour >= 17)
  const wilt = day && !wet ? Math.min(1, Math.max(0, (w.temp - 32) / 9, (w.uv - 6) / 6)) : 0

  const [top, hor] = !day
    ? (c >= 95 ? ['#040712', '#171f38'] : ['#050b1e', '#1a2c58'])
    : snow ? ['#7f93a8', '#d8e3ee']
    : c >= 95 ? ['#273244', '#5c6b7e']
    : wet ? ['#3b4a5c', '#7c8ea1']
    : fog ? ['#9da8b4', '#d4dade']
    : golden ? ['#29467e', '#f59e6c']
    : w.cloud > 65 ? ['#637c99', '#b2c3d6']
    : ['#267de0', '#9fd7ff']

  return {
    rain, snow, fog, day, golden, wilt, top, hor, hour,
    smog: (aqiVal ?? 0) > 150,
    thunder: c >= 95,
    cover: w.cloud,
    wind: Math.min(w.wind, 70),
    temp: w.temp,
    level: rain ? Math.min(1, 0.32 + (w.precip || 1) / 5) : snow ? 0.65 : 0,
    sun: day && !wet ? Math.max(0.25, 1.25 - w.cloud / 150) : 0,
    ground: snow ? '#dce7f0' : day ? (golden ? '#4e8a4c' : '#4a9854') : '#193d25',
  }
}

export function getSmartHint(e) {
  if (e.thunder) return { type: 'storm', text: 'Lightning active — stay indoors and avoid open areas' }
  if (e.rain) return { type: 'rain', text: 'Rain expected — carry an umbrella before heading out' }
  if (e.snow) return { type: 'snow', text: 'Snowfall outside — layer up with warm winter gear' }
  if (e.wilt > 0.5) return { type: 'heat', text: 'Intense heat & UV — stay hydrated, flowers are wilting' }
  if (e.wind > 30) return { type: 'wind', text: 'Gusty winds — windmill running at peak speed' }
  if (e.golden) return { type: 'golden', text: 'Golden hour light — great moment for outdoor photos' }
  return e.day
    ? { type: 'clear', text: 'Pleasant outdoor conditions right now' }
    : { type: 'night', text: 'Calm night skies — fireflies active on clear evenings' }
}

export function getAqiInfo(a) {
  if (a == null) return { label: 'Loading', color: '#94a3b8' }
  if (a <= 50) return { label: 'Good', color: '#4ade80' }
  if (a <= 100) return { label: 'Moderate', color: '#facc15' }
  if (a <= 150) return { label: 'Sensitive', color: '#fb923c' }
  if (a <= 200) return { label: 'Unhealthy', color: '#f87171' }
  if (a <= 300) return { label: 'Very Unhealthy', color: '#c084fc' }
  return { label: 'Hazardous', color: '#e11d48' }
}

export function getDewComfort(dew) {
  if (dew == null) return 'Normal'
  if (dew < 10) return 'Crisp & Dry'
  if (dew < 16) return 'Comfortable'
  if (dew < 20) return 'Slightly Humid'
  if (dew < 24) return 'Muggy'
  return 'Oppressive'
}

export function getMoonPhase(date = new Date()) {
  const synodic = 29.53058867
  const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14, 0)
  const diffDays = (date.getTime() - knownNewMoon) / 86400000
  const cycle = ((diffDays % synodic) + synodic) % synodic
  const ratio = cycle / synodic
  const illumination = Math.round(((1 - Math.cos(ratio * 2 * Math.PI)) / 2) * 100)

  const phases = [
    ['New Moon', '🌑'],
    ['Waxing Crescent', '🌒'],
    ['First Quarter', '🌓'],
    ['Waxing Gibbous', '🌔'],
    ['Full Moon', '🌕'],
    ['Waning Gibbous', '🌖'],
    ['Last Quarter', '🌗'],
    ['Waning Crescent', '🌘'],
  ]
  const idx = Math.floor((ratio * 8 + 0.5) % 8)
  return { name: phases[idx][0], icon: phases[idx][1], illumination }
}

export function getAlerts(d, env, aqiVal) {
  const alerts = []
  if (env.thunder) alerts.push({ level: 'danger', title: 'Thunderstorm Alert', desc: 'Lightning & gusty winds detected.' })
  if (d.temp >= 39) alerts.push({ level: 'danger', title: 'Heatwave Advisory', desc: 'Avoid peak afternoon sun & hydrate.' })
  if ((aqiVal ?? 0) > 150) alerts.push({ level: 'warn', title: 'Poor Air Quality', desc: `US AQI is ${aqiVal}. Consider wearing a mask outdoors.` })
  if (d.uv >= 8 && env.day && !env.rain) alerts.push({ level: 'warn', title: 'Extreme UV Index', desc: 'Use SPF 30+ sunscreen and sunglasses.' })
  if (env.fog || (d.visibility ?? 10000) < 1500) alerts.push({ level: 'info', title: 'Low Visibility', desc: 'Use fog lights and drive carefully.' })
  if (d.temp <= 2) alerts.push({ level: 'info', title: 'Freezing Conditions', desc: 'Watch for frost and icy patches.' })
  return alerts.slice(0, 2)
}

export function getActivityScores(d, env, aqiVal) {
  const clamp = (v) => Math.max(5, Math.min(100, Math.round(v)))
  const visKm = (d.visibility ?? 10000) / 1000
  const aqi = aqiVal ?? 50

  let run = 100
  if (env.rain || env.snow) run -= 48
  if (env.thunder) run -= 40
  if (d.temp > 30) run -= (d.temp - 30) * 4.5
  if (d.temp < 8) run -= (8 - d.temp) * 3.5
  if (aqi > 100) run -= (aqi - 100) * 0.45
  if (d.hum > 80) run -= 12

  let drive = 100
  if (env.thunder) drive -= 40
  if (env.rain) drive -= 22
  if (env.snow) drive -= 38
  if (env.fog || visKm < 3) drive -= 35
  if (d.wind > 40) drive -= 15

  let star = 100 - d.cloud * 0.85
  if (env.rain || env.snow || env.fog) star -= 50
  if (aqi > 150) star -= 20
  if (env.day) star = Math.min(star, 35)

  let dry = 100
  if (env.rain || env.snow) dry = 8
  else {
    dry -= Math.max(0, d.hum - 45) * 1.15
    dry += Math.min(18, d.wind * 0.6)
    if (!env.day) dry -= 28
    if (d.cloud > 75) dry -= 15
  }

  const tag = (s) => (s >= 75 ? 'Great' : s >= 45 ? 'Fair' : 'Poor')
  const color = (s) => (s >= 75 ? '#4ade80' : s >= 45 ? '#facc15' : '#f87171')

  return [
    { key: 'run', label: 'Running', score: clamp(run), note: env.rain ? 'Wet paths' : aqi > 150 ? 'High AQI' : d.temp > 33 ? 'Too hot' : 'Good air' },
    { key: 'drive', label: 'Driving', score: clamp(drive), note: visKm < 3 ? 'Low visibility' : env.rain ? 'Slippery roads' : 'Clear roads' },
    { key: 'star', label: 'Stargazing', score: clamp(star), note: env.day ? 'Wait for dusk' : d.cloud > 50 ? 'Cloudy sky' : 'Clear view' },
    { key: 'dry', label: 'Laundry', score: clamp(dry), note: env.rain ? 'Keep indoors' : d.hum > 75 ? 'Slow drying' : 'Fast drying' },
  ].map((item) => ({ ...item, tag: tag(item.score), color: color(item.score) }))
}

export function getOutfitAdvice(d, env) {
  const list = []
  if (env.rain) list.push({ icon: 'umbrella', text: 'Umbrella or rain shell' })
  if (d.temp <= 10) list.push({ icon: 'shirt', text: 'Warm jacket & layers' })
  else if (d.temp <= 18) list.push({ icon: 'shirt', text: 'Light hoodie or sweater' })
  else if (d.temp >= 31) list.push({ icon: 'shirt', text: 'Breathable cotton wear' })
  if (d.uv >= 6 && env.day && !env.rain) list.push({ icon: 'glasses', text: 'Sunglasses & SPF 30+' })
  if (env.wind > 30) list.push({ icon: 'wind', text: 'Windbreaker recommended' })
  return list.length ? list : [{ icon: 'shirt', text: 'Comfortable casual wear' }]
}

export function getSunProgress(riseStr, setStr, curStr) {
  const toMin = (s) => {
    if (!s) return 0
    const [h, m] = s.split(':').map(Number)
    return h * 60 + (m || 0)
  }
  const rise = toMin(riseStr)
  const set = toMin(setStr)
  const cur = toMin(curStr)
  if (!set || set <= rise) return { pct: 0.5, daylight: '--', remaining: '--' }
  const total = set - rise
  const pct = Math.max(0, Math.min(1, (cur - rise) / total))
  const dH = Math.floor(total / 60)
  const dM = total % 60
  let remaining = 'Nighttime'
  if (cur >= rise && cur <= set) {
    const left = set - cur
    remaining = `${Math.floor(left / 60)}h ${left % 60}m left`
  } else if (cur < rise) {
    const left = rise - cur
    remaining = `Sunrise in ${Math.floor(left / 60)}h ${left % 60}m`
  }
  return { pct, daylight: `${dH}h ${dM}m`, remaining }
}

// Client-side Canvas PNG Snapshot Exporter (with older browser roundRect fallback)
export function downloadWeatherCard({ place, d, env, unit, windUnit, aqiVal, moon, hiLo, dateLabel }) {
  const canvas = document.createElement('canvas')
  canvas.width = 900
  canvas.height = 1120
  const ctx = canvas.getContext('2d')

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height)
  grad.addColorStop(0, env.top)
  grad.addColorStop(1, env.hor)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const orb = ctx.createRadialGradient(720, 200, 20, 720, 200, 260)
  orb.addColorStop(0, env.day ? 'rgba(255,242,176,0.45)' : 'rgba(180,210,255,0.35)')
  orb.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = orb
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const drawRounded = (x, y, w, h, r) => {
    ctx.beginPath()
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, r)
    } else {
      ctx.moveTo(x + r, y)
      ctx.lineTo(x + w - r, y)
      ctx.quadraticCurveTo(x + w, y, x + w, y + r)
      ctx.lineTo(x + w, y + h - r)
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
      ctx.lineTo(x + r, y + h)
      ctx.quadraticCurveTo(x, y + h, x, y + h - r)
      ctx.lineTo(x, y + r)
      ctx.quadraticCurveTo(x, y, x + r, y)
    }
    ctx.closePath()
  }

  drawRounded(64, 72, 772, 976, 48)
  ctx.fillStyle = 'rgba(255,255,255,0.14)'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(255,255,255,0.32)'
  ctx.stroke()

  ctx.fillStyle = '#ffffff'
  ctx.font = '600 28px system-ui, -apple-system, sans-serif'
  ctx.fillText('RIMJHIM · 3D WEATHER', 120, 148)

  ctx.font = '700 54px system-ui, -apple-system, sans-serif'
  ctx.fillText(place.name, 120, 232)

  ctx.fillStyle = 'rgba(255,255,255,0.82)'
  ctx.font = '400 26px system-ui, -apple-system, sans-serif'
  ctx.fillText(
    dateLabel || new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
    120,
    274
  )

  const T = (v) => Math.round(unit === 'F' ? (v * 9) / 5 + 32 : v)
  const W = (v) => (windUnit === 'mph' ? `${Math.round(v * 0.621371)} mph` : `${Math.round(v)} km/h`)

  ctx.fillStyle = '#ffffff'
  ctx.font = '200 190px system-ui, -apple-system, sans-serif'
  ctx.fillText(`${T(d.temp)}°`, 112, 495)

  ctx.font = '600 40px system-ui, -apple-system, sans-serif'
  ctx.fillText(weatherLabel(d.code), 120, 562)

  if (hiLo) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ctx.font = '500 28px system-ui, -apple-system, sans-serif'
    ctx.fillText(`H: ${T(hiLo.hi)}°   L: ${T(hiLo.lo)}°   ·   Feels like ${T(d.feels)}°`, 120, 610)
  }

  const boxes = [
    ['HUMIDITY', `${d.hum}%`],
    ['WIND', W(d.wind)],
    ['US AQI', aqiVal != null ? `${aqiVal} · ${getAqiInfo(aqiVal).label}` : 'Today Live Only'],
    ['MOON', `${moon.name} (${moon.illumination}%)`],
  ]

  boxes.forEach(([lbl, val], i) => {
    const col = i % 2
    const row = Math.floor(i / 2)
    const bx = 120 + col * 340
    const by = 675 + row * 140
    drawRounded(bx, by, 316, 114, 26)
    ctx.fillStyle = 'rgba(255,255,255,0.14)'
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.72)'
    ctx.font = '700 20px system-ui, -apple-system, sans-serif'
    ctx.fillText(lbl, bx + 26, by + 42)
    ctx.fillStyle = '#ffffff'
    ctx.font = '600 28px system-ui, -apple-system, sans-serif'
    ctx.fillText(val, bx + 26, by + 86)
  })

  ctx.fillStyle = 'rgba(255,255,255,0.72)'
  ctx.font = '500 22px system-ui, -apple-system, sans-serif'
  ctx.fillText('Live Interactive 3D Forecast · Rimjhim', 120, 1005)

  const link = document.createElement('a')
  link.download = `rimjhim-${place.name.toLowerCase().replace(/\s+/g, '-')}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}