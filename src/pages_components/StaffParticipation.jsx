"use client";

import React, { useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { StaffContext } from "../components/StaffShell.jsx";
import { normCls, normSub } from "../utils/scope.js";
import { logAction } from "../api/auditLog.js";
import { useScopedOptions } from "./AcademicsKit.jsx";
import { toast } from "react-toastify";
import { RiMedalLine, RiSearchLine, RiRefreshLine, RiSaveLine } from "react-icons/ri";
import "../styles/AdminPages.css";

// Per-lesson participation scores (0-5) for a class+subject on a given day.
// One record per student/subject/day — re-saving updates the same row
// (DB unique constraint student_name,class,subject,date).
export default function StaffParticipation() {
  const scope = useContext(StaffContext);
  const { classes, subjectsFor } = useScopedOptions();
  const [cls, setCls] = useState("");
  const [subject, setSubject] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState([]);
  const [scores, setScores] = useState({}); // name -> {score, note}
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!scope) return;
    if (!cls && classes.length) {
      const first = classes[0];
      setCls(first);
      const subs = subjectsFor(first);
      const fromUrl = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("subject") : null;
      if (fromUrl && subs.some((s) => normSub(s) === normSub(fromUrl))) setSubject(fromUrl);
      else if (subs.length === 1) setSubject(subs[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  const subjectOptions = cls ? subjectsFor(cls) : [];
  const subjectLocked = subjectOptions.length === 1 && !scope?.classTeacherClasses?.some((c) => normCls(c) === normCls(cls));

  const load = () => {
    if (!cls || !subject) { setStudents([]); setScores({}); return; }
    setLoading(true);
    Promise.all([
      supabase.from("jmis_student").select("id, name, class").then((r) => r),
      supabase.from("jmis_class_participation").select("student_id, student_name, score, note")
        .eq("class", cls).eq("subject", subject).eq("date", date).then((r) => r),
    ])
      .then(([all, day]) => {
        if (all.error) throw all.error;
        const mine = (all.data || []).filter((s) => normCls(s.class) === normCls(cls));
        setStudents(mine);
        const map = {};
        for (const p of day.data || []) map[p.student_name] = { score: p.score, note: p.note || "" };
        setScores(map);
      })
      .catch((e) => toast.error("Load failed: " + e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [cls, subject, date]);

  const setScore = (name, patch) => setScores((s) => ({ ...s, [name]: { score: null, note: "", ...s[name], ...patch } }));

  const save = async () => {
    const entries = Object.entries(scores).filter(([, v]) => v && v.score !== null && v.score !== undefined && v.score !== "");
    if (!entries.length) { toast.warn("Set at least one score before saving."); return; }
    if (!scope?.mayTeach(cls, subject)) { toast.error("That class/subject is outside your assignment."); return; }
    setSaving(true);
    const idMap = Object.fromEntries(students.map((s) => [s.name, s.id]));
    const payload = entries.map(([name, v]) => ({
      student_id: idMap[name] ?? null,
      student_name: name,
      class: cls,
      subject,
      date,
      score: Math.max(0, Math.min(5, Number(v.score))),
      note: v.note || null,
      recorded_by: scope?.staff?.email,
    }));
    const { error } = await supabase.from("jmis_class_participation").upsert(payload, { onConflict: "student_name,class,subject,date" });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    logAction(supabase, { email: scope?.staff?.email, role: "staff", action: "participation_save", targetTable: "jmis_class_participation", details: { class: cls, subject, date, students: payload.length } });
    toast.success(`Saved ${payload.length} participation score${payload.length === 1 ? "" : "s"}.`);
  };

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? students.filter((s) => s.name?.toLowerCase().includes(q)) : students;
  }, [students, search]);

  if (!scope) return null;

  return (
    <div>
      <div className="ap-head">
        <div>
          <h1 className="ap-title"><span className="ap-title-ic"><RiMedalLine /></span>Class Participation</h1>
          <p className="ap-sub">Score each pupil 0–5 for the lesson. Re-saving the same day updates existing records.</p>
        </div>
        <div className="ap-actions">
          <button className="ap-btn primary" onClick={save} disabled={saving || !students.length}>
            <RiSaveLine /> {saving ? "Saving…" : "Save scores"}
          </button>
        </div>
      </div>

      <div className="ap-toolbar">
        <select className="ap-input" value={cls} onChange={(e) => { setCls(e.target.value); setSubject(""); }}>
          <option value="">Class…</option>
          {classes.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="ap-input" value={subject} onChange={(e) => setSubject(e.target.value)} disabled={!cls || subjectLocked}>
          <option value="">Subject…</option>
          {subjectOptions.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input className="ap-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ maxWidth: 180 }} />
        <div className="ap-search">
          <RiSearchLine />
          <input className="ap-input" placeholder="Search student…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <button className="ap-btn" onClick={load}><RiRefreshLine /> Refresh</button>
      </div>

      <div className="ap-card">
        <div className="ap-card-head"><span className="ic"><RiMedalLine /></span> {cls || "—"} · {subject || "—"} — {date}</div>
        {loading ? (
          <div className="ap-loading"><div className="ap-spinner" /> Loading roster…</div>
        ) : !cls || !subject ? (
          <div className="ap-empty">Pick a class and subject above to load the roster.</div>
        ) : (
          <div className="ap-tablewrap">
            <table className="ap-table">
              <thead><tr><th>#</th><th>Student</th><th style={{ width: 140 }}>Score (0-5)</th><th>Note</th></tr></thead>
              <tbody>
                {visible.length === 0 ? (
                  <tr><td colSpan={4} className="ap-empty">No students in {cls} yet.</td></tr>
                ) : visible.map((s, i) => (
                  <tr key={s.id ?? `${s.name}-${i}`}>
                    <td>{i + 1}</td>
                    <td><b>{s.name}</b></td>
                    <td>
                      <input className="ap-input" type="number" min="0" max="5" style={{ width: 90 }}
                        value={scores[s.name]?.score ?? ""}
                        onChange={(e) => setScore(s.name, { score: e.target.value === "" ? null : Number(e.target.value) })} />
                    </td>
                    <td>
                      <input className="ap-input" placeholder="optional remark"
                        value={scores[s.name]?.note ?? ""} onChange={(e) => setScore(s.name, { note: e.target.value })} />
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
