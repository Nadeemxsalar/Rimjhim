import { useEffect, useMemo, useState } from 'react'
import {
  Search, LocateFixed, Volume2, VolumeX, Zap, Sparkles, AppWindow, Thermometer, Droplets, Wind, Sun,
  Moon, Cloud, CloudSun, CloudMoon, CloudRain, CloudLightning, CloudSnow, CloudFog, Umbrella, Snowflake, Flower2,
  Star, Share2, Navigation2, Sunrise, Sunset, Gauge, Shirt, Glasses,
} from 'lucide-react'
import Scene from './Scene'
import Window from './Window'
import { startSound, stopSound, updateSound } from './sound'

const DEFAULT_PLACE = { name: 'Moradabad', lat: 28.8386, lon: 78.7733 }
const FALLBACK = { t: '', code: 0, temp: 28, feels: 28, hum: 50, wind: 8, precip: 0, cloud: 20, day: 1, uv: 5, dir: 0 }

const label = (c) =>
  c === 0 ? 'Saaf aasman'
  : c <= 3 ? 'Baadal chhaye hain'
  : c === 45 || c === 48 ? 'Kohra'
  : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) ? 'Rimjhim barish'
  : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'Baraf girti hui'
  : c >= 95 ? 'Bijli ke saath toofan'
  : 'Mausam badal raha hai'

function WIcon({ code, day = 1, size = 22, w = 1.7 }) {
  const P = { size, strokeWidth: w }
  if (code >= 95) return <CloudLightning {...P} />
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return <CloudRain {...P} />
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return <CloudSnow {...P} />
  if (code === 45 || code === 48) return <CloudFog {...P} />
  if (code === 3) return <Cloud {...P} />
  if (code >= 1) return day ? <CloudSun {...P} /> : <CloudMoon {...P} />
  return day ? <Sun {...P} /> : <Moon {...P} />
}

function buildEnv(w, aqi) {
  const c = w.code
  const rain = (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95
  const snow = (c >= 71 && c <= 77) || c === 85 || c === 86
  const fog = c === 45 || c === 48
  const day = !!w.day
  const wet = rain || snow
  const wilt = day && !wet ? Math.min(1, Math.max(0, (w.temp - 32) / 10, (w.uv - 6) / 6)) : 0
  const [top, hor] = !day ? ['#050b1e', '#1c2b55']
    : snow ? ['#8c9db0', '#d6e0ea']
    : wet ? ['#3b4756', '#7a8797']
    : fog ? ['#a7b0b9', '#d3d8dd']
    : w.cloud > 60 ? ['#6f86a0', '#b4c3d3']
    : ['#2f86e6', '#a8dcff']
  return {
    rain, snow, fog, day, wilt, top, hor,
    smog: aqi > 150,
    thunder: c >= 95,
    cover: w.cloud,
    wind: Math.min(w.wind, 70),
    level: rain ? Math.min(1, 0.3 + w.precip / 5) : snow ? 0.6 : 0,
    sun: day && !wet ? 1.2 - w.cloud / 150 : 0,
    ground: snow ? '#e6eef3' : day ? '#4f9d58' : '#1f4a2c',
  }
}

const hint = (e) =>
  e.thunder ? [CloudLightning, 'Bijli kadak rahi hai, andar raho']
  : e.rain ? [Umbrella, 'Chhatri saath le jao']
  : e.snow ? [Snowflake, 'Garam kapde pehno']
  : e.wilt > 0.5 ? [Flower2, 'Tez dhoop! Phool murjha raha hai']
  : e.wind > 30 ? [Wind, 'Hawa tez hai, windmill full speed']
  : e.day ? [Sparkles, 'Mausam badhiya hai']
  : [Moon, 'Shaant raat']

const ls = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} },
}
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
const isRainCode = (c) => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95

const aqiInfo = (a) =>
  a == null ? { l: '', c: 'transparent' }
  : a <= 50 ? { l: 'Achha', c: '#4ade80' }
  : a <= 100 ? { l: 'Theek', c: '#facc15' }
  : a <= 150 ? { l: 'Sensitive', c: '#fb923c' }
  : a <= 200 ? { l: 'Kharab', c: '#f87171' }
  : a <= 300 ? { l: 'Bahut kharab', c: '#c084fc' }
  : { l: 'Khatarnak', c: '#be123c' }

function advice(d, e) {
  const a = []
  if (e.rain) a.push([Umbrella, 'Chhatri'])
  if (d.temp <= 10) a.push([Shirt, 'Jacket ya sweater'])
  else if (d.temp >= 32) a.push([Shirt, 'Halke cotton kapde'])
  if (d.uv >= 6 && e.day && !e.rain) a.push([Glasses, 'Chashma aur sunscreen'])
  if (e.wind > 30) a.push([Wind, 'Topi sambhalna'])
  return a.length ? a : [[Shirt, 'Normal kapde chalenge']]
}

export default function App() {
  const [place, setPlace] = useState(() => ls.get('rj_place', DEFAULT_PLACE))
  const [unit, setUnit] = useState(() => ls.get('rj_unit', 'C'))
  const [favs, setFavs] = useState(() => ls.get('rj_favs', []))
  const [aqi, setAqi] = useState(null)
  const [sun, setSun] = useState(null)
  const [local, setLocal] = useState('')
  const [note, setNote] = useState('')
  const [fc, setFc] = useState(null)
  const [days, setDays] = useState([])
  const [off, setOff] = useState(0)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [snd, setSnd] = useState(false)
  const [win, setWin] = useState(false)
  const [low, setLow] = useState(
    () => matchMedia('(max-width:600px)').matches || (navigator.hardwareConcurrency || 8) <= 4
  )

  useEffect(() => {
    let ac
    const load = () => {
    ac?.abort()
    ac = new AbortController()
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m` +
      `&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,cloud_cover,wind_speed_10m,is_day,uv_index,wind_direction_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&forecast_days=5&timezone=auto`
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
            cloud: h.cloud_cover[i], day: h.is_day[i], uv: h.uv_index[i] ?? 0, dir: h.wind_direction_10m[i],
          }
        })
        list[0] = { ...list[0], code: c.weather_code, temp: c.temperature_2m, feels: c.apparent_temperature,
          hum: c.relative_humidity_2m, wind: c.wind_speed_10m, precip: c.precipitation, cloud: c.cloud_cover, day: c.is_day, dir: c.wind_direction_10m }
        setDays(d.daily.time.map((t, i) => ({
          t, c: d.daily.weather_code[i], hi: d.daily.temperature_2m_max[i], lo: d.daily.temperature_2m_min[i],
          n: new Date(t + 'T00:00').toLocaleDateString('en-IN', { weekday: 'short' }),
        })))
        setSun({ rise: d.daily.sunrise[0].slice(11, 16), set: d.daily.sunset[0].slice(11, 16) })
        setLocal(c.time.slice(11, 16))
        setFc(list); setErr('')
      })
      .catch((e) => e.name !== 'AbortError' && setErr('Internet check karo'))
    }
    load()
    const id = setInterval(load, 600000)
    return () => { clearInterval(id); ac.abort() }
  }, [place])

  useEffect(() => { setOff(0); ls.set('rj_place', place) }, [place])
  useEffect(() => ls.set('rj_unit', unit), [unit])
  useEffect(() => ls.set('rj_favs', favs), [favs])

  useEffect(() => {
    setAqi(null)
    fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${place.lat}&longitude=${place.lon}&current=us_aqi`)
      .then((r) => r.json())
      .then((d) => setAqi(d.current?.us_aqi ?? null))
      .catch(() => {})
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
  const env = useMemo(() => buildEnv(d, aqi), [w, aqi])
  const T = (c) => Math.round(unit === 'F' ? (c * 9) / 5 + 32 : c)
  const ai = aqiInfo(aqi)
  const isFav = favs.some((f) => f.name === place.name)
  const toggleFav = () => setFavs(isFav ? favs.filter((f) => f.name !== place.name) : [...favs, place].slice(-6))
  const rk = useMemo(() => (fc ? fc.findIndex((x) => isRainCode(x.code)) : -2), [fc])
  const flash = (m) => { setNote(m); setTimeout(() => setNote(''), 2000) }
  const share = async () => {
    const text = `${place.name}: ${T(d.temp)}°${unit}, ${label(d.code)} · Rimjhim 3D Mausam`
    try {
      if (navigator.share) await navigator.share({ title: 'Rimjhim', text })
      else { await navigator.clipboard.writeText(text); flash('Copy ho gaya') }
    } catch {}
  }
  const [HI, ht] = hint(env)

  useEffect(() => { snd ? updateSound(env) : stopSound() }, [snd, env])
  const toggleSound = () => { if (!snd) startSound(); setSnd(!snd) }

  const when = !w ? '' : off === 0 ? 'Abhi' : (w.t.slice(0, 10) === fc[0].t.slice(0, 10) ? 'Aaj ' : 'Kal ') + w.t.slice(11, 16)

  return (
    <div className={`app${low ? ' low' : ''}${win ? ' win-on' : ''}`}>
      <div className="canvas" style={{ '--top': env.top, '--hor': env.hor }}>
        <Scene env={env} low={low} win={win} onSlow={() => setLow(true)} />
      </div>
      {win && <Window rain={env.rain} low={low} />}

      <header className="glass bar">
        <form className="sbox" onSubmit={search}>
          <Search size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Shehar dhoondo" aria-label="Shehar" />
        </form>
        <button className="ib" onClick={locate} aria-label="Meri location"><LocateFixed size={20} /></button>
        <button className={`ib${win ? ' on' : ''}`} onClick={() => setWin(!win)} aria-label="Khidki mode"><AppWindow size={20} /></button>
        <button className={`ib${snd ? ' on' : ''}`} onClick={toggleSound} aria-label="Awaaz on ya off">{snd ? <Volume2 size={20} /> : <VolumeX size={20} />}</button>
        <button className="ib" onClick={() => setLow(!low)} aria-label="Quality badlo">{low ? <Zap size={20} /> : <Sparkles size={20} />}</button>
      </header>

      <main className="glass card">
        <div className="top">
          <div>
            <div className="row">
              <p className="place">{place.name}{local && ` · ${local}`}</p>
              <button className="mini" onClick={toggleFav} aria-label="Pasandida shehar"><Star size={15} fill={isFav ? 'currentColor' : 'none'} /></button>
              <button className="mini" onClick={() => setUnit(unit === 'C' ? 'F' : 'C')} aria-label="Celsius ya Fahrenheit">°{unit}</button>
              <button className="mini" onClick={share} aria-label="Share karo"><Share2 size={15} /></button>
            </div>
            <h1>{w ? T(d.temp) : '--'}°</h1>
          </div>
          <span className="big"><WIcon code={d.code} day={d.day} size={68} w={1.2} /></span>
        </div>
        <p className="cond">{w ? label(d.code) : 'Load ho raha hai…'}</p>
        <div className="detail">
          {favs.length > 0 && (
            <div className="favs">
              {favs.map((f) => (
                <button key={f.name} className={f.name === place.name ? 'cur' : ''} onClick={() => setPlace(f)}>{f.name}</button>
              ))}
            </div>
          )}
          <div className="pills">
            <p className="hint"><HI size={16} />{err || note || ht}</p>
            {fc && (rk >= 0
              ? <button className="hint" onClick={() => setOff(rk)}><CloudRain size={16} />{rk === 0 ? 'Abhi barish ho rahi hai' : `Barish ${rk} ghante mein, dekho`}</button>
              : <p className="hint"><Sun size={16} />Agle 24 ghante sukha rahega</p>)}
          </div>
          <div className="time">
            <span>{when}</span>
            <input type="range" min="0" max="23" value={off} onChange={(e) => setOff(+e.target.value)} disabled={!fc} aria-label="Agle 24 ghante" />
          </div>
          <div className="chips">
            <div><Thermometer size={16} />Mehsoos<b>{T(d.feels)}°</b></div>
            <div><Droplets size={16} />Nami<b>{d.hum}%</b></div>
            <div><Navigation2 size={16} style={{ transform: `rotate(${(d.dir || 0) + 180}deg)` }} />Hawa · {COMPASS[Math.round((d.dir || 0) / 45) % 8]}<b>{Math.round(d.wind)} km/h</b></div>
            <div><Sun size={16} />UV<b>{Math.round(d.uv)}</b></div>
          </div>
          <div className="chips">
            <div><Cloud size={16} />Badal<b>{d.cloud}%</b></div>
            <div><Gauge size={16} />AQI<b>{aqi ?? '--'}</b><small><i className="dot" style={{ background: ai.c }} /> {ai.l}</small></div>
            <div><Sunrise size={16} />Subah<b>{sun?.rise ?? '--'}</b></div>
            <div><Sunset size={16} />Shaam<b>{sun?.set ?? '--'}</b></div>
          </div>
          <div className="wear">
            <strong>Aaj kya pehnu</strong>
            {advice(d, env).map(([I, t]) => <span key={t}><I size={15} />{t}</span>)}
          </div>
          <div className="days">
            {days.map((x, i) => (
              <div key={x.t}>
                <span>{i === 0 ? 'Aaj' : x.n}</span>
                <WIcon code={x.c} size={20} />
                <b>{T(x.hi)}°</b>
                <em>{T(x.lo)}°</em>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}