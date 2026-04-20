import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import { getDocs, collection, query, where } from "firebase/firestore";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  BarElement, Title, Tooltip, Legend,
} from "chart.js";
import confetti from "canvas-confetti";
import { db } from "../config/firebase";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const STUDENTS_PER_PAGE = 12;
const MONTH_LABELS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const AVATAR_GRADIENTS = {
  "1st Year": "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
  "2nd Year": "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)",
  "3rd Year": "linear-gradient(135deg, #f7971e 0%, #ffd200 100%)",
  "4th Year": "linear-gradient(135deg, #6a11cb 0%, #2575fc 100%)",
};

const THEMES = [
  { key: "default", label: "Default", dotClass: "default-dot" },
  { key: "hacker",  label: "Hacker",  dotClass: "hacker-dot"  },
  { key: "ocean",   label: "Ocean",   dotClass: "ocean-dot"   },
  { key: "mars",    label: "Mars",    dotClass: "mars-dot"    },
];

// ── Helpers ────────────────────────────────────────────────────────────────────
function getZodiac(month, day) {
  if (!month || !day) return "";
  const cutoffs = [20,19,21,20,21,21,23,23,23,23,22,22];
  const signs   = ["Aquarius","Pisces","Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn"];
  const emojis  = ["♒","♓","♈","♉","♊","♋","♌","♍","♎","♏","♐","♑"];
  const idx = month - 1;
  const before = day < cutoffs[idx];
  return `${before ? emojis[(idx+11)%12] : emojis[idx]} ${before ? signs[(idx+11)%12] : signs[idx]}`;
}

function getAge(dobStr) {
  if (!dobStr) return "";
  return new Date().getFullYear() - parseInt(dobStr.split("-")[0], 10);
}

function formatDob(dobStr) {
  if (!dobStr) return "";
  const [y, m, d] = dobStr.split("-");
  return new Date(+y, +m - 1, +d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function getDaysUntil(dobStr) {
  if (!dobStr) return null;
  const today = new Date(); today.setHours(0,0,0,0);
  const [, m, d] = dobStr.split("-").map(Number);
  let next = new Date(today.getFullYear(), m - 1, d); next.setHours(0,0,0,0);
  if (next < today) next = new Date(today.getFullYear() + 1, m - 1, d);
  return Math.ceil((next - today) / 86400000);
}

function fireConfetti() {
  confetti({ particleCount: 150, spread: 90, origin: { y: 0.6 } });
}

// ── Google Calendar helper ─────────────────────────────────────────────────────
function addToCalendar(student) {
  const { name, dobMonth, dobDay } = student;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const pad = (n) => String(n).padStart(2, "0");

  // Find next occurrence of birthday
  let year = today.getFullYear();
  const thisYear = new Date(year, dobMonth - 1, dobDay);
  if (thisYear < today) year++;

  const startDate = `${year}${pad(dobMonth)}${pad(dobDay)}`;
  // All-day end = next day (Google Calendar uses exclusive end)
  const endObj = new Date(year, dobMonth - 1, dobDay + 1);
  const endDate = `${endObj.getFullYear()}${pad(endObj.getMonth() + 1)}${pad(endObj.getDate())}`;

  const title   = encodeURIComponent(`🎂 ${name}'s Birthday`);
  const details = encodeURIComponent(`Birthday of ${name} — Added via Birthdex | SST`);
  // RRULE: repeat yearly; POPUP reminder = 1 day before = 1440 minutes
  const recur   = encodeURIComponent("RRULE:FREQ=YEARLY");

  const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startDate}/${endDate}&recur=${recur}&details=${details}&trp=false`;
  window.open(url, "_blank", "noopener,noreferrer");
}

// ── Skeleton Card ──────────────────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div style={{ height: 130, borderRadius: 18, background: "var(--card-bg)", border: "var(--card-border)", padding: 20, display: "flex", alignItems: "center", gap: 16, animation: "skeletonPulse 1.5s ease-in-out infinite" }}>
      <div style={{ width: 50, height: 50, borderRadius: "50%", background: "rgba(255,255,255,0.06)", flexShrink: 0 }} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ height: 14, background: "rgba(255,255,255,0.06)", borderRadius: 7, width: "65%" }} />
        <div style={{ height: 10, background: "rgba(255,255,255,0.04)", borderRadius: 5, width: "45%" }} />
      </div>
    </div>
  );
}

// ── Student Card ───────────────────────────────────────────────────────────────
function StudentCard({ student, isFlipped, onFlip }) {
  const { name, year, dob, rollNo, daysUntil, dobMonth, dobDay } = student;
  const isToday = daysUntil === 0;

  useEffect(() => { if (isToday) fireConfetti(); }, [isToday]);

  const avatarStyle = {
    background: AVATAR_GRADIENTS[year] || "linear-gradient(135deg, #667eea, #764ba2)",
    backgroundSize: "200% 200%",
    animation: "gradientShift 5s ease infinite",
  };

  return (
    <div className={`student-card ${isFlipped ? "flipped" : ""}`} onClick={onFlip} title="Click to flip">
      <div className="card-inner">
        {/* FRONT */}
        <div className="card-front">
          <div className="avatar-placeholder" style={avatarStyle}>
            {name?.[0]?.toUpperCase() ?? "?"}
          </div>
          <div className="student-info">
            <h4>{name}</h4>
            <div className="meta-tags">
              <span className="age-tag">Age {getAge(dob)}</span>
              <button
                className="cal-btn"
                onClick={(e) => { e.stopPropagation(); addToCalendar(student); }}
                title="Add birthday to Google Calendar (1-day reminder)"
              >
                📅 Add
              </button>
            </div>
            <div className="roll-info">{year} · {rollNo}</div>
          </div>
          <div className="date-badge">
            <div style={{ color: isToday ? "#fde68a" : "var(--text-white)" }}>
              {MONTH_LABELS[(dobMonth || 1) - 1]} {dobDay}
            </div>
            <div className="days-left" style={{ color: isToday ? "#fbbf24" : daysUntil <= 7 ? "#fb923c" : "var(--text-gray)" }}>
              {isToday ? "🎉 Today!" : `${daysUntil}d left`}
            </div>
          </div>
        </div>

        {/* BACK */}
        <div className="card-back">
          <div className="trivia-title">🎂 Birthday Card</div>
          <div className="trivia-text">
            <span style={{ color: "var(--accent-purple)", fontWeight: 700, fontSize: "0.9rem" }}>{name}</span>
            <br />{formatDob(dob)} · Age {getAge(dob)}
            <br />
            <span style={{ color: isToday ? "#fbbf24" : daysUntil <= 7 ? "#fb923c" : "var(--text-gray)", fontWeight: 700 }}>
              {isToday ? "🎉 Happy Birthday!" : daysUntil === 1 ? "🌟 Tomorrow!" : `⏳ ${daysUntil} days to go`}
            </span>
          </div>
          <button
            className="cal-btn cal-btn-back"
            onClick={(e) => { e.stopPropagation(); addToCalendar(student); }}
          >
            📅 Add to Google Calendar
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function Home() {
  const [searchTerm, setSearchTerm]   = useState("");
  const [yearFilter, setYearFilter]   = useState("all");
  const [viewFilter, setViewFilter]   = useState("all");
  const [students, setStudents]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [showStats, setShowStats]     = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [flippedCards, setFlippedCards] = useState(new Set());
  const [theme, setTheme]             = useState(() => localStorage.getItem("birthdex-theme") || "default");
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [birthdayIdx, setBirthdayIdx] = useState(0);

  const searchRef = useRef(null);
  const themeRef  = useRef(null);

  // ── Theme ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    document.body.className = theme === "default" ? "" : `theme-${theme}`;
    localStorage.setItem("birthdex-theme", theme);
    return () => { document.body.className = ""; };
  }, [theme]);

  // ── Page title ─────────────────────────────────────────────────────────────
  useEffect(() => { document.title = "Birthdex | SST"; }, []);

  // ── Blob parallax ──────────────────────────────────────────────────────────
  useEffect(() => {
    const move = (e) => {
      const b1 = document.getElementById("blob-1");
      const b2 = document.getElementById("blob-2");
      if (b1) b1.style.transform = `translate(${e.clientX * 0.04}px, ${e.clientY * 0.04}px)`;
      if (b2) b2.style.transform = `translate(${-e.clientX * 0.04}px, ${-e.clientY * 0.04}px)`;
    };
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);

  // ── "/" key → focus search ─────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault(); searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ── Close theme menu on outside click ─────────────────────────────────────
  useEffect(() => {
    const handle = (e) => { if (themeRef.current && !themeRef.current.contains(e.target)) setShowThemeMenu(false); };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const today = useMemo(() => { const d = new Date(); d.setHours(0,0,0,0); return d; }, []);

  // ── Firestore fetch ────────────────────────────────────────────────────────
  useEffect(() => {
    async function fetch() {
      setLoading(true);
      try {
        const col = collection(db, "students");
        const m = today.getMonth() + 1, d = today.getDate();
        const q = viewFilter === "today" ? query(col, where("dobMonth","==",m), where("dobDay","==",d))
                : viewFilter === "month" ? query(col, where("dobMonth","==",m))
                : query(col);
        const snap = await getDocs(q);
        setStudents(snap.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      } catch (err) { console.error("Fetch error:", err); }
      finally { setLoading(false); }
    }
    fetch();
  }, [viewFilter, today]);

  // ── Client-side filter ─────────────────────────────────────────────────────
  const filteredStudents = useMemo(() => {
    let result = students.map((s) => ({ ...s, daysUntil: getDaysUntil(s.dob) }));
    if (searchTerm.trim()) { const t = searchTerm.toLowerCase(); result = result.filter((s) => s.name?.toLowerCase().includes(t)); }
    if (yearFilter !== "all") result = result.filter((s) => s.year === yearFilter);
    if (viewFilter === "week") result = result.filter((s) => s.daysUntil !== null && s.daysUntil <= 7);
    return result.sort((a, b) => (a.daysUntil ?? 999) - (b.daysUntil ?? 999));
  }, [students, searchTerm, yearFilter, viewFilter]);

  // All students celebrating today (daysUntil === 0)
  const todayBirthdays = useMemo(
    () => filteredStudents.filter((s) => s.daysUntil === 0),
    [filteredStudents]
  );

  // Carousel: cycle through today's birthdays every 2 seconds
  useEffect(() => {
    if (todayBirthdays.length <= 1) return;
    const id = setInterval(() => {
      setBirthdayIdx((prev) => (prev + 1) % todayBirthdays.length);
    }, 2000);
    return () => clearInterval(id);
  }, [todayBirthdays.length]);

  // Reset index whenever the list of today's birthdays changes
  useEffect(() => { setBirthdayIdx(0); }, [todayBirthdays.length]);

  const featuredBirthday = todayBirthdays[birthdayIdx] ?? null;
  const nextCelebration  = filteredStudents[0] ?? null;
  const totalStudents   = students.length;
  const totalPages      = Math.ceil(filteredStudents.length / STUDENTS_PER_PAGE);
  const paginatedStudents = useMemo(
    () => filteredStudents.slice((currentPage - 1) * STUDENTS_PER_PAGE, currentPage * STUDENTS_PER_PAGE),
    [filteredStudents, currentPage]
  );

  // ── Stats ──────────────────────────────────────────────────────────────────
  const statsData = useMemo(() => {
    if (!students.length) return null;
    const monthCounts = Array(12).fill(0);
    const dobMap = {};
    students.forEach((s) => {
      if (s.dobMonth >= 1 && s.dobMonth <= 12) monthCounts[s.dobMonth - 1]++;
      if (s.dob) dobMap[s.dob] = (dobMap[s.dob] ?? 0) + 1;
    });
    const max = Math.max(...monthCounts);
    return {
      monthCounts,
      popularMonth: MONTH_LABELS[monthCounts.indexOf(max)],
      sharedBirthdays: Object.values(dobMap).filter((v) => v > 1).reduce((a, v) => a + v, 0),
    };
  }, [students]);

  const handleSearchChange = useCallback((e) => { setSearchTerm(e.target.value); setCurrentPage(1); }, []);
  function setViewAndReset(v) { setViewFilter(v); setCurrentPage(1); }
  function setYearAndReset(v) { setYearFilter(v); setCurrentPage(1); }
  function toggleFlip(id) {
    setFlippedCards((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  const chartData = {
    labels: MONTH_LABELS,
    datasets: [{ label: "Birthdays", data: statsData?.monthCounts ?? Array(12).fill(0), backgroundColor: "rgba(139,92,246,0.7)", borderRadius: 6 }],
  };
  const chartOptions = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { beginAtZero: true, ticks: { stepSize: 1, color: "#9ca3af" }, grid: { color: "rgba(255,255,255,0.05)" } },
      x: { ticks: { color: "#9ca3af" }, grid: { color: "rgba(255,255,255,0.05)" } },
    },
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <>
      {/* Background blobs */}
      <div id="blob-1" className="bg-blob" />
      <div id="blob-2" className="bg-blob" />

      {/* ── NAVBAR ────────────────────────────────────────────────────────── */}
      <nav>
        <div className="nav-container">
          {/* Logo */}
          <div className="logo">
            <div className="logo-icon">🎂</div>
            <span>Birthdex <span style={{ color: "var(--text-gray)", fontWeight: 400 }}>| SST</span></span>
          </div>

          {/* Search */}
          <div className="search-bar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
            </svg>
            <input ref={searchRef} type="text" placeholder="Search by name… (press /)" value={searchTerm} onChange={handleSearchChange} />
          </div>

          {/* Controls */}
          <div className="nav-controls">
            {/* Theme */}
            <div className="theme-wrapper" ref={themeRef}>
              <button className="icon-btn" onClick={() => setShowThemeMenu((v) => !v)} title="Theme">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={18} height={18}>
                  <circle cx="12" cy="12" r="10" /><path d="M12 2a10 10 0 0 1 0 20A10 10 0 0 0 12 2" fill="currentColor" />
                </svg>
              </button>
              <div className={`theme-menu ${showThemeMenu ? "" : "hidden"}`}>
                {THEMES.map(({ key, label, dotClass }) => (
                  <div key={key} className={`theme-option ${theme === key ? "active" : ""}`} onClick={() => { setTheme(key); setShowThemeMenu(false); }}>
                    <span className={`color-dot ${dotClass}`} />{label}
                  </div>
                ))}
              </div>
            </div>

            {/* Stats */}
            <button className="icon-btn" onClick={() => setShowStats(true)} title="Stats">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={18} height={18}>
                <rect x="18" y="3" width="4" height="18" rx="2" /><rect x="10" y="8" width="4" height="13" rx="2" /><rect x="2" y="13" width="4" height="8" rx="2" />
              </svg>
            </button>

            {/* Admin */}
            <Link to="/admin" className="icon-btn" title="Admin">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={18} height={18}>
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
              </svg>
            </Link>
          </div>
        </div>
      </nav>

      {/* ── MAIN ────────────────────────────────────────────────────────────── */}
      <div className="container">

        {/* ── DASHBOARD GRID ────────────────────────────────────────────────── */}
        <div className="dashboard-grid">
          {/* Hero Card */}
          <div className="hero-card">
            {featuredBirthday ? (
              <>
                {/* Title + counter */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                  <div className="bday-title" style={{ marginBottom: 0 }}>🎉 Happy Birthday!</div>
                  {todayBirthdays.length > 1 && (
                    <span style={{ fontSize: "0.75rem", color: "var(--text-gray)", fontWeight: 600, letterSpacing: 1, background: "rgba(255,255,255,0.06)", padding: "4px 10px", borderRadius: 20 }}>
                      {birthdayIdx + 1} / {todayBirthdays.length}
                    </span>
                  )}
                </div>

                <p className="bday-subtitle">Celebrating today in our batch</p>

                {/* Rotating card */}
                <div className="celebration-card animate-slide-in" key={featuredBirthday.id}>
                  <div className="avatar-placeholder hero-avatar-large" style={{ background: AVATAR_GRADIENTS[featuredBirthday.year] || AVATAR_GRADIENTS["1st Year"], backgroundSize: "200% 200%", animation: "gradientShift 5s ease infinite" }}>
                    {featuredBirthday.name?.[0]?.toUpperCase()}
                  </div>
                  <div style={{ textAlign: "left", flex: 1, minWidth: 0 }}>
                    <h4 style={{ fontSize: "1.3rem", fontWeight: 700, marginBottom: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{featuredBirthday.name}</h4>
                    <div className="celebrating-text">{featuredBirthday.year} · {featuredBirthday.rollNo}</div>
                    <div className="hero-tags">
                      <span className="zodiac-tag">{getZodiac(featuredBirthday.dobMonth, featuredBirthday.dobDay)}</span>
                      <span className="age-tag">Turns {getAge(featuredBirthday.dob)}</span>
                    </div>
                  </div>
                </div>

                {/* Dot indicators */}
                {todayBirthdays.length > 1 && (
                  <div style={{ display: "flex", gap: 6, justifyContent: "center", marginTop: 16 }}>
                    {todayBirthdays.map((_, i) => (
                      <button key={i} onClick={() => setBirthdayIdx(i)}
                        style={{ width: i === birthdayIdx ? 20 : 8, height: 8, borderRadius: 4, border: "none", cursor: "pointer", transition: "all 0.3s ease", background: i === birthdayIdx ? "var(--accent-purple)" : "rgba(255,255,255,0.2)", boxShadow: i === birthdayIdx ? "0 0 8px var(--accent-glow)" : "none", padding: 0 }}
                      />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <h3>Next Celebration 🎉</h3>
                {loading ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ height: 24, background: "rgba(255,255,255,0.05)", borderRadius: 8, width: "60%", animation: "skeletonPulse 1.5s ease-in-out infinite" }} />
                    <div style={{ height: 16, background: "rgba(255,255,255,0.03)", borderRadius: 6, width: "40%", animation: "skeletonPulse 1.5s ease-in-out infinite 0.2s" }} />
                  </div>
                ) : nextCelebration ? (
                  <div className="hero-content">
                    <div className="hero-profile">
                      <div className="avatar-placeholder hero-avatar-large" style={{ background: AVATAR_GRADIENTS[nextCelebration.year] || AVATAR_GRADIENTS["1st Year"], backgroundSize: "200% 200%", animation: "gradientShift 5s ease infinite" }}>
                        {nextCelebration.name?.[0]?.toUpperCase()}
                      </div>
                      <div className="hero-info">
                        <h4>{nextCelebration.name}</h4>
                        <div className="hero-tags">
                          <span className="zodiac-tag">{getZodiac(nextCelebration.dobMonth, nextCelebration.dobDay)}</span>
                          <span className="age-tag">{nextCelebration.year}</span>
                        </div>
                        <div style={{ fontSize: "0.8rem", color: "var(--text-gray)", marginTop: 5 }}>{formatDob(nextCelebration.dob)}</div>
                      </div>
                    </div>
                    <div className="countdown-box">
                      <div className="countdown-number">{nextCelebration.daysUntil}</div>
                      <div className="countdown-label">Days Left</div>
                    </div>
                  </div>
                ) : (
                  <p style={{ color: "var(--text-gray)" }}>No upcoming birthdays found</p>
                )}
              </>
            )}
          </div>

          {/* Stat Card */}
          <div className="stat-card">
            <h3>Total Students</h3>
            <div className="stat-number">
              {loading ? <span style={{ color: "rgba(255,255,255,0.1)", animation: "skeletonPulse 1.5s ease-in-out infinite" }}>—</span> : totalStudents}
            </div>
            <p style={{ color: "var(--text-gray)", fontSize: "0.8rem", marginTop: 8 }}>registered in Birthdex</p>
          </div>
        </div>

        {/* ── FILTERS ───────────────────────────────────────────────────────── */}
        <div className="list-header">
          <h2>Birthday Directory</h2>
          <div className="filters">
            {[["all","All"],["today","Today"],["week","This Week"],["month","This Month"]].map(([key, label]) => (
              <button key={key} className={`filter-btn ${viewFilter === key ? "active" : ""}`} onClick={() => setViewAndReset(key)}>{label}</button>
            ))}
          </div>
        </div>

        {/* Year Filters */}
        <div style={{ display: "flex", gap: 8, marginBottom: 28, flexWrap: "wrap" }}>
          {["all","1st Year","2nd Year","3rd Year","4th Year"].map((y) => (
            <button key={y} onClick={() => setYearAndReset(y)} style={{ background: yearFilter === y ? "var(--accent-purple)" : "rgba(255,255,255,0.05)", border: `1px solid ${yearFilter === y ? "var(--accent-purple)" : "rgba(255,255,255,0.1)"}`, color: yearFilter === y ? "#fff" : "var(--text-gray)", padding: "7px 16px", borderRadius: 10, cursor: "pointer", fontSize: "0.85rem", fontWeight: 600, transition: "0.3s", boxShadow: yearFilter === y ? "0 0 15px var(--accent-glow)" : "none", fontFamily: "inherit" }}>
              {y === "all" ? "All Years" : y}
            </button>
          ))}
        </div>

        {/* ── STUDENT GRID ──────────────────────────────────────────────────── */}
        <div className="student-grid">
          {loading
            ? Array.from({ length: 12 }).map((_, i) => <SkeletonCard key={i} />)
            : paginatedStudents.length === 0
            ? (
              <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "80px 0" }}>
                <p style={{ fontSize: "4rem", marginBottom: 16 }}>🎂</p>
                <p style={{ fontSize: "1.2rem", fontWeight: 600 }}>No birthdays found</p>
                <p style={{ color: "var(--text-gray)", marginTop: 8, fontSize: "0.9rem" }}>Try a different filter or search term</p>
              </div>
            )
            : paginatedStudents.map((s) => (
              <StudentCard key={s.id} student={s} isFlipped={flippedCards.has(s.id)} onFlip={() => toggleFlip(s.id)} />
            ))
          }
        </div>

        {/* ── PAGINATION ────────────────────────────────────────────────────── */}
        {!loading && totalPages > 1 && (
          <div className="pagination">
            <button className={`page-btn ${currentPage === 1 ? "disabled" : ""}`} onClick={() => currentPage > 1 && setCurrentPage((p) => p - 1)}>← Prev</button>
            <button className="page-btn active">{currentPage} / {totalPages}</button>
            <button className={`page-btn ${currentPage === totalPages ? "disabled" : ""}`} onClick={() => currentPage < totalPages && setCurrentPage((p) => p + 1)}>Next →</button>
          </div>
        )}
      </div>

      {/* ── FOOTER ──────────────────────────────────────────────────────────── */}
      <footer><p>© Birthdex | SST. Built for End-Term Project 🎂</p></footer>

      {/* ── STATS MODAL ───────────────────────────────────────────────────── */}
      <div className={`modal ${showStats ? "" : "hidden"}`} onClick={() => setShowStats(false)}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h2>📊 Birthday Insights</h2>
            <button className="close-btn" onClick={() => setShowStats(false)}>×</button>
          </div>
          <div className="stats-overview">
            <div className="stat-box"><span className="stat-label">Most Popular Month</span><div className="stat-val">{statsData?.popularMonth ?? "—"}</div></div>
            <div className="stat-box"><span className="stat-label">Shared Birthdays</span><div className="stat-val">{statsData?.sharedBirthdays ?? 0}</div></div>
            <div className="stat-box"><span className="stat-label">Total Students</span><div className="stat-val">{totalStudents}</div></div>
            <div className="stat-box"><span className="stat-label">Currently Showing</span><div className="stat-val">{filteredStudents.length}</div></div>
          </div>
          <div className="chart-container"><Bar data={chartData} options={chartOptions} /></div>
        </div>
      </div>
    </>
  );
}
