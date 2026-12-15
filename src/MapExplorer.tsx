import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { ExternalLink, MapPin, Search } from 'lucide-react'

type Place = { place_id: number; display_name: string; lat: string; lon: string; type?: string }

export default function MapExplorer() {
  const [query, setQuery] = useState('')
  const [place, setPlace] = useState<Place | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [center, setCenter] = useState({ lat: 20, lon: 0, zoom: 2 })

  async function searchPlace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = query.trim()
    if (!value || busy) return
    setBusy(true)
    setError('')
    try {
      const endpoint = new URL('https://nominatim.openstreetmap.org/search')
      endpoint.search = new URLSearchParams({ q: value, format: 'jsonv2', limit: '1' }).toString()
      const response = await fetch(endpoint.toString(), { headers: { 'Accept-Language': 'ar,fr,en' } })
      if (!response.ok) throw new Error('خدمة البحث الجغرافي غير متاحة حالياً. حاول لاحقاً.')
      const results = await response.json() as Place[]
      if (!results.length) throw new Error('لم يتم العثور على موقع مطابق. جرّب كتابة اسم المدينة أو الدولة بشكل أوضح.')
      const result = results[0]
      const lat = Number(result.lat)
      const lon = Number(result.lon)
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error('أعاد مصدر الخرائط إحداثيات غير صالحة.')
      setPlace(result)
      setCenter({ lat, lon, zoom: 13 })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'حدث خطأ غير متوقع أثناء البحث.')
    } finally {
      setBusy(false)
    }
  }

  const mapUrl = useMemo(() => {
    const span = center.zoom >= 12 ? 0.08 : center.zoom >= 7 ? 2 : 42
    const bounds = [
      Math.max(-180, center.lon - span),
      Math.max(-85, center.lat - span / 2),
      Math.min(180, center.lon + span),
      Math.min(85, center.lat + span / 2),
    ].join('%2C')
    const marker = place ? `&marker=${center.lat}%2C${center.lon}` : ''
    return `https://www.openstreetmap.org/export/embed.html?bbox=${bounds}&layer=mapnik${marker}`
  }, [center, place])

  return (
    <section className="panel map-expanded">
      <div className="section-head">
        <div>
          <h2>الخريطة الجغرافية التفاعلية</h2>
          <p>خريطة حقيقية قابلة للتحريك والتكبير، مع البحث عن المواقع الجغرافية العامة.</p>
        </div>
        <MapPin aria-hidden="true" />
      </div>
      <form onSubmit={searchPlace} style={{ display: 'flex', gap: 8, margin: '16px 0', flexWrap: 'wrap' }}>
        <input
          aria-label="ابحث عن دولة أو مدينة أو مطار أو عنوان"
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="ابحث عن دولة، مدينة، مطار أو عنوان…"
          style={{ flex: '1 1 220px', minWidth: 0, padding: '12px 14px', borderRadius: 10, border: '1px solid var(--line, #334155)', background: 'var(--surface-2, #0f172a)', color: 'inherit' }}
        />
        <button className="primary" disabled={busy || !query.trim()} type="submit">
          <Search size={16} />{busy ? 'جارٍ البحث…' : 'بحث على الخريطة'}
        </button>
      </form>
      {error && <p role="alert" style={{ color: '#f87171' }}>{error}</p>}
      {place && (
        <div style={{ padding: '10px 12px', marginBottom: 12, border: '1px solid var(--line, #334155)', borderRadius: 10 }}>
          <b>{place.display_name}</b>
          <div style={{ fontSize: 12, opacity: 0.75, marginTop: 4 }}>
            خط العرض: {Number(place.lat).toFixed(6)} · خط الطول: {Number(place.lon).toFixed(6)} · المصدر: OpenStreetMap Nominatim
          </div>
          <a href={`https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lon}#map=13/${place.lat}/${place.lon}`} target="_blank" rel="noreferrer">
            فتح الموقع في OpenStreetMap <ExternalLink size={12} />
          </a>
        </div>
      )}
      <div style={{ height: 'min(66vh, 620px)', minHeight: 360, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--line, #334155)' }}>
        <iframe title="خريطة OpenStreetMap التفاعلية" src={mapUrl} style={{ width: '100%', height: '100%', border: 0 }} loading="lazy" />
      </div>
      <p style={{ fontSize: 12, opacity: 0.72, marginTop: 10 }}>
        بيانات الخريطة © OpenStreetMap contributors. هذه خريطة شوارع وليست بثاً فضائياً مباشراً أو صور أقمار صناعية.
        {' '}<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">الترخيص ومعلومات المصدر <ExternalLink size={11} /></a>
      </p>
    </section>
  )
}
