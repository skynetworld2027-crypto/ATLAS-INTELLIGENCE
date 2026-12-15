import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { BookOpen, Compass, Database, FileText, Signal, ArrowUpRight, GitBranch, RefreshCw } from 'lucide-react'
import { supabase } from './lib/supabase'

type Language = 'ar' | 'fr' | 'en'
type Props = {
  session: any
  language?: Language
  busy: boolean
  setBusy: (value: boolean) => void
  setNotice: (value: string) => void
}

const messages = {
  ar: {
    title: 'مركز التحقيقات الرقمية', subtitle: 'أنشئ ملفاً منظماً واجمع المؤشرات والمصادر العامة داخله.',
    create: 'إنشاء تحقيق', caseTitle: 'عنوان التحقيق', objective: 'الهدف أو وصف مختصر (اختياري)',
    files: 'ملفات التحقيق', saved: 'تحقيق محفوظ', noCases: 'لا توجد تحقيقات بعد', firstCase: 'أنشئ أول ملف من النموذج أعلاه.',
    choose: 'اختر تحقيقاً', chooseHint: 'ستظهر هنا المؤشرات والمصادر المرتبطة بالتحقيق.',
    file: 'ملف التحقيق', noObjective: 'لا يوجد وصف محدد لهذا التحقيق.', saveReport: 'حفظ تقرير التحقيق',
    indicators: 'المؤشرات الرقمية', indicatorsHint: 'نطاقات وروابط وعناوين IP وبصمات رقمية عامة.',
    correlations: 'الروابط الذكية بين المؤشرات', runCorrelation: 'اكتشاف العلاقات', noCorrelations: 'لم يتم اكتشاف روابط مؤكدة بعد. شغّل محرك الربط لتحليل مؤشرات هذا التحقيق.', correlationHint: 'يربط المحرك المؤشرات المتطابقة والنطاقات المشتركة مع إظهار الأدلة.', confidence: 'درجة الثقة', evidence: 'مراجع الأدلة', analyses: 'سجل التحليلات', analysesHint: 'نتائج فحص النطاقات السلبية المحفوظة في هذا التحقيق.', noAnalyses: 'لا توجد نتائج تحليل مسجلة لهذا التحقيق بعد.',
    indicatorValue: 'قيمة المؤشر', add: 'إضافة', noIndicators: 'لم تتم إضافة مؤشرات لهذا التحقيق.',
    sources: 'المصادر المفتوحة', sourcesHint: 'روابط المقالات والبيانات الرسمية العامة.',
    sourceName: 'اسم المصدر', sourceUrl: 'https://example.com/article', saveSource: 'حفظ المصدر',
    noSources: 'لا توجد مصادر محفوظة لهذا التحقيق.', domain: 'نطاق', url: 'رابط', ip: 'عنوان IP',
    email: 'بريد إلكتروني', hash: 'بصمة Hash', keyword: 'كلمة مفتاحية', other: 'أخرى',
    draft: 'مسودة', queued: 'في الانتظار', running: 'قيد التنفيذ', completed: 'مكتمل', failed: 'فشل',
    created: 'تم إنشاء التحقيق وحفظه في مساحة العمل الخاصة بك.', indicatorAdded: 'تمت إضافة المؤشر إلى التحقيق.',
    sourceAdded: 'تم حفظ المصدر العام.', reportSaved: 'تم حفظ التقرير ضمن سجل التحقيق.',
    reportTitle: 'تقرير التحقيق — ', reportNote: 'يلخص هذا التقرير المعلومات العامة التي حفظها المستخدم. تصنيفات المخاطر مؤشرات أولية وليست دليلاً على مخالفة.',
    publicOnly: 'مصادر عامة فقط', invalidSource: 'يرجى إدخال اسم مصدر ورابط صحيح.'
  },
  fr: {
    title: 'Centre d’investigation numérique', subtitle: 'Créez un dossier et regroupez-y des indicateurs et des sources publiques.',
    create: 'Créer une enquête', caseTitle: 'Titre de l’enquête', objective: 'Objectif ou courte description (facultatif)',
    files: 'Dossiers d’enquête', saved: 'enquête(s) enregistrée(s)', noCases: 'Aucune enquête pour le moment', firstCase: 'Créez votre premier dossier avec le formulaire ci-dessus.',
    choose: 'Sélectionner une enquête', chooseHint: 'Les indicateurs et les sources associés apparaîtront ici.',
    file: 'DOSSIER D’ENQUÊTE', noObjective: 'Aucune description fournie.', saveReport: 'Enregistrer le rapport',
    indicators: 'Indicateurs numériques', indicatorsHint: 'Domaines, URL, adresses IP et empreintes numériques publiques.',
    correlations: 'Corrélations entre indicateurs', runCorrelation: 'Détecter les relations', noCorrelations: 'Aucune relation détectée. Lancez le moteur sur les indicateurs de cette enquête.', correlationHint: 'Relie les valeurs identiques et les hôtes communs avec leurs éléments de preuve.', confidence: 'Confiance', evidence: 'Références des preuves', analyses: 'Historique des analyses', analysesHint: 'Évaluations passives des domaines enregistrées dans cette enquête.', noAnalyses: 'Aucun résultat d’analyse enregistré pour le moment.',
    indicatorValue: 'Valeur de l’indicateur', add: 'Ajouter', noIndicators: 'Aucun indicateur dans cette enquête.',
    sources: 'Sources ouvertes', sourcesHint: 'Liens vers des articles et des publications officielles publiques.',
    sourceName: 'Nom de la source', sourceUrl: 'https://example.com/article', saveSource: 'Enregistrer la source',
    noSources: 'Aucune source enregistrée dans cette enquête.', domain: 'Domaine', url: 'URL', ip: 'Adresse IP',
    email: 'E-mail', hash: 'Empreinte Hash', keyword: 'Mot-clé', other: 'Autre',
    draft: 'Brouillon', queued: 'En attente', running: 'En cours', completed: 'Terminé', failed: 'Échec',
    created: 'Enquête créée et enregistrée dans votre espace privé.', indicatorAdded: 'Indicateur ajouté à l’enquête.',
    sourceAdded: 'Source publique enregistrée.', reportSaved: 'Rapport enregistré dans le dossier.',
    reportTitle: 'Rapport d’enquête — ', reportNote: 'Ce rapport résume les informations publiques enregistrées par l’utilisateur. Les niveaux de risque sont des signaux préliminaires, pas une preuve d’abus.',
    publicOnly: 'Sources publiques uniquement', invalidSource: 'Veuillez saisir un nom de source et une URL valide.'
  },
  en: {
    title: 'Digital Investigation Center', subtitle: 'Create an organized case file and collect public indicators and sources.',
    create: 'Create investigation', caseTitle: 'Investigation title', objective: 'Objective or short description (optional)',
    files: 'Investigation files', saved: 'saved investigation(s)', noCases: 'No investigations yet', firstCase: 'Create your first case using the form above.',
    choose: 'Select an investigation', chooseHint: 'Indicators and sources linked to this case will appear here.',
    file: 'INVESTIGATION FILE', noObjective: 'No objective provided.', saveReport: 'Save investigation report',
    indicators: 'Digital indicators', indicatorsHint: 'Domains, URLs, IP addresses, and public digital fingerprints.',
    correlations: 'Indicator correlations', runCorrelation: 'Run correlation engine', noCorrelations: 'No relationships found yet. Run the engine against this investigation’s indicators.', correlationHint: 'Connects matching values and shared hosts while preserving evidence references.', confidence: 'Confidence', evidence: 'Evidence references', analyses: 'Analysis history', analysesHint: 'Passive domain assessments saved to this investigation.', noAnalyses: 'No analysis results have been recorded yet.',
    indicatorValue: 'Indicator value', add: 'Add', noIndicators: 'No indicators have been added to this investigation.',
    sources: 'Open sources', sourcesHint: 'Links to public articles and official publications.',
    sourceName: 'Source name', sourceUrl: 'https://example.com/article', saveSource: 'Save source',
    noSources: 'No sources saved to this investigation.', domain: 'Domain', url: 'URL', ip: 'IP address',
    email: 'Email', hash: 'Hash', keyword: 'Keyword', other: 'Other',
    draft: 'Draft', queued: 'Queued', running: 'Running', completed: 'Completed', failed: 'Failed',
    created: 'Investigation created and saved to your private workspace.', indicatorAdded: 'Indicator added to the investigation.',
    sourceAdded: 'Public source saved.', reportSaved: 'Report saved to the investigation record.',
    reportTitle: 'Investigation report — ', reportNote: 'This report summarizes public information saved by the user. Risk labels are preliminary signals, not proof of wrongdoing.',
    publicOnly: 'Public sources only', invalidSource: 'Enter a source name and a valid URL.'
  }
}

export default function InvestigationCenter({ session, language = 'ar', busy, setBusy, setNotice }: Props) {
  const t = messages[language]
  async function audit(action: string, resourceType: string, resourceId?: string, metadata: Record<string, unknown> = {}) {
    if (!supabase || !session?.user?.id) return
    const { error } = await supabase.from('audit_logs').insert({
      owner_id: session.user.id, action, resource_type: resourceType,
      resource_id: resourceId ?? null, metadata
    })
    if (error) console.warn('Audit event could not be saved', error.message)
  }
  const [cases, setCases] = useState<any[]>([])
  const [selected, setSelected] = useState<any>(null)
  const [indicators, setIndicators] = useState<any[]>([])
  const [sources, setSources] = useState<any[]>([])
  const [analysisResults, setAnalysisResults] = useState<any[]>([])
  const [correlations, setCorrelations] = useState<any[]>([])
  const [correlationBusy, setCorrelationBusy] = useState(false)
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
    if (!supabase || !selected?.id) { setIndicators([]); setSources([]); setAnalysisResults([]); setCorrelations([]); return }
    let active = true
    Promise.all([
      supabase.from('indicators').select('id,indicator_type,indicator_value,risk_level,created_at').eq('investigation_id', selected.id).order('created_at', { ascending: false }),
      supabase.from('source_records').select('id,source_name,source_url,source_type,captured_at').eq('investigation_id', selected.id).order('captured_at', { ascending: false }),
      supabase.from('analysis_results').select('id,result_type,risk_level,source_url,evidence,created_at').eq('investigation_id', selected.id).order('created_at', { ascending: false }),
      supabase.from('indicator_relationships').select('id,left_indicator_id,right_indicator_id,relationship_type,confidence,explanation,evidence,created_at').eq('investigation_id', selected.id).order('confidence', { ascending: false }),
    ]).then(([i, s, a, r]) => {
      if (!active) return
      if (i.error) setNotice(i.error.message); else setIndicators(i.data ?? [])
      if (s.error) setNotice(s.error.message); else setSources(s.data ?? [])
      if (a.error) setNotice(a.error.message); else setAnalysisResults(a.data ?? [])
      if (r.error) setNotice(r.error.message); else setCorrelations(r.data ?? [])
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
    setNotice(t.created)
    await audit('investigation_created', 'investigation', data.id, { title: data.title })
  }

  async function addIndicator(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !selected?.id || !indicatorValue.trim()) return
    setBusy(true); setNotice('')
    const { data, error } = await supabase.from('indicators').insert({
      investigation_id: selected.id, owner_id: session.user.id,
      indicator_type: indicatorType, indicator_value: indicatorValue.trim(), risk_level: 'unknown'
    }).select('id,indicator_type,indicator_value,risk_level,created_at').single()
    setBusy(false)
    if (error) { setNotice(error.message); return }
    setIndicators(current => [data, ...current]); setIndicatorValue(''); setNotice(t.indicatorAdded)
    await audit('indicator_added', 'indicator', data.id, { investigation_id: selected.id, indicator_type: data.indicator_type })
  }

  async function runCorrelation() {
    if (!supabase || !selected?.id) return
    setCorrelationBusy(true); setNotice('')
    const { data, error } = await supabase.functions.invoke('correlation-engine', { body: { investigation_id: selected.id } })
    setCorrelationBusy(false)
    if (error || !data?.ok) { setNotice(error?.message || data?.error || 'Correlation engine failed.'); return }
    setCorrelations(data.relationships ?? [])
    setNotice(`${data.relationships_found ?? 0} relationships evaluated across ${data.scanned_indicators ?? 0} indicators.`)
    await audit('indicator_correlation_completed', 'investigation', selected.id, { scanned_indicators: data.scanned_indicators ?? 0, relationships_found: data.relationships_found ?? 0 })
  }

  async function addSource(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !selected?.id || !sourceName.trim() || !sourceUrl.trim()) {
      setNotice(t.invalidSource)
      return
    }
    try { new URL(sourceUrl.trim()) } catch { setNotice(t.invalidSource); return }
    setBusy(true); setNotice('')
    const { data, error } = await supabase.from('source_records').insert({
      owner_id: session.user.id, investigation_id: selected.id,
      source_name: sourceName.trim(), source_url: sourceUrl.trim(), source_type: 'web'
    }).select('id,source_name,source_url,source_type,captured_at').single()
    setBusy(false)
    if (error) { setNotice(error.message); return }
    setSources(current => [data, ...current]); setSourceName(''); setSourceUrl(''); setNotice(t.sourceAdded)
    await audit('source_saved', 'source_record', data.id, { investigation_id: selected.id, source_name: data.source_name })
  }

  async function saveReport() {
    if (!supabase || !selected?.id) return
    setBusy(true); setNotice('')
    const content = {
      generated_at: new Date().toISOString(),
      investigation: { title: selected.title, objective: selected.objective, status: selected.status },
      indicators, analysis_results: analysisResults, indicator_relationships: correlations, public_sources: sources,
      note: t.reportNote
    }
    const { error } = await supabase.from('reports').insert({
      investigation_id: selected.id, title: t.reportTitle + selected.title, content
    })
    setBusy(false)
    setNotice(error ? error.message : t.reportSaved)
    if (!error) await audit('report_saved', 'investigation', selected.id, { title: t.reportTitle + selected.title })
  }

  const statusLabel = (status: string) => t[status as keyof typeof t] || status
  const indicatorLabel = (type: string) => t[type as keyof typeof t] || type

  return <section className="investigation-workspace">
    <div className="panel case-create">
      <div className="section-head"><div><h2>{t.title}</h2><p>{t.subtitle}</p></div><Compass size={20}/></div>
      <form className="case-form" onSubmit={createCase}>
        <input required value={title} onChange={e => setTitle(e.target.value)} placeholder={t.caseTitle} aria-label={t.caseTitle}/>
        <input value={objective} onChange={e => setObjective(e.target.value)} placeholder={t.objective} aria-label={t.objective}/>
        <button className="primary" disabled={busy}>{t.create} <ArrowUpRight size={16}/></button>
      </form>
    </div>
    <div className="case-layout">
      <div className="panel case-list">
        <div className="section-head"><div><h2>{t.files}</h2><p>{cases.length} {t.saved}</p></div></div>
        {cases.length === 0 ? <div className="empty-state"><div className="empty-icon"><Database size={22}/></div><b>{t.noCases}</b><span>{t.firstCase}</span></div> :
          cases.map(item => <button type="button" key={item.id} className={'case-row ' + (selected?.id === item.id ? 'selected' : '')} onClick={() => setSelected(item)}>
            <span className="case-row-icon"><Compass size={17}/></span><span className="case-row-copy"><b>{item.title}</b><small>{item.objective || t.noObjective} · {new Date(item.created_at).toLocaleDateString(language === 'ar' ? 'ar-DZ' : language === 'fr' ? 'fr-FR' : 'en-US')}</small></span><span className={'status-tag ' + item.status}>{statusLabel(item.status)}</span>
          </button>)}
      </div>
      <div className="case-detail">
        {!selected ? <div className="panel empty-page"><div className="empty-icon"><BookOpen size={25}/></div><h2>{t.choose}</h2><p>{t.chooseHint}</p></div> : <>
          <div className="panel case-detail-head"><div className="section-head"><div><div className="eyebrow">{t.file}</div><h2>{selected.title}</h2><p>{selected.objective || t.noObjective}</p></div><span className={'status-tag ' + selected.status}>{statusLabel(selected.status)}</span></div><button className="subtle-button" onClick={saveReport} disabled={busy}><FileText size={14}/> {t.saveReport}</button></div>
          <div className="panel case-detail-section"><div className="section-head"><div><h2>{t.indicators}</h2><p>{t.indicatorsHint}</p></div><Signal size={18}/></div>
            <form className="case-form compact-form" onSubmit={addIndicator}><select value={indicatorType} onChange={e => setIndicatorType(e.target.value)} aria-label={t.indicators}>{(['domain','url','ip','email','hash','keyword','other'] as const).map(type => <option key={type} value={type}>{indicatorLabel(type)}</option>)}</select><input required value={indicatorValue} onChange={e => setIndicatorValue(e.target.value)} placeholder={t.indicatorValue} aria-label={t.indicatorValue}/><button className="primary" disabled={busy}>{t.add}</button></form>
            {indicators.length === 0 ? <p className="muted-note">{t.noIndicators}</p> : <div className="record-list">{indicators.map(item => <div className="record-row" key={item.id}><span className="record-type">{indicatorLabel(item.indicator_type)}</span><b>{item.indicator_value}</b><span className={'risk-pill ' + item.risk_level}>{item.risk_level}</span></div>)}</div>}
          </div>
          <div className="panel case-detail-section">
            <div className="section-head"><div><h2>{t.correlations}</h2><p>{t.correlationHint}</p></div><GitBranch size={18}/></div>
            <div className="correlation-toolbar"><span className="muted-note">{correlations.length} {t.correlations}</span><button type="button" className="primary" onClick={runCorrelation} disabled={busy || correlationBusy || indicators.length < 2}><RefreshCw size={15}/> {correlationBusy ? '…' : t.runCorrelation}</button></div>
            {correlations.length === 0 ? <p className="muted-note">{t.noCorrelations}</p> : <div className="record-list">{correlations.map(item => {
              const left = indicators.find(row => row.id === item.left_indicator_id)
              const right = indicators.find(row => row.id === item.right_indicator_id)
              const sourceCount = item.evidence?.source_record_ids?.length ?? 0
              const analysisCount = item.evidence?.analysis_result_ids?.length ?? 0
              return <div className="record-row correlation-row" key={item.id}>
                <div className="correlation-pair"><b>{left?.indicator_value ?? item.left_indicator_id}</b><GitBranch size={14}/><b>{right?.indicator_value ?? item.right_indicator_id}</b></div>
                <span className="record-type">{item.relationship_type.replaceAll('_',' ')}</span>
                <span className="risk-pill medium">{Math.round(Number(item.confidence))}% {t.confidence}</span>
                <small>{item.explanation} · {t.evidence}: {sourceCount} sources, {analysisCount} analyses</small>
              </div>
            })}</div>}
          </div>
          <div className="panel case-detail-section"><div className="section-head"><div><h2>{t.analyses}</h2><p>{t.analysesHint}</p></div><Signal size={18}/></div>
            {analysisResults.length === 0 ? <p className="muted-note">{t.noAnalyses}</p> : <div className="record-list">{analysisResults.map(item => <div className="record-row source-record" key={item.id}><span className="record-type">{item.result_type}</span><b>{item.source_url || '—'}</b><span className={'risk-pill ' + (item.risk_level || 'unknown')}>{item.risk_level || 'unknown'}</span><small>{new Date(item.created_at).toLocaleString(language === 'ar' ? 'ar-DZ' : language === 'fr' ? 'fr-FR' : 'en-US')}</small></div>)}</div>}
          </div>
          <div className="panel case-detail-section"><div className="section-head"><div><h2>{t.sources}</h2><p>{t.sourcesHint}</p></div><BookOpen size={18}/></div>
            <form className="case-form compact-form" onSubmit={addSource}><input required value={sourceName} onChange={e => setSourceName(e.target.value)} placeholder={t.sourceName} aria-label={t.sourceName}/><input required type="url" value={sourceUrl} onChange={e => setSourceUrl(e.target.value)} placeholder={t.sourceUrl} aria-label={t.sourceUrl}/><button className="primary" disabled={busy}>{t.saveSource}</button></form>
            {sources.length === 0 ? <p className="muted-note">{t.noSources}</p> : <div className="record-list">{sources.map(item => <div className="record-row source-record" key={item.id}><b>{item.source_name}</b><a href={item.source_url} target="_blank" rel="noreferrer">{item.source_url}<ArrowUpRight size={13}/></a></div>)}</div>}
          </div>
        </>}
      </div>
    </div>
  </section>
}
