import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Bot, Send, Sparkles, User, LoaderCircle, ShieldCheck } from 'lucide-react'
import { supabase } from './lib/supabase'

type Language = 'ar' | 'fr' | 'en'
type Message = { role: 'user' | 'assistant'; content: string }
type Props = { session: any; language: Language }

const words = {
  ar: { title: 'مساعد ATLAS الذكي', sub: 'مساعد تحقيقي يتعامل مع المصادر العامة وأدوات التحليل المصرح بها.', placeholder: 'اكتب طلبك… مثال: حلّل example.com أو ابحث عن الأمن السيبراني في الجزائر', send: 'إرسال', choose: 'اختر ملف التحقيق', noCases: 'أنشئ ملف تحقيق أولاً من مركز التحقيقات.', welcome: 'مرحباً. أستطيع البحث في الأخبار العامة، تحليل النطاقات بشكل سلبي، تلخيص النتائج وربطها بملف التحقيق.', thinking: 'أحلل طلبك…', error: 'تعذر تنفيذ الطلب. تحقق من إعداد خدمة الذكاء الاصطناعي وحاول مجدداً.', disclaimer: 'النتائج مؤشرات أولية وليست إثباتاً. لا يتتبع المساعد أشخاصاً ولا يصل إلى كاميرات خاصة أو أنظمة غير مصرح بها.' },
  fr: { title: 'Assistant intelligent ATLAS', sub: 'Assistant de recherche utilisant des sources publiques et des outils autorisés.', placeholder: 'Votre demande… ex. analyser example.com ou rechercher cybersécurité Algérie', send: 'Envoyer', choose: 'Choisir un dossier', noCases: 'Créez d’abord un dossier dans le centre d’investigation.', welcome: 'Bonjour. Je peux rechercher des actualités publiques, analyser passivement des domaines, résumer les résultats et les relier à un dossier.', thinking: 'Analyse en cours…', error: 'Impossible de traiter la demande. Vérifiez la configuration IA et réessayez.', disclaimer: 'Les résultats sont des indices, pas des preuves. Aucun suivi de personne, accès à des caméras privées ou systèmes non autorisés.' },
  en: { title: 'ATLAS Intelligence Assistant', sub: 'An investigative assistant for public sources and authorized analysis tools.', placeholder: 'Ask something… e.g. analyze example.com or search cybersecurity Algeria', send: 'Send', choose: 'Select investigation', noCases: 'Create an investigation in the Investigation Center first.', welcome: 'Hello. I can search public news, passively analyze domains, summarize findings, and link results to an investigation.', thinking: 'Working on your request…', error: 'The request failed. Check the AI service configuration and try again.', disclaimer: 'Findings are preliminary leads, not proof. The assistant does not track people, access private cameras, or test unauthorized systems.' }
}

export default function AtlasAssistant({ session, language }: Props) {
  const t = words[language]
  const [cases, setCases] = useState<Array<{id:string;title:string}>>([])
  const [caseId, setCaseId] = useState('')
  const [messages, setMessages] = useState<Message[]>([{ role: 'assistant', content: t.welcome }])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!supabase || !session?.user?.id) { setCases([]); setCaseId(''); return }
    let active = true
    supabase.from('investigations').select('id,title').order('created_at', { ascending: false }).then(({data, error}) => {
      if (!active) return
      if (error) { setNotice(error.message); return }
      const rows = data ?? []
      setCases(rows)
      setCaseId(current => current && rows.some(row => row.id === current) ? current : (rows[0]?.id ?? ''))
    })
    return () => { active = false }
  }, [session?.user?.id])

  async function submit(event: FormEvent) {
    event.preventDefault()
    const prompt = input.trim()
    if (!prompt || busy || !caseId || !supabase) return
    setMessages(current => [...current, { role: 'user', content: prompt }])
    setInput('')
    setBusy(true)
    setNotice('')
    const { data, error } = await supabase.functions.invoke('atlas-assistant', {
      body: { message: prompt, investigation_id: caseId, history: messages.slice(-8) }
    })
    setBusy(false)
    if (error || !data?.ok) {
      setNotice(data?.error || error?.message || t.error)
      return
    }
    setMessages(current => [...current, { role: 'assistant', content: data.reply }])
  }

  return <section className="panel" style={{ padding: 20, display: 'grid', gap: 16, minHeight: '68vh' }}>
    <div className="section-head">
      <div><h2><Bot size={20} style={{verticalAlign:'middle', marginInlineEnd:8}}/>{t.title}</h2><p>{t.sub}</p></div>
      <span className="beta-tag"><Sparkles size={12}/> AI</span>
    </div>
    <label style={{display:'grid',gap:6,maxWidth:520,fontSize:13}}>
      {t.choose}
      <select value={caseId} onChange={e=>setCaseId(e.target.value)} disabled={busy || !cases.length} style={{padding:12,borderRadius:10,border:'1px solid var(--line,#334155)',background:'var(--surface-2,#0f172a)',color:'inherit'}}>
        {!cases.length && <option value="">{t.choose}</option>}
        {cases.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}
      </select>
    </label>
    {!cases.length && <p className="muted-note">{t.noCases}</p>}
    <div aria-live="polite" style={{display:'grid',alignContent:'start',gap:12,flex:1,minHeight:260,maxHeight:'52vh',overflowY:'auto',padding:4}}>
      {messages.map((message,index)=><div key={index} style={{display:'flex',gap:10,alignItems:'flex-start',flexDirection:message.role==='user'?'row-reverse':'row'}}>
        <span style={{width:32,height:32,flex:'0 0 32px',borderRadius:12,display:'grid',placeItems:'center',background:message.role==='user'?'var(--surface-2,#172033)':'rgba(59,130,246,.16)'}}>{message.role==='user'?<User size={16}/>:<Bot size={17}/>}</span>
        <div style={{maxWidth:'min(88%,760px)',padding:'12px 14px',borderRadius:14,background:message.role==='user'?'var(--surface-2,#172033)':'rgba(59,130,246,.08)',border:'1px solid var(--line,#334155)',whiteSpace:'pre-wrap',lineHeight:1.65,fontSize:14}}>{message.content}</div>
      </div>)}
      {busy && <div className="muted-note"><LoaderCircle size={15} style={{verticalAlign:'middle',marginInlineEnd:8}}/>{t.thinking}</div>}
    </div>
    {notice && <p role="alert" className="muted-note">{notice}</p>}
    <form onSubmit={submit} style={{display:'flex',gap:8,alignItems:'stretch'}}>
      <input value={input} onChange={e=>setInput(e.target.value)} placeholder={t.placeholder} disabled={busy || !caseId} maxLength={4000} style={{flex:1,minWidth:0,padding:'13px 14px',borderRadius:10,border:'1px solid var(--line,#334155)',background:'var(--surface-2,#0f172a)',color:'inherit'}}/>
      <button className="primary" type="submit" disabled={busy || !caseId || !input.trim()}><Send size={16}/>{t.send}</button>
    </form>
    <p className="muted-note" style={{fontSize:12,margin:0}}><ShieldCheck size={13} style={{verticalAlign:'middle',marginInlineEnd:6}}/>{t.disclaimer}</p>
  </section>
}
