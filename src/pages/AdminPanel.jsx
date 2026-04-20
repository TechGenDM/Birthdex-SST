import { useState, useEffect, useMemo } from "react";
import { addDoc, updateDoc, deleteDoc, getDocs, doc, collection, query, orderBy } from "firebase/firestore";
import { db } from "../config/firebase";
import useAuth from "../hooks/useAuth";

const YEAR_OPTIONS = ["1st Year","2nd Year","3rd Year","4th Year"];
const EMPTY_FORM = { name: "", dob: "", year: "1st Year", rollNo: "" };

const YEAR_TAG_STYLE = {
  "1st Year": { background: "rgba(102,126,234,0.15)", color: "#a5b4fc", border: "1px solid rgba(102,126,234,0.3)" },
  "2nd Year": { background: "rgba(16,185,129,0.15)",  color: "#6ee7b7", border: "1px solid rgba(16,185,129,0.3)"  },
  "3rd Year": { background: "rgba(245,158,11,0.15)",  color: "#fcd34d", border: "1px solid rgba(245,158,11,0.3)"  },
  "4th Year": { background: "rgba(139,92,246,0.15)",  color: "#c4b5fd", border: "1px solid rgba(139,92,246,0.3)"  },
};

const AVATAR_GRADIENTS = {
  "1st Year": "linear-gradient(135deg, #667eea, #764ba2)",
  "2nd Year": "linear-gradient(135deg, #11998e, #38ef7d)",
  "3rd Year": "linear-gradient(135deg, #f7971e, #ffd200)",
  "4th Year": "linear-gradient(135deg, #6a11cb, #2575fc)",
};

function formatDob(dobStr) {
  if (!dobStr) return "—";
  const [y, m, d] = dobStr.split("-");
  return new Date(+y, +m - 1, +d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

const Spinner = () => (
  <span style={{ width: 15, height: 15, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "spin 0.8s linear infinite" }} />
);

export default function AdminPanel() {
  const { user, logout } = useAuth();

  useEffect(() => { document.title = "Admin Panel | Birthdex"; }, []);

  const [students, setStudents]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showForm, setShowForm]   = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [formData, setFormData]   = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Fetch
  useEffect(() => {
    async function fetchStudents() {
      try {
        const q = query(collection(db, "students"), orderBy("name", "asc"));
        const snap = await getDocs(q);
        setStudents(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err) { console.error("Fetch error:", err); }
      finally { setLoading(false); }
    }
    fetchStudents();
  }, []);

  const filteredStudents = useMemo(() => {
    if (!searchTerm.trim()) return students;
    const t = searchTerm.toLowerCase();
    return students.filter((s) => s.name?.toLowerCase().includes(t));
  }, [students, searchTerm]);

  const todayCount = useMemo(() => {
    const now = new Date();
    return students.filter((s) => s.dobMonth === now.getMonth() + 1 && s.dobDay === now.getDate()).length;
  }, [students]);

  function openAddForm() { setEditingStudent(null); setFormData(EMPTY_FORM); setFormError(""); setShowForm(true); }
  function openEditForm(s) { setEditingStudent(s); setFormData({ name: s.name ?? "", dob: s.dob ?? "", year: s.year ?? "1st Year", rollNo: s.rollNo ?? "" }); setFormError(""); setShowForm(true); }
  function handleFieldChange(e) { const { name, value } = e.target; setFormData((p) => ({ ...p, [name]: value })); }

  async function handleFormSubmit(e) {
    e.preventDefault(); setFormError("");
    const { name, dob, year, rollNo } = formData;
    if (!name.trim() || !dob || !year || !rollNo.trim()) return setFormError("All fields are required.");
    const [, ms, ds] = dob.split("-");
    const payload = { name: name.trim(), dob, year, rollNo: rollNo.trim(), dobDay: parseInt(ds, 10), dobMonth: parseInt(ms, 10) };
    setFormLoading(true);
    try {
      if (editingStudent) {
        await updateDoc(doc(db, "students", editingStudent.id), payload);
        setStudents((prev) => prev.map((s) => s.id === editingStudent.id ? { ...s, ...payload } : s));
      } else {
        const ref = await addDoc(collection(db, "students"), { ...payload, createdAt: new Date() });
        setStudents((prev) => [...prev, { id: ref.id, ...payload }].sort((a, b) => a.name.localeCompare(b.name)));
      }
      setShowForm(false); setEditingStudent(null); setFormData(EMPTY_FORM);
    } catch (err) { setFormError(err.message); }
    finally { setFormLoading(false); }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try { await deleteDoc(doc(db, "students", deleteTarget)); setStudents((p) => p.filter((s) => s.id !== deleteTarget)); }
    catch (err) { console.error("Delete error:", err); }
    finally { setDeleteTarget(null); }
  }

  // ── Styles ─────────────────────────────────────────────────────────────────
  const cardStyle = { background: "var(--card-bg)", border: "var(--card-border)", backdropFilter: "blur(20px)", borderRadius: 20, padding: 24 };

  return (
    <>
      <div id="blob-1" className="bg-blob" />
      <div id="blob-2" className="bg-blob" />

      {/* ── TOP BAR ───────────────────────────────────────────────────────── */}
      <nav style={{ position: "sticky", top: 0, zIndex: 100, background: "rgba(5,5,17,0.85)", backdropFilter: "blur(20px)", borderBottom: "var(--card-border)" }}>
        <div className="nav-container">
          <div className="logo" style={{ fontSize: "1.2rem" }}>
            <div className="logo-icon">🎂</div>
            <span>Admin <span style={{ color: "var(--text-gray)", fontWeight: 400 }}>Panel</span></span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ color: "var(--text-gray)", fontSize: "0.85rem" }}>{user?.email}</span>
            <button className="ghost-btn" onClick={logout} style={{ padding: "8px 18px" }}>Logout</button>
          </div>
        </div>
      </nav>

      {/* ── MAIN ──────────────────────────────────────────────────────────── */}
      <div className="container" style={{ paddingTop: 30, paddingBottom: 60 }}>

        {/* Stats Row */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 20, marginBottom: 28 }}>
          <div style={{ ...cardStyle, textAlign: "center" }}>
            <p style={{ color: "var(--text-gray)", fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: 2, marginBottom: 8 }}>Total Students</p>
            <p style={{ fontSize: "3rem", fontWeight: 800, textShadow: "0 0 20px var(--accent-glow)" }}>{loading ? "—" : students.length}</p>
          </div>
          <div style={{ ...cardStyle, textAlign: "center" }}>
            <p style={{ color: "var(--text-gray)", fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: 2, marginBottom: 8 }}>Today's Birthdays 🎉</p>
            <p style={{ fontSize: "3rem", fontWeight: 800, color: "#fbbf24", textShadow: "0 0 20px rgba(251,191,36,0.4)" }}>{loading ? "—" : todayCount}</p>
          </div>
          <div style={{ ...cardStyle, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <button className="accent-btn" onClick={openAddForm} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 24px", fontSize: "0.95rem" }}>
              <span style={{ fontSize: "1.2rem" }}>＋</span> Add Student
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="search-bar" style={{ width: "100%", marginBottom: 24 }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
          </svg>
          <input type="text" placeholder="Search students by name…" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          {searchTerm && <button onClick={() => setSearchTerm("")} style={{ background: "transparent", border: "none", color: "var(--text-gray)", cursor: "pointer", fontSize: "1.2rem", lineHeight: 1 }}>×</button>}
        </div>

        {/* Table */}
        <div style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
              <thead>
                <tr style={{ borderBottom: "var(--card-border)" }}>
                  {["#", "Student", "Year", "Date of Birth", "Roll No", "Actions"].map((h) => (
                    <th key={h} style={{ textAlign: "left", padding: "14px 20px", color: "var(--text-gray)", fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "1.5px", fontWeight: 700, whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading
                  ? Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 6 }).map((__, j) => (
                        <td key={j} style={{ padding: "16px 20px" }}>
                          <div style={{ height: 12, background: "rgba(255,255,255,0.05)", borderRadius: 6, animation: "skeletonPulse 1.5s ease-in-out infinite" }} />
                        </td>
                      ))}
                    </tr>
                  ))
                  : filteredStudents.length === 0
                  ? (
                    <tr><td colSpan={6} style={{ textAlign: "center", padding: "64px 20px", color: "var(--text-gray)" }}>
                      <p style={{ fontSize: "3rem", marginBottom: 12 }}>🎂</p><p>No students found</p>
                    </td></tr>
                  )
                  : filteredStudents.map((s, idx) => (
                    <tr key={s.id}
                      style={{ borderBottom: "var(--card-border)", transition: "background 0.2s" }}
                      onMouseEnter={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.03)"}
                      onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                    >
                      <td style={{ padding: "14px 20px", color: "var(--text-gray)", fontWeight: 600 }}>{idx + 1}</td>
                      <td style={{ padding: "14px 20px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <div style={{ width: 36, height: 36, borderRadius: "50%", background: AVATAR_GRADIENTS[s.year] || AVATAR_GRADIENTS["1st Year"], display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: "0.9rem", flexShrink: 0 }}>
                            {s.name?.[0]?.toUpperCase()}
                          </div>
                          <span style={{ fontWeight: 600 }}>{s.name}</span>
                        </div>
                      </td>
                      <td style={{ padding: "14px 20px" }}>
                        <span style={{ ...YEAR_TAG_STYLE[s.year], padding: "3px 10px", borderRadius: 8, fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 }}>
                          {s.year}
                        </span>
                      </td>
                      <td style={{ padding: "14px 20px", color: "var(--text-gray)" }}>{formatDob(s.dob)}</td>
                      <td style={{ padding: "14px 20px", color: "var(--text-gray)", fontFamily: "monospace", fontSize: "0.82rem" }}>{s.rollNo}</td>
                      <td style={{ padding: "14px 20px" }}>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button onClick={() => openEditForm(s)} style={{ background: "rgba(139,92,246,0.12)", border: "1px solid rgba(139,92,246,0.25)", color: "#c4b5fd", padding: "6px 14px", borderRadius: 8, cursor: "pointer", fontSize: "0.8rem", fontWeight: 600, transition: "0.2s", fontFamily: "inherit" }}
                            onMouseEnter={(e) => e.target.style.background = "rgba(139,92,246,0.25)"}
                            onMouseLeave={(e) => e.target.style.background = "rgba(139,92,246,0.12)"}
                          >✏️ Edit</button>
                          <button onClick={() => setDeleteTarget(s.id)} style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)", color: "#fca5a5", padding: "6px 14px", borderRadius: 8, cursor: "pointer", fontSize: "0.8rem", fontWeight: 600, transition: "0.2s", fontFamily: "inherit" }}
                            onMouseEnter={(e) => e.target.style.background = "rgba(239,68,68,0.2)"}
                            onMouseLeave={(e) => e.target.style.background = "rgba(239,68,68,0.1)"}
                          >🗑️ Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
          {!loading && filteredStudents.length > 0 && (
            <div style={{ padding: "12px 20px", borderTop: "var(--card-border)", color: "var(--text-gray)", fontSize: "0.78rem", textAlign: "right" }}>
              Showing {filteredStudents.length} of {students.length} students
            </div>
          )}
        </div>
      </div>

      {/* ── ADD / EDIT MODAL ──────────────────────────────────────────────── */}
      <div className={`modal ${showForm ? "" : "hidden"}`} onClick={() => setShowForm(false)}>
        <div className="modal-content" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h2>{editingStudent ? "✏️ Edit Student" : "➕ Add Student"}</h2>
            <button className="close-btn" onClick={() => setShowForm(false)}>×</button>
          </div>
          <form onSubmit={handleFormSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div><label className="dark-label">Full Name</label><input className="dark-input" type="text" name="name" value={formData.name} onChange={handleFieldChange} placeholder="e.g. Rahul Sharma" /></div>
            <div><label className="dark-label">Date of Birth</label><input className="dark-input" type="date" name="dob" value={formData.dob} onChange={handleFieldChange} /></div>
            <div>
              <label className="dark-label">Year</label>
              <select className="dark-input" name="year" value={formData.year} onChange={handleFieldChange}>
                {YEAR_OPTIONS.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div><label className="dark-label">Roll Number</label><input className="dark-input" type="text" name="rollNo" value={formData.rollNo} onChange={handleFieldChange} placeholder="e.g. 2301CS001" /></div>
            {formError && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 12, padding: "12px 16px", color: "#fca5a5", fontSize: "0.85rem" }}>⚠️ {formError}</div>}
            <div style={{ display: "flex", gap: 12, marginTop: 4 }}>
              <button className="accent-btn" type="submit" disabled={formLoading} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                {formLoading ? <><Spinner /> Saving…</> : "Save"}
              </button>
              <button className="ghost-btn" type="button" onClick={() => setShowForm(false)} style={{ flex: 1 }}>Cancel</button>
            </div>
          </form>
        </div>
      </div>

      {/* ── DELETE CONFIRM MODAL ──────────────────────────────────────────── */}
      <div className={`modal ${deleteTarget ? "" : "hidden"}`} onClick={() => setDeleteTarget(null)}>
        <div className="modal-content" style={{ maxWidth: 380, textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
          <div style={{ fontSize: "3rem", marginBottom: 16 }}>🗑️</div>
          <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: 10 }}>Delete Student?</h3>
          <p style={{ color: "var(--text-gray)", fontSize: "0.88rem", marginBottom: 24, lineHeight: 1.5 }}>Are you sure? This action cannot be undone.</p>
          <div style={{ display: "flex", gap: 12 }}>
            <button onClick={handleDelete} style={{ flex: 1, padding: 13, background: "rgba(239,68,68,0.8)", border: "1px solid rgba(239,68,68,0.5)", color: "#fff", borderRadius: 12, fontWeight: 700, cursor: "pointer", fontSize: "0.9rem", fontFamily: "inherit" }}>Yes, Delete</button>
            <button className="ghost-btn" onClick={() => setDeleteTarget(null)} style={{ flex: 1 }}>Cancel</button>
          </div>
        </div>
      </div>
    </>
  );
}
