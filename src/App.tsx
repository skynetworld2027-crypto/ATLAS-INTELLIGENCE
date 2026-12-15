import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Activity, ArrowUpRight, Bell, BookOpen, Bot, ChevronDown, CircleHelp, Compass, Database, Globe2, Languages, LayoutDashboard, LockKeyhole, LogOut, MapPinned, Menu, Search, ShieldCheck, ShieldAlert, Signal, SlidersHorizontal, Sparkles, UserRound, X } from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import InvestigationCenter from './InvestigationCenter'
import MapExplorer from './MapExplorer'
import PublicSourceSearch from './PublicSourceSearch'\nimport AtlasAssistant from './AtlasAssistant'

type Language = 'ar' | 'fr' | 'en'
type Tab = 'overview' | 'investigations' | 'sources' | 'map' | 'assistant'
const copy = {
  en: { overview:'Overview', investigations:'Investigations', sources:'Open sources', map:'Geo overview', assistant:'AI Assistant', search:'Search public sources or analyze a domain…', analyze:'Analyze', welcome:'Good evening', subtitle:'Your public-source research workspace', cases:'Active investigations', indicators:'Tracked indicators', alerts:'Risk alerts', sourcesCount:'Sources collected', quick:'Quick analysis', quickSub:'Assess a public website or domain', recent:'Recent activity', recentSub:'Your latest workspace updates', mapTitle:'Geographic overview', mapSub:'Location data is approximate and source-dependent.', mapOpen:'Open interactive map', disclaimer:'Risk labels are preliminary signals, not proof of malicious activity.', signIn:'Sign in', signUp:'Create account', email:'Email address', password:'Password', authNote:'Use your account to access your private investigations and saved workspace.', demo:'Preview mode', noResults:'No saved investigations yet. Connect your workspace to begin.', analyzeHint:'Enter a public domain or URL to create an analysis record.', profile:'Workspace', settings:'Settings', menu:'Navigation', publicOnly:'Public sources only', selectCase:'Link analysis to investigation', caseRequired:'Create or select an investigation before analysis.', analysisResultTitle:'Analysis result', heuristicScore:'Heuristic score', ipv4:'IPv4', ipv6:'IPv6', signals:'Signals', noSignals:'No heuristic warning signals were identified by this limited check.', rdapRegistrar:'Registrar', rdapCreated:'Registered', rdapExpires:'Expires', rdapNameservers:'Name servers' },
  fr: { overview:'Vue générale', investigations:'Enquêtes', sources:'Sources ouvertes', map:'Vue géographique', assistant:'Assistant IA', search:'Rechercher des sources publiques ou analyser un domaine…', analyze:'Analyser', welcome:'Bonsoir', subtitle:'Votre espace de recherche en sources ouvertes', cases:'Enquêtes actives', indicators:'Indicateurs suivis', alerts:'Alertes de risque', sourcesCount:'Sources collectées', quick:'Analyse rapide', quickSub:'Évaluer un site ou domaine public', recent:'Activité récente', recentSub:'Dernières mises à jour', mapTitle:'Vue géographique', mapSub:'Les données de localisation sont approximatives et dépendent des sources.', mapOpen:'Ouvrir la carte interactive', disclaimer:'Les niveaux de risque sont des signaux préliminaires, pas une preuve d’activité malveillante.', signIn:'Connexion', signUp:'Créer un compte', email:'Adresse e-mail', password:'Mot de passe', authNote:'Connectez-vous ou créez un compte pour accéder à vos enquêtes privées.', demo:'Mode aperçu', noResults:'Aucune enquête enregistrée. Connectez votre espace pour commencer.', analyzeHint:'Saisissez un domaine ou une URL publique pour créer une analyse.', profile:'Espace', settings:'Paramètres', menu:'Navigation', publicOnly:'Sources publiques uniquement', selectCase:'Associer l’analyse à une enquête', caseRequired:'Créez ou sélectionnez une enquête avant l’analyse.', analysisResultTitle:'Résultat de l’analyse', heuristicScore:'Score heuristique', ipv4:'IPv4', ipv6:'IPv6', signals:'Signaux', noSignals:'Aucun signal d’alerte heuristique n’a été identifié par ce contrôle limité.', rdapRegistrar:'Bureau d’enregistrement', rdapCreated:'Créé le', rdapExpires:'Expire le', rdapNameservers:'Serveurs DNS' },
  ar: { overview:'نظرة عامة', investigations:'التحقيقات', sources:'المصادر المفتوحة', map:'العرض الجغرافي', assistant:'المساعد الذكي', search:'ابحث في المصادر العامة أو حلّل نطاقاً…', analyze:'تحليل', welcome:'مساء الخير', subtitle:'مساحة عملك للبحث في المصادر المفتوحة', cases:'التحقيقات النشطة', indicators:'المؤشرات المتابعة', alerts:'تنبيهات المخاطر', sourcesCount:'المصادر المجمعة', quick:'تحليل سريع', quickSub:'تقييم موقع أو نطاق عام', recent:'النشاط الأخير', recentSub:'آخر تحديثات مساحة العمل', mapTitle:'العرض الجغرافي', mapSub:'بيانات الموقع تقريبية وتعتمد على المصدر.', mapOpen:'فتح الخريطة التفاعلية', disclaimer:'تصنيفات المخاطر مؤشرات أولية وليست دليلاً على نشاط ضار.', signIn:'تسجيل الدخول', signUp:'إنشاء حساب', email:'البريد الإلكتروني', password:'كلمة المرور', authNote:'سجّل الدخول أو أنشئ حساباً للوصول إلى تحقيقاتك ومساحة عملك الخاصة.', demo:'وضع المعاينة', noResults:'لا توجد تحقيقات محفوظة بعد. اربط مساحة العمل للبدء.', analyzeHint:'أدخل نطاقاً أو رابطاً عاماً لإنشاء سجل تحليل.', profile:'مساحة العمل', settings:'الإعدادات', menu:'التنقل', publicOnly:'المصادر العامة فقط', selectCase:'ربط التحليل بملف التحقيق', caseRequired:'أنشئ تحقيقاً أو اختر ملفاً قبل بدء التحليل.', analysisResultTitle:'نتيجة التحليل', heuristicScore:'الدرجة الاستدلالية', ipv4:'IPv4', ipv6:'IPv6', signals:'المؤشرات', noSignals:'لم يُعثر على مؤشرات تحذير ضمن حدود هذا الفحص.', rdapRegistrar:'جهة التسجيل', rdapCreated:'تاريخ التسجيل', rdapExpires:'تاريخ الانتهاء', rdapNameservers:'خوادم الأسماء' },
}
const nav: { id: Tab; icon: typeof LayoutDashboard; key: 'overview'|'investigations'|'sources'|'map'|'assistant' }[] = [
  { id:'overview', icon:LayoutDashboard, key:'overview' },
  { id:'investigations', icon:Compass, key:'investigations' },
  { id:'sources', icon:BookOpen, key:'sources' },
  { id:'map', icon:MapPinned, key:'map' },\n  { id:'assistant', icon:Bot, key:'assistant' },
]
const metrics = [
  { key:'cases', value:'08', delta:'+2 this week', icon:Compass, tone:'blue' },
  { key:'indicators', value:'124', delta:'+18 this week', icon:Signal, tone:'violet' },
  { key:'alerts', value:'03', delta:'1 requires review', icon:ShieldAlert, tone:'amber' },
  { key:'sourcesCount', value:'56', delta:'Across 6 investigations', icon:Database, tone:'teal' },
]
function App() {
  const [language, setLanguage] = useState<Language>('ar')
  const [tab, setTab] = useState<Tab>('overview')
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [analysisResult, setAnalysisResult] = useState<any>(null)
  const [analysisCases, setAnalysisCases] = useState<Array<{id:string;title:string}>>([])
  const [analysisCaseId, setAnalysisCaseId] = useState('')
  const [session, setSession] = useState<any>(null)
  const [stats, setStats] = useState({ cases: 0, indicators: 0, alerts: 0, sourcesCount: 0 })
  const [recentEvents, setRecentEvents] = useState<any[]>([])
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authMode, setAuthMode] = useState<'signin'|'signup'>('signin')
  const [mobileOpen, setMobileOpen] = useState(false)
  const t = copy[language]
  const rtl = language === 'ar'

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  const pageTitle = useMemo(() => t[tab], [tab, t])

  useEffect(() => {
    if (!supabase || !session?.user) {
      setStats({ cases: 0, indicators: 0, alerts: 0, sourcesCount: 0 })
      return
    }
    let active = true
    async function loadStats() {
      const [cases, indicators, alerts, sources] = await Promise.all([
        supabase!.from('investigations').select('id', { count: 'exact', head: true }),
        supabase!.from('indicators').select('id', { count: 'exact', head: true }),
        supabase!.from('indicators').select('id', { count: 'exact', head: true }).in('risk_level', ['high', 'critical']),
        supabase!.from('source_records').select('id', { count: 'exact', head: true }),
      ])
      if (active) setStats({
        cases: cases.count ?? 0,
        indicators: indicators.count ?? 0,
        alerts: alerts.count ?? 0,
        sourcesCount: sources.count ?? 0,
      })
    }
    void loadStats()
    return () => { active = false }
  }, [session])

  useEffect(() => {
    if (!supabase || !session?.user?.id) { setRecentEvents([]); return }
    let active = true
    async function loadRecentEvents() {
      const { data, error } = await supabase!.from('audit_logs')
        .select('id,action,resource_type,created_at,metadata')
        .order('created_at', { ascending: false }).limit(8)
      if (!active) return
      if (error) { console.warn('Could not load audit activity', error.message); return }
      setRecentEvents(data ?? [])
    }
    void loadRecentEvents()
    return () => { active = false }
  }, [session?.user?.id, tab, analysisResult])

  useEffect(() => {
    if (!supabase || !session?.user?.id) {
      setAnalysisCases([])
      setAnalysisCaseId('')
      return
    }
    let active = true
    supabase.from('investigations').select('id,title').order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active) return
        if (error) { setNotice(error.message); return }
        const rows = data ?? []
        setAnalysisCases(rows)
        setAnalysisCaseId(current => current && rows.some(row => row.id === current) ? current : (rows[0]?.id ?? ''))
      })
    return () => { active = false }
  }, [session?.user?.id, tab])

  async function authenticate(event: FormEvent) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true); setNotice('')
    const result = authMode === 'signup'
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    setNotice(result.error?.message ?? (authMode === 'signup' ? 'Check your email to confirm your account.' : 'Signed in successfully.'))
  }

  async function analyze(event: FormEvent) {
    event.preventDefault()
    const value = query.trim()
    if (!value) return
    if (!analysisCaseId) {
      setNotice(t.caseRequired)
      setTab('investigations')
      return
    }
    if (!supabase || !session?.user) {
      setNotice('Please connect Supabase and sign in before running an analysis.')
      return
    }
    setBusy(true); setNotice(''); setAnalysisResult(null)
    const { data, error } = await supabase.functions.invoke('analyze-url', { body: { url: value, investigation_id: analysisCaseId } })
    setBusy(false)
    if (error) {
      setNotice(error.message || 'The analysis service could not be reached.')
      return
    }
    if (!data?.ok) {
      setNotice(data?.error || 'The analysis could not be completed.')
      return
    }
    setAnalysisResult(data.result)
    setNotice('Passive analysis completed and saved to your workspace.')
    setQuery('')
  }

  async function logout() { await supabase?.auth.signOut() }

  if (isSupabaseConfigured && !session) return (
    <main className="auth-shell" dir={rtl ? 'rtl' : 'ltr'}>
      <section className="auth-art">
        <div className="brand"><span className="brand-mark"><Globe2 size={23}/></span><span>ATLAS<span className="brand-light"> INTELLIGENCE</span></span></div>
        <div className="auth-copy"><div className="eyebrow"><ShieldCheck size={14}/> OPEN-SOURCE INTELLIGENCE WORKSPACE</div><h1>Clarity from<br/><em>open information.</em></h1><p>Research public sources, organize investigations, and assess digital exposure in one secure workspace.</p></div>
        <div className="auth-foot"><span>OSINT • RESEARCH • DIGITAL RISK</span><span>v0.1.0</span></div>
      </section>
      <section className="auth-panel"><div className="language-switch"><Languages size={16}/>{(['ar','fr','en'] as Language[]).map(l=><button className={language===l?'selected':''} onClick={()=>setLanguage(l)} key={l}>{l.toUpperCase()}</button>)}</div><form className="auth-card" onSubmit={authenticate}><div className="auth-icon"><LockKeyhole/></div><h2>{authMode==='signin'?t.signIn:t.signUp}</h2><p>{t.authNote}</p><label>{t.email}<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>{t.password}<input type="password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••"/></label><button className="primary wide" disabled={busy}>{busy?'…':authMode==='signin'?t.signIn:t.signUp}<ArrowUpRight size={16}/></button>{notice&&<div className="notice">{notice}</div>}{analysisResult&&<div className="analysis-result"><div className="result-heading"><b>Analysis result</b><span className={'risk-pill '+analysisResult.risk_level}>{analysisResult.risk_level?.toUpperCase()}</span></div><div className="result-host">{analysisResult.normalized_host}</div><div className="result-meta">Heuristic score: {analysisResult.heuristic_score}/100 · {analysisResult.dns?.A?.length ?? 0} IPv4 · {analysisResult.dns?.AAAA?.length ?? 0} IPv6</div>{analysisResult.signals?.length>0?<ul>{analysisResult.signals.map((s:any)=><li key={s.code}><b>{s.code}</b> — {s.detail}</li>)}</ul>:<p>No heuristic warning signals were identified by this limited check.</p>}<small>{analysisResult.limitations?.join(' ')}</small></div>}<button type="button" className="text-button" onClick={()=>setAuthMode(authMode==='signin'?'signup':'signin')}>{authMode==='signin'?t.signUp:t.signIn}</button></form><div className="auth-bottom">Protected workspace · Your investigations remain private</div></section>
    </main>
  )

  return (
    <div className="app-shell" dir={rtl?'rtl':'ltr'}>
      <aside className={mobileOpen?'sidebar open':'sidebar'}>
        <div className="brand"><span className="brand-mark"><Globe2 size={22}/></span><span>ATLAS<span className="brand-light"> INTELLIGENCE</span></span><button className="mobile-close" onClick={()=>setMobileOpen(false)}><X/></button></div>
        <div className="workspace-label">{t.profile}<ChevronDown size={14}/></div>
        <div className="workspace-card"><div className="workspace-avatar">A</div><div><b>Atlas Workspace</b><small>{session?.user?.email ?? t.demo}</small></div><ChevronDown size={15}/></div>
        <div className="nav-caption">{t.menu}</div>
        <nav>{nav.map(item=>{const Icon=item.icon;return <button key={item.id} className={tab===item.id?'nav-item active':'nav-item'} onClick={()=>{setTab(item.id);setMobileOpen(false)}}><Icon size={18}/><span>{t[item.key]}</span></button>})}</nav>
        <div className="sidebar-bottom"><div className="secure-card"><ShieldCheck size={18}/><b>Privacy first</b><p>Private workspaces with owner-scoped access controls.</p><span><span className="status-dot"/> RLS protection enabled in schema</span></div><button className="nav-item"><CircleHelp size={18}/><span>Help & documentation</span></button>{session&&<button className="nav-item" onClick={logout}><LogOut size={18}/><span>Sign out</span></button>}</div>
      </aside>
      {mobileOpen&&<button className="scrim" onClick={()=>setMobileOpen(false)} aria-label="Close navigation"/>}
      <main className="main">
        <header className="topbar"><div className="top-left"><button className="mobile-menu" onClick={()=>setMobileOpen(true)}><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <b>{pageTitle}</b></div></div><div className="top-actions"><span className="live-pill"><span className="status-dot"/> {t.publicOnly}</span><div className="language-switch compact"><Languages size={15}/>{(['ar','fr','en'] as Language[]).map(l=><button className={language===l?'selected':''} onClick={()=>setLanguage(l)} key={l}>{l.toUpperCase()}</button>)}</div><button className="icon-button" aria-label="Notifications"><Bell size={18}/><i/></button><div className="user-avatar"><UserRound size={17}/></div></div></header>
        <div className="content">
          <div className="page-heading"><div><div className="eyebrow"><Sparkles size={14}/> INTELLIGENCE OVERVIEW</div><h1>{t.welcome}</h1><p>{t.subtitle}</p></div><div className="date-chip"><Activity size={15}/> {new Intl.DateTimeFormat(language==='ar'?'ar-DZ':language==='fr'?'fr-FR':'en-US',{dateStyle:'medium'}).format(new Date())}</div></div>
          {tab==='overview'&&<>
            <section className="metric-grid">{metrics.map(m=>{const Icon=m.icon;return <article className="metric-card" key={m.key}><div className="metric-top"><span>{t[m.key as keyof typeof t]}</span><i className={'metric-icon '+m.tone}><Icon size={18}/></i></div><div className="metric-value">{stats[m.key as keyof typeof stats].toString().padStart(2, '0')}</div><div className="metric-delta">Live count from your private workspace</div></article>})}</section>
            <section className="analysis-panel"><div className="panel-glow"/><div className="analysis-intro"><div className="analysis-icon"><Search size={20}/></div><div><h2>{t.quick}</h2><p>{t.quickSub}</p></div><span className="beta-tag">BETA</span></div><form className="analysis-form" onSubmit={analyze}><select className="analysis-case-select" required disabled={analysisCases.length===0 || busy} value={analysisCaseId} onChange={e=>setAnalysisCaseId(e.target.value)} aria-label={t.selectCase}><option value="">{analysisCases.length===0?t.caseRequired:t.selectCase}</option>{analysisCases.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select><div className="search-field"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t.search}/><kbd>URL / DOMAIN</kbd></div><button className="primary" disabled={busy}>{busy?'…':t.analyze}<ArrowUpRight size={17}/></button></form><div className="analysis-foot"><span><ShieldCheck size={14}/> {t.publicOnly}</span><span><LockKeyhole size={13}/> Secure workspace</span><span><SlidersHorizontal size={14}/> Reputation checks require provider setup</span></div>{notice&&<div className="notice">{notice}</div>}</section>
            {analysisResult&&<section className="analysis-result"><div className="result-heading"><b>{t.analysisResultTitle}</b><span className={'risk-pill '+analysisResult.risk_level}>{analysisResult.risk_level?.toUpperCase()}</span></div><div className="result-host">{analysisResult.normalized_host}</div><div className="result-meta">{t.heuristicScore}: {analysisResult.heuristic_score}/100 · {analysisResult.dns?.A?.length ?? 0} {t.ipv4} · {analysisResult.dns?.AAAA?.length ?? 0} {t.ipv6}</div>{analysisResult.rdap?.available&&<div className="result-meta" style={{marginTop:8}}>{analysisResult.rdap.registrar&&<span>{t.rdapRegistrar}: {analysisResult.rdap.registrar} · </span>}{analysisResult.rdap.created_at&&<span>{t.rdapCreated}: {new Date(analysisResult.rdap.created_at).toLocaleDateString()} · </span>}{analysisResult.rdap.expires_at&&<span>{t.rdapExpires}: {new Date(analysisResult.rdap.expires_at).toLocaleDateString()}</span>}{analysisResult.rdap.nameservers?.length>0&&<div>{t.rdapNameservers}: {analysisResult.rdap.nameservers.join(', ')}</div>}</div>}{analysisResult.signals?.length>0?<><b>{t.signals}</b><ul>{analysisResult.signals.map((s:any)=><li key={s.code}><b>{s.code}</b> — {s.detail}</li>)}</ul></>:<p>{t.noSignals}</p>}<small>{analysisResult.limitations?.join(' ')}</small></section>}
          <section className="lower-grid"><article className="panel activity-panel"><div className="section-head"><div><h2>{t.recent}</h2><p>{t.recentSub}</p></div><button type="button" className="subtle-button" onClick={()=>setTab('investigations')}>{t.investigations} <ArrowUpRight size={14}/></button></div>{recentEvents.length === 0 ? <div className="empty-state"><div className="empty-icon"><Database size={22}/></div><b>{t.noResults}</b><span>No recorded workspace actions yet.</span></div> : <div className="record-list">{recentEvents.map((event:any)=><div className="record-row" key={event.id}><b>{String(event.action).replaceAll('_',' ')}</b><span className="record-type">{event.resource_type || 'workspace'}</span><small>{new Date(event.created_at).toLocaleString(language==='ar'?'ar-DZ':language==='fr'?'fr-FR':'en-US')}</small></div>)}</div>}</article><article className="panel map-panel"><div className="section-head"><div><h2>{t.mapTitle}</h2><p>{t.mapSub}</p></div><MapPinned size={19}/></div><button type="button" className="map-art map-open" onClick={()=>setTab('map')}><Globe2 size={30}/><span>{t.mapOpen}</span><ArrowUpRight size={16}/></button><div className="map-legend"><span>{t.mapOpen}</span><span>OpenStreetMap · no live location feed</span></div></article></section>
          </>}
          {tab==='investigations'&&<InvestigationCenter session={session} language={language} busy={busy} setBusy={setBusy} setNotice={setNotice}/>}
          {tab==='sources'&&<PublicSourceSearch session={session} language={language} />}
          {tab==='map'&&<MapExplorer/>}\n          {tab==='assistant'&&<AtlasAssistant session={session} language={language}/ >}
          <footer className="footer"><span>© 2026 ATLAS INTELLIGENCE</span><span><ShieldCheck size={13}/> {t.disclaimer}</span><a href="https://github.com/skynetworld2027-crypto/ATLAS-INTELLIGENCE" target="_blank" rel="noreferrer">Repository <ArrowUpRight size={12}/></a></footer>
        </div>
      </main>
    </div>
  )
}
export default App
