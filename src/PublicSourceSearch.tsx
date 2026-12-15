import { useEffect, useState } from "react";
import { BookOpen, ExternalLink, Search, Globe2, RefreshCw } from "lucide-react";
import { supabase } from "./lib/supabase";

type Language = "ar" | "fr" | "en";
type Article = {
  title: string; url: string; domain: string; excerpt: string;
  published_at: string | null; language: string | null; source_country: string | null;
};
type Props = { session: any; language?: Language };

const copy = {
  ar: {
    title: "البحث في المصادر العامة", subtitle: "ابحث في فهرس GDELT للأخبار والمقالات العامة، واحفظ النتائج داخل ملف التحقيق.",
    query: "كلمات البحث أو العبارة", placeholder: "مثال: الأمن السيبراني الجزائر",
    case: "ملف التحقيق", search: "بحث في المصادر", searching: "جارٍ البحث…",
    choose: "اختر تحقيقاً", noCases: "أنشئ تحقيقاً أولاً من مركز التحقيقات.",
    results: "نتائج البحث", saved: "تم حفظ نتائج جديدة", empty: "لا توجد نتائج مطابقة لهذه العبارة.",
    provider: "المصدر: GDELT DOC 2.0", warning: "النتائج مواد منشورة ومفهرسة علناً؛ تحقق من المصدر الأصلي قبل اعتماد أي معلومة.",
    failed: "تعذر إكمال البحث. حاول مرة أخرى.", date: "التاريخ", country: "الدولة", lang: "اللغة",
  },
  fr: {
    title: "Recherche en sources ouvertes", subtitle: "Recherchez dans l’index public GDELT et enregistrez les résultats dans un dossier.",
    query: "Mots-clés ou expression", placeholder: "Ex. cybersécurité Algérie",
    case: "Dossier d’enquête", search: "Rechercher", searching: "Recherche…",
    choose: "Choisir une enquête", noCases: "Créez d’abord une enquête dans le centre d’investigation.",
    results: "Résultats", saved: "Nouveaux résultats enregistrés", empty: "Aucun résultat correspondant.",
    provider: "Source : GDELT DOC 2.0", warning: "Les résultats sont des contenus publics indexés ; vérifiez la source originale avant toute conclusion.",
    failed: "La recherche a échoué. Veuillez réessayer.", date: "Date", country: "Pays", lang: "Langue",
  },
  en: {
    title: "Open-source search", subtitle: "Search GDELT's public news index and save findings to an investigation.",
    query: "Keywords or phrase", placeholder: "e.g. cybersecurity Algeria",
    case: "Investigation", search: "Search public sources", searching: "Searching…",
    choose: "Select an investigation", noCases: "Create an investigation in the Investigation Center first.",
    results: "Search results", saved: "New results saved", empty: "No matching results were returned.",
    provider: "Source: GDELT DOC 2.0", warning: "Results are publicly indexed material; verify the original source before relying on any claim.",
    failed: "Search could not be completed. Please try again.", date: "Date", country: "Country", lang: "Language",
  },
};

export default function PublicSourceSearch({ session, language = "ar" }: Props) {
  const t = copy[language];
  const [cases, setCases] = useState<Array<{ id: string; title: string }>>([]);
  const [caseId, setCaseId] = useState("");
  const [query, setQuery] = useState("");
  const [articles, setArticles] = useState<Article[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [saved, setSaved] = useState(0);

  useEffect(() => {
    let active = true;
    if (!supabase || !session?.user?.id) { setCases([]); setCaseId(""); return; }
    supabase.from("investigations").select("id,title").order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) { setNotice(error.message); return; }
        const rows = data ?? [];
        setCases(rows);
        setCaseId(current => current && rows.some(row => row.id === current) ? current : (rows[0]?.id ?? ""));
      });
    return () => { active = false; };
  }, [session?.user?.id]);

  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !caseId || !query.trim() || busy) return;
    setBusy(true); setNotice(""); setArticles([]); setSaved(0);
    const { data, error } = await supabase.functions.invoke("public-source-search", {
      body: { query: query.trim(), investigation_id: caseId },
    });
    setBusy(false);
    if (error || !data?.ok) { setNotice(data?.error || error?.message || t.failed); return; }
    setArticles(data.articles ?? []);
    setSaved(Number(data.saved ?? 0));
    setNotice(`${t.saved}: ${Number(data.saved ?? 0)}`);
  }

  return (
    <section className="panel" style={{ padding: 22 }}>
      <div className="section-head">
        <div><h2>{t.title}</h2><p>{t.subtitle}</p></div><BookOpen size={20}/>
      </div>
      <form onSubmit={search} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(180px,0.7fr) auto", gap: 10, margin: "18px 0", alignItems: "end" }}>
        <label style={{ display: "grid", gap: 6, fontSize: 13 }}>
          {t.query}
          <input value={query} onChange={e => setQuery(e.target.value)} maxLength={160} required placeholder={t.placeholder} style={{ minWidth: 0, padding: "12px 14px", borderRadius: 9, border: "1px solid var(--line,#334155)", background: "var(--surface-2,#0f172a)", color: "inherit" }}/>
        </label>
        <label style={{ display: "grid", gap: 6, fontSize: 13 }}>
          {t.case}
          <select value={caseId} onChange={e => setCaseId(e.target.value)} required disabled={!cases.length || busy} style={{ minWidth: 0, padding: "12px 10px", borderRadius: 9, border: "1px solid var(--line,#334155)", background: "var(--surface-2,#0f172a)", color: "inherit" }}>
            {!cases.length && <option value="">{t.choose}</option>}
            {cases.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
        </label>
        <button type="submit" className="primary" disabled={busy || !query.trim() || !caseId}>
          {busy ? <RefreshCw size={15}/> : <Search size={15}/>} {busy ? t.searching : t.search}
        </button>
      </form>
      {!cases.length && <p className="muted-note">{t.noCases}</p>}
      {notice && <p role="status" className="muted-note" style={{ margin: "12px 0" }}>{notice}</p>}
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", margin: "16px 0 10px", fontSize: 12, opacity: .75 }}>
        <span>{t.provider}</span><span>{articles.length} {t.results.toLowerCase()} · {t.saved}: {saved}</span>
      </div>
      {articles.length === 0 && !busy ? <div className="empty-state"><div className="empty-icon"><Globe2 size={22}/></div><b>{t.results}</b><span>{t.empty}</span></div> :
        <div className="record-list">{articles.map((article, index) => (
          <article key={article.url + index} className="record-row" style={{ display: "grid", gap: 6, alignItems: "start", padding: "14px 4px" }}>
            <a href={article.url} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 650, color: "var(--text,#e5edf5)", textDecoration: "none" }}>
              {article.title} <ExternalLink size={12}/>
            </a>
            <span style={{ fontSize: 12, opacity: .7 }}>{article.domain}</span>
            <small style={{ opacity: .7 }}>{article.published_at ? new Date(article.published_at).toLocaleString(language === "ar" ? "ar-DZ" : language === "fr" ? "fr-FR" : "en-US") : article.excerpt}{article.source_country ? ` · ${t.country}: ${article.source_country}` : ""}{article.language ? ` · ${t.lang}: ${article.language}` : ""}</small>
          </article>
        ))}</div>
      }
      <p className="muted-note" style={{ marginTop: 16 }}>{t.warning}</p>
    </section>
  );
}
