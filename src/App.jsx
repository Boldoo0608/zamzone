import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

// ─── Storage (in-memory) ───────────────────────────────────────────────────
let USERS_DB = [
  { id: 1, username: "Boldbayar", password: "88060594", role: "Админ", name: "Boldbayar", avatar: "Б", approved: true },
];
let PENDING_USERS = [];
let nextUserId = 3;

const PROJECTS = [
  { id: 1, name: "Хишиг басн зам", location: "Баянхонгор аймаг", start: "2024-03-01", end: "2025-12-31", progress: 5.5, status: "хоцорсон", km: 10, workers: 27, vehicles: 23, bills: ["Билл-01","Билл-02"], jobs: { "Билл-01": ["Хөрс зүсэх","Хайрга тавих"], "Билл-02": ["Асфальт"] } },
  { id: 2, name: "Говь замын хөсөг", location: "Өмнөговь аймаг", start: "2024-01-15", end: "2025-06-30", progress: 34.2, status: "идэвхтэй", km: 8, workers: 42, vehicles: 31, bills: ["Билл-03","Билл-04"], jobs: { "Билл-03": ["Суурь бэлтгэл"], "Билл-04": ["Гүүр","Ус зайлуулах"] } },
  { id: 3, name: "Тал нутгийн зам", location: "Дорноговь аймаг", start: "2023-05-01", end: "2024-11-30", progress: 72.1, status: "идэвхтэй", km: 7, workers: 35, vehicles: 28, bills: ["Билл-05"], jobs: { "Билл-05": ["Тэгшлэх","Бэхлэх"] } },
];

let REQUESTS_DB = [
  { id: "АШХ-001", project: "Хишиг басн зам", type: "Ажлын шалгалт", date: "2026-06-01", status: "хянагдаж байна", submitter: "Б. Болд", bill: "Билл-01", job: "Хөрс зүсэх", location: "167+000", location2: "170+000", qty: "1200 м²", note: "", engineers: { material: "", road: "", quality: "", measurement: "" } },
];
let nextReqId = 2;

const chartData = [
  { сар: "1-р", авц: 2 }, { сар: "2-р", авц: 5 }, { сар: "3-р", авц: 8 },
  { сар: "4-р", авц: 12 }, { сар: "5-р", авц: 18 }, { сар: "6-р", авц: 22 },
];

const MENU = [
  { id: "dashboard", icon: "⊞", label: "Хяналт самбар" },
  { id: "projects", icon: "🏗️", label: "Төслүүд" },
  { id: "requests", icon: "📋", label: "Хүсэлтүүд (АШХ)" },
  { id: "ipc", icon: "💳", label: "IPC Төлбөр" },
  { id: "engineering", icon: "🔬", label: "Инженерчлэл" },
  { id: "documents", icon: "📁", label: "Баримт бичиг" },
  { id: "notifications", icon: "🔔", label: "Мэдэгдэл" },
  { id: "users", icon: "👥", label: "Хэрэглэгчид" },
];

const statusColor = (s) => ({
  "батлагдсан": "#10B981", "идэвхтэй": "#3B82F6", "дуусан": "#10B981",
  "хоцорсон": "#EF4444", "хүлээгдэж байна": "#F59E0B", "хянагдаж байна": "#F59E0B",
  "татгалзсан": "#EF4444", "илгээсэн": "#94A3B8", "төлөгдсөн": "#10B981",
  "тэнцсэн": "#10B981", "тэнцээгүй": "#EF4444",
}[s] || "#94A3B8");

const Badge = ({ label }) => (
  <span style={{ background: statusColor(label) + "22", color: statusColor(label), padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600 }}>{label}</span>
);

// ─── Modal wrapper ─────────────────────────────────────────────────────────
function Modal({ title, onClose, children, wide }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 100, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div style={{ background: "#1e293b", borderRadius: "20px 20px 0 0", width: "100%", maxWidth: 480, maxHeight: "92vh", overflowY: "auto", border: "1px solid #334155", paddingBottom: 24 }}>
        <div style={{ position: "sticky", top: 0, background: "#1e293b", padding: "16px 16px 12px", borderBottom: "1px solid #334155", display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 1 }}>
          <span style={{ color: "#f1f5f9", fontWeight: 800, fontSize: 16 }}>{title}</span>
          <button onClick={onClose} style={{ background: "#334155", border: "none", color: "#94a3b8", width: 28, height: 28, borderRadius: "50%", cursor: "pointer", fontSize: 14 }}>✕</button>
        </div>
        <div style={{ padding: "16px 16px 0" }}>{children}</div>
      </div>
    </div>
  );
}

// ─── Input helpers ─────────────────────────────────────────────────────────
const inputStyle = { width: "100%", padding: "10px 12px", borderRadius: 8, background: "#0f172a", border: "1px solid #334155", color: "#f1f5f9", fontSize: 13, outline: "none", boxSizing: "border-box" };
const labelStyle = { color: "#94a3b8", fontSize: 12, fontWeight: 600, display: "block", marginBottom: 5 };
const selectStyle = { ...inputStyle, cursor: "pointer" };

// ─── ASH Request Modal ─────────────────────────────────────────────────────
function AshModal({ user, onClose, onSubmit, editData }) {
  const isAdmin = user.role === "Админ";
  const [form, setForm] = useState(editData || {
    project: "", bill: "", job: "", date: new Date().toISOString().slice(0, 10),
    time: "09:00", location: "", location2: "", locationNote: "", qty: "",
    note: "", engineers: { material: "", road: "", quality: "", measurement: "" },
    engineerTypes: { road: false, material: false, quality: false, measurement: false },
    workType: "Зам",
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

  return (
    <Modal title={editData ? "АШХ Засварлах" : "Шинэ АШХ Хүсэлт"} onClose={onClose}>
      {/* Header info */}
      <div style={{ background: "#0f172a", borderRadius: 10, padding: "10px 14px", marginBottom: 16, textAlign: "center", border: "1px solid #334155" }}>
        <p style={{ margin: 0, color: "#94a3b8", fontSize: 12, fontWeight: 700 }}>(Ажил үүрэг-1, Гүйцэтгэгчийн тал)</p>
      </div>

      {/* Work type + number */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
        <div>
          <label style={labelStyle}>Ажлын төрөл</label>
          <select style={selectStyle} value={form.workType} onChange={e => set("workType", e.target.value)}>
            <option>Зам</option><option>Гүүр</option><option>Ус зайлуулах</option>
          </select>
        </div>
        <div>
          <label style={labelStyle}>АШХ Дугаар</label>
          <input style={{ ...inputStyle, background: "#1e3a5f", color: "#94a3b8" }} value={`Z-${String(nextReqId).padStart(3,"0")}`} readOnly />
        </div>
      </div>

      {/* Engineer checkboxes */}
      <div style={{ marginBottom: 14 }}>
        <label style={labelStyle}>Юуны инженерт</label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {[["road", "Замын инженер"], ["material", "Материалын инженер"], ["quality", "Хийцийн инженер"], ["measurement", "Хэмжилтийн инженер"]].map(([k, label]) => (
            <label key={k} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", color: form.engineerTypes[k] ? "#f97316" : "#64748b", fontSize: 13 }}>
              <input type="checkbox" checked={!!form.engineerTypes[k]} onChange={() => setEngType(k)}
                style={{ accentColor: "#f97316" }} />
              {label}
            </label>
          ))}
        </div>
      </div>

      {/* Date & time */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
        <div>
          <label style={labelStyle}>Огноо</label>
          <input type="date" style={inputStyle} value={form.date} onChange={e => set("date", e.target.value)} />
        </div>
        <div>
          <label style={labelStyle}>Цаг</label>
          <select style={selectStyle} value={form.time} onChange={e => set("time", e.target.value)}>
            {Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2,"0")}:00`).map(t => <option key={t}>{t}</option>)}
          </select>
        </div>
      </div>

      {/* Warning */}
      <div style={{ background: "#EF444411", border: "1px solid #EF444433", borderRadius: 8, padding: "10px 12px", marginBottom: 14 }}>
        <p style={{ margin: 0, color: "#EF4444", fontSize: 11, lineHeight: 1.6 }}>
          Өнгөрсөн шалгалтын хүсэлт хугацааны хязгаарт орсон! Өнөөдрийн 09:00 цагийн шалгалтын хүсэлт үүсгэх боломжгүй. Зөвхөн 2026-06-01-ны 08:00 цагаас өмнөх шалгалтын хүсэлт үүсгэх боломжтой. (Өнөөдрийн төслийн эхлэх цаг: 08:00, өнгөрсөн шалгалтын хугацааны хязгаар: 72 цаг)
        </p>
      </div>

      {/* Project */}
      <div style={{ marginBottom: 14 }}>
        <label style={labelStyle}>Төсөл</label>
        <select style={selectStyle} value={form.project} onChange={e => { set("project", e.target.value); set("bill", ""); set("job", ""); }}>
          <option value="">-- Төсөл сонгох --</option>
          {PROJECTS.map(p => <option key={p.id}>{p.name}</option>)}
        </select>
      </div>

      {/* Bill */}
      <div style={{ marginBottom: 14 }}>
        <label style={labelStyle}>Билл</label>
        <select style={selectStyle} value={form.bill} onChange={e => { set("bill", e.target.value); set("job", ""); }} disabled={!bills.length}>
          <option value="">--</option>
          {bills.map(b => <option key={b}>{b}</option>)}
        </select>
      </div>

      {/* Job */}
      <div style={{ marginBottom: 14 }}>
        <label style={labelStyle}>Ажилбар</label>
        <select style={selectStyle} value={form.job} onChange={e => set("job", e.target.value)} disabled={!jobs.length}>
          <option value="">--</option>
          {jobs.map(j => <option key={j}>{j}</option>)}
        </select>
      </div>

      {/* Work description */}
      <div style={{ marginBottom: 14 }}>
        <label style={labelStyle}>Ажлын товч тайлбар</label>
        <input style={inputStyle} placeholder="Ажлын нэр" value={form.note} onChange={e => set("note", e.target.value)} />
      </div>

      {/* Location */}
      <div style={{ marginBottom: 6 }}>
        <label style={labelStyle}>Ажлын байршил</label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.5fr", gap: 8 }}>
          <input style={inputStyle} placeholder="0+000" value={form.location} onChange={e => set("location", e.target.value)} />
          <input style={inputStyle} placeholder="0+000" value={form.location2} onChange={e => set("location2", e.target.value)} />
          <input style={inputStyle} placeholder="Байршил тайлбар" value={form.locationNote} onChange={e => set("locationNote", e.target.value)} />
        </div>
      </div>
      <p style={{ margin: "0 0 14px", color: "#475569", fontSize: 11 }}>167+000 - 170+000</p>

      {/* Qty */}
      <div style={{ marginBottom: 14 }}>
        <label style={labelStyle}>Тоо хэмжээ</label>
        <input style={{ ...inputStyle, width: "50%" }} placeholder="--" value={form.qty} onChange={e => set("qty", e.target.value)} />
      </div>

      {/* Note */}
      <div style={{ marginBottom: 20 }}>
        <label style={labelStyle}>Тайлбар</label>
        <textarea style={{ ...inputStyle, minHeight: 72, resize: "vertical" }} placeholder="Нэмэлт тайлбар..." value={form.extraNote || ""} onChange={e => set("extraNote", e.target.value)} />
      </div>

      {/* Admin section */}
      {isAdmin && (
        <>
          <div style={{ background: "#0f172a", borderRadius: 10, padding: "10px 14px", marginBottom: 14, textAlign: "center", border: "1px solid #334155" }}>
            <p style={{ margin: 0, color: "#94a3b8", fontSize: 12, fontWeight: 700 }}>(Ажил үүрэг-2, Зөвлөхийн тал)</p>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 11 }}>Хамаарах инженер гарын үсэг (тайлбар) оруулна.</p>
          </div>
          {[["material","Материалын инженер"], ["quality","Хийцийн инженер"], ["measurement","Хэмжилтийн инженер"], ["road","Замын инженер"]].map(([k, label]) => (
            <div key={k} style={{ marginBottom: 14 }}>
              <label style={{ ...labelStyle, color: "#f97316" }}>{label}</label>
              <input style={inputStyle} placeholder="Гарын үсэг / тайлбар" value={form.engineers[k]} onChange={e => setEng(k, e.target.value)} />
            </div>
          ))}
          <div style={{ marginBottom: 20 }}>
            <label style={labelStyle}>Хяналтыг төлөөлж</label>
            <input style={inputStyle} placeholder="Хяналтын инженер" value={form.supervisorNote || ""} onChange={e => set("supervisorNote", e.target.value)} />
          </div>
        </>
      )}

      <button onClick={handleSubmit} style={{ width: "100%", padding: 13, borderRadius: 10, border: "none", background: "linear-gradient(135deg, #f97316, #ea580c)", color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 16px #f9731633" }}>
        {isAdmin ? "💾 Хадгалах & Батлах" : "📤 Илгээх"}
      </button>
    </Modal>
  );
}

// ─── Register Modal ────────────────────────────────────────────────────────
function RegisterModal({ onClose, onRegister }) {
  const [form, setForm] = useState({ name: "", username: "", password: "", password2: "", role: "Инженер" });
  const [err, setErr] = useState("");
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handle = () => {
    if (!form.name || !form.username || !form.password) { setErr("Бүх талбарыг бөглөнө үү."); return; }
    if (form.password !== form.password2) { setErr("Нууц үг таарахгүй байна."); return; }
    if (USERS_DB.find(u => u.username === form.username) || PENDING_USERS.find(u => u.username === form.username)) {
      setErr("Энэ нэр бүртгэлтэй байна."); return;
    }
    onRegister(form);
  };

  return (
    <Modal title="Бүртгүүлэх" onClose={onClose}>
      <div style={{ marginBottom: 14 }}>
        <label style={labelStyle}>Бүтэн нэр</label>
        <input style={inputStyle} placeholder="Овог. Нэр" value={form.name} onChange={e => set("name", e.target.value)} />
      </div>
      <div style={{ marginBottom: 14 }}>
        <label style={labelStyle}>Нэвтрэх нэр</label>
        <input style={inputStyle} placeholder="username" value={form.username} onChange={e => set("username", e.target.value)} />
      </div>
      <div style={{ marginBottom: 14 }}>
        <label style={labelStyle}>Эрх</label>
        <select style={selectStyle} value={form.role} onChange={e => set("role", e.target.value)}>
          <option>Инженер</option><option>Гүйцэтгэгч</option><option>Үзэгч</option>
        </select>
      </div>
      <div style={{ marginBottom: 14 }}>
        <label style={labelStyle}>Нууц үг</label>
        <input type="password" style={inputStyle} placeholder="••••••••" value={form.password} onChange={e => set("password", e.target.value)} />
      </div>
      <div style={{ marginBottom: 20 }}>
        <label style={labelStyle}>Нууц үг давтах</label>
        <input type="password" style={inputStyle} placeholder="••••••••" value={form.password2} onChange={e => set("password2", e.target.value)} />
      </div>
      {err && <p style={{ color: "#EF4444", fontSize: 12, marginBottom: 12 }}>{err}</p>}
      <div style={{ background: "#F59E0B11", border: "1px solid #F59E0B33", borderRadius: 8, padding: "10px 12px", marginBottom: 16 }}>
        <p style={{ margin: 0, color: "#F59E0B", fontSize: 11 }}>⚠️ Бүртгэл амжилттай илгээгдэх боловч Админ зөвшөөрсний дараа идэвхжинэ.</p>
      </div>
      <button onClick={handle} style={{ width: "100%", padding: 13, borderRadius: 10, border: "none", background: "linear-gradient(135deg, #3B82F6, #1d4ed8)", color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer" }}>
        📝 Хүсэлт илгээх
      </button>
    </Modal>
  );
}

// ─── Login Page ────────────────────────────────────────────────────────────
function LoginPage({ onLogin }) {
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
      onLogin(user);
    } else {
      const pending = PENDING_USERS.find(u => u.username === username && u.password === password);
      if (pending) setError("Таны бүртгэл Админ зөвшөөрлийг хүлээж байна.");
      else setError("Нэвтрэх нэр эсвэл нууц үг буруу байна.");
    }
  };

  const handleRegister = (form) => {
    PENDING_USERS.push({ id: nextUserId++, ...form, avatar: form.name[0], approved: false, pending: true });
    setShowRegister(false);
    setRegSuccess(true);
  };

  return (
    <div style={{ minHeight: "100vh", background: "#0f172a", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Segoe UI', sans-serif", backgroundImage: "radial-gradient(ellipse at 20% 50%, #1e3a5f33 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, #f9731622 0%, transparent 40%)" }}>
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 6, background: "#f97316" }} />
      <div style={{ background: "#1e293b", borderRadius: 20, padding: "40px 36px", width: "100%", maxWidth: 380, boxShadow: "0 25px 60px rgba(0,0,0,0.5)", border: "1px solid #334155" }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, margin: "0 auto 12px", background: "linear-gradient(135deg, #f97316, #ea580c)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, boxShadow: "0 8px 24px #f9731644" }}>🛣️</div>
          <h1 style={{ margin: 0, color: "#fff", fontSize: 24, fontWeight: 800 }}>Zam Zone</h1>
          <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>Замын барилгын удирдлагын систем</p>
        </div>

        {regSuccess && (
          <div style={{ background: "#10B98111", border: "1px solid #10B98133", borderRadius: 10, padding: "10px 14px", marginBottom: 16 }}>
            <p style={{ margin: 0, color: "#10B981", fontSize: 12 }}>✅ Хүсэлт амжилттай илгээгдлээ! Админ зөвшөөрнө үү.</p>
          </div>
        )}



        <div style={{ marginBottom: 14 }}>
          <label style={labelStyle}>НЭВТРЭХ НЭР</label>
          <input value={username} onChange={e => setUsername(e.target.value)} placeholder="admin" style={{ ...inputStyle, background: "#0f172a" }} />
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={labelStyle}>НУУЦ ҮГ</label>
          <div style={{ position: "relative" }}>
            <input type={showPw ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && handleLogin()} placeholder="••••••••" style={{ ...inputStyle, background: "#0f172a", paddingRight: 40 }} />
            <button onClick={() => setShowPw(!showPw)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 16 }}>{showPw ? "🙈" : "👁️"}</button>
          </div>
        </div>
        {error && <p style={{ color: "#EF4444", fontSize: 12, marginBottom: 12, textAlign: "center" }}>{error}</p>}
        <button onClick={handleLogin} style={{ width: "100%", padding: 13, borderRadius: 10, border: "none", background: "linear-gradient(135deg, #f97316, #ea580c)", color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 16px #f9731633", marginBottom: 12 }}>
          Нэвтрэх →
        </button>
        <button onClick={() => setShowRegister(true)} style={{ width: "100%", padding: 11, borderRadius: 10, border: "1px solid #334155", background: "transparent", color: "#94a3b8", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
          📝 Шинэ бүртгэл
        </button>
      </div>
      {showRegister && <RegisterModal onClose={() => setShowRegister(false)} onRegister={handleRegister} />}
    </div>
  );
}

// ─── Dashboard ─────────────────────────────────────────────────────────────
function DashboardPage() {
  const totalKm = PROJECTS.reduce((a, b) => a + b.km, 0);
  const totalWorkers = PROJECTS.reduce((a, b) => a + b.workers, 0);
  const avgProgress = (PROJECTS.reduce((a, b) => a + b.progress, 0) / PROJECTS.length).toFixed(1);
  const stats = [
    { label: "Нийт төсөл", value: PROJECTS.length, icon: "🏗️", color: "#3B82F6", sub: "4 идэвхтэй" },
    { label: "Нийт урт", value: `${totalKm} км`, icon: "📏", color: "#F59E0B", sub: "Замын урт" },
    { label: "Ажилчид", value: totalWorkers, icon: "👷", color: "#10B981", sub: "Нийт ажилтан" },
    { label: "Дундаж авц", value: `${avgProgress}%`, icon: "📈", color: "#8B5CF6", sub: "Бүх төслийн" },
    { label: "IPC батлагдсан", value: "3", icon: "💳", color: "#F97316", sub: "Энэ сар" },
    { label: "АШХ хүсэлт", value: REQUESTS_DB.length, icon: "📋", color: "#EF4444", sub: "Нийт" },
  ];
  return (
    <div>
      <h2 style={{ color: "#f1f5f9", fontWeight: 800, marginBottom: 20, fontSize: 20 }}>Хяналт самбар</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 16 }}>
        {stats.map(s => (
          <div key={s.label} style={{ background: "#1e293b", borderRadius: 12, padding: "14px 12px", border: "1px solid #334155" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <p style={{ margin: 0, color: "#64748b", fontSize: 10 }}>{s.label}</p>
                <p style={{ margin: "6px 0 2px", fontWeight: 800, fontSize: 18, color: "#f1f5f9" }}>{s.value}</p>
                <p style={{ margin: 0, fontSize: 9, color: "#475569" }}>{s.sub}</p>
              </div>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: s.color + "20", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>{s.icon}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ background: "#1e293b", borderRadius: 14, padding: "16px", border: "1px solid #334155", marginBottom: 14 }}>
        <p style={{ margin: "0 0 12px", color: "#94a3b8", fontSize: 13, fontWeight: 600 }}>Ажлын авцын график (2026)</p>
        <ResponsiveContainer width="100%" height={140}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="сар" tick={{ fill: "#64748b", fontSize: 11 }} />
            <YAxis tick={{ fill: "#64748b", fontSize: 11 }} />
            <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 8, color: "#f1f5f9" }} />
            <Bar dataKey="авц" fill="#f97316" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div style={{ background: "#1e293b", borderRadius: 14, padding: "16px", border: "1px solid #334155" }}>
        <p style={{ margin: "0 0 12px", color: "#94a3b8", fontSize: 13, fontWeight: 600 }}>Төслийн явц</p>
        {PROJECTS.map(p => (
          <div key={p.id} style={{ marginBottom: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span style={{ color: "#e2e8f0", fontSize: 13 }}>{p.name}</span>
              <span style={{ color: p.progress < 20 ? "#EF4444" : p.progress === 100 ? "#10B981" : "#F59E0B", fontSize: 13, fontWeight: 700 }}>{p.progress}%</span>
            </div>
            <div style={{ background: "#334155", borderRadius: 4, height: 6 }}>
              <div style={{ width: `${p.progress}%`, height: "100%", borderRadius: 4, background: p.progress < 20 ? "#EF4444" : p.progress === 100 ? "#10B981" : "#f97316" }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Requests Page ─────────────────────────────────────────────────────────
function RequestsPage({ user }) {
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [requests, setRequests] = useState([...REQUESTS_DB]);

  const handleSubmit = (form) => {
    if (editItem) {
      const idx = REQUESTS_DB.findIndex(r => r.id === editItem.id);
      REQUESTS_DB[idx] = { ...editItem, ...form, status: user.role === "Админ" ? "батлагдсан" : "хянагдаж байна" };
    } else {
      const newReq = {
        id: `АШХ-${String(nextReqId).padStart(3,"0")}`, ...form,
        status: user.role === "Админ" ? "батлагдсан" : "хянагдаж байна",
        submitter: user.name,
      };
      nextReqId++;
      REQUESTS_DB.push(newReq);
    }
    setRequests([...REQUESTS_DB]);
    setShowModal(false);
    setEditItem(null);
  };

  const handleApprove = (id) => {
    const idx = REQUESTS_DB.findIndex(r => r.id === id);
    REQUESTS_DB[idx].status = "батлагдсан";
    setRequests([...REQUESTS_DB]);
  };

  const handleReject = (id) => {
    const idx = REQUESTS_DB.findIndex(r => r.id === id);
    REQUESTS_DB[idx].status = "татгалзсан";
    setRequests([...REQUESTS_DB]);
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ color: "#f1f5f9", fontWeight: 800, margin: 0, fontSize: 20 }}>Хүсэлтүүд (АШХ)</h2>
        <button onClick={() => { setEditItem(null); setShowModal(true); }} style={{ background: "#f97316", color: "#fff", border: "none", borderRadius: 8, padding: "8px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>+ Шинэ</button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {requests.map(r => (
          <div key={r.id} style={{ background: "#1e293b", borderRadius: 14, padding: "14px 16px", border: "1px solid #334155" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ color: "#f97316", fontWeight: 700, fontSize: 13 }}>{r.id}</span>
              <Badge label={r.status} />
            </div>
            <p style={{ margin: "0 0 4px", color: "#f1f5f9", fontSize: 14, fontWeight: 600 }}>{r.job || r.type}</p>
            <p style={{ margin: "0 0 4px", color: "#64748b", fontSize: 12 }}>🏗️ {r.project} · {r.bill}</p>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: user.role === "Админ" && r.status === "хянагдаж байна" ? 10 : 0 }}>
              <span style={{ color: "#475569", fontSize: 11 }}>👤 {r.submitter}</span>
              <span style={{ color: "#475569", fontSize: 11 }}>📅 {r.date}</span>
            </div>
            {user.role === "Админ" && (
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                {r.status === "хянагдаж байна" && (
                  <>
                    <button onClick={() => handleApprove(r.id)} style={{ flex: 1, padding: "7px", borderRadius: 8, border: "none", background: "#10B98122", color: "#10B981", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>✅ Батлах</button>
                    <button onClick={() => handleReject(r.id)} style={{ flex: 1, padding: "7px", borderRadius: 8, border: "none", background: "#EF444422", color: "#EF4444", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>❌ Татгалзах</button>
                  </>
                )}
                <button onClick={() => { setEditItem(r); setShowModal(true); }} style={{ flex: 1, padding: "7px", borderRadius: 8, border: "none", background: "#334155", color: "#94a3b8", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>✏️ Засах</button>
              </div>
            )}
          </div>
        ))}
      </div>
      {showModal && <AshModal user={user} onClose={() => { setShowModal(false); setEditItem(null); }} onSubmit={handleSubmit} editData={editItem} />}
    </div>
  );
}

// ─── Users Page (Admin only) ───────────────────────────────────────────────
function UsersPage({ user }) {
  const [refresh, setRefresh] = useState(0);

  const approvePending = (idx) => {
    const u = PENDING_USERS[idx];
    USERS_DB.push({ ...u, approved: true });
    PENDING_USERS.splice(idx, 1);
    setRefresh(r => r + 1);
  };

  const rejectPending = (idx) => {
    PENDING_USERS.splice(idx, 1);
    setRefresh(r => r + 1);
  };

  const roleColor = { "Админ": "#f97316", "Инженер": "#3B82F6", "Гүйцэтгэгч": "#10B981", "Үзэгч": "#64748b" };

  return (
    <div>
      <h2 style={{ color: "#f1f5f9", fontWeight: 800, marginBottom: 20, fontSize: 20 }}>Хэрэглэгчид & Эрх</h2>

      {PENDING_USERS.length > 0 && (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <span style={{ color: "#F59E0B", fontSize: 13, fontWeight: 700 }}>⏳ Хүлээгдэж буй бүртгэлүүд</span>
            <span style={{ background: "#F59E0B22", color: "#F59E0B", borderRadius: 20, padding: "2px 8px", fontSize: 11, fontWeight: 700 }}>{PENDING_USERS.length}</span>
          </div>
          {PENDING_USERS.map((u, i) => (
            <div key={u.id} style={{ background: "#1e293b", borderRadius: 12, padding: "14px 16px", border: "1px solid #F59E0B44", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                <div style={{ width: 38, height: 38, borderRadius: "50%", background: "#F59E0B22", display: "flex", alignItems: "center", justifyContent: "center", color: "#F59E0B", fontWeight: 800, fontSize: 15 }}>{u.avatar}</div>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, color: "#f1f5f9", fontSize: 14, fontWeight: 600 }}>{u.name}</p>
                  <p style={{ margin: "3px 0 0", color: "#64748b", fontSize: 11 }}>@{u.username} · {u.role}</p>
                </div>
                <Badge label="хүлээгдэж байна" />
              </div>
              {user.role === "Админ" && (
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => approvePending(i)} style={{ flex: 1, padding: "8px", borderRadius: 8, border: "none", background: "#10B98122", color: "#10B981", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>✅ Зөвшөөрөх</button>
                  <button onClick={() => rejectPending(i)} style={{ flex: 1, padding: "8px", borderRadius: 8, border: "none", background: "#EF444422", color: "#EF4444", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>❌ Татгалзах</button>
                </div>
              )}
            </div>
          ))}
          <div style={{ borderTop: "1px solid #334155", marginBottom: 16 }} />
        </>
      )}

      <p style={{ color: "#94a3b8", fontSize: 12, fontWeight: 700, marginBottom: 10 }}>ИДЭВХТЭЙ ХЭРЭГЛЭГЧИД</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {USERS_DB.filter(u => u.approved).map(u => (
          <div key={u.id} style={{ background: "#1e293b", borderRadius: 12, padding: "14px 16px", border: "1px solid #334155", display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 38, height: 38, borderRadius: "50%", background: (roleColor[u.role] || "#64748b") + "33", display: "flex", alignItems: "center", justifyContent: "center", color: roleColor[u.role] || "#64748b", fontWeight: 800, fontSize: 15 }}>{u.avatar}</div>
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, color: "#f1f5f9", fontSize: 14, fontWeight: 600 }}>{u.name}</p>
              <p style={{ margin: "3px 0 0", color: "#64748b", fontSize: 11 }}>@{u.username}</p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
              <span style={{ background: (roleColor[u.role] || "#64748b") + "22", color: roleColor[u.role] || "#64748b", padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600 }}>{u.role}</span>
              {user.role === "Админ" && u.role !== "Админ" && (
                <button onClick={() => { if(window.confirm(u.name + " бүртгэлийг устгах уу?")) { USERS_DB.splice(USERS_DB.indexOf(u), 1); setRefresh(r => r + 1); } }} style={{ background: "#EF444422", color: "#EF4444", border: "none", borderRadius: 6, padding: "3px 8px", fontSize: 10, fontWeight: 700, cursor: "pointer" }}>🗑️ Устгах</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Projects Page ─────────────────────────────────────────────────────────
function ProjectsPage() {
  const [selected, setSelected] = useState(null);
  return (
    <div>
      <h2 style={{ color: "#f1f5f9", fontWeight: 800, marginBottom: 16, fontSize: 20 }}>Төслүүд</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {PROJECTS.map(p => (
          <div key={p.id} onClick={() => setSelected(selected?.id === p.id ? null : p)} style={{ background: "#1e293b", borderRadius: 14, padding: "16px", border: `1px solid ${selected?.id === p.id ? "#f97316" : "#334155"}`, cursor: "pointer" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
              <div>
                <p style={{ margin: 0, color: "#f1f5f9", fontWeight: 700, fontSize: 14 }}>{p.name}</p>
                <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 12 }}>📍 {p.location}</p>
              </div>
              <Badge label={p.status} />
            </div>
            <div style={{ background: "#334155", borderRadius: 4, height: 6, marginBottom: 6 }}>
              <div style={{ width: `${p.progress}%`, height: "100%", borderRadius: 4, background: p.progress < 20 ? "#EF4444" : "#f97316" }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#64748b", fontSize: 11 }}>Явц: <strong style={{ color: "#f1f5f9" }}>{p.progress}%</strong></span>
              <span style={{ color: "#64748b", fontSize: 11 }}>{p.km} км</span>
            </div>
            {selected?.id === p.id && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid #334155", display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                {[["👷 Ажилчид", p.workers], ["🚛 Машин", p.vehicles], ["📏 Урт", p.km + " км"]].map(([l, v]) => (
                  <div key={l} style={{ background: "#0f172a", borderRadius: 8, padding: "8px", textAlign: "center" }}>
                    <p style={{ margin: 0, color: "#64748b", fontSize: 10 }}>{l}</p>
                    <p style={{ margin: "4px 0 0", color: "#f1f5f9", fontWeight: 700, fontSize: 16 }}>{v}</p>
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

// ─── Simple pages ──────────────────────────────────────────────────────────
function IpcPage() {
  const IPC = [
    { id: "IPC-2026-001", project: "Говь замын хөсөг", amount: "₮245,000,000", date: "2026-05-15", status: "батлагдсан" },
    { id: "IPC-2026-002", project: "Хишиг басн зам", amount: "₮89,500,000", date: "2026-06-01", status: "хүлээгдэж байна" },
    { id: "IPC-2026-003", project: "Тал нутгийн зам", amount: "₮312,000,000", date: "2026-05-20", status: "төлөгдсөн" },
  ];
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ color: "#f1f5f9", fontWeight: 800, margin: 0, fontSize: 20 }}>IPC Төлбөр</h2>
        <button style={{ background: "#f97316", color: "#fff", border: "none", borderRadius: 8, padding: "8px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>+ Шинэ</button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {IPC.map(ipc => (
          <div key={ipc.id} style={{ background: "#1e293b", borderRadius: 14, padding: "14px 16px", border: "1px solid #334155" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ color: "#f97316", fontWeight: 700, fontSize: 13 }}>{ipc.id}</span>
              <Badge label={ipc.status} />
            </div>
            <p style={{ margin: "0 0 8px", color: "#f1f5f9", fontSize: 14, fontWeight: 600 }}>{ipc.project}</p>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "#10B981", fontWeight: 800, fontSize: 16 }}>{ipc.amount}</span>
              <span style={{ color: "#475569", fontSize: 11 }}>📅 {ipc.date}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function EngineeringPage() {
  const LAB = [
    { id: 1, project: "Говь замын хөсөг", type: "CBR", result: "8.5%", standard: ">8%", status: "тэнцсэн", date: "2026-05-20" },
    { id: 2, project: "Хишиг басн зам", type: "Проктор", result: "1.92 г/см³", standard: ">1.90", status: "тэнцсэн", date: "2026-06-01" },
    { id: 3, project: "Тал нутгийн зам", type: "Бетоны бат бэх", result: "24 МПа", standard: ">25 МПа", status: "тэнцээгүй", date: "2026-05-28" },
  ];
  return (
    <div>
      <h2 style={{ color: "#f1f5f9", fontWeight: 800, marginBottom: 16, fontSize: 20 }}>Инженерчлэл</h2>
      <div style={{ background: "#1e293b", borderRadius: 14, padding: "16px", border: "1px solid #334155" }}>
        <p style={{ margin: "0 0 12px", color: "#94a3b8", fontSize: 13, fontWeight: 600 }}>Лабораторийн шинжилгээ</p>
        {LAB.map(t => (
          <div key={t.id} style={{ padding: "10px 0", borderBottom: "1px solid #334155" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span style={{ color: "#f1f5f9", fontSize: 13, fontWeight: 600 }}>{t.type}</span>
              <Badge label={t.status} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#64748b", fontSize: 11 }}>{t.project}</span>
              <span style={{ color: "#94a3b8", fontSize: 11 }}>Үр дүн: <strong style={{ color: "#f1f5f9" }}>{t.result}</strong></span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DocumentsPage() {
  const DOCS = [
    { id: 1, name: "Гэрээ_Хишиг_басн.pdf", category: "Гэрээ", size: "2.4 MB", date: "2026-01-10" },
    { id: 2, name: "Тайлан_2026_Q1.pdf", category: "Тайлан", size: "1.8 MB", date: "2026-04-01" },
    { id: 3, name: "Зураг_төсөл_01.dwg", category: "Зураг", size: "5.1 MB", date: "2026-03-15" },
  ];
  const icons = { "Гэрээ": "📄", "Тайлан": "📊", "Зураг": "🗺️" };
  return (
    <div>
      <h2 style={{ color: "#f1f5f9", fontWeight: 800, marginBottom: 16, fontSize: 20 }}>Баримт бичиг</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {DOCS.map(d => (
          <div key={d.id} style={{ background: "#1e293b", borderRadius: 12, padding: "12px 16px", border: "1px solid #334155", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 22 }}>{icons[d.category]}</span>
              <div>
                <p style={{ margin: 0, color: "#f1f5f9", fontSize: 13, fontWeight: 600 }}>{d.name}</p>
                <p style={{ margin: "3px 0 0", color: "#64748b", fontSize: 11 }}>{d.size} · {d.date}</p>
              </div>
            </div>
            <button style={{ background: "#334155", border: "none", color: "#94a3b8", borderRadius: 6, padding: "5px 10px", fontSize: 11, cursor: "pointer" }}>⬇️</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function NotificationsPage() {
  const NOTIFS = [
    { id: 1, type: "warning", msg: "АШХ-001 хяналт 3 хоног хоцорчээ", time: "10 мин өмнө" },
    { id: 2, type: "success", msg: "IPC-2026-002 батлагдлаа", time: "1 цаг өмнө" },
    { id: 3, type: "error", msg: "Хишиг басн зам авц доогуур байна", time: "3 цаг өмнө" },
    { id: 4, type: "info", msg: "Шинэ баримт бичиг нэмэгдлээ", time: "Өчигдөр" },
  ];
  const icons = { warning: "⚠️", success: "✅", error: "🚨", info: "ℹ️" };
  const colors = { warning: "#F59E0B", success: "#10B981", error: "#EF4444", info: "#3B82F6" };
  return (
    <div>
      <h2 style={{ color: "#f1f5f9", fontWeight: 800, marginBottom: 16, fontSize: 20 }}>Мэдэгдэл</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {NOTIFS.map(n => (
          <div key={n.id} style={{ background: "#1e293b", borderRadius: 12, padding: "14px 16px", border: `1px solid ${colors[n.type]}33`, borderLeft: `4px solid ${colors[n.type]}` }}>
            <div style={{ display: "flex", gap: 10 }}>
              <span style={{ fontSize: 18 }}>{icons[n.type]}</span>
              <div>
                <p style={{ margin: 0, color: "#f1f5f9", fontSize: 13 }}>{n.msg}</p>
                <p style={{ margin: "4px 0 0", color: "#475569", fontSize: 11 }}>{n.time}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main App ──────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  if (!user) return <LoginPage onLogin={setUser} />;

  const pages = {
    dashboard: <DashboardPage />,
    projects: <ProjectsPage />,
    requests: <RequestsPage user={user} />,
    ipc: <IpcPage />,
    engineering: <EngineeringPage />,
    documents: <DocumentsPage />,
    notifications: <NotificationsPage />,
    users: <UsersPage user={user} />,
  };

  const pendingCount = PENDING_USERS.length;

  return (
    <div style={{ fontFamily: "'Segoe UI', sans-serif", background: "#0f172a", minHeight: "100vh", maxWidth: 480, margin: "0 auto", position: "relative" }}>
      {sidebarOpen && <div onClick={() => setSidebarOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 10, maxWidth: 480, margin: "0 auto" }} />}

      {/* Sidebar */}
      <div style={{ position: "fixed", top: 0, left: sidebarOpen ? 0 : -290, width: 270, height: "100%", background: "#1e293b", zIndex: 20, transition: "left 0.3s ease", display: "flex", flexDirection: "column", borderRight: "1px solid #334155" }}>
        <div style={{ padding: "20px 16px 14px", borderBottom: "1px solid #334155", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg, #f97316, #ea580c)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🛣️</div>
            <div>
              <p style={{ margin: 0, color: "#f1f5f9", fontWeight: 800, fontSize: 16 }}>Zam Zone</p>
              <p style={{ margin: 0, color: "#64748b", fontSize: 10 }}>v2.0 · {user.role}</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} style={{ background: "none", border: "none", color: "#64748b", fontSize: 18, cursor: "pointer" }}>✕</button>
        </div>
        <nav style={{ flex: 1, padding: "8px 0", overflowY: "auto" }}>
          {MENU.map(m => (
            <button key={m.id} onClick={() => { setPage(m.id); setSidebarOpen(false); }} style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", border: "none", cursor: "pointer", background: page === m.id ? "#f9731622" : "transparent", color: page === m.id ? "#f97316" : "#94a3b8", fontSize: 13, fontWeight: page === m.id ? 700 : 400, textAlign: "left", borderLeft: `3px solid ${page === m.id ? "#f97316" : "transparent"}`, transition: "all 0.15s", position: "relative" }}>
              <span>{m.icon}</span>
              <span style={{ flex: 1 }}>{m.label}</span>
              {m.id === "users" && pendingCount > 0 && (
                <span style={{ background: "#EF4444", color: "#fff", borderRadius: "50%", width: 18, height: 18, fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{pendingCount}</span>
              )}
            </button>
          ))}
        </nav>
        <div style={{ padding: "14px 16px", borderTop: "1px solid #334155", display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: "50%", background: "linear-gradient(135deg, #f97316, #ea580c)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 14 }}>{user.avatar}</div>
          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, color: "#f1f5f9", fontSize: 13, fontWeight: 600 }}>{user.name}</p>
            <p style={{ margin: 0, color: "#64748b", fontSize: 11 }}>{user.role}</p>
          </div>
          <button onClick={() => setUser(null)} style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: 18 }} title="Гарах">⏻</button>
        </div>
      </div>

      {/* Header */}
      <div style={{ background: "#1e293b", padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid #334155", position: "sticky", top: 0, zIndex: 5 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button onClick={() => setSidebarOpen(true)} style={{ background: "none", border: "none", color: "#94a3b8", fontSize: 20, cursor: "pointer" }}>☰</button>
          <span style={{ color: "#f1f5f9", fontWeight: 700, fontSize: 15 }}>{MENU.find(m => m.id === page)?.label}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={() => setNotifOpen(!notifOpen)} style={{ background: "none", border: "none", fontSize: 18, cursor: "pointer", position: "relative" }}>
            🔔
            <span style={{ position: "absolute", top: -4, right: -4, background: "#ef4444", color: "#fff", borderRadius: "50%", width: 16, height: 16, fontSize: 9, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>4</span>
          </button>
          <div style={{ width: 30, height: 30, borderRadius: "50%", background: "linear-gradient(135deg, #f97316, #ea580c)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 13 }}>{user.avatar}</div>
        </div>
      </div>

      {notifOpen && (
        <div style={{ position: "fixed", top: 56, right: 8, width: 280, background: "#1e293b", borderRadius: 12, border: "1px solid #334155", zIndex: 15, boxShadow: "0 12px 40px rgba(0,0,0,0.4)", padding: "8px 0" }}>
          <p style={{ margin: "0 0 4px", padding: "8px 14px", color: "#64748b", fontSize: 11, fontWeight: 700 }}>МЭДЭГДЭЛ</p>
          {[{ msg: "АШХ-001 хянагдаж байна", time: "10 мин өмнө" }, { msg: "IPC-2026-002 батлагдлаа", time: "1 цаг өмнө" }, { msg: "Шинэ бүртгэл хүлээгдэж байна", time: "2 цаг өмнө" }].map((n, i) => (
            <div key={i} style={{ padding: "10px 14px", borderBottom: "1px solid #334155" }}>
              <p style={{ margin: 0, color: "#f1f5f9", fontSize: 12 }}>{n.msg}</p>
              <p style={{ margin: "3px 0 0", color: "#475569", fontSize: 10 }}>{n.time}</p>
            </div>
          ))}
        </div>
      )}

      <div style={{ padding: 16, paddingBottom: 80 }} onClick={() => notifOpen && setNotifOpen(false)}>
        {pages[page]}
      </div>

      {/* Bottom nav */}
      <div style={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 480, background: "#1e293b", borderTop: "1px solid #334155", display: "flex", justifyContent: "space-around", padding: "8px 0", zIndex: 5 }}>
        {[
          { id: "dashboard", icon: "⊞", label: "Самбар" },
          { id: "projects", icon: "🏗️", label: "Төсөл" },
          { id: "requests", icon: "📋", label: "АШХ" },
          { id: "ipc", icon: "💳", label: "IPC" },
          { id: "users", icon: "👥", label: "Хэрэглэгч" },
        ].map(m => (
          <button key={m.id} onClick={() => setPage(m.id)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, background: "none", border: "none", cursor: "pointer", color: page === m.id ? "#f97316" : "#475569", padding: "4px 8px", position: "relative" }}>
            <span style={{ fontSize: 18 }}>{m.icon}</span>
            <span style={{ fontSize: 9, fontWeight: 600 }}>{m.label}</span>
            {m.id === "users" && pendingCount > 0 && (
              <span style={{ position: "absolute", top: 0, right: 4, background: "#EF4444", color: "#fff", borderRadius: "50%", width: 14, height: 14, fontSize: 8, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{pendingCount}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
