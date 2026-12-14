import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { BookOpen, Compass, Database, FileText, Signal, ArrowUpRight } from 'lucide-react'
import { supabase } from './lib/supabase'

type Props = { session: any; busy: boolean; setBusy: (value: boolean) => void; setNotice: (value: string) => void }

export default function InvestigationCenter({ session, busy, setBusy, setNotice }: Props) {
  const [cases, setCases] = useState<any[]>([])
  const [selected, setSelected] = useState<any>(null)
  const [indicators, setIndicators] = useState<any[]>([])
  const [sources, setSources] = useState<any[]>([])
  const [title, setTitle] = useState('')
  const [objective, setObjective] = useState('')
  const [indicatorType, setIndicatorType] = useState('domain')
  const [indicatorValue, setIndicatorValue] = useState('')
  const [sourceName, setSourceName] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')

  useEffect(() => {
    if (!supabase || !session?.user?.id) return
    let active = true
    supabase.from('investigations').select('id,title,objective,status,created_at,updated_at')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active) return
        if (error) setNotice(error.message)
        else { setCases(data ?? []); if (!selected && data?.length) setSelected(data[0]) }
      })
    return () => { active = false }
  }, [session?.user?.id])

  useEffect(() => {
    if (!supabase || !selected?.id) { setIndicators([]); setSources([]); return }
    let active = true
    Promise.all([
      supabase.from('indicators').select('id,indicator_type,indicator_value,risk_level,created_at').eq('investigation_id', selected.id).order('created_at', { ascending: false }),
      supabase.from('source_records').select('id,source_name,source_url,source_type,captured_at').eq('investigation_id', selected.id).order('captured_at', { ascending: false }),
    ]).then(([i, s]) => {
      if (!active) return
      if (i.error) setNotice(i.error.message); else setIndicators(i.data ?? [])
      if (s.error) setNotice(s.error.message); else setSources(s.data ?? [])
    })
    return () => { active = false }
  }, [selected?.id])

  async function createCase(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !title.trim()) return
    setBusy(true); setNotice('')
    const { data, error } = await supabase.from('investigations').insert({
      owner_id: session.user.id, title: title.trim(), objective: objective.trim() || null, status: 'draft'
    }).select('id,title,objective,status,created_at,updated_at').single()
    setBusy(false)
    if (error) { setNotice(error.message); return }
    setCases(current => [data, ...current]); setSelected(data); setTitle(''); setObjective('')
    setNotice('تم إنشاء التحقيق وحفظه في مساحة العمل الخاصة بك.')
  }

  async function addIndicator(event: React.FormEvent) {
    event.preventDefault()
    if (!supabase || !selected?.id || !indicatorValue.trim()) return
    setBusy(true); setNotice('')
    const { data, error } = await supabase.from('indicators').insert({
      investigation_id: selected.id, owner_id: session.user.id,
      indicator_type: indicatorType, indicator_value: indicatorValue.trim(), risk_level: 'unknown'
    }).select('id,indicator_type,indicator_value,risk_level,created_at').single()
    setBusy(false)
    if (error) { setNotice(error.message); return }
    setIndicators(current => [data, ...current]); setIndicatorValue(''); setNotice('تمت إضافة المؤشر إلى التحقيق.')
  }

  async function addSource(event: React.FormEvent) {
    event.preventDefault()
    if (!supabase || !selected?.id || !sourceName.trim() || !sourceUrl.trim()) return
    setBusy(true); setNotice('')
    const { data, error } = await supabase.from('source_records').insert({
      owner_id: session.user.id, investigation_id: selected.id,
      source_name: sourceName.trim(), source_url: sourceUrl.trim(), source_type: 'web'
    }).select('id,source_name,source_url,source_type,captured_at').single()
    setBusy(false)
    if (error) { setNotice(error.message); return }
    setSources(current => [data, ...current]); setSourceName(''); setSourceUrl(''); setNotice('تم حفظ المصدر العام.')
  }

  async function saveReport() {
    if (!supabase || !selected?.id) return
    setBusy(true); setNotice('')
    const content = {
      generated_at: new Date().toISOString(),
      investigation: { title: selected.title, objective: selected.objective, status: selected.status },
      indicators, public_sources: sources,
      note: 'This report summarizes user-saved public information. Risk labels are preliminary signals, not proof of wrongdoing.'
    }
    const { error } = await supabase.from('reports').insert({
      investigation_id: selected.id, title: 'تقرير التحقيق — ' + selected.title, content
    })
    setBusy(false)
    setNotice(error ? error.message : 'تم حفظ التقرير ضمن سجل التحقيق.')
  }

  return <section className="investigation-workspace">
    <div className="panel case-create">
      <div className="section-head"><div><h2>مركز التحقيقات الرقمية</h2><p>أنشئ ملفاً منظماً واجمع المؤشرات والمصادر العامة داخله.</p></div><Compass size={20}/></div>
      <form className="case-form" onSubmit={createCase}>
        <input required value={title} onChange={e => setTitle(e.target.value)} placeholder="عنوان التحقيق"/>
        <input value={objective} onChange={e => setObjective(e.target.value)} placeholder="الهدف أو وصف مختصر (اختياري)"/>
        <button className="primary" disabled={busy}>إنشاء تحقيق <ArrowUpRight size={16}/></button>
      </form>
    </div>
    <div className="case-layout">
      <div className="panel case-list">
        <div className="section-head"><div><h2>ملفات التحقيق</h2><p>{cases.length} تحقيق محفوظ</p></div></div>
        {cases.length === 0 ? <div className="empty-state"><div className="empty-icon"><Database size={22}/></div><b>لا توجد تحقيقات بعد</b><span>أنشئ أول ملف من النموذج أعلاه.</span></div> :
          cases.map(item => <button key={item.id} className={'case-row ' + (selected?.id === item.id ? 'selected' : '')} onClick={() => setSelected(item)}>
            <span className="case-row-icon"><Compass size={17}/></span><span className="case-row-copy"><b>{item.title}</b><small>{item.objective || 'لا يوجد وصف'} · {new Date(item.created_at).toLocaleDateString()}</small></span><span className={'status-tag ' + item.status}>{item.status}</span>
          </button>)}
      </div>
      <div className="case-detail">
        {!selected ? <div className="panel empty-page"><div className="empty-icon"><BookOpen size={25}/></div><h2>اختر تحقيقاً</h2><p>ستظهر هنا المؤشرات والمصادر المرتبطة بالتحقيق.</p></div> : <>
          <div className="panel case-detail-head"><div className="section-head"><div><div className="eyebrow">INVESTIGATION FILE</div><h2>{selected.title}</h2><p>{selected.objective || 'لا يوجد وصف محدد لهذا التحقيق.'}</p></div><span className={'status-tag ' + selected.status}>{selected.status}</span></div><button className="subtle-button" onClick={saveReport} disabled={busy}><FileText size={14}/> حفظ تقرير التحقيق</button></div>
          <div className="panel case-detail-section"><div className="section-head"><div><h2>المؤشرات الرقمية</h2><p>نطاقات وروابط وعناوين IP وبصمات رقمية عامة.</p></div><Signal size={18}/></div>
            <form className="case-form compact-form" onSubmit={addIndicator}><select value={indicatorType} onChange={e => setIndicatorType(e.target.value)}><option value="domain">نطاق</option><option value="url">رابط</option><option value="ip">عنوان IP</option><option value="email">بريد إلكتروني</option><option value="hash">Hash</option><option value="keyword">كلمة مفتاحية</option><option value="other">أخرى</option></select><input required value={indicatorValue} onChange={e => setIndicatorValue(e.target.value)} placeholder="قيمة المؤشر"/><button className="primary" disabled={busy}>إضافة</button></form>
            {indicators.length === 0 ? <p className="muted-note">لم تتم إضافة مؤشرات لهذا التحقيق.</p> : <div className="record-list">{indicators.map(item => <div className="record-row" key={item.id}><span className="record-type">{item.indicator_type}</span><b>{item.indicator_value}</b><span className={'risk-pill ' + item.risk_level}>{item.risk_level}</span></div>)}</div>}
          </div>
          <div className="panel case-detail-section"><div className="section-head"><div><h2>المصادر المفتوحة</h2><p>روابط المقالات والبيانات الرسمية العامة.</p></div><BookOpen size={18}/></div>
            <form className="case-form compact-form" onSubmit={addSource}><input required value={sourceName} onChange={e => setSourceName(e.target.value)} placeholder="اسم المصدر"/><input required type="url" value={sourceUrl} onChange={e => setSourceUrl(e.target.value)} placeholder="https://example.com/article"/><button className="primary" disabled={busy}>حفظ المصدر</button></form>
            {sources.length === 0 ? <p className="muted-note">لا توجد مصادر محفوظة لهذا التحقيق.</p> : <div className="record-list">{sources.map(item => <div className="record-row source-record" key={item.id}><b>{item.source_name}</b><a href={item.source_url} target="_blank" rel="noreferrer">{item.source_url}<ArrowUpRight size={13}/></a></div>)}</div>}
          </div>
        </>}
      </div>
    </div>
  </section>
}
