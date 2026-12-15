import { useState } from 'react'
import { Search, MapPin, ExternalLink, Satellite } from 'lucide-react'

type Place = { display_name: string; lat: string; lon: string; type?: string }

export default function MapExplorer() {
  const [query, setQuery] = useState('')
  const [place, setPlace] = useState<Place | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [view, setView] = useState<'map'|'satellite'>('map')
  const [center, setCenter] = useState({ lat: 20, lon: 0, zoom: 2 })

  async function searchPlace(e: React.FormEvent) {
    e.preventDefault()
    if (!query.trim()) return
    setBusy(true); setError('')
    try {
      const url = new URL('https://nominatim.openstreetmap.org/search')
      url.search = new URLSearchParams({ q: query.trim(), format: 'jsonv2', limit: '1' }).toString()
      const response = await fetch(url.toString(), { headers: { 'Accept-Language': 'en,ar,fr' } })
      if (!response.ok) throw new Error('تعذر الاتصال بخدمة البحث الجغرافي.')
      const rows = await response.json() as Place[]
      if (!rows.length) throw new Error('لم يتم العثور على موقع مطابق.')
      const found = rows[0]
      setPlace(found)
      setCenter({ lat: Number(found.lat), lon: Number(found.lon), zoom: 12 })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء البحث.')
    } finally { setBusy(false) }
  }

  const delta = center.zoom >= 10 ? 0.12 : center.zoom >= 5 ? 3 : 45
  const bbox = [center.lon-delta, center.lat-delta/2, center.lon+delta, center.lat+delta/2].join('%2C')
  const mapUrl = view === 'map'
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${center.lat}%2C${center.lon}`
    : `https://www.google.com/maps/@?api=1&map_action=map&center=${center.lat}%2C${center.lon}&zoom=${center.zoom}&basemap=satellite`

  return <section className="panel map-expanded">
    <div className="section-head"><div><h2>الخريطة الجغرافية التفاعلية</h2><p>خرائط حقيقية من OpenStreetMap. الموقع الجغرافي المعروض يعتمد على نتائج البحث وليس تتبعاً مباشراً.</p></div><MapPin/></div>
    <form onSubmit={searchPlace} style={{display:'flex',gap:8,margin:'16px 0',flexWrap:'wrap'}}>
      <input aria-label="ابحث عن دولة أو مدينة أو عنوان" value={query} onChange={e=>setQuery(e.target.value)} placeholder="ابحث عن دولة، مدينة، مطار أو عنوان…" style={{flex:'1 1 220px',minWidth:0,padding:'12px 14px',borderRadius:10,border:'1px solid var(--line, #334155)',background:'var(--surface-2, #0f172a)',color:'inherit'}}/>
      <button className="primary" disabled={busy} type="submit"><Search size={16}/>{busy?'جارٍ البحث…':'بحث على الخريطة'}</button>
      <button type="button" className="secondary" onClick={()=>setView(view==='map'?'satellite':'map')}><Satellite size={16}/>{view==='map'?'عرض القمر الصناعي':'الخريطة العادية'}</button>
    </form>
    {error&&<p role="alert" style={{color:'#f87171'}}>{error}</p>}
    {place&&<div style={{padding:'10px 12px',marginBottom:12,border:'1px solid var(--line, #334155)',borderRadius:10}}><b>{place.display_name}</b><div style={{fontSize:12,opacity:.75,marginTop:4}}>Latitude: {Number(place.lat).toFixed(6)} · Longitude: {Number(place.lon).toFixed(6)} · Geocoding: OpenStreetMap Nominatim</div></div>}
    <div style={{height:'min(66vh,620px)',minHeight:360,borderRadius:12,overflow:'hidden',border:'1px solid var(--line, #334155)'}}>
      {view==='map'?<iframe title="خريطة OpenStreetMap التفاعلية" src={mapUrl} style={{width:'100%',height:'100%',border:0}} loading="lazy"/>:
      <iframe title="عرض خرائط الأقمار الصناعية" src={mapUrl} style={{width:'100%',height:'100%',border:0}} loading="lazy"/>}
    </div>
    <p style={{fontSize:12,opacity:.72,marginTop:10}}>المصادر: OpenStreetMap للخرائط والبحث الجغرافي، وGoogle Maps لطبقة صور الأقمار الصناعية عند توفرها. لا يوجد بث فضائي مباشر. <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">بيانات الخريطة والترخيص <ExternalLink size={11}/></a></p>
  </section>
}
