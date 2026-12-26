import { Suspense, lazy, useEffect } from "react";
import { useHash } from "./lib/router";
import { dismissToast, update, useData, useToasts } from "./lib/store";
import { playSound } from "./lib/sound";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { PlayPage } from "./pages/Play";
import { AboutPage, NotFoundPage } from "./pages/About";

// Heavier pages (puzzle data, lessons, analysis, editor) load on demand to keep the first load small.
const PuzzlesPage = lazy(() => import("./pages/Puzzles").then((m) => ({ default: m.PuzzlesPage })));
const LearnPage = lazy(() => import("./pages/Learn").then((m) => ({ default: m.LearnPage })));
const OpeningsPage = lazy(() => import("./pages/Openings").then((m) => ({ default: m.OpeningsPage })));
const AnalysisPage = lazy(() => import("./pages/Analysis").then((m) => ({ default: m.AnalysisPage })));
const EditorPage = lazy(() => import("./pages/Editor").then((m) => ({ default: m.EditorPage })));
const ProfilePage = lazy(() => import("./pages/Profile").then((m) => ({ default: m.ProfilePage })));

const TABS = [
  ["play", "Play"],
  ["puzzles", "Puzzles"],
  ["learn", "Learn"],
  ["openings", "Openings"],
  ["analysis", "Analysis"],
  ["profile", "Profile"],
] as const;

const TITLES: Record<string, string> = { play: "Play", puzzles: "Puzzles", learn: "Learn", openings: "Openings", analysis: "Analysis", profile: "Profile", editor: "Position editor", about: "About" };

export function App() {
  const [page = "play", arg] = useHash();
  const data = useData();
  const toasts = useToasts();
  useEffect(() => {
    document.documentElement.dataset.board = data.settings.board;
  }, [data.settings.board]);
  useEffect(() => {
    document.title = `${TITLES[page] ?? "Not found"} · chess64`;
    window.scrollTo(0, 0);
  }, [page]);
  const decoded = arg ? decodeURIComponent(arg) : undefined;
  return (
    <>
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <Toast key={t.id} icon={t.icon} title={t.title} text={t.text} onDone={() => dismissToast(t.id)} />
        ))}
      </div>
      <header>
        <a className="logo" href="#/play">♞ chess64</a>
        <nav aria-label="Main">
          {TABS.map(([id, label]) => (
            <a key={id} href={`#/${id}`} className={page === id ? "on" : ""} aria-current={page === id ? "page" : undefined}>{label}</a>
          ))}
        </nav>
        <button
          className="btn icon"
          title={data.settings.sound ? "Mute sounds" : "Unmute sounds"}
          aria-label={data.settings.sound ? "Mute sounds" : "Unmute sounds"}
          onClick={() => {
            update((d) => ({ ...d, settings: { ...d.settings, sound: !d.settings.sound } }));
            playSound("move");
          }}
        >
          {data.settings.sound ? "🔊" : "🔇"}
        </button>
        <a className="me" href="#/profile">{data.name} · {Math.round(data.ratings.rapid.rating)}</a>
      </header>
      <main>
        <ErrorBoundary key={page}>
          <Suspense fallback={<div className="muted">Loading…</div>}>
            {page === "play" && <PlayPage key={arg ?? "std"} fen={decoded} />}
            {page === "puzzles" && <PuzzlesPage />}
            {page === "learn" && <LearnPage />}
            {page === "openings" && <OpeningsPage />}
            {page === "analysis" && <AnalysisPage gameId={arg} />}
            {page === "editor" && <EditorPage fen={decoded} />}
            {page === "profile" && <ProfilePage />}
            {page === "about" && <AboutPage />}
            {!(page in TITLES) && <NotFoundPage />}
          </Suspense>
        </ErrorBoundary>
        <footer>
          chess64 · open source (GPL-3.0) · <a href="#/about">About &amp; tips</a>
        </footer>
      </main>
    </>
  );
}

function Toast({ icon, title, text, onDone }: { icon: string; title: string; text: string; onDone: () => void }) {
  useEffect(() => {
    playSound("correct");
    const t = setTimeout(onDone, 5000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="toast" onClick={onDone} role="status">
      <span className="toast-icon">{icon}</span>
      <div><b>Achievement unlocked: {title}</b><div className="muted">{text}</div></div>
    </div>
  );
}
