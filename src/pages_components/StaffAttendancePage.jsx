"use client";

import React, { useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { StaffContext } from "../components/StaffShell.jsx";
import { normCls } from "../utils/scope.js";
import { logAction } from "../api/auditLog.js";
import { toast } from "react-toastify";
import { RiTimeLine, RiSearchLine, RiRefreshLine, RiSaveLine } from "react-icons/ri";
import "../styles/AdminPages.css";

// Class attendance register for the teacher's own class(es): mark each pupil
// present / absent / late for a day. Gate sign-in/out (QR) stays with the
// admin dashboard & mobile app — this is the classroom register.
// Needs the status/recorded_by columns from platform_attendance_status.sql.
export default function StaffAttendancePage() {
  const scope = useContext(StaffContext);
  const myClasses = scope?.classTeacherClasses || [];
  const [cls, setCls] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState({}); // name -> 'present' | 'absent' | 'late'
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!cls && myClasses.length) setCls(myClasses[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  const load = () => {
    if (!cls) { setStudents([]); setMarks({}); return; }
    setLoading(true);
    Promise.all([
      supabase.from("jmis_student").select("id, name, class"),
      supabase.from("jmis_attendance").select("student_name, status").eq("class", cls).eq("date", date),
    ])
      .then(([all, day]) => {
        if (all.error) throw all.error;
        setStudents((all.data || []).filter((s) => normCls(s.class) === normCls(cls)));
        const map = {};
        for (const r of day.data || []) map[r.student_name] = r.status || "present";
        setMarks(map);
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
    if (!scope?.isClassTeacherOf?.(cls) && !myClasses.some((c) => normCls(c) === normCls(cls))) {
      toast.error("You may only take attendance for your own class.");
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
          Classroom attendance is available to class teachers. Your own gate sign-in/out history
          is on the dashboard — sign-in happens at the front desk QR scanner.
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="ap-head">
        <div>
          <h1 className="ap-title"><span className="ap-title-ic"><RiTimeLine /></span>Class Attendance</h1>
          <p className="ap-sub">Mark the register for your class. Re-saving the same day updates the records.</p>
        </div>
        <div className="ap-actions">
          <span className="ap-pill blue">{stats.present} present · {stats.absent} absent · {stats.late} late</span>
          <button className="ap-btn primary" onClick={save} disabled={saving || !students.length}>
            <RiSaveLine /> {saving ? "Saving…" : "Save register"}
          </button>
        </div>
      </div>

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
              <thead><tr><th>#</th><th>Student</th><th style={{ width: 320 }}>Status</th></tr></thead>
              <tbody>
                {visible.length === 0 ? (
                  <tr><td colSpan={3} className="ap-empty">No students in {cls} yet.</td></tr>
                ) : visible.map((s, i) => (
                  <tr key={s.id ?? `${s.name}-${i}`}>
                    <td>{i + 1}</td>
                    <td><b>{s.name}</b></td>
                    <td>
                      {["present", "absent", "late"].map((v) => (
                        <button key={v} type="button"
                          className={"ap-btn sm" + (marks[s.name] === v ? " primary" : "")}
                          style={{ marginRight: 6, textTransform: "capitalize" }}
                          onClick={() => setMark(s.name, v)}>
                          {v}
                        </button>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
