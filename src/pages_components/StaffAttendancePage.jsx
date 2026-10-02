"use client";

import React, { useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { StaffContext } from "../components/StaffShell.jsx";
import { normCls } from "../utils/scope.js";
import { logAction } from "../api/auditLog.js";
import { toast } from "react-toastify";
import { RiTimeLine, RiSearchLine, RiRefreshLine, RiSaveLine } from "react-icons/ri";
import "../styles/AdminPages.css";

// Class attendance register. A staff member may VIEW the register of any class
// in their assignment (class-teacher or subject-teacher classes) — req 9 wants
// teachers to see all attendance of their students — but may only TAKE/SAVE it
// for the class(es) they are the class teacher of (enforced here and in
// guardWrite). Gate sign-in/out (QR) stays with the admin dashboard & mobile
// app — this is the classroom register. Needs the status/recorded_by columns
// from platform_attendance_status.sql.
export default function StaffAttendancePage() {
  const scope = useContext(StaffContext);
  const myClasses = scope?.allClasses || [];           // readable classes (view)
  const saveClasses = scope?.classTeacherClasses || []; // classes the staff may save for
  const [cls, setCls] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState({}); // name -> 'present' | 'absent' | 'late'
  const [history, setHistory] = useState({}); // name -> { present, absent, late } totals
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  const canSave = saveClasses.some((c) => normCls(c) === normCls(cls));

  useEffect(() => {
    if (!cls && myClasses.length) setCls(myClasses[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  const load = () => {
    if (!cls) { setStudents([]); setMarks({}); setHistory({}); return; }
    setLoading(true);
    Promise.all([
      supabase.from("jmis_student").select("id, name, class"),
      supabase.from("jmis_attendance").select("student_name, status").eq("class", cls).eq("date", date),
      supabase.from("jmis_attendance").select("student_name, status").eq("class", cls),
    ])
      .then(([all, day, term]) => {
        if (all.error) throw all.error;
        setStudents((all.data || []).filter((s) => normCls(s.class) === normCls(cls)));
        const map = {};
        for (const r of day.data || []) map[r.student_name] = r.status || "present";
        setMarks(map);
        // term totals per student (present/absent/late across every recorded day)
        const hist = {};
        for (const r of term.data || []) {
          const h = (hist[r.student_name] ||= { present: 0, absent: 0, late: 0 });
          if (h[r.status] !== undefined) h[r.status] += 1;
        }
        setHistory(hist);
      })
      .catch((e) => toast.error("Load failed: " + e.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [cls, date]);

  const setMark = (name, v) => setMarks((m) => ({ ...m, [name]: v }));

  const save = async () => {
    const entries = Object.entries(marks);
    if (!entries.length) { toast.warn("Nothing to save — load the roster first."); return; }
    if (!saveClasses.some((c) => normCls(c) === normCls(cls))) {
      toast.error("You may only take attendance for a class you are the class teacher of.");
      return;
    }
    setSaving(true);
    const idMap = Object.fromEntries(students.map((s) => [s.name, s.id]));
    const payload = entries.map(([name, status]) => ({
      student_id: idMap[name] ?? null,
      student_name: name,
      class: cls,
      date,
      status,
      recorded_by: scope?.staff?.email,
      method: "class",
    }));
    const { error } = await supabase
      .from("jmis_attendance")
      .upsert(payload, { onConflict: "student_name,class,date" });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    logAction(supabase, { email: scope?.staff?.email, role: "staff", action: "class_attendance_save", targetTable: "jmis_attendance", details: { class: cls, date, pupils: payload.length } });
    toast.success(`Attendance saved for ${cls} — ${date}.`);
  };

  const stats = useMemo(() => {
    const counts = { present: 0, absent: 0, late: 0 };
    for (const v of Object.values(marks)) if (counts[v] !== undefined) counts[v] += 1;
    return counts;
  }, [marks]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? students.filter((s) => s.name?.toLowerCase().includes(q)) : students;
  }, [students, search]);

  if (!scope) return null;

  if (myClasses.length === 0) {
    return (
      <div className="ap-card">
        <div className="ap-card-head"><RiTimeLine /> Attendance</div>
        <div className="ap-empty pad">
          No classes are assigned to you yet. Once the administrator assigns you a class,
          the register will appear here. Your own gate sign-in/out history is on the dashboard.
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="ap-head">
        <div>
          <h1 className="ap-title"><span className="ap-title-ic"><RiTimeLine /></span>Class Attendance</h1>
          <p className="ap-sub">View the register for any class you teach; mark &amp; save it for the class(es) you are class teacher of. Re-saving the same day updates the records.</p>
        </div>
        <div className="ap-actions">
          <span className="ap-pill blue">{stats.present} present · {stats.absent} absent · {stats.late} late</span>
          <button className="ap-btn primary" onClick={save} disabled={saving || !students.length || !canSave} title={canSave ? "" : "Only the class teacher may save this register"}>
            <RiSaveLine /> {saving ? "Saving…" : "Save register"}
          </button>
        </div>
      </div>

      {!canSave && (
        <div className="ap-empty" style={{ padding: "8px 12px", marginBottom: 8, borderRadius: 8 }}>
          Read-only: you teach this class but are not its class teacher, so you can view the register but not change it.
        </div>
      )}

      <div className="ap-toolbar">
        <select className="ap-input" value={cls} onChange={(e) => setCls(e.target.value)}>
          {myClasses.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input className="ap-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ maxWidth: 180 }} />
        <div className="ap-search">
          <RiSearchLine />
          <input className="ap-input" placeholder="Search student…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <button className="ap-btn" onClick={load}><RiRefreshLine /> Refresh</button>
      </div>

      <div className="ap-card">
        <div className="ap-card-head"><span className="ic"><RiTimeLine /></span> {cls} — {date}</div>
        {loading ? (
          <div className="ap-loading"><div className="ap-spinner" /> Loading roster…</div>
        ) : (
          <div className="ap-tablewrap">
            <table className="ap-table">
              <thead><tr><th>#</th><th>Student</th><th style={{ width: 320 }}>Today</th><th>Term history</th></tr></thead>
              <tbody>
                {visible.length === 0 ? (
                  <tr><td colSpan={4} className="ap-empty">No students in {cls} yet.</td></tr>
                ) : visible.map((s, i) => {
                  const h = history[s.name] || { present: 0, absent: 0, late: 0 };
                  return (
                  <tr key={s.id ?? `${s.name}-${i}`}>
                    <td>{i + 1}</td>
                    <td><b>{s.name}</b></td>
                    <td>
                      {canSave ? (["present", "absent", "late"].map((v) => (
                        <button key={v} type="button"
                          className={"ap-btn sm" + (marks[s.name] === v ? " primary" : "")}
                          style={{ marginRight: 6, textTransform: "capitalize" }}
                          onClick={() => setMark(s.name, v)}>
                          {v}
                        </button>
                      ))) : (
                        <span className="ap-muted" style={{ textTransform: "capitalize" }}>{marks[s.name] || "—"}</span>
                      )}
                    </td>
                    <td>
                      <span className="ap-badge ok" style={{ marginRight: 4 }}>P {h.present}</span>
                      <span className="ap-badge red" style={{ marginRight: 4 }}>A {h.absent}</span>
                      <span className="ap-badge warn">L {h.late}</span>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
