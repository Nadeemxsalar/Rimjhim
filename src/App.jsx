import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Search, LocateFixed, Volume2, VolumeX, Zap, Sparkles, AppWindow, Thermometer, Droplets, Wind, Sun,
  Moon, Cloud, CloudSun, CloudMoon, CloudRain, CloudLightning, CloudSnow, CloudFog, Umbrella, Snowflake, Flower2,
  Star, Share2, Navigation2, Sunrise, Sunset, Gauge, Shirt, Glasses, Play, Pause, Download, AlertTriangle,
  Eye, Activity, Car, X, Keyboard, Layers, RefreshCw, Calendar, RotateCcw,
} from 'lucide-react'
import Scene from './Scene'
import Window from './Window'
import { startSound, stopSound, updateSound } from './sound'
import {
  DEFAULT_PLACE, DEMO_PRESETS, COMPASS, ls, isRainCode, weatherLabel, buildEnv, getSmartHint,
  getAqiInfo, getDewComfort, getMoonPhase, getAlerts, getActivityScores, getOutfitAdvice,
  getSunProgress, downloadWeatherCard,
} from './utils'

const FALLBACK = {
  t: '', code: 0, temp: 26, feels: 26, hum: 50, wind: 8, precip: 0, rainProb: 0,
  cloud: 20, day: 1, uv: 5, dir: 0, pressure: 1013, visibility: 10000, dew: 15,
}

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

// Interactive 24-Hour SVG Chart for the Selected Date (00:00 - 23:00)
function HourlyChart({ list, activeHour, nowHour, isToday, onPick, T }) {
  if (!list?.length) return null
  const W = 360, H = 104, padX = 14, padTop = 22, padBot = 20
  const temps = list.map((x) => x.temp)
  const minT = Math.min(...temps)
  const maxT = Math.max(Math.max(...temps), minT + 1)

  const pts = list.map((x, i) => ({
    x: padX + (i / Math.max(1, list.length - 1)) * (W - padX * 2),
    y: padTop + (1 - (x.temp - minT) / (maxT - minT)) * (H - padTop - padBot),
    rain: x.rainProb || 0,
    temp: x.temp,
    hour: x.t.slice(11, 13),
  }))

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  const areaPath = `${linePath} L${pts[pts.length - 1].x},${H - padBot} L${pts[0].x},${H - padBot} Z`
  const cur = pts[activeHour] || pts[0]

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" role="img" aria-label="24 hour temperature curve">
        <defs>
          <linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {pts.map((p, i) =>
          p.rain > 5 ? (
            <rect
              key={i}
              x={p.x - 3}
              y={H - padBot - (p.rain / 100) * 34}
              width="6"
              height={(p.rain / 100) * 34}
              rx="3"
              fill="rgba(125, 211, 252, 0.45)"
            />
          ) : null
        )}
        <path d={areaPath} fill="url(#tempFill)" />
        <path d={linePath} fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />

        {isToday && pts[nowHour] && (
          <circle cx={pts[nowHour].x} cy={pts[nowHour].y} r="3.5" fill="#7ef9ff" />
        )}

        <line x1={cur.x} y1={padTop - 4} x2={cur.x} y2={H - padBot} stroke="rgba(255,255,255,0.48)" strokeDasharray="3 3" />
        <circle cx={cur.x} cy={cur.y} r="5.5" fill="#ffffff" />
        <text x={Math.max(24, Math.min(W - 24, cur.x))} y={cur.y - 10} textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700">
          {T(cur.temp)}°
        </text>

        {[0, 6, 12, 18, 23].map((idx) =>
          pts[idx] ? (
            <text key={idx} x={pts[idx].x} y={H - 4} textAnchor="middle" fill="rgba(255,255,255,0.72)" fontSize="10">
              {`${pts[idx].hour}:00`}
            </text>
          ) : null
        )}

        {pts.map((p, i) => (
          <rect
            key={i}
            x={p.x - 8}
            y="0"
            width="16"
            height={H}
            fill="transparent"
            style={{ cursor: 'pointer' }}
            onClick={() => onPick(i)}
          />
        ))}
      </svg>
    </div>
  )
}

function SunArc({ sun, curTime }) {
  const { pct, daylight, remaining } = getSunProgress(sun?.rise, sun?.set, curTime)
  const angle = Math.PI * (1 - pct)
  const cx = 110 + Math.cos(angle) * 86
  const cy = 92 - Math.sin(angle) * 70

  return (
    <div className="sun-arc-card">
      <div className="sun-arc-head">
        <span>DAYLIGHT · {daylight}</span>
        <em>{remaining}</em>
      </div>
      <svg viewBox="0 0 220 105" className="sun-svg">
        <path d="M 24 92 A 86 70 0 0 1 196 92" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="3" strokeDasharray="4 4" />
        <line x1="12" y1="92" x2="208" y2="92" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        <circle cx={cx} cy={cy} r="7" fill="#fde047" />
        <circle cx={cx} cy={cy} r="13" fill="rgba(253,224,71,0.25)" />
      </svg>
      <div className="sun-arc-foot">
        <span><Sunrise size={14} /> {sun?.rise ?? '--:--'}</span>
        <span><Sunset size={14} /> {sun?.set ?? '--:--'}</span>
      </div>
    </div>
  )
}

export default function App() {
  const [place, setPlace] = useState(() => ls.get('rj_place', DEFAULT_PLACE))
  const [unit, setUnit] = useState(() => ls.get('rj_unit', 'C'))
  const [windUnit, setWindUnit] = useState(() => ls.get('rj_wunit', 'kmh'))
  const [favs, setFavs] = useState(() => ls.get('rj_favs', [DEFAULT_PLACE]))
  const [aqiData, setAqiData] = useState(null)
  const [local, setLocal] = useState('')
  const [note, setNote] = useState('')

  // 14-day structured data: hourlyByDay[0..13] -> 24 hourly slots each
  const [hourlyByDay, setHourlyByDay] = useState([])
  const [days, setDays] = useState([])
  const [nowHour, setNowHour] = useState(12)
  const [dayIdx, setDayIdx] = useState(0)
  const [hourIdx, setHourIdx] = useState(12)

  const [playing, setPlaying] = useState(false)
  const [demo, setDemo] = useState('live')
  const [tab, setTab] = useState('forecast')
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [snd, setSnd] = useState(false)
  const [win, setWin] = useState(false)
  const [showCompare, setShowCompare] = useState(false)
  const [compareList, setCompareList] = useState([])
  const [showKeys, setShowKeys] = useState(false)
  const [low, setLow] = useState(
    () => matchMedia('(max-width:600px)').matches || (navigator.hardwareConcurrency || 8) <= 4
  )

  const searchInputRef = useRef(null)
  const searchWrapRef = useRef(null)
  const dateInputRef = useRef(null)

  const flash = (m) => {
    setNote(m)
    setTimeout(() => setNote(''), 2200)
  }

  // Jump cleanly to any future date (defaults to 12:00 PM for clear daytime view)
  const pickDate = (idx, targetHour) => {
    if (!days[idx]) return
    setDemo('live')
    setPlaying(false)
    setDayIdx(idx)
    setHourIdx(targetHour ?? (idx === 0 ? nowHour : 12))
  }

  const resetToLive = () => {
    setDemo('live')
    setPlaying(false)
    setDayIdx(0)
    setHourIdx(nowHour)
  }

  // Fetch 14 Days of Daily + Hourly Forecast
  useEffect(() => {
    let ac
    let firstLoad = true
    const load = () => {
      ac?.abort()
      ac = new AbortController()
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,surface_pressure,visibility,dew_point_2m` +
        `&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,precipitation_probability,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,is_day,uv_index,visibility,surface_pressure,dew_point_2m` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max&forecast_days=14&timezone=auto`

      fetch(url, { signal: ac.signal })
        .then((r) => {
          if (!r.ok) throw new Error('Network error')
          return r.json()
        })
        .then((d) => {
          const c = d.current, h = d.hourly
          const curHr = Number(c.time.slice(11, 13))

          const map = new Map()
          h.time.forEach((t, i) => {
            const key = t.slice(0, 10)
            if (!map.has(key)) map.set(key, [])
            map.get(key).push({
              t,
              code: h.weather_code[i],
              temp: h.temperature_2m[i],
              feels: h.apparent_temperature[i],
              hum: h.relative_humidity_2m[i],
              wind: h.wind_speed_10m[i],
              precip: h.precipitation[i],
              rainProb: h.precipitation_probability?.[i] ?? 0,
              cloud: h.cloud_cover[i],
              day: h.is_day[i],
              uv: h.uv_index?.[i] ?? 0,
              dir: h.wind_direction_10m[i],
              pressure: Math.round(h.surface_pressure?.[i] ?? 1013),
              visibility: h.visibility?.[i] ?? 10000,
              dew: h.dew_point_2m?.[i] ?? 14,
            })
          })

          const dayList = d.daily.time.map((t, i) => {
            const dt = new Date(t + 'T00:00:00')
            return {
              t,
              c: d.daily.weather_code[i],
              hi: d.daily.temperature_2m_max[i],
              lo: d.daily.temperature_2m_min[i],
              rain: d.daily.precipitation_probability_max?.[i] ?? 0,
              rise: d.daily.sunrise[i]?.slice(11, 16) ?? '--:--',
              set: d.daily.sunset[i]?.slice(11, 16) ?? '--:--',
              short: i === 0 ? 'Today' : i === 1 ? 'Tmrw' : dt.toLocaleDateString('en-US', { weekday: 'short' }),
              dayNum: dt.getDate(),
              full: dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
            }
          })

          const grouped = dayList.map((day) => map.get(day.t) || [])
          if (grouped[0]?.[curHr]) {
            grouped[0][curHr] = {
              ...grouped[0][curHr],
              code: c.weather_code,
              temp: c.temperature_2m,
              feels: c.apparent_temperature,
              hum: c.relative_humidity_2m,
              wind: c.wind_speed_10m,
              precip: c.precipitation,
              cloud: c.cloud_cover,
              day: c.is_day,
              dir: c.wind_direction_10m,
              pressure: Math.round(c.surface_pressure ?? grouped[0][curHr].pressure),
              visibility: c.visibility ?? grouped[0][curHr].visibility,
              dew: c.dew_point_2m ?? grouped[0][curHr].dew,
            }
          }

          setDays(dayList)
          setHourlyByDay(grouped)
          setNowHour(curHr)
          if (firstLoad) {
            setHourIdx(curHr)
            firstLoad = false
          }
          setLocal(c.time.slice(11, 16))
          setErr('')
        })
        .catch((e) => e.name !== 'AbortError' && setErr('Unable to reach weather service'))
    }
    load()
    const id = setInterval(load, 600000)
    return () => { clearInterval(id); ac?.abort() }
  }, [place])

  // Load Air Quality (Live Today)
  useEffect(() => {
    const ac = new AbortController()
    setAqiData(null)
    fetch(
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${place.lat}&longitude=${place.lon}&current=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide`,
      { signal: ac.signal }
    )
      .then((r) => r.json())
      .then((d) => setAqiData(d.current ?? null))
      .catch(() => {})
    return () => ac.abort()
  }, [place])

  useEffect(() => { setDayIdx(0); setPlaying(false); ls.set('rj_place', place) }, [place])
  useEffect(() => ls.set('rj_unit', unit), [unit])
  useEffect(() => ls.set('rj_wunit', windUnit), [windUnit])
  useEffect(() => ls.set('rj_favs', favs), [favs])

  // 24-Hour Time-Lapse on the selected date
  useEffect(() => {
    if (!playing || !hourlyByDay[dayIdx]?.length) return
    const id = setInterval(() => setHourIdx((prev) => (prev + 1) % 24), 700)
    return () => clearInterval(id)
  }, [playing, hourlyByDay, dayIdx])

  // Debounced City Autocomplete
  useEffect(() => {
    const term = q.trim()
    if (term.length < 2) { setSuggestions([]); return }
    const ac = new AbortController()
    const t = setTimeout(() => {
      fetch(
        `https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&name=${encodeURIComponent(term)}`,
        { signal: ac.signal }
      )
        .then((r) => r.json())
        .then((r) => setSuggestions(r.results || []))
        .catch(() => {})
    }, 260)
    return () => { clearTimeout(t); ac.abort() }
  }, [q])

  useEffect(() => {
    const handle = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) setSuggestions([])
    }
    window.addEventListener('pointerdown', handle)
    return () => window.removeEventListener('pointerdown', handle)
  }, [])

  // Multi-City Comparison
  useEffect(() => {
    if (!showCompare) return
    const unique = [place, ...favs.filter((f) => f.name !== place.name)].slice(0, 6)
    Promise.allSettled(
      unique.map(async (c) => {
        const [wRes, aRes] = await Promise.all([
          fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,weather_code,wind_speed_10m,is_day,relative_humidity_2m`).then((r) => r.json()),
          fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${c.lat}&longitude=${c.lon}&current=us_aqi`).then((r) => r.json()),
        ])
        return {
          ...c,
          temp: wRes.current?.temperature_2m,
          code: wRes.current?.weather_code ?? 0,
          wind: wRes.current?.wind_speed_10m ?? 0,
          hum: wRes.current?.relative_humidity_2m ?? 0,
          day: wRes.current?.is_day ?? 1,
          aqi: aRes.current?.us_aqi ?? null,
        }
      })
    ).then((res) => setCompareList(res.filter((r) => r.status === 'fulfilled').map((r) => r.value)))
  }, [showCompare, favs, place])

  const selectCity = (p) => {
    setPlace({
      name: p.name,
      region: [p.admin1, p.country_code].filter(Boolean).join(', '),
      lat: p.latitude ?? p.lat,
      lon: p.longitude ?? p.lon,
    })
    setDemo('live')
    setDayIdx(0)
    setQ('')
    setSuggestions([])
    setErr('')
  }

  async function search(e) {
    e.preventDefault()
    if (suggestions.length > 0) return selectCity(suggestions[0])
    if (!q.trim()) return
    try {
      const r = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name=${encodeURIComponent(q.trim())}`
      ).then((res) => res.json())
      const p = r.results?.[0]
      if (!p) return setErr('City not found — try another name')
      selectCity(p)
    } catch {
      setErr('Check your internet connection')
    }
  }

  const locate = () => {
    if (!navigator.geolocation) return setErr('Geolocation not supported')
    flash('Locating…')
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPlace({ name: 'My Location', region: `${p.coords.latitude.toFixed(2)}°N, ${p.coords.longitude.toFixed(2)}°E`, lat: p.coords.latitude, lon: p.coords.longitude })
        setDemo('live')
        setDayIdx(0)
      },
      () => setErr('Allow location access or search a city')
    )
  }

  const dayHours = hourlyByDay[dayIdx] || []
  const selectedDay = days[dayIdx] || null
  const liveW = dayHours[hourIdx] || null
  const isLiveNow = demo === 'live' && dayIdx === 0 && hourIdx === nowHour
  const isFutureDate = demo === 'live' && dayIdx > 0

  const d = DEMO_PRESETS[demo] || liveW || FALLBACK
  const aqiVal = demo !== 'live' ? (demo === 'sunny' ? 118 : 38) : dayIdx === 0 ? (aqiData?.us_aqi ?? null) : null
  const env = useMemo(() => buildEnv(d, aqiVal), [d, aqiVal])

  const T = (c) => Math.round(unit === 'F' ? (c * 9) / 5 + 32 : c)
  const W = (v) => (windUnit === 'mph' ? `${Math.round(v * 0.621371)} mph` : `${Math.round(v)} km/h`)

  const ai = getAqiInfo(aqiVal)
  const moon = useMemo(
    () => getMoonPhase(selectedDay ? new Date(selectedDay.t + 'T12:00:00') : new Date()),
    [selectedDay]
  )
  const alerts = useMemo(() => getAlerts(d, env, aqiVal), [d, env, aqiVal])
  const activities = useMemo(() => getActivityScores(d, env, aqiVal), [d, env, aqiVal])
  const wearList = useMemo(() => getOutfitAdvice(d, env), [d, env])
  const smartHint = useMemo(() => getSmartHint(env), [env])

  const isFav = favs.some((f) => f.name === place.name)
  const toggleFav = () => {
    setFavs(isFav ? favs.filter((f) => f.name !== place.name) : [...favs, place].slice(-6))
    flash(isFav ? 'Removed from favorites' : 'Saved to favorites')
  }

  const rainHour = useMemo(() => {
    if (!dayHours.length) return -1
    const start = dayIdx === 0 ? nowHour : 0
    for (let i = start; i < dayHours.length; i++) {
      if (isRainCode(dayHours[i].code)) return i
    }
    return -1
  }, [dayHours, dayIdx, nowHour])

  const range14 = useMemo(() => {
    if (!days.length) return { min: 10, max: 35 }
    const min = Math.min(...days.map((x) => x.lo))
    const max = Math.max(...days.map((x) => x.hi))
    return { min, max: Math.max(max, min + 1) }
  }, [days])

  const timeLabel = `${String(hourIdx).padStart(2, '0')}:00`
  const activeDateText = demo !== 'live'
    ? `Sandbox · ${demo.toUpperCase()}`
    : isLiveNow
    ? `Live Now · ${local || timeLabel}`
    : `${selectedDay?.full || 'Today'} · ${timeLabel}`

  const share = async () => {
    const text = `${place.name} (${activeDateText}): ${T(d.temp)}°${unit}, ${weatherLabel(d.code)} · Rimjhim 3D Weather`
    try {
      if (navigator.share) await navigator.share({ title: 'Rimjhim 3D Weather', text })
      else { await navigator.clipboard.writeText(text); flash('Forecast copied!') }
    } catch {}
  }

  const exportCard = () => {
    downloadWeatherCard({
      place, d, env, unit, windUnit, aqiVal, moon, hiLo: selectedDay, dateLabel: activeDateText,
    })
    flash('Snapshot PNG downloaded')
  }

  const toggleSound = () => {
    if (!snd) startSound()
    setSnd(!snd)
  }

  useEffect(() => { snd ? updateSound(env) : stopSound() }, [snd, env])

  // Keyboard Shortcuts
  useEffect(() => {
    const onKey = (e) => {
      const typing = e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA'
      if (e.key === 'Escape') {
        setSuggestions([]); setShowCompare(false); setShowKeys(false); searchInputRef.current?.blur()
        return
      }
      if (typing) return
      if (e.key === '/') { e.preventDefault(); searchInputRef.current?.focus() }
      else if (e.key === ' ') { e.preventDefault(); if (dayHours.length) { setDemo('live'); setPlaying((p) => !p) } }
      else if (e.key === 'ArrowRight' && days.length) {
        setDemo('live'); setPlaying(false)
        if (hourIdx < 23) setHourIdx(hourIdx + 1)
        else if (dayIdx < days.length - 1) { setDayIdx(dayIdx + 1); setHourIdx(0) }
      } else if (e.key === 'ArrowLeft' && days.length) {
        setDemo('live'); setPlaying(false)
        if (hourIdx > 0) setHourIdx(hourIdx - 1)
        else if (dayIdx > 0) { setDayIdx(dayIdx - 1); setHourIdx(23) }
      } else if (e.key === ']' && dayIdx < days.length - 1) pickDate(dayIdx + 1)
      else if (e.key === '[' && dayIdx > 0) pickDate(dayIdx - 1)
      else if (e.key.toLowerCase() === 't') resetToLive()
      else if (e.key.toLowerCase() === 'w') setWin((v) => !v)
      else if (e.key.toLowerCase() === 'm') toggleSound()
      else if (e.key.toLowerCase() === 'l') setLow((v) => !v)
      else if (e.key === '?') setShowKeys((v) => !v)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dayHours, days, dayIdx, hourIdx, nowHour, snd])

  const renderHintIcon = () => {
    const P = { size: 15 }
    if (smartHint.type === 'storm') return <CloudLightning {...P} />
    if (smartHint.type === 'rain') return <Umbrella {...P} />
    if (smartHint.type === 'snow') return <Snowflake {...P} />
    if (smartHint.type === 'heat') return <Flower2 {...P} />
    if (smartHint.type === 'wind') return <Wind {...P} />
    if (smartHint.type === 'night') return <Moon {...P} />
    return <Sparkles {...P} />
  }

  const renderActIcon = (key) => {
    if (key === 'run') return <Activity size={15} />
    if (key === 'drive') return <Car size={15} />
    if (key === 'star') return <Sparkles size={15} />
    return <Shirt size={15} />
  }

  const pollutants = [
    { name: 'PM2.5', val: aqiData?.pm2_5, max: 150, unit: 'µg/m³' },
    { name: 'PM10', val: aqiData?.pm10, max: 250, unit: 'µg/m³' },
    { name: 'Ozone (O₃)', val: aqiData?.ozone, max: 180, unit: 'µg/m³' },
    { name: 'NO₂', val: aqiData?.nitrogen_dioxide, max: 120, unit: 'µg/m³' },
  ]

  const onCalendarChange = (e) => {
    const idx = days.findIndex((x) => x.t === e.target.value)
    if (idx >= 0) pickDate(idx)
  }

  return (
    <div className={`app${low ? ' low' : ''}${win ? ' win-on' : ''}`}>
      <div className="canvas" style={{ '--top': env.top, '--hor': env.hor }}>
        <Scene env={env} low={low} win={win} onSlow={() => setLow(true)} />
      </div>
      {win && <Window rain={env.rain} low={low} />}

      <div className="ui-scroll">
        {/* Top Floating Glass Bar */}
        <header className="top-wrap" ref={searchWrapRef}>
          <div className="glass bar">
            <form className="sbox" onSubmit={search}>
              <Search size={17} />
              <input
                ref={searchInputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search city... (press /)"
                aria-label="Search city"
              />
            </form>
            <button className="ib" onClick={locate} title="My Location" aria-label="My Location"><LocateFixed size={18} /></button>
            <button className={`ib${showCompare ? ' on' : ''}`} onClick={() => setShowCompare(true)} title="Compare Cities" aria-label="Compare Cities"><Layers size={18} /></button>
            <button className={`ib${win ? ' on' : ''}`} onClick={() => setWin(!win)} title="Window Mode (W)" aria-label="Window Mode"><AppWindow size={18} /></button>
            <button className={`ib${snd ? ' on' : ''}`} onClick={toggleSound} title="Ambient Sound (M)" aria-label="Ambient Sound">{snd ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>
            <button className="ib" onClick={() => setLow(!low)} title={low ? 'Lite Mode (L)' : 'HD Mode (L)'} aria-label="Toggle Graphics Quality">{low ? <Zap size={18} /> : <Sparkles size={18} />}</button>
            <button className="ib hide-sm" onClick={() => setShowKeys(true)} title="Keyboard Shortcuts (?)" aria-label="Keyboard Shortcuts"><Keyboard size={18} /></button>
          </div>

          {suggestions.length > 0 && (
            <ul className="glass dropdown">
              {suggestions.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => selectCity(c)}>
                    <strong>{c.name}</strong>
                    <span>{[c.admin1, c.country].filter(Boolean).join(', ')}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </header>

        <div className="scene-window" />

        <main className="layout">
          {/* Primary Glass Card */}
          <section className="glass card primary-card">
            {/* Zero-Confusion Mode / Future Date Context Banner */}
            {!isLiveNow && (
              <div className="mode-banner">
                <span>
                  <Calendar size={14} />
                  <strong>{activeDateText}</strong>
                </span>
                <button type="button" className="back-live" onClick={resetToLive}>
                  <RotateCcw size={13} /> Back to Live
                </button>
              </div>
            )}

            {/* Severe Weather Alert Banner */}
            {alerts.length > 0 && (
              <div className={`alert-banner ${alerts[0].level}`}>
                <AlertTriangle size={16} />
                <div>
                  <strong>{alerts[0].title}:</strong> {alerts[0].desc}
                </div>
              </div>
            )}

            <div className="top">
              <div>
                <div className="row">
                  <p className="place">
                    {place.name}
                    {isLiveNow && local ? ` · ${local}` : ''}
                  </p>
                  <button className="mini" onClick={toggleFav} title="Favorite City" aria-label="Favorite City">
                    <Star size={14} fill={isFav ? 'currentColor' : 'none'} />
                  </button>
                  <button className="mini" onClick={() => setUnit(unit === 'C' ? 'F' : 'C')} title="Switch Temperature Unit">°{unit}</button>
                  <button className="mini" onClick={() => setWindUnit(windUnit === 'kmh' ? 'mph' : 'kmh')} title="Switch Wind Unit">{windUnit === 'kmh' ? 'km/h' : 'mph'}</button>
                  <button className="mini" onClick={exportCard} title="Download Weather Snapshot PNG"><Download size={14} /></button>
                  <button className="mini" onClick={share} title="Share Forecast"><Share2 size={14} /></button>
                </div>
                <h1>{liveW || demo !== 'live' ? T(d.temp) : '--'}°</h1>
              </div>
              <span className="big"><WIcon code={d.code} day={d.day} size={64} w={1.25} /></span>
            </div>

            <div className="cond-row">
              <p className="cond">{liveW || demo !== 'live' ? weatherLabel(d.code) : 'Loading forecast…'}</p>
              {selectedDay && <span className="hilo">H:{T(selectedDay.hi)}° · L:{T(selectedDay.lo)}°</span>}
            </div>

            <div className="detail">
              {/* 14-Day Quick Date Selector + Native Calendar Button */}
              {days.length > 0 && (
                <div className="date-bar-wrap">
                  <label className="cal-btn" title="Pick a specific date (up to 14 days)">
                    <Calendar size={15} />
                    <input
                      ref={dateInputRef}
                      type="date"
                      min={days[0].t}
                      max={days[days.length - 1].t}
                      value={selectedDay?.t || ''}
                      onChange={onCalendarChange}
                      aria-label="Pick forecast date"
                    />
                  </label>
                  <div className="date-strip" role="tablist" aria-label="14 day date selector">
                    {days.map((day, idx) => (
                      <button
                        key={day.t}
                        type="button"
                        className={`date-pill${demo === 'live' && dayIdx === idx ? ' on' : ''}`}
                        onClick={() => pickDate(idx)}
                      >
                        <small>{day.short}</small>
                        <b>{day.dayNum}</b>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Saved Favorite Cities */}
              {favs.length > 0 && (
                <div className="favs">
                  {favs.map((f) => (
                    <button
                      key={f.name}
                      className={f.name === place.name ? 'cur' : ''}
                      onClick={() => { setPlace(f); setDemo('live') }}
                    >
                      {f.name}
                    </button>
                  ))}
                </div>
              )}

              {/* 3D Weather Sandbox Bar */}
              <div className="sandbox">
                {[
                  ['live', 'Live Data'],
                  ['sunny', 'Heatwave'],
                  ['monsoon', 'Monsoon'],
                  ['storm', 'Storm'],
                  ['snow', 'Snow'],
                  ['night', 'Starry Night'],
                ].map(([k, lbl]) => (
                  <button
                    key={k}
                    className={demo === k ? 'on' : ''}
                    onClick={() => { setDemo(k); setPlaying(false) }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <div className="pills">
                <p className="hint">{renderHintIcon()}{err || note || smartHint.text}</p>
                {dayHours.length > 0 && demo === 'live' && (
                  rainHour >= 0 ? (
                    <button className="hint" onClick={() => setHourIdx(rainHour)}>
                      <CloudRain size={15} />
                      {dayIdx === 0 && rainHour === nowHour
                        ? 'Raining right now'
                        : `Rain around ${String(rainHour).padStart(2, '0')}:00 — view`}
                    </button>
                  ) : (
                    <p className="hint"><Sun size={15} />Dry on {selectedDay?.short}</p>
                  )
                )}
              </div>

              {/* 24-Hour Time-Lapse Slider (00:00 - 23:00 for Selected Date) */}
              <div className="time">
                <button
                  className={`play-btn${playing ? ' on' : ''}`}
                  onClick={() => { setDemo('live'); setPlaying((p) => !p) }}
                  disabled={!dayHours.length}
                  title="Play 24h Time-Lapse (Space)"
                  aria-label="Play 24 hour time lapse"
                >
                  {playing ? <Pause size={15} /> : <Play size={15} />}
                </button>
                <span>{isLiveNow ? 'Now' : timeLabel}</span>
                <input
                  type="range"
                  min="0"
                  max="23"
                  value={hourIdx}
                  onChange={(e) => { setDemo('live'); setPlaying(false); setHourIdx(+e.target.value) }}
                  disabled={!dayHours.length}
                  aria-label="Hour of selected day"
                />
              </div>

              {/* Core Metrics */}
              <div className="chips">
                <div><Thermometer size={15} />Feels<b>{T(d.feels)}°</b></div>
                <div><Droplets size={15} />Humidity<b>{d.hum}%</b></div>
                <div>
                  <Navigation2 size={15} style={{ transform: `rotate(${(d.dir || 0) + 180}deg)` }} />
                  Wind · {COMPASS[Math.round((d.dir || 0) / 45) % 8]}
                  <b>{W(d.wind)}</b>
                </div>
                <div><Sun size={15} />UV Index<b>{Math.round(d.uv)}</b></div>
              </div>

              {/* Outfit Recommendations */}
              <div className="wear">
                <strong>What to wear</strong>
                {wearList.map((item) => (
                  <span key={item.text}>
                    {item.icon === 'umbrella' ? <Umbrella size={14} />
                      : item.icon === 'glasses' ? <Glasses size={14} />
                      : item.icon === 'wind' ? <Wind size={14} />
                      : <Shirt size={14} />}
                    {item.text}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Secondary Tabbed Intelligence Deck */}
          <section className="glass card secondary-card detail">
            <div className="tabs" role="tablist">
              {[
                ['forecast', '14-Day Plan'],
                ['activities', 'Activities'],
                ['air', 'Air & Sky'],
              ].map(([id, title]) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={tab === id}
                  className={tab === id ? 'on' : ''}
                  onClick={() => setTab(id)}
                >
                  {title}
                </button>
              ))}
            </div>

            {tab === 'forecast' && (
              <div className="tab-body">
                <p className="sec-label">
                  HOURLY CURVE · {selectedDay?.full?.toUpperCase() || 'TODAY'} (CLICK ANY HOUR)
                </p>
                <HourlyChart
                  list={dayHours}
                  activeHour={hourIdx}
                  nowHour={nowHour}
                  isToday={dayIdx === 0}
                  onPick={(i) => { setDemo('live'); setPlaying(false); setHourIdx(i) }}
                  T={T}
                />

                <p className="sec-label" style={{ marginTop: 14 }}>14-DAY OUTLOOK (TAP ANY DAY TO PREVIEW IN 3D)</p>
                <div className="daily-bars scroll-14">
                  {days.map((x, i) => {
                    const left = ((x.lo - range14.min) / (range14.max - range14.min)) * 100
                    const width = Math.max(12, ((x.hi - x.lo) / (range14.max - range14.min)) * 100)
                    const active = demo === 'live' && dayIdx === i
                    return (
                      <button
                        type="button"
                        className={`day-row day-btn${active ? ' active' : ''}`}
                        key={x.t}
                        onClick={() => pickDate(i)}
                      >
                        <span className="d-name">
                          {x.short} <small>{x.dayNum}</small>
                        </span>
                        <span className="d-ico">
                          <WIcon code={x.c} size={17} />
                          {x.rain >= 20 && <small>{x.rain}%</small>}
                        </span>
                        <span className="d-lo">{T(x.lo)}°</span>
                        <div className="d-track">
                          <div className="d-fill" style={{ left: `${left}%`, width: `${Math.min(100 - left, width)}%` }} />
                        </div>
                        <span className="d-hi">{T(x.hi)}°</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {tab === 'activities' && (
              <div className="tab-body">
                <p className="sec-label">ACTIVITY SUITABILITY · {selectedDay?.full?.toUpperCase() || 'TODAY'}</p>
                <div className="act-grid">
                  {activities.map((a) => (
                    <div className="act-card" key={a.key}>
                      <div className="act-top">
                        <span>{renderActIcon(a.key)} {a.label}</span>
                        <b style={{ color: a.color }}>{a.tag}</b>
                      </div>
                      <div className="act-bar"><div style={{ width: `${a.score}%`, background: a.color }} /></div>
                      <div className="act-foot">
                        <small>{a.note}</small>
                        <small>{a.score}/100</small>
                      </div>
                    </div>
                  ))}
                </div>

                <p className="sec-label" style={{ marginTop: 14 }}>ADVANCED TELEMETRY</p>
                <div className="chips three">
                  <div><Droplets size={15} />Dew Point<b>{T(d.dew)}°</b><small>{getDewComfort(d.dew)}</small></div>
                  <div><Eye size={15} />Visibility<b>{((d.visibility ?? 10000) / 1000).toFixed(1)} km</b><small>{(d.visibility ?? 10000) < 3000 ? 'Hazy' : 'Clear'}</small></div>
                  <div><Gauge size={15} />Pressure<b>{d.pressure}</b><small>hPa</small></div>
                </div>
              </div>
            )}

            {tab === 'air' && (
              <div className="tab-body">
                <p className="sec-label">AIR QUALITY & POLLUTANTS</p>
                {isFutureDate ? (
                  <div className="aqi-hero">
                    <div>
                      <span className="aqi-tag">Live AQI is available for Today only</span>
                    </div>
                    <button type="button" className="back-live" onClick={resetToLive}>View Today</button>
                  </div>
                ) : (
                  <>
                    <div className="aqi-hero">
                      <div>
                        <span className="aqi-num">{aqiVal ?? '--'}</span>
                        <span className="aqi-tag"><i className="dot" style={{ background: ai.color }} /> {ai.label}</span>
                      </div>
                      <small>US AQI Standard</small>
                    </div>

                    <div className="poll-list">
                      {pollutants.map((p) => {
                        const pct = p.val != null ? Math.min(100, Math.round((p.val / p.max) * 100)) : 0
                        return (
                          <div className="poll-row" key={p.name}>
                            <div className="poll-head">
                              <span>{p.name}</span>
                              <b>{p.val != null ? `${p.val.toFixed(1)} ${p.unit}` : '--'}</b>
                            </div>
                            <div className="act-bar"><div style={{ width: `${pct}%`, background: ai.color }} /></div>
                          </div>
                        )
                      })}
                    </div>
                  </>
                )}

                <div className="sky-grid">
                  <SunArc
                    sun={selectedDay ? { rise: selectedDay.rise, set: selectedDay.set } : null}
                    curTime={isLiveNow ? local : timeLabel}
                  />
                  <div className="moon-card">
                    <span className="sec-label">LUNAR PHASE</span>
                    <div className="moon-emoji">{moon.icon}</div>
                    <b>{moon.name}</b>
                    <small>{moon.illumination}% illuminated</small>
                  </div>
                </div>
              </div>
            )}
          </section>
        </main>
      </div>

      {/* Compare Cities Modal */}
      {showCompare && (
        <div className="modal-bg" onClick={() => setShowCompare(false)}>
          <div className="glass modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3><Layers size={18} /> City Comparison</h3>
              <button className="ib" onClick={() => setShowCompare(false)} aria-label="Close"><X size={18} /></button>
            </div>
            <p className="modal-sub">Click any saved city to jump straight into its 3D forecast.</p>
            <div className="cmp-list">
              {compareList.length === 0 && <p className="modal-sub"><RefreshCw size={14} /> Fetching live metrics…</p>}
              {compareList.map((c) => {
                const info = getAqiInfo(c.aqi)
                return (
                  <button
                    key={c.name}
                    className={`cmp-row${c.name === place.name ? ' cur' : ''}`}
                    onClick={() => { selectCity(c); setShowCompare(false) }}
                  >
                    <div className="cmp-left">
                      <WIcon code={c.code} day={c.day} size={22} />
                      <div>
                        <strong>{c.name}</strong>
                        <small>{weatherLabel(c.code)} · Wind {W(c.wind)}</small>
                      </div>
                    </div>
                    <div className="cmp-right">
                      <b>{c.temp != null ? `${T(c.temp)}°` : '--'}</b>
                      <small><i className="dot" style={{ background: info.color }} /> AQI {c.aqi ?? '--'}</small>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Modal */}
      {showKeys && (
        <div className="modal-bg" onClick={() => setShowKeys(false)}>
          <div className="glass modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3><Keyboard size={18} /> Keyboard Shortcuts</h3>
              <button className="ib" onClick={() => setShowKeys(false)} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="key-grid">
              {[
                ['/', 'Focus city search'],
                ['[ / ]', 'Previous / Next date (14 days)'],
                ['← / →', 'Scrub hour by hour'],
                ['T', 'Jump back to Live Today'],
                ['Space', 'Play / Pause 24h Time-Lapse'],
                ['W', 'Toggle Window Rain Mode'],
                ['M', 'Mute / Unmute Ambient Audio'],
                ['L', 'Switch HD / Lite Graphics'],
                ['Esc', 'Close modals & search'],
              ].map(([k, desc]) => (
                <div className="key-row" key={k}>
                  <kbd>{k}</kbd>
                  <span>{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}