import { useState, useEffect, useCallback } from "react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

// ─── LocalStorage helpers ──────────────────────────────────────────────────
const LS = {
  get: (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del: (k) => { try { localStorage.removeItem(k); } catch {} },
};

// ─── Data ──────────────────────────────────────────────────────────────────
const initUsers = () => LS.get("zz_users", [
  { id: 1, username: "Boldbayar", password: "88060594", role: "Админ", name: "Boldbayar", avatar: "Б", approved: true },
]);
const initPending = () => LS.get("zz_pending", []);

let USERS_DB = initUsers();
let PENDING_USERS = initPending();
let nextUserId = LS.get("zz_nextuid", 2);

const PROJECTS = [
  { id: 1, name: "Хишиг басн зам", location: "Баянхонгор аймаг", start: "2024-03-01", end: "2025-12-31", progress: 5.5, status: "хоцорсон", km: 10, workers: 27, vehicles: 23, bills: ["Билл-01","Билл-02"], jobs: { "Билл-01": ["Хөрс зүсэх","Хайрга тавих"], "Билл-02": ["Асфальт"] } },
  { id: 2, name: "Говь замын хөсөг", location: "Өмнөговь аймаг", start: "2024-01-15", end: "2025-06-30", progress: 34.2, status: "идэвхтэй", km: 8, workers: 42, vehicles: 31, bills: ["Билл-03","Билл-04"], jobs: { "Билл-03": ["Суурь бэлтгэл"], "Билл-04": ["Гүүр","Ус зайлуулах"] } },
  { id: 3, name: "Тал нутгийн зам", location: "Дорноговь аймаг", start: "2023-05-01", end: "2024-11-30", progress: 72.1, status: "идэвхтэй", km: 7, workers: 35, vehicles: 28, bills: ["Билл-05"], jobs: { "Билл-05": ["Тэгшлэх","Бэхлэх"] } },
];

let REQUESTS_DB = LS.get("zz_requests", [
  { id: "АШХ-001", project: "Хишиг басн зам", type: "Ажлын шалгалт", date: "2026-06-01", status: "хянагдаж байна", submitter: "Б. Болд", bill: "Билл-01", job: "Хөрс зүсэх", location: "167+000", location2: "170+000", qty: "1200 м²", note: "", engineers: { material: "", road: "", quality: "", measurement: "" } },
]);
let nextReqId = LS.get("zz_nextreq", 2);

const saveRequests = () => { LS.set("zz_requests", REQUESTS_DB); LS.set("zz_nextreq", nextReqId); };
const saveUsers = () => { LS.set("zz_users", USERS_DB); LS.set("zz_pending", PENDING_USERS); LS.set("zz_nextuid", nextUserId); };

const chartData = [
  { сар: "1-р", авц: 2 }, { сар: "2-р", авц: 5 }, { сар: "3-р", авц: 8 },
  { сар: "4-р", авц: 12 }, { сар: "5-р", авц: 18 }, { сар: "6-р", авц: 22 },
];

const ALL_MENU = [
  { id: "dashboard", icon: "⊞", label: "Хяналт самбар", roles: ["Админ","Инженер","Гүйцэтгэгч","Үзэгч"] },
  { id: "projects", icon: "🏗️", label: "Төслүүд", roles: ["Админ","Инженер","Гүйцэтгэгч","Үзэгч"] },
  { id: "requests", icon: "📋", label: "Хүсэлтүүд (АШХ)", roles: ["Админ","Инженер","Гүйцэтгэгч"] },
  { id: "ipc", icon: "💳", label: "IPC Төлбөр", roles: ["Админ","Инженер"] },
  { id: "engineering", icon: "🔬", label: "Инженерчлэл", roles: ["Админ","Инженер"] },
  { id: "documents", icon: "📁", label: "Баримт бичиг", roles: ["Админ","Инженер","Гүйцэтгэгч","Үзэгч"] },
  { id: "notifications", icon: "🔔", label: "Мэдэгдэл", roles: ["Админ","Инженер","Гүйцэтгэгч","Үзэгч"] },
  { id: "users", icon: "👥", label: "Хэрэглэгчид", roles: ["Админ"] },
  { id: "settings", icon: "⚙️", label: "Тохиргоо", roles: ["Админ","Инженер","Гүйцэтгэгч","Үзэгч"] },
];

const statusColor = (s) => ({
  "батлагдсан": "#10B981", "идэвхтэй": "#3B82F6", "дуусан": "#10B981",
  "хоцорсон": "#EF4444", "хүлээгдэж байна": "#F59E0B", "хянагдаж байна": "#F59E0B",
  "татгалзсан": "#EF4444", "илгээсэн": "#94A3B8", "төлөгдсөн": "#10B981",
  "тэнцсэн": "#10B981", "тэнцээгүй": "#EF4444",
}[s] || "#94A3B8");

const Badge = ({ label }) => (
  <span style={{ background: statusColor(label) + "22", color: statusColor(label), padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600, whiteSpace: "nowrap" }}>{label}</span>
);

// ─── Theme ─────────────────────────────────────────────────────────────────
const darkTheme = {
  bg: "#0f172a", card: "#1e293b", border: "#334155",
  text: "#f1f5f9", sub: "#64748b", muted: "#475569",
  accent: "#f97316", sidebar: "#1e293b",
};
const lightTheme = {
  bg: "#f1f5f9", card: "#ffffff", border: "#e2e8f0",
  text: "#0f172a", sub: "#64748b", muted: "#94a3b8",
  accent: "#f97316", sidebar: "#1e293b",
};

// ─── Modal ─────────────────────────────────────────────────────────────────
function Modal({ title, onClose, children, t }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: t.card, borderRadius: 16, width: "100%", maxWidth: 560, maxHeight: "90vh", overflowY: "auto", border: `1px solid ${t.border}`, boxShadow: "0 25px 60px rgba(0,0,0,0.4)" }}>
        <div style={{ position: "sticky", top: 0, background: t.card, padding: "16px 20px 14px", borderBottom: `1px solid ${t.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 1 }}>
          <span style={{ color: t.text, fontWeight: 800, fontSize: 16 }}>{title}</span>
          <button onClick={onClose} style={{ background: t.border, border: "none", color: t.sub, width: 28, height: 28, borderRadius: "50%", cursor: "pointer", fontSize: 14 }}>✕</button>
        </div>
        <div style={{ padding: "20px 20px 0" }}>{children}</div>
      </div>
    </div>
  );
}

// ─── Input helpers ─────────────────────────────────────────────────────────
const mkInput = (t) => ({ width: "100%", padding: "10px 12px", borderRadius: 8, background: t.bg, border: `1px solid ${t.border}`, color: t.text, fontSize: 13, outline: "none", boxSizing: "border-box" });
const mkLabel = (t) => ({ color: t.sub, fontSize: 12, fontWeight: 600, display: "block", marginBottom: 5 });

// ─── ASH Modal ─────────────────────────────────────────────────────────────
function AshModal({ user, onClose, onSubmit, editData, t }) {
  const isAdmin = user.role === "Админ";
  const [form, setForm] = useState(editData || {
    project: "", bill: "", job: "", date: new Date().toISOString().slice(0, 10),
    time: "09:00", location: "", location2: "", locationNote: "", qty: "",
    note: "", engineers: { material: "", road: "", quality: "", measurement: "" },
    engineerTypes: { road: false, material: false, quality: false, measurement: false },
    workType: "Зам", extraNote: "", supervisorNote: "",
  });
  const proj = PROJECTS.find(p => p.name === form.project);
  const bills = proj ? proj.bills : [];
  const jobs = (proj && form.bill) ? (proj.jobs[form.bill] || []) : [];
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const setEng = (k, v) => setForm(f => ({ ...f, engineers: { ...f.engineers, [k]: v } }));
  const setEngType = (k) => setForm(f => ({ ...f, engineerTypes: { ...f.engineerTypes, [k]: !f.engineerTypes[k] } }));
  const handleSubmit = () => {
    if (!form.project || !form.bill || !form.job) { alert("Төсөл, Билл, Ажилбарыг сонгоно уу!"); return; }
    onSubmit(form);
  };
  const inp = mkInput(t); const lbl = mkLabel(t);
  return (
    <Modal title={editData ? "АШХ Засварлах" : "Шинэ АШХ Хүсэлт"} onClose={onClose} t={t}>
      <div style={{ background: t.bg, borderRadius: 10, padding: "10px 14px", marginBottom: 16, textAlign: "center", border: `1px solid ${t.border}` }}>
        <p style={{ margin: 0, color: t.sub, fontSize: 12, fontWeight: 700 }}>(Ажил үүрэг-1, Гүйцэтгэгчийн тал)</p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
        <div><label style={lbl}>Ажлын төрөл</label>
          <select style={{ ...inp, cursor: "pointer" }} value={form.workType} onChange={e => set("workType", e.target.value)}>
            <option>Зам</option><option>Гүүр</option><option>Ус зайлуулах</option>
          </select>
        </div>
        <div><label style={lbl}>АШХ Дугаар</label>
          <input style={{ ...inp, background: t.border, color: t.sub }} value={`Z-${String(nextReqId).padStart(3,"0")}`} readOnly />
        </div>
      </div>
      <div style={{ marginBottom: 14 }}>
        <label style={lbl}>Юуны инженерт</label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {[["road","Замын инженер"],["material","Материалын инженер"],["quality","Хийцийн инженер"],["measurement","Хэмжилтийн инженер"]].map(([k, label]) => (
            <label key={k} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", color: form.engineerTypes[k] ? t.accent : t.sub, fontSize: 13 }}>
              <input type="checkbox" checked={!!form.engineerTypes[k]} onChange={() => setEngType(k)} style={{ accentColor: t.accent }} />{label}
            </label>
          ))}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
        <div><label style={lbl}>Огноо</label><input type="date" style={inp} value={form.date} onChange={e => set("date", e.target.value)} /></div>
        <div><label style={lbl}>Цаг</label>
          <select style={{ ...inp, cursor: "pointer" }} value={form.time} onChange={e => set("time", e.target.value)}>
            {Array.from({length:24},(_,i)=>`${String(i).padStart(2,"0")}:00`).map(t2=><option key={t2}>{t2}</option>)}
          </select>
        </div>
      </div>
      <div style={{ background: "#EF444411", border: "1px solid #EF444433", borderRadius: 8, padding: "10px 12px", marginBottom: 14 }}>
        <p style={{ margin: 0, color: "#EF4444", fontSize: 11, lineHeight: 1.6 }}>Өнгөрсөн шалгалтын хүсэлт хугацааны хязгаарт орсон! Өнөөдрийн 09:00 цагийн шалгалтын хүсэлт үүсгэх боломжгүй.</p>
      </div>
      <div style={{ marginBottom: 14 }}><label style={lbl}>Төсөл</label>
        <select style={{ ...inp, cursor: "pointer" }} value={form.project} onChange={e => { set("project", e.target.value); set("bill",""); set("job",""); }}>
          <option value="">-- Төсөл сонгох --</option>{PROJECTS.map(p=><option key={p.id}>{p.name}</option>)}
        </select>
      </div>
      <div style={{ marginBottom: 14 }}><label style={lbl}>Билл</label>
        <select style={{ ...inp, cursor: "pointer" }} value={form.bill} onChange={e=>{set("bill",e.target.value);set("job","");}} disabled={!bills.length}>
          <option value="">--</option>{bills.map(b=><option key={b}>{b}</option>)}
        </select>
      </div>
      <div style={{ marginBottom: 14 }}><label style={lbl}>Ажилбар</label>
        <select style={{ ...inp, cursor: "pointer" }} value={form.job} onChange={e=>set("job",e.target.value)} disabled={!jobs.length}>
          <option value="">--</option>{jobs.map(j=><option key={j}>{j}</option>)}
        </select>
      </div>
      <div style={{ marginBottom: 14 }}><label style={lbl}>Ажлын товч тайлбар</label>
        <input style={inp} placeholder="Ажлын нэр" value={form.note} onChange={e=>set("note",e.target.value)} />
      </div>
      <div style={{ marginBottom: 6 }}><label style={lbl}>Ажлын байршил</label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.5fr", gap: 8 }}>
          <input style={inp} placeholder="0+000" value={form.location} onChange={e=>set("location",e.target.value)} />
          <input style={inp} placeholder="0+000" value={form.location2} onChange={e=>set("location2",e.target.value)} />
          <input style={inp} placeholder="Байршил тайлбар" value={form.locationNote} onChange={e=>set("locationNote",e.target.value)} />
        </div>
      </div>
      <p style={{ margin: "0 0 14px", color: t.muted, fontSize: 11 }}>167+000 - 170+000</p>
      <div style={{ marginBottom: 14 }}><label style={lbl}>Тоо хэмжээ</label>
        <input style={{ ...inp, width: "50%" }} placeholder="--" value={form.qty} onChange={e=>set("qty",e.target.value)} />
      </div>
      <div style={{ marginBottom: 20 }}><label style={lbl}>Тайлбар</label>
        <textarea style={{ ...inp, minHeight: 72, resize: "vertical" }} placeholder="Нэмэлт тайлбар..." value={form.extraNote} onChange={e=>set("extraNote",e.target.value)} />
      </div>
      {isAdmin && (<>
        <div style={{ background: t.bg, borderRadius: 10, padding: "10px 14px", marginBottom: 14, textAlign: "center", border: `1px solid ${t.border}` }}>
          <p style={{ margin: 0, color: t.sub, fontSize: 12, fontWeight: 700 }}>(Ажил үүрэг-2, Зөвлөхийн тал)</p>
          <p style={{ margin: "4px 0 0", color: t.muted, fontSize: 11 }}>Хамаарах инженер гарын үсэг оруулна.</p>
        </div>
        {[["material","Материалын инженер"],["quality","Хийцийн инженер"],["measurement","Хэмжилтийн инженер"],["road","Замын инженер"]].map(([k,label])=>(
          <div key={k} style={{ marginBottom: 14 }}><label style={{ ...lbl, color: t.accent }}>{label}</label>
            <input style={inp} placeholder="Гарын үсэг / тайлбар" value={form.engineers[k]} onChange={e=>setEng(k,e.target.value)} />
          </div>
        ))}
        <div style={{ marginBottom: 20 }}><label style={lbl}>Хяналтыг төлөөлж</label>
          <input style={inp} placeholder="Хяналтын инженер" value={form.supervisorNote} onChange={e=>set("supervisorNote",e.target.value)} />
        </div>
      </>)}
      <button onClick={handleSubmit} style={{ width: "100%", padding: 13, borderRadius: 10, border: "none", background: "linear-gradient(135deg, #f97316, #ea580c)", color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", marginBottom: 20 }}>
        {isAdmin ? "💾 Хадгалах & Батлах" : "📤 Илгээх"}
      </button>
    </Modal>
  );
}

// ─── Register Modal ─────────────────────────────────────────────────────────
function RegisterModal({ onClose, onRegister, t }) {
  const [form, setForm] = useState({ name: "", username: "", password: "", password2: "", role: "Инженер" });
  const [err, setErr] = useState("");
  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  const inp = mkInput(t); const lbl = mkLabel(t);
  const handle = () => {
    if (!form.name||!form.username||!form.password) { setErr("Бүх талбарыг бөглөнө үү."); return; }
    if (form.password!==form.password2) { setErr("Нууц үг таарахгүй байна."); return; }
    if (USERS_DB.find(u=>u.username===form.username)||PENDING_USERS.find(u=>u.username===form.username)) { setErr("Энэ нэр бүртгэлтэй байна."); return; }
    onRegister(form);
  };
  return (
    <Modal title="Бүртгүүлэх" onClose={onClose} t={t}>
      <div style={{ marginBottom: 14 }}><label style={lbl}>Бүтэн нэр</label><input style={inp} placeholder="Овог. Нэр" value={form.name} onChange={e=>set("name",e.target.value)} /></div>
      <div style={{ marginBottom: 14 }}><label style={lbl}>Нэвтрэх нэр</label><input style={inp} placeholder="username" value={form.username} onChange={e=>set("username",e.target.value)} /></div>
      <div style={{ marginBottom: 14 }}><label style={lbl}>Эрх</label>
        <select style={{ ...inp, cursor: "pointer" }} value={form.role} onChange={e=>set("role",e.target.value)}>
          <option>Инженер</option><option>Гүйцэтгэгч</option><option>Үзэгч</option>
        </select>
      </div>
      <div style={{ marginBottom: 14 }}><label style={lbl}>Нууц үг</label><input type="password" style={inp} placeholder="••••••••" value={form.password} onChange={e=>set("password",e.target.value)} /></div>
      <div style={{ marginBottom: 16 }}><label style={lbl}>Нууц үг давтах</label><input type="password" style={inp} placeholder="••••••••" value={form.password2} onChange={e=>set("password2",e.target.value)} /></div>
      {err && <p style={{ color: "#EF4444", fontSize: 12, marginBottom: 12 }}>{err}</p>}
      <div style={{ background: "#F59E0B11", border: "1px solid #F59E0B33", borderRadius: 8, padding: "10px 12px", marginBottom: 16 }}>
        <p style={{ margin: 0, color: "#F59E0B", fontSize: 11 }}>⚠️ Бүртгэл амжилттай илгээгдэх боловч Админ зөвшөөрсний дараа идэвхжинэ.</p>
      </div>
      <button onClick={handle} style={{ width: "100%", padding: 13, borderRadius: 10, border: "none", background: "linear-gradient(135deg, #3B82F6, #1d4ed8)", color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", marginBottom: 20 }}>📝 Хүсэлт илгээх</button>
    </Modal>
  );
}

// ─── Login Page ─────────────────────────────────────────────────────────────
function LoginPage({ onLogin, darkMode, toggleDark }) {
  const t = darkMode ? darkTheme : lightTheme;
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [regSuccess, setRegSuccess] = useState(false);

  const handleLogin = () => {
    const user = USERS_DB.find(u => u.username === username && u.password === password);
    if (user) {
      if (!user.approved) { setError("Таны бүртгэл хүлээгдэж байна. Админ зөвшөөрнө үү."); return; }
      LS.set("zz_session", user.id);
      onLogin(user);
    } else {
      const pending = PENDING_USERS.find(u => u.username === username && u.password === password);
      if (pending) setError("Таны бүртгэл Админ зөвшөөрлийг хүлээж байна.");
      else setError("Нэвтрэх нэр эсвэл нууц үг буруу байна.");
    }
  };
  const handleRegister = (form) => {
    PENDING_USERS.push({ id: nextUserId++, ...form, avatar: form.name[0], approved: false });
    saveUsers(); setShowRegister(false); setRegSuccess(true);
  };
  const inp = mkInput(t); const lbl = mkLabel(t);

  return (
    <div style={{ minHeight: "100vh", background: t.bg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Segoe UI', sans-serif", position: "relative" }}>
      <button onClick={toggleDark} style={{ position: "absolute", top: 16, right: 16, background: t.card, border: `1px solid ${t.border}`, color: t.text, borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontSize: 16 }}>
        {darkMode ? "☀️" : "🌙"}
      </button>
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 5, background: "#f97316" }} />
      <div style={{ background: t.card, borderRadius: 20, padding: "40px 36px", width: "100%", maxWidth: 400, boxShadow: "0 25px 60px rgba(0,0,0,0.3)", border: `1px solid ${t.border}` }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, margin: "0 auto 12px", background: "linear-gradient(135deg, #f97316, #ea580c)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28 }}>🛣️</div>
          <h1 style={{ margin: 0, color: t.text, fontSize: 24, fontWeight: 800 }}>Zam Zone</h1>
          <p style={{ margin: "4px 0 0", color: t.sub, fontSize: 13 }}>Замын барилгын удирдлагын систем</p>
        </div>
        {regSuccess && <div style={{ background: "#10B98111", border: "1px solid #10B98133", borderRadius: 10, padding: "10px 14px", marginBottom: 16 }}><p style={{ margin: 0, color: "#10B981", fontSize: 12 }}>✅ Хүсэлт амжилттай илгээгдлээ! Админ зөвшөөрнө үү.</p></div>}
        <div style={{ marginBottom: 14 }}><label style={lbl}>НЭВТРЭХ НЭР</label>
          <input value={username} onChange={e=>setUsername(e.target.value)} placeholder="Нэвтрэх нэр" style={inp} />
        </div>
        <div style={{ marginBottom: 20 }}><label style={lbl}>НУУЦ ҮГ</label>
          <div style={{ position: "relative" }}>
            <input type={showPw?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleLogin()} placeholder="••••••••" style={{ ...inp, paddingRight: 40 }} />
            <button onClick={()=>setShowPw(!showPw)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: t.sub, cursor: "pointer", fontSize: 16 }}>{showPw?"🙈":"👁️"}</button>
          </div>
        </div>
        {error && <p style={{ color: "#EF4444", fontSize: 12, marginBottom: 12, textAlign: "center" }}>{error}</p>}
        <button onClick={handleLogin} style={{ width: "100%", padding: 13, borderRadius: 10, border: "none", background: "linear-gradient(135deg, #f97316, #ea580c)", color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", marginBottom: 10 }}>Нэвтрэх →</button>
        <button onClick={()=>setShowRegister(true)} style={{ width: "100%", padding: 11, borderRadius: 10, border: `1px solid ${t.border}`, background: "transparent", color: t.sub, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>📝 Шинэ бүртгэл</button>
      </div>
      {showRegister && <RegisterModal onClose={()=>setShowRegister(false)} onRegister={handleRegister} t={t} />}
    </div>
  );
}

// ─── Dashboard ───────────────────────────────────────────────────────────────
function DashboardPage({ t }) {
  const totalKm = PROJECTS.reduce((a,b)=>a+b.km,0);
  const totalWorkers = PROJECTS.reduce((a,b)=>a+b.workers,0);
  const avgProgress = (PROJECTS.reduce((a,b)=>a+b.progress,0)/PROJECTS.length).toFixed(1);
  const stats = [
    { label: "Нийт төсөл", value: PROJECTS.length, icon: "🏗️", color: "#3B82F6", sub: "Идэвхтэй" },
    { label: "Нийт урт", value: `${totalKm} км`, icon: "📏", color: "#F59E0B", sub: "Замын урт" },
    { label: "Ажилчид", value: totalWorkers, icon: "👷", color: "#10B981", sub: "Нийт" },
    { label: "Дундаж авц", value: `${avgProgress}%`, icon: "📈", color: "#8B5CF6", sub: "Бүх төслийн" },
    { label: "IPC батлагдсан", value: "3", icon: "💳", color: "#F97316", sub: "Энэ сар" },
    { label: "АШХ хүсэлт", value: REQUESTS_DB.length, icon: "📋", color: "#EF4444", sub: "Нийт" },
  ];
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 20 }}>
        {stats.map(s => (
          <div key={s.label} style={{ background: t.card, borderRadius: 14, padding: "18px 16px", border: `1px solid ${t.border}`, transition: "box-shadow 0.2s" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <p style={{ margin: 0, color: t.sub, fontSize: 11 }}>{s.label}</p>
                <p style={{ margin: "8px 0 2px", fontWeight: 800, fontSize: 22, color: t.text }}>{s.value}</p>
                <p style={{ margin: 0, fontSize: 10, color: t.muted }}>{s.sub}</p>
              </div>
              <div style={{ width: 40, height: 40, borderRadius: 12, background: s.color + "20", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>{s.icon}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        <div style={{ background: t.card, borderRadius: 14, padding: "20px", border: `1px solid ${t.border}` }}>
          <p style={{ margin: "0 0 14px", color: t.sub, fontSize: 13, fontWeight: 700 }}>Ажлын авцын график (2026)</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke={t.border} />
              <XAxis dataKey="сар" tick={{ fill: t.sub, fontSize: 11 }} />
              <YAxis tick={{ fill: t.sub, fontSize: 11 }} />
              <Tooltip contentStyle={{ background: t.card, border: `1px solid ${t.border}`, borderRadius: 8, color: t.text }} />
              <Bar dataKey="авц" fill="#f97316" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={{ background: t.card, borderRadius: 14, padding: "20px", border: `1px solid ${t.border}` }}>
          <p style={{ margin: "0 0 14px", color: t.sub, fontSize: 13, fontWeight: 700 }}>Төслийн явц</p>
          {PROJECTS.map(p => (
            <div key={p.id} style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                <span style={{ color: t.text, fontSize: 13 }}>{p.name}</span>
                <span style={{ color: p.progress<20?"#EF4444":p.progress===100?"#10B981":"#F59E0B", fontSize: 13, fontWeight: 700 }}>{p.progress}%</span>
              </div>
              <div style={{ background: t.border, borderRadius: 6, height: 8 }}>
                <div style={{ width: `${p.progress}%`, height: "100%", borderRadius: 6, background: p.progress<20?"#EF4444":p.progress===100?"#10B981":"#f97316", transition: "width 0.5s" }} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ background: t.card, borderRadius: 14, padding: "20px", border: `1px solid ${t.border}` }}>
        <p style={{ margin: "0 0 14px", color: t.sub, fontSize: 13, fontWeight: 700 }}>Сүүлийн АШХ хүсэлтүүд</p>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr style={{ borderBottom: `1px solid ${t.border}` }}>
            {["Дугаар","Төсөл","Ажилбар","Огноо","Статус"].map(h=><th key={h} style={{ padding: "8px 12px", textAlign: "left", color: t.sub, fontSize: 11, fontWeight: 600 }}>{h}</th>)}
          </tr></thead>
          <tbody>{REQUESTS_DB.slice(-5).reverse().map(r=>(
            <tr key={r.id} style={{ borderBottom: `1px solid ${t.border}` }}>
              <td style={{ padding: "10px 12px", color: "#f97316", fontSize: 12, fontWeight: 700 }}>{r.id}</td>
              <td style={{ padding: "10px 12px", color: t.text, fontSize: 12 }}>{r.project}</td>
              <td style={{ padding: "10px 12px", color: t.sub, fontSize: 12 }}>{r.job||r.type}</td>
              <td style={{ padding: "10px 12px", color: t.muted, fontSize: 12 }}>{r.date}</td>
              <td style={{ padding: "10px 12px" }}><Badge label={r.status} /></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Projects Page ───────────────────────────────────────────────────────────
function ProjectsPage({ t }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Бүгд");
  const [selected, setSelected] = useState(null);
  const statuses = ["Бүгд","идэвхтэй","хоцорсон","дуусан"];
  const filtered = PROJECTS.filter(p =>
    (filter==="Бүгд"||p.status===filter) &&
    (p.name.toLowerCase().includes(search.toLowerCase())||p.location.toLowerCase().includes(search.toLowerCase()))
  );
  const inp = mkInput(t);
  return (
    <div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Хайх..." style={{ ...inp, flex: 1, minWidth: 180 }} />
        <div style={{ display: "flex", gap: 6 }}>
          {statuses.map(s=>(
            <button key={s} onClick={()=>setFilter(s)} style={{ padding: "8px 14px", borderRadius: 8, border: "none", background: filter===s?"#f97316":t.card, color: filter===s?"#fff":t.sub, fontSize: 12, fontWeight: 600, cursor: "pointer", border: `1px solid ${t.border}` }}>{s}</button>
          ))}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
        {filtered.map(p => (
          <div key={p.id} onClick={()=>setSelected(selected?.id===p.id?null:p)}
            style={{ background: t.card, borderRadius: 14, padding: "18px", border: `1px solid ${selected?.id===p.id?"#f97316":t.border}`, cursor: "pointer", transition: "all 0.2s" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
              <div>
                <p style={{ margin: 0, color: t.text, fontWeight: 700, fontSize: 15 }}>{p.name}</p>
                <p style={{ margin: "4px 0 0", color: t.sub, fontSize: 12 }}>📍 {p.location}</p>
              </div>
              <Badge label={p.status} />
            </div>
            <div style={{ background: t.border, borderRadius: 6, height: 8, marginBottom: 8 }}>
              <div style={{ width: `${p.progress}%`, height: "100%", borderRadius: 6, background: p.progress<20?"#EF4444":"#f97316" }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: t.sub, fontSize: 12 }}>Явц: <strong style={{ color: t.text }}>{p.progress}%</strong></span>
              <span style={{ color: t.sub, fontSize: 12 }}>{p.km} км · {p.start.slice(0,4)}–{p.end.slice(0,4)}</span>
            </div>
            {selected?.id===p.id && (
              <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${t.border}`, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                {[["👷","Ажилчид",p.workers],["🚛","Машин",p.vehicles],["📏","Урт",p.km+" км"]].map(([icon,label,val])=>(
                  <div key={label} style={{ background: t.bg, borderRadius: 8, padding: "10px", textAlign: "center" }}>
                    <p style={{ margin: 0, color: t.sub, fontSize: 10 }}>{icon} {label}</p>
                    <p style={{ margin: "4px 0 0", color: t.text, fontWeight: 700, fontSize: 18 }}>{val}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Requests Page ───────────────────────────────────────────────────────────
function RequestsPage({ user, t }) {
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [requests, setRequests] = useState([...REQUESTS_DB]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Бүгд");
  const inp = mkInput(t);
  const statuses = ["Бүгд","хянагдаж байна","батлагдсан","татгалзсан"];

  const filtered = requests.filter(r =>
    (filter==="Бүгд"||r.status===filter) &&
    (r.id.toLowerCase().includes(search.toLowerCase())||r.project.toLowerCase().includes(search.toLowerCase())||((r.job||r.type||"")).toLowerCase().includes(search.toLowerCase()))
  );

  const handleSubmit = (form) => {
    if (editItem) {
      const idx = REQUESTS_DB.findIndex(r=>r.id===editItem.id);
      REQUESTS_DB[idx] = { ...editItem, ...form, status: user.role==="Админ"?"батлагдсан":"хянагдаж байна" };
    } else {
      REQUESTS_DB.push({ id: `АШХ-${String(nextReqId).padStart(3,"0")}`, ...form, status: user.role==="Админ"?"батлагдсан":"хянагдаж байна", submitter: user.name });
      nextReqId++;
    }
    saveRequests(); setRequests([...REQUESTS_DB]); setShowModal(false); setEditItem(null);
  };
  const handleApprove = (id) => { const idx=REQUESTS_DB.findIndex(r=>r.id===id); REQUESTS_DB[idx].status="батлагдсан"; saveRequests(); setRequests([...REQUESTS_DB]); };
  const handleReject = (id) => { const idx=REQUESTS_DB.findIndex(r=>r.id===id); REQUESTS_DB[idx].status="татгалзсан"; saveRequests(); setRequests([...REQUESTS_DB]); };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", gap: 10, flex: 1, flexWrap: "wrap" }}>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Хайх..." style={{ ...inp, width: 200 }} />
          <div style={{ display: "flex", gap: 6 }}>
            {statuses.map(s=>(
              <button key={s} onClick={()=>setFilter(s)} style={{ padding: "8px 12px", borderRadius: 8, border: `1px solid ${t.border}`, background: filter===s?"#f97316":t.card, color: filter===s?"#fff":t.sub, fontSize: 11, fontWeight: 600, cursor: "pointer" }}>{s}</button>
            ))}
          </div>
        </div>
        <button onClick={()=>{setEditItem(null);setShowModal(true);}} style={{ background: "#f97316", color: "#fff", border: "none", borderRadius: 8, padding: "10px 18px", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>+ Шинэ АШХ</button>
      </div>
      <div style={{ background: t.card, borderRadius: 14, border: `1px solid ${t.border}`, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr style={{ background: t.bg }}>
            {["Дугаар","Төсөл","Ажилбар","Илгээсэн","Огноо","Статус","Үйлдэл"].map(h=>(
              <th key={h} style={{ padding: "12px 14px", textAlign: "left", color: t.sub, fontSize: 11, fontWeight: 700, borderBottom: `1px solid ${t.border}` }}>{h}</th>
            ))}
          </tr></thead>
          <tbody>{filtered.map(r=>(
            <tr key={r.id} style={{ borderBottom: `1px solid ${t.border}`, transition: "background 0.15s" }}>
              <td style={{ padding: "12px 14px", color: "#f97316", fontSize: 13, fontWeight: 700 }}>{r.id}</td>
              <td style={{ padding: "12px 14px", color: t.text, fontSize: 13 }}>{r.project}</td>
              <td style={{ padding: "12px 14px", color: t.sub, fontSize: 13 }}>{r.job||r.type}</td>
              <td style={{ padding: "12px 14px", color: t.muted, fontSize: 12 }}>{r.submitter}</td>
              <td style={{ padding: "12px 14px", color: t.muted, fontSize: 12 }}>{r.date}</td>
              <td style={{ padding: "12px 14px" }}><Badge label={r.status} /></td>
              <td style={{ padding: "12px 14px" }}>
                <div style={{ display: "flex", gap: 6 }}>
                  {user.role==="Админ" && r.status==="хянагдаж байна" && <>
                    <button onClick={()=>handleApprove(r.id)} style={{ padding: "5px 10px", borderRadius: 6, border: "none", background: "#10B98122", color: "#10B981", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>✅</button>
                    <button onClick={()=>handleReject(r.id)} style={{ padding: "5px 10px", borderRadius: 6, border: "none", background: "#EF444422", color: "#EF4444", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>❌</button>
                  </>}
                  {user.role==="Админ" && <button onClick={()=>{setEditItem(r);setShowModal(true);}} style={{ padding: "5px 10px", borderRadius: 6, border: "none", background: t.border, color: t.sub, fontSize: 11, fontWeight: 700, cursor: "pointer" }}>✏️</button>}
                </div>
              </td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      {showModal && <AshModal user={user} onClose={()=>{setShowModal(false);setEditItem(null);}} onSubmit={handleSubmit} editData={editItem} t={t} />}
    </div>
  );
}

// ─── IPC Page ────────────────────────────────────────────────────────────────
function IpcPage({ t }) {
  const IPC = [
    { id: "IPC-2026-001", project: "Говь замын хөсөг", amount: "₮245,000,000", date: "2026-05-15", status: "батлагдсан" },
    { id: "IPC-2026-002", project: "Хишиг басн зам", amount: "₮89,500,000", date: "2026-06-01", status: "хүлээгдэж байна" },
    { id: "IPC-2026-003", project: "Тал нутгийн зам", amount: "₮312,000,000", date: "2026-05-20", status: "төлөгдсөн" },
  ];
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <span style={{ color: t.sub, fontSize: 13 }}>Нийт: <strong style={{ color: t.text }}>3 IPC</strong></span>
        <button style={{ background: "#f97316", color: "#fff", border: "none", borderRadius: 8, padding: "10px 18px", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>+ Шинэ IPC</button>
      </div>
      <div style={{ background: t.card, borderRadius: 14, border: `1px solid ${t.border}`, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr style={{ background: t.bg }}>
            {["Дугаар","Төсөл","Дүн","Огноо","Статус"].map(h=>(
              <th key={h} style={{ padding: "12px 16px", textAlign: "left", color: t.sub, fontSize: 11, fontWeight: 700, borderBottom: `1px solid ${t.border}` }}>{h}</th>
            ))}
          </tr></thead>
          <tbody>{IPC.map(ipc=>(
            <tr key={ipc.id} style={{ borderBottom: `1px solid ${t.border}` }}>
              <td style={{ padding: "14px 16px", color: "#f97316", fontWeight: 700, fontSize: 13 }}>{ipc.id}</td>
              <td style={{ padding: "14px 16px", color: t.text, fontSize: 13 }}>{ipc.project}</td>
              <td style={{ padding: "14px 16px", color: "#10B981", fontWeight: 800, fontSize: 14 }}>{ipc.amount}</td>
              <td style={{ padding: "14px 16px", color: t.muted, fontSize: 12 }}>{ipc.date}</td>
              <td style={{ padding: "14px 16px" }}><Badge label={ipc.status} /></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Engineering Page ────────────────────────────────────────────────────────
function EngineeringPage({ t }) {
  const LAB = [
    { id: 1, project: "Говь замын хөсөг", type: "CBR", result: "8.5%", standard: ">8%", status: "тэнцсэн", date: "2026-05-20" },
    { id: 2, project: "Хишиг басн зам", type: "Проктор", result: "1.92 г/см³", standard: ">1.90", status: "тэнцсэн", date: "2026-06-01" },
    { id: 3, project: "Тал нутгийн зам", type: "Бетоны бат бэх", result: "24 МПа", standard: ">25 МПа", status: "тэнцээгүй", date: "2026-05-28" },
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
      <div style={{ background: t.card, borderRadius: 14, padding: "20px", border: `1px solid ${t.border}` }}>
        <p style={{ margin: "0 0 16px", color: t.sub, fontSize: 13, fontWeight: 700 }}>Лабораторийн шинжилгээ</p>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr style={{ background: t.bg }}>
            {["Төрөл","Үр дүн","Стандарт","Статус"].map(h=>(
              <th key={h} style={{ padding: "8px 10px", textAlign: "left", color: t.sub, fontSize: 11, fontWeight: 700, borderBottom: `1px solid ${t.border}` }}>{h}</th>
            ))}
          </tr></thead>
          <tbody>{LAB.map(l=>(
            <tr key={l.id} style={{ borderBottom: `1px solid ${t.border}` }}>
              <td style={{ padding: "10px", color: t.text, fontSize: 12, fontWeight: 600 }}>{l.type}</td>
              <td style={{ padding: "10px", color: t.text, fontSize: 12 }}>{l.result}</td>
              <td style={{ padding: "10px", color: t.muted, fontSize: 12 }}>{l.standard}</td>
              <td style={{ padding: "10px" }}><Badge label={l.status} /></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div style={{ background: t.card, borderRadius: 14, padding: "20px", border: `1px solid ${t.border}` }}>
        <p style={{ margin: "0 0 12px", color: t.sub, fontSize: 13, fontWeight: 700 }}>Замын хөндлөн огтлол</p>
        <div style={{ background: t.bg, borderRadius: 10, padding: "20px" }}>
          <svg viewBox="0 0 300 120" style={{ width: "100%", maxHeight: 120 }}>
            <rect x="0" y="70" width="300" height="50" fill="#374151" />
            <rect x="50" y="55" width="200" height="20" fill="#6b7280" />
            <rect x="80" y="45" width="140" height="15" fill="#9ca3af" />
            <rect x="100" y="38" width="100" height="10" fill="#f97316" opacity="0.8" />
            <line x1="50" y1="55" x2="0" y2="70" stroke="#6b7280" strokeWidth="2" />
            <line x1="250" y1="55" x2="300" y2="70" stroke="#6b7280" strokeWidth="2" />
            <text x="150" y="22" textAnchor="middle" fill="#94a3b8" fontSize="10">Замын давхарга</text>
            <line x1="150" y1="26" x2="150" y2="38" stroke="#64748b" strokeWidth="1" strokeDasharray="3" />
          </svg>
        </div>
      </div>
    </div>
  );
}

// ─── Documents Page ──────────────────────────────────────────────────────────
function DocumentsPage({ t }) {
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("Бүгд");
  const DOCS = [
    { id: 1, name: "Гэрээ_Хишиг_басн.pdf", category: "Гэрээ", size: "2.4 MB", date: "2026-01-10", uploader: "Админ" },
    { id: 2, name: "Тайлан_2026_Q1.pdf", category: "Тайлан", size: "1.8 MB", date: "2026-04-01", uploader: "Инженер" },
    { id: 3, name: "Зураг_төсөл_01.dwg", category: "Зураг", size: "5.1 MB", date: "2026-03-15", uploader: "Инженер" },
    { id: 4, name: "Гэрээ_Говь_зам.pdf", category: "Гэрээ", size: "3.2 MB", date: "2026-02-20", uploader: "Админ" },
    { id: 5, name: "Лаб_шинжилгээ_CBR.xlsx", category: "Тайлан", size: "0.8 MB", date: "2026-05-10", uploader: "Инженер" },
  ];
  const cats = ["Бүгд","Гэрээ","Тайлан","Зураг"];
  const icons = { "Гэрээ": "📄", "Тайлан": "📊", "Зураг": "🗺️" };
  const filtered = DOCS.filter(d => (cat==="Бүгд"||d.category===cat) && d.name.toLowerCase().includes(search.toLowerCase()));
  const inp = mkInput(t);
  return (
    <div>
      <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Хайх..." style={{ ...inp, flex: 1 }} />
        {cats.map(c=>(
          <button key={c} onClick={()=>setCat(c)} style={{ padding: "8px 14px", borderRadius: 8, border: `1px solid ${t.border}`, background: cat===c?"#f97316":t.card, color: cat===c?"#fff":t.sub, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>{c}</button>
        ))}
      </div>
      <div style={{ background: t.card, borderRadius: 14, border: `1px solid ${t.border}`, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr style={{ background: t.bg }}>
            {["Файл","Ангилал","Хэмжээ","Огноо","Оруулсан",""].map(h=>(
              <th key={h} style={{ padding: "12px 14px", textAlign: "left", color: t.sub, fontSize: 11, fontWeight: 700, borderBottom: `1px solid ${t.border}` }}>{h}</th>
            ))}
          </tr></thead>
          <tbody>{filtered.map(d=>(
            <tr key={d.id} style={{ borderBottom: `1px solid ${t.border}` }}>
              <td style={{ padding: "12px 14px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 20 }}>{icons[d.category]}</span>
                  <span style={{ color: t.text, fontSize: 13, fontWeight: 500 }}>{d.name}</span>
                </div>
              </td>
              <td style={{ padding: "12px 14px", color: t.sub, fontSize: 12 }}>{d.category}</td>
              <td style={{ padding: "12px 14px", color: t.muted, fontSize: 12 }}>{d.size}</td>
              <td style={{ padding: "12px 14px", color: t.muted, fontSize: 12 }}>{d.date}</td>
              <td style={{ padding: "12px 14px", color: t.muted, fontSize: 12 }}>{d.uploader}</td>
              <td style={{ padding: "12px 14px" }}>
                <button style={{ background: t.border, border: "none", color: t.sub, borderRadius: 6, padding: "5px 10px", fontSize: 11, cursor: "pointer" }}>⬇️ Татах</button>
              </td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Notifications Page ──────────────────────────────────────────────────────
function NotificationsPage({ t }) {
  const NOTIFS = [
    { id: 1, type: "warning", msg: "АШХ-001 хяналт 3 хоног хоцорчээ", time: "10 мин өмнө", read: false },
    { id: 2, type: "success", msg: "IPC-2026-002 батлагдлаа", time: "1 цаг өмнө", read: false },
    { id: 3, type: "error", msg: "Хишиг басн зам авц доогуур байна", time: "3 цаг өмнө", read: true },
    { id: 4, type: "info", msg: "Шинэ баримт бичиг нэмэгдлээ", time: "Өчигдөр", read: true },
  ];
  const [notifs, setNotifs] = useState(NOTIFS);
  const icons = { warning: "⚠️", success: "✅", error: "🚨", info: "ℹ️" };
  const colors = { warning: "#F59E0B", success: "#10B981", error: "#EF4444", info: "#3B82F6" };
  return (
    <div style={{ maxWidth: 640 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <span style={{ color: t.sub, fontSize: 13 }}>Нийт <strong style={{ color: "#EF4444" }}>{notifs.filter(n=>!n.read).length}</strong> уншаагүй</span>
        <button onClick={()=>setNotifs(n=>n.map(x=>({...x,read:true})))} style={{ background: t.card, border: `1px solid ${t.border}`, color: t.sub, borderRadius: 8, padding: "6px 12px", fontSize: 12, cursor: "pointer" }}>Бүгдийг уншсан</button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {notifs.map(n=>(
          <div key={n.id} onClick={()=>setNotifs(ns=>ns.map(x=>x.id===n.id?{...x,read:true}:x))}
            style={{ background: t.card, borderRadius: 12, padding: "16px 18px", border: `1px solid ${n.read?t.border:colors[n.type]+"44"}`, borderLeft: `4px solid ${n.read?t.border:colors[n.type]}`, cursor: "pointer", opacity: n.read?0.7:1 }}>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <span style={{ fontSize: 20 }}>{icons[n.type]}</span>
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, color: t.text, fontSize: 13, fontWeight: n.read?400:600 }}>{n.msg}</p>
                <p style={{ margin: "4px 0 0", color: t.muted, fontSize: 11 }}>{n.time}</p>
              </div>
              {!n.read && <div style={{ width: 8, height: 8, borderRadius: "50%", background: colors[n.type] }} />}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Users Page ──────────────────────────────────────────────────────────────
function UsersPage({ user, t }) {
  const [refresh, setRefresh] = useState(0);
  const roleColor = { "Админ":"#f97316","Инженер":"#3B82F6","Гүйцэтгэгч":"#10B981","Үзэгч":"#64748b" };
  const approvePending = (idx) => { const u=PENDING_USERS[idx]; USERS_DB.push({...u,approved:true}); PENDING_USERS.splice(idx,1); saveUsers(); setRefresh(r=>r+1); };
  const rejectPending = (idx) => { PENDING_USERS.splice(idx,1); saveUsers(); setRefresh(r=>r+1); };
  const deleteUser = (u) => { if(window.confirm(u.name+" бүртгэлийг устгах уу?")) { USERS_DB.splice(USERS_DB.indexOf(u),1); saveUsers(); setRefresh(r=>r+1); } };

  return (
    <div>
      {PENDING_USERS.length>0 && (
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <span style={{ color: "#F59E0B", fontSize: 14, fontWeight: 700 }}>⏳ Хүлээгдэж буй бүртгэлүүд</span>
            <span style={{ background: "#F59E0B22", color: "#F59E0B", borderRadius: 20, padding: "2px 10px", fontSize: 12, fontWeight: 700 }}>{PENDING_USERS.length}</span>
          </div>
          <div style={{ background: t.card, borderRadius: 14, border: `1px solid #F59E0B44`, overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr style={{ background: t.bg }}>
                {["Нэр","Нэвтрэх нэр","Эрх","Үйлдэл"].map(h=>(
                  <th key={h} style={{ padding: "12px 16px", textAlign: "left", color: t.sub, fontSize: 11, fontWeight: 700, borderBottom: `1px solid ${t.border}` }}>{h}</th>
                ))}
              </tr></thead>
              <tbody>{PENDING_USERS.map((u,i)=>(
                <tr key={u.id} style={{ borderBottom: `1px solid ${t.border}` }}>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 34, height: 34, borderRadius: "50%", background: "#F59E0B22", display: "flex", alignItems: "center", justifyContent: "center", color: "#F59E0B", fontWeight: 800 }}>{u.avatar}</div>
                      <span style={{ color: t.text, fontSize: 13, fontWeight: 600 }}>{u.name}</span>
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px", color: t.sub, fontSize: 12 }}>@{u.username}</td>
                  <td style={{ padding: "12px 16px" }}><span style={{ background: (roleColor[u.role]||"#64748b")+"22", color: roleColor[u.role]||"#64748b", padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600 }}>{u.role}</span></td>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={()=>approvePending(i)} style={{ padding: "6px 14px", borderRadius: 7, border: "none", background: "#10B98122", color: "#10B981", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>✅ Зөвшөөрөх</button>
                      <button onClick={()=>rejectPending(i)} style={{ padding: "6px 14px", borderRadius: 7, border: "none", background: "#EF444422", color: "#EF4444", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>❌ Татгалзах</button>
                    </div>
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}
      <p style={{ color: t.sub, fontSize: 12, fontWeight: 700, marginBottom: 12 }}>ИДЭВХТЭЙ ХЭРЭГЛЭГЧИД</p>
      <div style={{ background: t.card, borderRadius: 14, border: `1px solid ${t.border}`, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr style={{ background: t.bg }}>
            {["Хэрэглэгч","Нэвтрэх нэр","Эрх","Статус","Үйлдэл"].map(h=>(
              <th key={h} style={{ padding: "12px 16px", textAlign: "left", color: t.sub, fontSize: 11, fontWeight: 700, borderBottom: `1px solid ${t.border}` }}>{h}</th>
            ))}
          </tr></thead>
          <tbody>{USERS_DB.filter(u=>u.approved).map(u=>(
            <tr key={u.id} style={{ borderBottom: `1px solid ${t.border}` }}>
              <td style={{ padding: "12px 16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: "50%", background: (roleColor[u.role]||"#64748b")+"33", display: "flex", alignItems: "center", justifyContent: "center", color: roleColor[u.role]||"#64748b", fontWeight: 800 }}>{u.avatar}</div>
                  <span style={{ color: t.text, fontSize: 13, fontWeight: 600 }}>{u.name}</span>
                </div>
              </td>
              <td style={{ padding: "12px 16px", color: t.sub, fontSize: 12 }}>@{u.username}</td>
              <td style={{ padding: "12px 16px" }}><span style={{ background: (roleColor[u.role]||"#64748b")+"22", color: roleColor[u.role]||"#64748b", padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600 }}>{u.role}</span></td>
              <td style={{ padding: "12px 16px" }}><Badge label="идэвхтэй" /></td>
              <td style={{ padding: "12px 16px" }}>
                {u.role!=="Админ" && <button onClick={()=>deleteUser(u)} style={{ padding: "5px 12px", borderRadius: 7, border: "none", background: "#EF444422", color: "#EF4444", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>🗑️ Устгах</button>}
              </td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Settings Page ───────────────────────────────────────────────────────────
function SettingsPage({ user, t, darkMode, toggleDark, onLogout }) {
  const [pwForm, setPwForm] = useState({ old: "", new: "", new2: "" });
  const [pwMsg, setPwMsg] = useState("");
  const set = (k,v) => setPwForm(f=>({...f,[k]:v}));
  const inp = mkInput(t); const lbl = mkLabel(t);

  const changePw = () => {
    const u = USERS_DB.find(x=>x.id===user.id);
    if (!u||u.password!==pwForm.old) { setPwMsg("Хуучин нууц үг буруу!"); return; }
    if (pwForm.new!==pwForm.new2) { setPwMsg("Шинэ нууц үг таарахгүй!"); return; }
    if (pwForm.new.length<6) { setPwMsg("Нууц үг хамгийн багадаа 6 тэмдэгт байна!"); return; }
    u.password = pwForm.new; saveUsers(); setPwMsg("✅ Нууц үг амжилттай өөрчлөгдлөө!"); setPwForm({old:"",new:"",new2:""});
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, maxWidth: 900 }}>
      <div style={{ background: t.card, borderRadius: 14, padding: "24px", border: `1px solid ${t.border}` }}>
        <p style={{ margin: "0 0 20px", color: t.text, fontSize: 15, fontWeight: 700 }}>👤 Профайл</p>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
          <div style={{ width: 56, height: 56, borderRadius: "50%", background: "linear-gradient(135deg, #f97316, #ea580c)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 800, fontSize: 22 }}>{user.avatar}</div>
          <div>
            <p style={{ margin: 0, color: t.text, fontWeight: 700, fontSize: 16 }}>{user.name}</p>
            <p style={{ margin: "4px 0 0", color: t.sub, fontSize: 13 }}>{user.role} · @{user.username}</p>
          </div>
        </div>
        <div style={{ borderTop: `1px solid ${t.border}`, paddingTop: 16 }}>
          <p style={{ margin: "0 0 14px", color: t.text, fontSize: 14, fontWeight: 600 }}>🔐 Нууц үг солих</p>
          <div style={{ marginBottom: 12 }}><label style={lbl}>Хуучин нууц үг</label><input type="password" style={inp} value={pwForm.old} onChange={e=>set("old",e.target.value)} /></div>
          <div style={{ marginBottom: 12 }}><label style={lbl}>Шинэ нууц үг</label><input type="password" style={inp} value={pwForm.new} onChange={e=>set("new",e.target.value)} /></div>
          <div style={{ marginBottom: 16 }}><label style={lbl}>Шинэ нууц үг давтах</label><input type="password" style={inp} value={pwForm.new2} onChange={e=>set("new2",e.target.value)} /></div>
          {pwMsg && <p style={{ color: pwMsg.startsWith("✅")?"#10B981":"#EF4444", fontSize: 12, marginBottom: 12 }}>{pwMsg}</p>}
          <button onClick={changePw} style={{ width: "100%", padding: 11, borderRadius: 8, border: "none", background: "#f97316", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>Нууц үг солих</button>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ background: t.card, borderRadius: 14, padding: "24px", border: `1px solid ${t.border}` }}>
          <p style={{ margin: "0 0 16px", color: t.text, fontSize: 15, fontWeight: 700 }}>🎨 Харагдалт</p>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", background: t.bg, borderRadius: 10 }}>
            <div>
              <p style={{ margin: 0, color: t.text, fontSize: 13, fontWeight: 600 }}>{darkMode?"🌙 Dark Mode":"☀️ Light Mode"}</p>
              <p style={{ margin: "3px 0 0", color: t.sub, fontSize: 11 }}>Өнгөний горим</p>
            </div>
            <button onClick={toggleDark} style={{ width: 48, height: 26, borderRadius: 13, border: "none", background: darkMode?"#f97316":t.border, cursor: "pointer", position: "relative", transition: "background 0.3s" }}>
              <div style={{ width: 20, height: 20, borderRadius: "50%", background: "#fff", position: "absolute", top: 3, left: darkMode?24:3, transition: "left 0.3s" }} />
            </button>
          </div>
        </div>
        <div style={{ background: t.card, borderRadius: 14, padding: "24px", border: `1px solid ${t.border}` }}>
          <p style={{ margin: "0 0 16px", color: t.text, fontSize: 15, fontWeight: 700 }}>ℹ️ Системийн мэдээлэл</p>
          {[["Хувилбар","v2.1.0"],["Платформ","Zam Zone ERP"],["Серверийн цаг","2026-06-04"]].map(([k,v])=>(
            <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: `1px solid ${t.border}` }}>
              <span style={{ color: t.sub, fontSize: 13 }}>{k}</span>
              <span style={{ color: t.text, fontSize: 13, fontWeight: 600 }}>{v}</span>
            </div>
          ))}
        </div>
        <button onClick={onLogout} style={{ padding: 14, borderRadius: 12, border: "none", background: "#EF444422", color: "#EF4444", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>⏻ Системээс гарах</button>
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [darkMode, setDarkMode] = useState(() => LS.get("zz_dark", true));
  const [user, setUser] = useState(() => {
    const id = LS.get("zz_session", null);
    return id ? USERS_DB.find(u => u.id === id) || null : null;
  });
  const [page, setPage] = useState(() => LS.get("zz_page", "dashboard"));
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const t = darkMode ? darkTheme : lightTheme;
  const toggleDark = () => { setDarkMode(d => { LS.set("zz_dark", !d); return !d; }); };
  const handleSetPage = (p) => { setPage(p); LS.set("zz_page", p); setSidebarOpen(false); };

  const logout = () => { LS.del("zz_session"); LS.del("zz_page"); setUser(null); setPage("dashboard"); };

  const MENU = ALL_MENU.filter(m => m.roles.includes(user?.role));
  const pendingCount = PENDING_USERS.length;
  const unreadNotif = 2;

  if (!user) return <LoginPage onLogin={setUser} darkMode={darkMode} toggleDark={toggleDark} />;

  const pages = {
    dashboard: <DashboardPage t={t} />,
    projects: <ProjectsPage t={t} />,
    requests: <RequestsPage user={user} t={t} />,
    ipc: <IpcPage t={t} />,
    engineering: <EngineeringPage t={t} />,
    documents: <DocumentsPage t={t} />,
    notifications: <NotificationsPage t={t} />,
    users: <UsersPage user={user} t={t} />,
    settings: <SettingsPage user={user} t={t} darkMode={darkMode} toggleDark={toggleDark} onLogout={logout} />,
  };

  const curPage = MENU.find(m => m.id === page) ? page : MENU[0]?.id || "dashboard";

  return (
    <div style={{ fontFamily: "'Segoe UI', sans-serif", background: t.bg, minHeight: "100vh", display: "flex" }}>
      {/* Sidebar */}
      <div style={{ width: 240, background: t.sidebar, borderRight: `1px solid ${t.border}`, display: "flex", flexDirection: "column", position: "fixed", top: 0, left: sidebarOpen || window.innerWidth > 768 ? 0 : -240, height: "100vh", zIndex: 20, transition: "left 0.3s ease" }}>
        <div style={{ padding: "20px 16px", borderBottom: `1px solid ${t.border}`, display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: "linear-gradient(135deg, #f97316, #ea580c)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>🛣️</div>
          <div>
            <p style={{ margin: 0, color: "#f1f5f9", fontWeight: 800, fontSize: 16 }}>Zam Zone</p>
            <p style={{ margin: 0, color: "#64748b", fontSize: 10 }}>v2.1 · {user.role}</p>
          </div>
        </div>
        <nav style={{ flex: 1, padding: "10px 8px", overflowY: "auto" }}>
          {MENU.map(m => (
            <button key={m.id} onClick={() => handleSetPage(m.id)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", border: "none", cursor: "pointer", background: curPage===m.id?"#f9731618":"transparent", color: curPage===m.id?"#f97316":"#94a3b8", fontSize: 13, fontWeight: curPage===m.id?700:400, textAlign: "left", borderRadius: 8, marginBottom: 2, borderLeft: `3px solid ${curPage===m.id?"#f97316":"transparent"}`, transition: "all 0.15s", position: "relative" }}>
              <span style={{ fontSize: 16 }}>{m.icon}</span>
              <span style={{ flex: 1 }}>{m.label}</span>
              {m.id==="users" && pendingCount>0 && <span style={{ background: "#EF4444", color: "#fff", borderRadius: "50%", width: 18, height: 18, fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{pendingCount}</span>}
              {m.id==="notifications" && unreadNotif>0 && <span style={{ background: "#3B82F6", color: "#fff", borderRadius: "50%", width: 18, height: 18, fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{unreadNotif}</span>}
            </button>
          ))}
        </nav>
        <div style={{ padding: "14px 16px", borderTop: `1px solid ${t.border}`, display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: "50%", background: "linear-gradient(135deg, #f97316, #ea580c)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 14, flexShrink: 0 }}>{user.avatar}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ margin: 0, color: "#f1f5f9", fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.name}</p>
            <p style={{ margin: 0, color: "#64748b", fontSize: 11 }}>{user.role}</p>
          </div>
          <button onClick={() => handleSetPage("settings")} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 16 }} title="Тохиргоо">⚙️</button>
        </div>
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && <div onClick={() => setSidebarOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 15 }} />}

      {/* Main content */}
      <div style={{ flex: 1, marginLeft: 240, display: "flex", flexDirection: "column", minHeight: "100vh" }}>
        {/* Header */}
        <div style={{ background: t.card, padding: "0 24px", height: 56, display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: `1px solid ${t.border}`, position: "sticky", top: 0, zIndex: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button onClick={() => setSidebarOpen(s => !s)} style={{ display: "none", background: "none", border: "none", color: t.sub, fontSize: 20, cursor: "pointer" }} className="mobile-menu">☰</button>
            <h2 style={{ margin: 0, color: t.text, fontWeight: 700, fontSize: 16 }}>{MENU.find(m=>m.id===curPage)?.label}</h2>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button onClick={toggleDark} style={{ background: t.bg, border: `1px solid ${t.border}`, color: t.text, borderRadius: 8, padding: "6px 10px", cursor: "pointer", fontSize: 14 }}>{darkMode?"☀️":"🌙"}</button>
            <div style={{ position: "relative" }}>
              <button onClick={() => setNotifOpen(o => !o)} style={{ background: t.bg, border: `1px solid ${t.border}`, color: t.text, borderRadius: 8, padding: "6px 10px", cursor: "pointer", fontSize: 14, position: "relative" }}>
                🔔
                {unreadNotif>0 && <span style={{ position: "absolute", top: -4, right: -4, background: "#EF4444", color: "#fff", borderRadius: "50%", width: 16, height: 16, fontSize: 9, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{unreadNotif}</span>}
              </button>
              {notifOpen && (
                <div style={{ position: "absolute", top: 40, right: 0, width: 300, background: t.card, borderRadius: 12, border: `1px solid ${t.border}`, zIndex: 50, boxShadow: "0 12px 40px rgba(0,0,0,0.3)", overflow: "hidden" }}>
                  <div style={{ padding: "12px 16px", borderBottom: `1px solid ${t.border}`, display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: t.text, fontWeight: 700, fontSize: 13 }}>Мэдэгдэл</span>
                    <button onClick={() => { setNotifOpen(false); handleSetPage("notifications"); }} style={{ background: "none", border: "none", color: t.accent, fontSize: 11, cursor: "pointer" }}>Бүгдийг харах</button>
                  </div>
                  {[{msg:"АШХ-001 хянагдаж байна",time:"10 мин өмнө",type:"warning"},{msg:"IPC-2026-002 батлагдлаа",time:"1 цаг өмнө",type:"success"},{msg:"Шинэ бүртгэл хүлээгдэж байна",time:"2 цаг өмнө",type:"info"}].map((n,i)=>(
                    <div key={i} style={{ padding: "12px 16px", borderBottom: `1px solid ${t.border}`, cursor: "pointer" }}>
                      <p style={{ margin: 0, color: t.text, fontSize: 12, fontWeight: 500 }}>{n.msg}</p>
                      <p style={{ margin: "3px 0 0", color: t.muted, fontSize: 10 }}>{n.time}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button onClick={() => handleSetPage("settings")} style={{ display: "flex", alignItems: "center", gap: 8, background: t.bg, border: `1px solid ${t.border}`, borderRadius: 8, padding: "5px 10px", cursor: "pointer" }}>
              <div style={{ width: 26, height: 26, borderRadius: "50%", background: "linear-gradient(135deg, #f97316, #ea580c)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 12 }}>{user.avatar}</div>
              <span style={{ color: t.text, fontSize: 13, fontWeight: 600 }}>{user.name}</span>
            </button>
          </div>
        </div>

        {/* Page content */}
        <div style={{ flex: 1, padding: 24, overflowY: "auto" }} onClick={() => notifOpen && setNotifOpen(false)}>
          {pages[curPage] || pages["dashboard"]}
        </div>
      </div>
    </div>
  );
}
