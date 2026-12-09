import { useEffect, useMemo, useState } from 'react'
import Scene from './Scene'
import { startSound, stopSound, updateSound } from './sound'

const DEFAULT_PLACE = { name: 'Moradabad', lat: 28.8386, lon: 78.7733 }
const FALLBACK = { t: '', code: 0, temp: 28, feels: 28, hum: 50, wind: 8, precip: 0, cloud: 20, day: 1, uv: 5 }

const label = (c) =>
  c === 0 ? 'Saaf aasman'
  : c <= 3 ? 'Baadal chhaye hain'
  : c === 45 || c === 48 ? 'Kohra'
  : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) ? 'Rimjhim barish'
  : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'Baraf girti hui'
  : c >= 95 ? 'Bijli ke saath toofan'
  : 'Mausam badal raha hai'

function buildEnv(w) {
  const c = w.code
  const rain = (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95
  const snow = (c >= 71 && c <= 77) || c === 85 || c === 86
  const fog = c === 45 || c === 48
  const day = !!w.day
  const wet = rain || snow
  const wilt = day && !wet ? Math.min(1, Math.max(0, (w.temp - 32) / 10, (w.uv - 6) / 6)) : 0
  return {
    rain, snow, fog, day, wilt,
    thunder: c >= 95,
    cover: w.cloud,
    wind: Math.min(w.wind, 70),
    level: rain ? Math.min(1, 0.3 + w.precip / 5) : snow ? 0.6 : 0,
    sun: day && !wet ? 1.2 - w.cloud / 150 : 0,
    sky: !day ? '#0b1530' : wet ? '#56657a' : fog ? '#b9c1c9' : w.cloud > 60 ? '#8fa3b8' : '#6cb8ff',
    ground: snow ? '#e6eef3' : day ? '#4f9d58' : '#1f4a2c',
  }
}

function hint(e) {
  if (e.thunder) return 'Bijli kadak rahi hai, andar raho ⚡'
  if (e.rain) return 'Chhatri saath le jao ☔'
  if (e.snow) return 'Garam kapde pehno ❄️'
  if (e.wilt > 0.5) return 'Tez dhoop! Phool murjha raha hai 🥀'
  if (e.wind > 30) return 'Hawa tez hai, windmill full speed 🌬️'
  return e.day ? 'Mausam badhiya hai 🌼' : 'Shaant raat 🌙'
}

const icon = (e) =>
  e.thunder ? '⛈️' : e.rain ? '🌧️' : e.snow ? '❄️' : e.fog ? '🌫️' : !e.day ? '🌙' : e.cover > 60 ? '☁️' : e.wilt > 0.5 ? '🔥' : '☀️'

export default function App() {
  const [place, setPlace] = useState(DEFAULT_PLACE)
  const [fc, setFc] = useState(null) // agle 24 ghante
  const [off, setOff] = useState(0) // slider: kitne ghante aage
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [snd, setSnd] = useState(false)
  const [low, setLow] = useState(
    () => matchMedia('(max-width:600px)').matches || (navigator.hardwareConcurrency || 8) <= 4
  )

  useEffect(() => {
    const ac = new AbortController()
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m` +
      `&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,cloud_cover,wind_speed_10m,is_day,uv_index` +
      `&forecast_days=2&timezone=auto`
    fetch(url, { signal: ac.signal })
      .then((r) => r.json())
      .then((d) => {
        const c = d.current, h = d.hourly
        const i0 = Math.max(0, h.time.findIndex((t) => t.slice(0, 13) === c.time.slice(0, 13)))
        const list = Array.from({ length: 24 }, (_, k) => {
          const i = Math.min(i0 + k, h.time.length - 1)
          return {
            t: h.time[i], code: h.weather_code[i], temp: h.temperature_2m[i], feels: h.apparent_temperature[i],
            hum: h.relative_humidity_2m[i], wind: h.wind_speed_10m[i], precip: h.precipitation[i],
            cloud: h.cloud_cover[i], day: h.is_day[i], uv: h.uv_index[i] ?? 0,
          }
        })
        list[0] = { ...list[0], code: c.weather_code, temp: c.temperature_2m, feels: c.apparent_temperature,
          hum: c.relative_humidity_2m, wind: c.wind_speed_10m, precip: c.precipitation, cloud: c.cloud_cover, day: c.is_day }
        setFc(list); setOff(0); setErr('')
      })
      .catch((e) => e.name !== 'AbortError' && setErr('Internet check karo'))
    return () => ac.abort()
  }, [place])

  async function search(e) {
    e.preventDefault()
    if (!q.trim()) return
    try {
      const r = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(q)}`
      ).then((r) => r.json())
      const p = r.results?.[0]
      if (!p) return setErr('Shehar nahi mila, doosra naam try karo')
      setPlace({ name: p.name, lat: p.latitude, lon: p.longitude })
      setQ('')
    } catch {
      setErr('Internet check karo')
    }
  }

  const locate = () =>
    navigator.geolocation?.getCurrentPosition((p) =>
      setPlace({ name: 'Meri location', lat: p.coords.latitude, lon: p.coords.longitude })
    )

  const w = fc ? fc[off] : null
  const d = w || FALLBACK
  const env = useMemo(() => buildEnv(d), [w])

  useEffect(() => { snd ? updateSound(env) : stopSound() }, [snd, env])
  const toggleSound = () => { if (!snd) startSound(); setSnd(!snd) }

  const when = !w ? '' : off === 0 ? 'Abhi' : (w.t.slice(0, 10) === fc[0].t.slice(0, 10) ? 'Aaj ' : 'Kal ') + w.t.slice(11, 16)

  return (
    <div className={low ? 'app low' : 'app'}>
      <div className="canvas">
        <Scene env={env} low={low} onSlow={() => setLow(true)} />
      </div>

      <header className="glass bar">
        <form onSubmit={search}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Shehar dhoondo" aria-label="Shehar" />
        </form>
        <button onClick={locate} aria-label="Meri location">📍</button>
        <button onClick={toggleSound} aria-label="Awaaz on ya off">{snd ? '🔊' : '🔇'}</button>
        <button onClick={() => setLow(!low)} aria-label="Quality badlo">{low ? 'Lite' : 'HD'}</button>
      </header>

      <main className="glass card">
        <div className="top">
          <div>
            <p className="place">{place.name}</p>
            <h1>{w ? Math.round(d.temp) : '--'}°</h1>
          </div>
          <span className="big" aria-hidden="true">{icon(env)}</span>
        </div>
        <p className="cond">{w ? label(d.code) : 'Load ho raha hai…'}</p>
        <p className="hint">{err || hint(env)}</p>
        <div className="time">
          <span>{when}</span>
          <input type="range" min="0" max="23" value={off} onChange={(e) => setOff(+e.target.value)} disabled={!fc} aria-label="Agle 24 ghante" />
        </div>
        <div className="chips">
          <div>Mehsoos<b>{Math.round(d.feels)}°</b></div>
          <div>Nami<b>{d.hum}%</b></div>
          <div>Hawa<b>{Math.round(d.wind)} km/h</b></div>
          <div>UV<b>{Math.round(d.uv)}</b></div>
        </div>
      </main>
    </div>
  )
}