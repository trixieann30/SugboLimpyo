import { lazy, Suspense, useState } from "react";
import ReportForm from "../features/report/ReportForm";
import TrackReport from "../features/report/TrackReport";
import type { Language } from "../i18n/translations";
import { translations } from "../i18n/translations";
import Icon from "../components/Icon";

const PublicReportMap = lazy(() => import("../features/map/PublicReportMap"));
const AdminDashboard = lazy(() => import("../features/admin/AdminDashboard"));

type Screen = "report" | "map" | "track" | "admin";
type UserMode = "community" | "admin";

export default function App() {
  const [language, setLanguage] = useState<Language>("en");
  const [mode, setMode] = useState<UserMode | null>(null);
  const [screen, setScreen] = useState<Screen>("report");
  const [submittedCode, setSubmittedCode] = useState("");
  const t = translations[language];
  const welcome = language === "en"
    ? { eyebrow: "CEBU CITY · COMMUNITY CLEANUP", title: "A cleaner Cebu starts with one report.", body: "See a waste hotspot? Send it to your barangay team and follow its progress from your phone.", location: "MADE FOR OUR COMMUNITIES", panel: "One small action can make a visible difference.", map: "COMMUNITY MAP", route: "Local reports, routed to your barangay", steps: ["Add a photo and choose a report type", "Pin the location on the map", "Track updates with your report code"], how: "Three simple steps", howBody: "Your report gives local cleanup teams the details they need to respond." }
    : { eyebrow: "SUGBO · PAGLIMPYO SA KOMUNIDAD", title: "Mas limpyo nga Sugbo, magsugod sa usa ka report.", body: "Nakakita og tapok sa basura? Ipadala sa inyong barangay team ug sundi ang kahimtang niini sa imong cellphone.", location: "ALANG SA ATONG KOMUNIDAD", panel: "Ang gamay nga lihok makahatag og dakong kausaban.", map: "MAPA SA KOMUNIDAD", route: "Mga report nga ipadala sa inyong barangay", steps: ["Idugang ang hulagway ug pilia ang klase", "Ibutang ang lokasyon sa mapa", "Sunda ang update gamit ang report code"], how: "Tulo ka sayon nga lakang", howBody: "Ang imong report mohatag sa detalye nga gikinahanglan sa cleanup team." };
  const roleCopy = language === "en"
    ? {
        eyebrow: "WELCOME TO SUGBOLIMPYO",
        title: "How would you like to continue?",
        intro: "Choose your role to open the right tools for you.",
        community: "Community reporter",
        communityHelp: "Report a cleanup issue, explore the public map, and follow a report by code.",
        communityAction: "Continue as a reporter",
        admin: "Barangay admin",
        adminHelp: "Review reports and update cleanup progress for your assigned barangay.",
        adminAction: "Continue to admin sign in",
        note: "Barangay admin access requires an assigned account.",
        change: "Change role",
      }
    : {
        eyebrow: "WELCOME SA SUGBOLIMPYO",
        title: "Unsaon nimo pagpadayon?",
        intro: "Pilia ang imong papel aron maablihan ang angay nga mga gamit.",
        community: "Taga-report sa komunidad",
        communityHelp: "I-report ang problema, tan-awa ang mapa, ug sundi ang report gamit ang code.",
        communityAction: "Padayon isip reporter",
        admin: "Admin sa barangay",
        adminHelp: "Tan-awa ang mga report ug i-update ang paglimpyo sa imong barangay.",
        adminAction: "Padayon sa admin sign in",
        note: "Kinahanglan og gi-assign nga account aron maka-admin.",
        change: "Usba ang papel",
      };

  function handleSubmitted(code: string) {
    setSubmittedCode(code);
  }

  return (
    <div className={`app-shell min-h-screen text-[#e4f0e9] ${mode === "community" ? "pb-24" : ""}`}>
      <header className="app-header px-5 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className={`app-header-inner ${mode === "community" ? "" : "app-header-no-nav"} mx-auto flex max-w-6xl items-center justify-between gap-3 pb-4`}>
          <div className="flex items-center gap-3">
            <span className="brand-mark">
              <Icon name="brand" className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">SugboLimpyo</h1>
              <p className="mt-0.5 text-xs text-slate-600">{t.tagline}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {mode && (
              <button
                type="button"
                onClick={() => { setMode(null); setScreen("report"); }}
                className="role-switch rounded-lg border px-3 py-2 text-xs font-bold"
              >
                {roleCopy.change}
              </button>
            )}
            <button
              type="button"
              aria-label={language === "en" ? "Switch to Cebuano" : "Switch to English"}
              onClick={() => setLanguage(language === "en" ? "ceb" : "en")}
              className="language-toggle rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:border-[#9dbda8] hover:text-[#176345]"
            >
              {t.language}
            </button>
          </div>
        </div>
      </header>

      <main className={`app-main ${mode === "community" ? "" : "app-main-no-nav"} mx-auto max-w-6xl px-4 py-5 sm:px-5`}>
        {mode === null && (
          <section className="role-gate">
            <div className="role-gate-heading">
              <p className="welcome-eyebrow"><span className="live-dot" />{roleCopy.eyebrow}</p>
              <h2>{roleCopy.title}</h2>
              <p>{roleCopy.intro}</p>
            </div>
            <div className="role-choice-grid">
              <button
                type="button"
                className="role-choice"
                onClick={() => { setMode("community"); setScreen("report"); }}
              >
                <span className="role-choice-icon"><Icon name="report" className="h-6 w-6" /></span>
                <span className="role-choice-title">{roleCopy.community}</span>
                <span className="role-choice-description">{roleCopy.communityHelp}</span>
                <span className="role-choice-action">{roleCopy.communityAction}<span aria-hidden="true">↗</span></span>
              </button>
              <button
                type="button"
                className="role-choice role-choice-admin"
                onClick={() => { setMode("admin"); setScreen("admin"); }}
              >
                <span className="role-choice-icon"><Icon name="admin" className="h-6 w-6" /></span>
                <span className="role-choice-title">{roleCopy.admin}</span>
                <span className="role-choice-description">{roleCopy.adminHelp}</span>
                <span className="role-choice-action">{roleCopy.adminAction}<span aria-hidden="true">↗</span></span>
              </button>
            </div>
            <p className="role-gate-note"><Icon name="check" className="h-4 w-4" />{roleCopy.note}</p>
          </section>
        )}
        {mode === "community" && screen === "report" && (
          <div className="report-dashboard-grid">
            <div className="report-primary-column">
              <section className="report-welcome">
                <p className="welcome-eyebrow"><span className="live-dot" />{welcome.eyebrow}</p>
                <h2>{welcome.title}</h2>
                <p className="welcome-body">{welcome.body}</p>
                <div className="welcome-location"><Icon name="location" className="h-4 w-4" /><span>{welcome.location}</span></div>
                <div className="welcome-glow" aria-hidden="true" />
              </section>
              <ReportForm language={language} onSubmitted={handleSubmitted} />
              {submittedCode && (
                <div role="status" className="theme-success mt-5 rounded-2xl border p-4">
                  <p className="text-sm">{t.sentMessage}</p>
                  <p className="mt-1 font-mono text-2xl font-bold tracking-wider">{submittedCode}</p>
                  <button type="button" className="mt-3 text-sm font-bold underline" onClick={() => setScreen("track")}>
                    {t.openTrack}
                  </button>
                </div>
              )}
            </div>
            <aside className="report-side-column">
              <section className="community-card">
                <div className="community-map-art" aria-hidden="true">
                  <svg viewBox="0 0 360 220" role="presentation">
                    <path d="M-10 41 78 69l61-29 90 35 144-54M-10 103l102 35 65-37 93 30 120-38M-20 177l116-40 77 29 93-40 100 16M61-10l22 84-26 67 30 83M182-10l-12 67 36 78-8 90M286-10l-24 72 34 76-16 83" />
                    <path className="map-route" d="M70 193c35-44 54-25 66-63s26-62 67-67 53 17 93-30" />
                    <circle cx="70" cy="193" r="6" /><circle cx="296" cy="33" r="6" />
                  </svg>
                  <span className="map-pin map-pin-one"><Icon name="location" className="h-4 w-4" /></span>
                  <span className="map-pin map-pin-two"><Icon name="check" className="h-4 w-4" /></span>
                  <span className="map-caption">CEBU CITY <i /> {welcome.map}</span>
                </div>
                <div className="community-card-copy">
                  <p>{welcome.location}</p>
                  <h3>{welcome.panel}</h3>
                  <span><Icon name="location" className="h-4 w-4" /> {welcome.route}</span>
                </div>
              </section>
              <section className="process-card">
                <div className="process-heading"><span className="process-icon"><Icon name="check" className="h-4 w-4" /></span><div><p>{language === "en" ? "GOOD TO KNOW" : "MAAYONG HIBAL-AN"}</p><h3>{welcome.how}</h3></div></div>
                <p className="process-description">{welcome.howBody}</p>
                <ol>{welcome.steps.map((step, index) => <li key={step}><span>{String(index + 1).padStart(2, "0")}</span>{step}</li>)}</ol>
              </section>
            </aside>
          </div>
        )}
        {mode === "community" && screen === "track" && <TrackReport language={language} initialCode={submittedCode} />}
        {mode === "community" && screen === "map" && (
          <Suspense fallback={<p role="status" className="text-sm text-slate-600">{t.loading}</p>}>
            <PublicReportMap language={language} />
          </Suspense>
        )}
        {mode === "admin" && screen === "admin" && (
          <Suspense fallback={<p role="status" className="text-sm text-slate-600">{t.loading}</p>}>
            <AdminDashboard language={language} />
          </Suspense>
        )}
      </main>
      {mode === "community" && (
        <nav aria-label="Main navigation" className="app-bottom-nav fixed inset-x-0 bottom-0 z-[1000] px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur">
          <div className="app-nav-inner mx-auto grid max-w-lg grid-cols-3 gap-1">
            {(["report", "map", "track"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setScreen(item)}
              aria-current={screen === item ? "page" : undefined}
              className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-semibold ${screen === item ? "nav-active" : "nav-inactive"}`}
            >
              <Icon name={item} className="h-4 w-4" />
              <span>{t[item]}</span>
            </button>
          ))}
          </div>
        </nav>
      )}
    </div>
  );
}
