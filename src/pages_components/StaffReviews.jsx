"use client";

import React, { useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { StaffContext } from "../components/StaffShell.jsx";
import { normCls, normSub } from "../utils/scope.js";
import { logAction } from "../api/auditLog.js";
import { useScopedOptions, TERMS } from "./AcademicsKit.jsx";
import { toast } from "react-toastify";
import { RiChatNewLine, RiSearchLine, RiRefreshLine, RiSaveLine } from "react-icons/ri";
import "../styles/AdminPages.css";

// Written subject reviews (0-10 rating + comment) per student/subject/term.
// Upsert honours the DB constraint (student_name,class,subject,term,academic_session).
export default function StaffReviews() {
  const scope = useContext(StaffContext);
  const { classes, subjectsFor } = useScopedOptions();
  const [cls, setCls] = useState("");
  const [subject, setSubject] = useState("");
  const [term, setTerm] = useState("");
  const [students, setStudents] = useState([]);
  const [entries, setEntries] = useState({}); // name -> {review, rating}
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!scope) return;
    if (!cls && classes.length) {
      const first = classes[0];
      setCls(first);
      const subs = subjectsFor(first);
      if (subs.length === 1) setSubject(subs[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  const subjectOptions = cls ? subjectsFor(cls) : [];

  const load = () => {
    if (!cls || !subject || !term) { setStudents([]); setEntries({}); return; }
    setLoading(true);
    Promise.all([
      supabase.from("jmis_student").select("id, name, class"),
      supabase.from("jmis_student_reviews").select("student_id, student_name, review, rating")
        .eq("class", cls).eq("subject", subject).eq("term", term)
        .eq("academic_session", scope?.session || ""),
    ])
      .then(([all, existing]) => {
        if (all.error) throw all.error;
        const mine = (all.data || []).filter((s) => normCls(s.class) === normCls(cls));
        setStudents(mine);
        const map = {};
        for (const p of existing.data || []) map[p.student_name] = { review: p.review || "", rating: p.rating ?? "" };
        setEntries(map);
      })
      .catch((e) => toast.error("Load failed: " + e.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [cls, subject, term]);

  const setEntry = (name, patch) => setEntries((s) => ({ ...s, [name]: { review: "", rating: "", ...s[name], ...patch } }));

  const save = async () => {
    const filled = Object.entries(entries).filter(([, v]) => v && (String(v.review).trim() || v.rating !== ""));
    if (!filled.length) { toast.warn("Write at least one review before saving."); return; }
    if (!scope?.mayTeach(cls, subject)) { toast.error("That class/subject is outside your assignment."); return; }
    setSaving(true);
    const idMap = Object.fromEntries(students.map((s) => [s.name, s.id]));
    const payload = filled.map(([name, v]) => ({
      student_id: idMap[name] ?? null,
      student_name: name,
      class: cls,
      subject,
      academic_session: scope?.session || null,
      term,
      review: String(v.review || "").trim() || null,
      rating: v.rating === "" ? null : Math.max(0, Math.min(10, Number(v.rating))),
      recorded_by: scope?.staff?.email,
    }));
    const { error } = await supabase
      .from("jmis_student_reviews")
      .upsert(payload, { onConflict: "student_name,class,subject,term,academic_session" });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    logAction(supabase, { email: scope?.staff?.email, role: "staff", action: "student_review_save", targetTable: "jmis_student_reviews", details: { class: cls, subject, term, students: payload.length } });
    toast.success(`Saved ${payload.length} review${payload.length === 1 ? "" : "s"}.`);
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
          <h1 className="ap-title"><span className="ap-title-ic"><RiChatNewLine /></span>Student Reviews</h1>
          <p className="ap-sub">Termly subject review and conduct rating (0–10) for your classes.</p>
        </div>
        <div className="ap-actions">
          <button className="ap-btn primary" onClick={save} disabled={saving || !students.length}>
            <RiSaveLine /> {saving ? "Saving…" : "Save reviews"}
          </button>
        </div>
      </div>

      <div className="ap-toolbar">
        <select className="ap-input" value={cls} onChange={(e) => { setCls(e.target.value); setSubject(""); }}>
          <option value="">Class…</option>
          {classes.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="ap-input" value={subject} onChange={(e) => setSubject(e.target.value)} disabled={!cls}>
          <option value="">Subject…</option>
          {subjectOptions.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="ap-input" value={term} onChange={(e) => setTerm(e.target.value)} style={{ maxWidth: 180 }}>
          <option value="">Term…</option>
          {TERMS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <div className="ap-search">
          <RiSearchLine />
          <input className="ap-input" placeholder="Search student…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <button className="ap-btn" onClick={load}><RiRefreshLine /> Refresh</button>
      </div>

      <div className="ap-card">
        <div className="ap-card-head"><span className="ic"><RiChatNewLine /></span> {cls || "—"} · {subject || "—"} — {term || "select term"}{scope.session ? ` (${scope.session})` : ""}</div>
        {loading ? (
          <div className="ap-loading"><div className="ap-spinner" /> Loading roster…</div>
        ) : !cls || !subject || !term ? (
          <div className="ap-empty">Pick class, subject and term above to begin.</div>
        ) : (
          <div className="ap-tablewrap">
            <table className="ap-table">
              <thead><tr><th>#</th><th>Student</th><th style={{ width: 120 }}>Rating (0-10)</th><th>Review</th></tr></thead>
              <tbody>
                {visible.length === 0 ? (
                  <tr><td colSpan={4} className="ap-empty">No students in {cls} yet.</td></tr>
                ) : visible.map((s, i) => (
                  <tr key={s.id ?? `${s.name}-${i}`}>
                    <td>{i + 1}</td>
                    <td><b>{s.name}</b></td>
                    <td>
                      <input className="ap-input" type="number" min="0" max="10" style={{ width: 80 }}
                        value={entries[s.name]?.rating ?? ""}
                        onChange={(e) => setEntry(s.name, { rating: e.target.value === "" ? "" : Number(e.target.value) })} />
                    </td>
                    <td>
                      <input className="ap-input" placeholder="e.g. Excellent participation this term…"
                        value={entries[s.name]?.review ?? ""} onChange={(e) => setEntry(s.name, { review: e.target.value })} />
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
