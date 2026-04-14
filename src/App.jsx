
import { useState, useEffect, useRef, useCallback, useMemo } from "react";

// ─── Fonts ────────────────────────────────────────────────────────────────────
const FontLink = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@300;400;500;600&display=swap');
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
    :root{
      --bg:#0a0a0f;
      --surface:#13131a;
      --surface2:#1c1c26;
      --accent:#e50914;
      --accent2:#ff6b35;
      --gold:#f5c518;
      --text:#f0f0f5;
      --muted:#8888a0;
      --card-w:160px;
      --card-h:240px;
      --radius:10px;
      --nav-h:64px;
    }
    html,body{width:100%;height:100%;overflow:hidden;background:var(--bg);color:var(--text);font-family:'DM Sans',sans-serif}
    ::-webkit-scrollbar{width:4px;height:4px}
    ::-webkit-scrollbar-track{background:transparent}
    ::-webkit-scrollbar-thumb{background:#333;border-radius:99px}
    button{cursor:pointer;border:none;background:none;font-family:inherit;color:inherit}
    input{font-family:inherit}
  `}</style>
);

// ─── TMDB API ─────────────────────────────────────────────────────────────────
const API_KEY = "2dca580c2a14b55200e784d157207b4d"; // public demo key
const BASE = "https://api.themoviedb.org/3";
const IMG = (p, s = "w300") => p ? `https://image.tmdb.org/t/p/${s}${p}` : null;

async function tmdb(path, params = {}) {
  const q = new URLSearchParams({ api_key: API_KEY, ...params });
  const r = await fetch(`${BASE}${path}?${q}`);
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

// ─── Debounce ─────────────────────────────────────────────────────────────────
function useDebounce(val, ms) {
  const [d, setD] = useState(val);
  useEffect(() => { const t = setTimeout(() => setD(val), ms); return () => clearTimeout(t); }, [val, ms]);
  return d;
}

// ─── Online Status ────────────────────────────────────────────────────────────
function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  return online;
}

// ─── Lazy Image ───────────────────────────────────────────────────────────────
function LazyImg({ src, alt, style, className }) {
  const ref = useRef();
  const [loaded, setLoaded] = useState(false);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); obs.disconnect(); } }, { rootMargin: "200px" });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ background: "#1c1c26", ...style }} className={className}>
      {inView && src && (
        <img src={src} alt={alt} onLoad={() => setLoaded(true)}
          style={{ width: "100%", height: "100%", objectFit: "cover", opacity: loaded ? 1 : 0, transition: "opacity .4s" }} />
      )}
    </div>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────────
function Card({ item, onClick }) {
  const [hov, setHov] = useState(false);
  const img = IMG(item.poster_path || item.backdrop_path);
  const title = item.title || item.name || "Unknown";
  const year = (item.release_date || item.first_air_date || "").slice(0, 4);
  return (
    <div onClick={() => onClick(item)} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{
        width: "var(--card-w)", flexShrink: 0, cursor: "pointer",
        transform: hov ? "scale(1.06) translateY(-4px)" : "scale(1)",
        transition: "transform .25s cubic-bezier(.34,1.56,.64,1)",
        borderRadius: "var(--radius)", overflow: "hidden",
        boxShadow: hov ? "0 16px 40px rgba(0,0,0,.7)" : "none",
        position: "relative",
      }}>
      <LazyImg src={img} alt={title} style={{ width: "var(--card-w)", height: "var(--card-h)", borderRadius: "var(--radius)" }} />
      {hov && (
        <div style={{
          position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,.95) 50%, transparent)",
          borderRadius: "var(--radius)", display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: "10px 8px",
          animation: "fadeIn .15s ease"
        }}>
          <p style={{ fontSize: 12, fontWeight: 600, lineHeight: 1.3, marginBottom: 2 }}>{title}</p>
          {year && <p style={{ fontSize: 10, color: "var(--muted)" }}>{year}</p>}
          {item.vote_average > 0 && <p style={{ fontSize: 10, color: "var(--gold)" }}>★ {item.vote_average.toFixed(1)}</p>}
        </div>
      )}
    </div>
  );
}

// ─── Row ──────────────────────────────────────────────────────────────────────
function Row({ title, items, onCard }) {
  const ref = useRef();
  const scroll = (dir) => ref.current.scrollBy({ left: dir * 500, behavior: "smooth" });
  if (!items?.length) return null;
  return (
    <div style={{ marginBottom: 32 }}>
      <p style={{ fontFamily: "'Bebas Neue'", fontSize: 22, letterSpacing: 1, marginBottom: 12, paddingLeft: 4, color: "var(--text)" }}>{title}</p>
      <div style={{ position: "relative" }}>
        <button onClick={() => scroll(-1)} style={{ position: "absolute", left: -12, top: "50%", transform: "translateY(-50%)", zIndex: 5, background: "rgba(0,0,0,.7)", width: 32, height: 60, borderRadius: 6, fontSize: 18, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>‹</button>
        <div ref={ref} style={{ display: "flex", gap: 12, overflowX: "auto", scrollbarWidth: "none", paddingBottom: 4 }}>
          {items.map(i => <Card key={`${i.id}-${i.media_type}`} item={i} onClick={onCard} />)}
        </div>
        <button onClick={() => scroll(1)} style={{ position: "absolute", right: -12, top: "50%", transform: "translateY(-50%)", zIndex: 5, background: "rgba(0,0,0,.7)", width: 32, height: 60, borderRadius: 6, fontSize: 18, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>›</button>
      </div>
    </div>
  );
}

// ─── Hero ─────────────────────────────────────────────────────────────────────
function Hero({ item, onCard }) {
  if (!item) return <div style={{ height: 420, background: "#0a0a0f" }} />;
  const img = IMG(item.backdrop_path, "original");
  const title = item.title || item.name;
  return (
    <div onClick={() => onCard(item)} style={{ position: "relative", height: 420, cursor: "pointer", marginBottom: 32, borderRadius: 16, overflow: "hidden" }}>
      {img && <img src={img} alt={title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to right, rgba(0,0,0,.9) 30%, transparent 70%), linear-gradient(to top, rgba(10,10,15,1) 0%, transparent 40%)" }} />
      <div style={{ position: "absolute", bottom: 48, left: 32, maxWidth: 420 }}>
        <div style={{ background: "var(--accent)", color: "#fff", fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 4, display: "inline-block", marginBottom: 12, letterSpacing: 1 }}>TODAY'S TOP SHOW</div>
        <h1 style={{ fontFamily: "'Bebas Neue'", fontSize: 52, lineHeight: 1, marginBottom: 10, textShadow: "0 2px 12px rgba(0,0,0,.5)" }}>{title}</h1>
        <p style={{ fontSize: 13, color: "#ccc", lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{item.overview}</p>
        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          <button style={{ background: "#fff", color: "#000", padding: "9px 22px", borderRadius: 6, fontWeight: 700, fontSize: 13 }}>▶ Play</button>
          <button style={{ background: "rgba(255,255,255,.15)", color: "#fff", padding: "9px 22px", borderRadius: 6, fontWeight: 600, fontSize: 13, backdropFilter: "blur(8px)" }}>ℹ More Info</button>
        </div>
      </div>
    </div>
  );
}

// ─── Preview Modal ────────────────────────────────────────────────────────────
function Modal({ item, onClose, watchlist, setWatchlist, history, setHistory }) {
  const img = IMG(item.backdrop_path || item.poster_path, "w780");
  const title = item.title || item.name;
  const year = (item.release_date || item.first_air_date || "").slice(0, 4);
  const inWL = watchlist.some(w => w.id === item.id);
  const inHist = history.some(h => h.id === item.id);
  useEffect(() => { const onKey = e => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey); }, [onClose]);
  const toggleWL = () => setWatchlist(p => inWL ? p.filter(x => x.id !== item.id) : [item, ...p]);
  const addHist = () => setHistory(p => inHist ? p : [item, ...p]);
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 100, background: "rgba(0,0,0,.85)", display: "flex", alignItems: "center", justifyContent: "center", animation: "fadeIn .2s ease", backdropFilter: "blur(6px)" }}>
      <div onClick={e => e.stopPropagation()} style={{ width: "min(680px,95vw)", background: "var(--surface)", borderRadius: 16, overflow: "hidden", boxShadow: "0 32px 80px rgba(0,0,0,.8)", animation: "slideUp .25s cubic-bezier(.34,1.56,.64,1)" }}>
        <div style={{ position: "relative", height: 300 }}>
          {img ? <img src={img} alt={title} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <div style={{ height: 300, background: "#1c1c26" }} />}
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, var(--surface) 0%, transparent 60%)" }} />
          <button onClick={onClose} style={{ position: "absolute", top: 12, right: 12, background: "rgba(0,0,0,.7)", color: "#fff", width: 32, height: 32, borderRadius: "50%", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
        </div>
        <div style={{ padding: "0 24px 24px" }}>
          <h2 style={{ fontFamily: "'Bebas Neue'", fontSize: 34, marginBottom: 6 }}>{title}</h2>
          <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 14 }}>
            {year && <span style={{ fontSize: 13, color: "var(--muted)" }}>{year}</span>}
            {item.vote_average > 0 && <span style={{ fontSize: 13, color: "var(--gold)" }}>★ {item.vote_average.toFixed(1)}</span>}
            <span style={{ fontSize: 11, border: "1px solid #444", padding: "1px 6px", borderRadius: 4, color: "var(--muted)" }}>{item.media_type === "tv" ? "TV" : item.media_type === "game" ? "GAME" : "FILM"}</span>
          </div>
          <p style={{ fontSize: 13, color: "#bbb", lineHeight: 1.6, marginBottom: 18 }}>{item.overview || "No description available."}</p>
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={addHist} style={{ background: inHist ? "#333" : "var(--accent)", color: "#fff", padding: "9px 18px", borderRadius: 7, fontWeight: 600, fontSize: 13 }}>{inHist ? "✓ Watched" : "▶ Mark Watched"}</button>
            <button onClick={toggleWL} style={{ background: inWL ? "#2a2a3a" : "rgba(255,255,255,.1)", color: inWL ? "var(--accent2)" : "#fff", border: inWL ? "1px solid var(--accent2)" : "1px solid #444", padding: "9px 18px", borderRadius: 7, fontWeight: 600, fontSize: 13 }}>{inWL ? "✓ In Watchlist" : "+ Watchlist"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Search View ──────────────────────────────────────────────────────────────
function SearchView({ onCard }) {
  const [q, setQ] = useState("");
  const dq = useDebounce(q, 400);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const cache = useRef({});
  useEffect(() => {
    if (!dq.trim()) { setResults([]); return; }
    if (cache.current[dq]) { setResults(cache.current[dq]); return; }
    setLoading(true);
    const isYear = /^\d{4}$/.test(dq.trim());
    const isId = /^\d+$/.test(dq.trim()) && !isYear;
    const searches = isId
      ? [tmdb(`/movie/${dq}`).catch(() => null), tmdb(`/tv/${dq}`).catch(() => null)]
      : isYear
      ? [tmdb("/search/movie", { query: " ", primary_release_year: dq }), tmdb("/search/tv", { query: " ", first_air_date_year: dq })]
      : [tmdb("/search/multi", { query: dq })];
    Promise.all(searches).then(all => {
      let items = isId
        ? all.filter(Boolean).map(x => ({ ...x, media_type: x.title ? "movie" : "tv" }))
        : all.flatMap(r => r?.results || []);
      cache.current[dq] = items;
      setResults(items);
    }).finally(() => setLoading(false));
  }, [dq]);
  return (
    <div style={{ padding: "24px 0" }}>
      <div style={{ position: "relative", marginBottom: 28 }}>
        <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", fontSize: 18, color: "var(--muted)" }}>🔍</span>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by title, ID, or release year…"
          style={{ width: "100%", padding: "14px 14px 14px 44px", background: "var(--surface2)", border: "1px solid #2a2a3a", borderRadius: 12, fontSize: 15, color: "var(--text)", outline: "none" }} />
        {loading && <span style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", color: "var(--muted)", fontSize: 12 }}>…</span>}
      </div>
      {!q && <p style={{ color: "var(--muted)", textAlign: "center", marginTop: 60, fontSize: 15 }}>Search movies, shows, by ID or release year</p>}
      {q && !loading && results.length === 0 && <p style={{ color: "var(--muted)", textAlign: "center", marginTop: 60, fontSize: 15 }}>No results for "{q}"</p>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, var(--card-w))", gap: 14, justifyContent: "start" }}>
        {results.slice(0, 60).map(i => <Card key={`${i.id}-${i.media_type}`} item={i} onClick={onCard} />)}
      </div>
    </div>
  );
}

// ─── Profile View ─────────────────────────────────────────────────────────────
function ProfileView({ user, watchlist, history, onCard, onSignOut }) {
  const [tab, setTab] = useState("history");
  const tabs = [{ id: "history", label: "Watch History" }, { id: "watchlist", label: "Watchlist" }];
  const items = tab === "history" ? history : watchlist;
  return (
    <div style={{ padding: "24px 0" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 32 }}>
        <div style={{ width: 72, height: 72, borderRadius: "50%", background: "linear-gradient(135deg,var(--accent),var(--accent2))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 700 }}>
          {user.name?.[0]?.toUpperCase() || "G"}
        </div>
        <div>
          <h2 style={{ fontFamily: "'Bebas Neue'", fontSize: 28 }}>{user.name || "Guest"}</h2>
          <p style={{ color: "var(--muted)", fontSize: 13 }}>{user.guest ? "Guest account" : user.email}</p>
        </div>
        <button onClick={onSignOut} style={{ marginLeft: "auto", background: "var(--surface2)", border: "1px solid #2a2a3a", color: "var(--muted)", padding: "8px 18px", borderRadius: 8, fontSize: 13 }}>Sign Out</button>
      </div>
      <div style={{ display: "flex", gap: 4, marginBottom: 24 }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{ padding: "8px 20px", borderRadius: 8, fontWeight: 600, fontSize: 13, background: tab === t.id ? "var(--accent)" : "var(--surface2)", color: tab === t.id ? "#fff" : "var(--muted)", border: "1px solid", borderColor: tab === t.id ? "var(--accent)" : "#2a2a3a" }}>{t.label} {tab === t.id ? `(${items.length})` : ""}</button>
        ))}
      </div>
      {items.length === 0
        ? <p style={{ color: "var(--muted)", textAlign: "center", marginTop: 48, fontSize: 14 }}>Nothing here yet</p>
        : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, var(--card-w))", gap: 14 }}>
          {items.map(i => <Card key={`${i.id}-${i.media_type}`} item={i} onClick={onCard} />)}
        </div>
      }
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState("signin"); // signin | home | search | profile
  const [user, setUser] = useState(null);
  const [nav, setNav] = useState("Home");
  const [hero, setHero] = useState(null);
  const [rows, setRows] = useState({});
  const [modal, setModal] = useState(null);
  const [watchlist, setWatchlist] = useState([]);
  const [history, setHistory] = useState([]);
  const [signinForm, setSigninForm] = useState({ email: "", pass: "" });
  const [signinErr, setSigninErr] = useState("");
  const online = useOnline();
  const [prevOnline, setPrevOnline] = useState(online);
  const [reconnected, setReconnected] = useState(false);

  // online toast
  useEffect(() => {
    if (!prevOnline && online) { setReconnected(true); setTimeout(() => setReconnected(false), 3000); }
    setPrevOnline(online);
  }, [online]);

  // fetch rows when nav/screen changes
  useEffect(() => {
    if (screen !== "home") return;
    const key = nav;
    if (rows[key]) return;
    const fetchers = {
      Home: [
        tmdb("/trending/all/week"),
        tmdb("/movie/popular"),
        tmdb("/tv/popular"),
        tmdb("/movie/top_rated"),
      ],
      "TV Shows": [
        tmdb("/tv/popular"),
        tmdb("/tv/top_rated"),
        tmdb("/tv/airing_today"),
      ],
      Movies: [
        tmdb("/movie/popular"),
        tmdb("/movie/top_rated"),
        tmdb("/movie/now_playing"),
      ],
      "Video Games": [
        tmdb("/search/multi", { query: "game" }),
        tmdb("/search/multi", { query: "esports" }),
      ],
    };
    Promise.all(fetchers[key] || []).then(all => {
      const labels = {
        Home: ["Trending This Week", "Popular Movies", "Popular TV Shows", "Top Rated Movies"],
        "TV Shows": ["Popular TV Shows", "Top Rated Shows", "Airing Today"],
        Movies: ["Popular Movies", "Top Rated", "Now Playing"],
        "Video Games": ["Gaming Titles", "Esports & Gaming"],
      };
      const built = (labels[key] || []).map((label, i) => ({ label, items: (all[i]?.results || []).map(x => ({ ...x, media_type: x.media_type || (key === "Movies" ? "movie" : key === "TV Shows" ? "tv" : "game") })) }));
      setRows(r => ({ ...r, [key]: built }));
      if (key === "Home" && all[0]?.results?.length) {
        const trending = all[0].results;
        setHero(trending[Math.floor(Math.random() * Math.min(5, trending.length))]);
      }
    }).catch(() => {});
  }, [nav, screen, rows]);

  const handleSignIn = () => {
    if (!signinForm.email || !signinForm.pass) { setSigninErr("Please fill all fields."); return; }
    setUser({ name: signinForm.email.split("@")[0], email: signinForm.email });
    setScreen("home");
  };
  const handleGuest = () => { setUser({ name: "Guest", guest: true }); setScreen("home"); };
  const handleSignOut = () => { setUser(null); setScreen("signin"); setRows({}); };
  const openCard = useCallback((item) => setModal(item), []);

  const navItems = ["Home", "TV Shows", "Movies", "Video Games"];

  // ── Sign-In Screen ──
  if (screen === "signin") {
    return (
      <>
        <FontLink />
        <style>{`@keyframes fadeIn{from{opacity:0}to{opacity:1}}@keyframes slideUp{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:translateY(0)}}`}</style>
        <div style={{ minHeight: "100vh", background: "linear-gradient(135deg,#0a0a0f 60%,#12050a)", display: "flex", alignItems: "center", justifyContent: "center", animation: "fadeIn .4s ease" }}>
          <div style={{ width: 360, animation: "slideUp .4s ease" }}>
            <h1 style={{ fontFamily: "'Bebas Neue'", fontSize: 52, letterSpacing: 2, marginBottom: 4, textAlign: "center" }}><span style={{ color: "var(--accent)" }}>FLUX</span>FLIX</h1>
            <p style={{ color: "var(--muted)", textAlign: "center", marginBottom: 32, fontSize: 14 }}>Your universe of stories</p>
            <div style={{ background: "rgba(255,255,255,.04)", border: "1px solid #1e1e2e", borderRadius: 16, padding: 28, backdropFilter: "blur(12px)" }}>
              <p style={{ fontWeight: 600, marginBottom: 18, fontSize: 15 }}>Sign In</p>
              {["email", "password"].map(f => (
                <input key={f} type={f === "password" ? "password" : "email"} placeholder={f === "email" ? "Email" : "Password"}
                  value={f === "email" ? signinForm.email : signinForm.pass}
                  onChange={e => setSigninForm(p => ({ ...p, [f === "email" ? "email" : "pass"]: e.target.value }))}
                  onKeyDown={e => e.key === "Enter" && handleSignIn()}
                  style={{ width: "100%", padding: "12px 14px", marginBottom: 12, background: "var(--surface2)", border: "1px solid #2a2a3a", borderRadius: 9, fontSize: 14, color: "var(--text)", outline: "none" }} />
              ))}
              {signinErr && <p style={{ color: "var(--accent)", fontSize: 12, marginBottom: 10 }}>{signinErr}</p>}
              <button onClick={handleSignIn} style={{ width: "100%", padding: "12px", background: "var(--accent)", color: "#fff", borderRadius: 9, fontWeight: 700, fontSize: 14, marginBottom: 10 }}>Sign In</button>
              <button onClick={handleGuest} style={{ width: "100%", padding: "12px", background: "transparent", border: "1px solid #2a2a3a", color: "var(--muted)", borderRadius: 9, fontWeight: 600, fontSize: 14 }}>Continue as Guest</button>
            </div>
          </div>
        </div>
      </>
    );
  }

  // ── Main Layout ──
  const currentRows = rows[nav] || [];
  return (
    <>
      <FontLink />
      <style>{`
        @keyframes fadeIn{from{opacity:0}to{opacity:1}}
        @keyframes slideUp{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:translateY(0)}}
        @keyframes slideDown{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:translateY(0)}}
      `}</style>
      {/* Offline / Reconnected Toast */}
      {(!online || reconnected) && (
        <div style={{ position: "fixed", top: 72, left: "50%", transform: "translateX(-50%)", zIndex: 200, background: online ? "#1a6b1a" : "#6b1a1a", color: "#fff", padding: "8px 20px", borderRadius: 8, fontSize: 13, fontWeight: 600, animation: "slideDown .3s ease", boxShadow: "0 4px 20px rgba(0,0,0,.5)" }}>
          {online ? "✓ Back online — content updated" : "⚠ You're offline"}
        </div>
      )}
      {/* Navbar */}
      <nav style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 50, height: "var(--nav-h)", display: "flex", alignItems: "center", padding: "0 28px", gap: 28, background: "linear-gradient(to bottom, rgba(10,10,15,.98), transparent)", backdropFilter: "blur(8px)" }}>
        <h1 style={{ fontFamily: "'Bebas Neue'", fontSize: 26, letterSpacing: 1.5, marginRight: 12 }}><span style={{ color: "var(--accent)" }}>FLUX</span>FLIX</h1>
        {navItems.map(n => (
          <button key={n} onClick={() => { setNav(n); setScreen("home"); }}
            style={{ fontSize: 13, fontWeight: 600, color: nav === n && screen === "home" ? "#fff" : "var(--muted)", borderBottom: nav === n && screen === "home" ? "2px solid var(--accent)" : "2px solid transparent", paddingBottom: 2, transition: "color .2s" }}>{n}</button>
        ))}
        <div style={{ marginLeft: "auto", display: "flex", gap: 14, alignItems: "center" }}>
          <button onClick={() => setScreen("search")} style={{ color: screen === "search" ? "#fff" : "var(--muted)", fontSize: 18 }}>🔍</button>
          <button onClick={() => setScreen("profile")} style={{ color: screen === "profile" ? "#fff" : "var(--muted)", fontSize: 18 }}>👤</button>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: online ? "#22c55e" : "#ef4444" }} title={online ? "Online" : "Offline"} />
        </div>
      </nav>
      {/* Content */}
      <div key={screen + nav} style={{ paddingTop: "var(--nav-h)", height: "100vh", overflowY: "auto", padding: `calc(var(--nav-h) + 16px) 32px 32px`, animation: "fadeIn .3s ease" }}>
        {screen === "search" && <SearchView onCard={openCard} />}
        {screen === "profile" && <ProfileView user={user} watchlist={watchlist} history={history} onCard={openCard} onSignOut={handleSignOut} />}
        {screen === "home" && (
          <>
            <Hero item={hero} onCard={openCard} />
            {currentRows.length === 0
              ? <div style={{ textAlign: "center", color: "var(--muted)", marginTop: 60 }}>Loading…</div>
              : currentRows.map(r => <Row key={r.label} title={r.label} items={r.items} onCard={openCard} />)
            }
          </>
        )}
      </div>
      {/* Modal */}
      {modal && <Modal item={modal} onClose={() => setModal(null)} watchlist={watchlist} setWatchlist={setWatchlist} history={history} setHistory={setHistory} />}
    </>
  );
}
