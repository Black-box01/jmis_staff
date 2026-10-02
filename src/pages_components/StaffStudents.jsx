"use client";

import React, { useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { StaffContext } from "../components/StaffShell.jsx";
import { normCls } from "../utils/scope.js";
import { RiGroupLine, RiSearchLine, RiRefreshLine } from "react-icons/ri";
import { toast } from "react-toastify";
import "../styles/AdminPages.css";

// Student passport images are stored in jmis_student.passport as a BARE
// FILENAME inside the public 'passport' storage bucket (same contract the
// admin FullStudent page uses), so render them via the bucket's public URL.
// Legacy rows that already hold a full URL are used as-is; empty falls back
// to the shared placeholder so an avatar is always shown.
const PASSPORT_BUCKET = "passport";
const PASSPORT_PLACEHOLDER = "placeholder.png";
function passportSrc(value) {
  const v = String(value || "").trim();
  if (!v) {
    return supabase.storage.from(PASSPORT_BUCKET).getPublicUrl(PASSPORT_PLACEHOLDER).data.publicUrl;
  }
  if (/^https?:\/\//i.test(v)) return v;
  return supabase.storage.from(PASSPORT_BUCKET).getPublicUrl(v).data.publicUrl;
}

// Read-only student roster. A staff member sees the roster of every class in
// their assignment — class-teacher classes and classes where they teach a
// subject (a subject teacher may be assigned several classes/subjects).
export default function StaffStudents() {
  const scope = useContext(StaffContext);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [cls, setCls] = useState("");

  const myClasses = scope?.allClasses || [];

  useEffect(() => {
    if (!scope) return;
    if (!cls && myClasses.length) setCls(myClasses[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  const load = () => {
    if (!cls) { setRows([]); return; }
    setLoading(true);
    supabase
      .from("jmis_student")
      .select("id, name, class, sex, parentcontact, passport, token")
      .then(({ data, error }) => {
        if (error) { toast.error("Could not load students: " + error.message); setRows([]); }
        // defensive: keep only the selected class even if the query changes
        setRows((data || []).filter((s) => normCls(s.class) === normCls(cls)));
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  };

  useEffect(() => { load(); }, [cls]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? rows.filter((s) => s.name?.toLowerCase().includes(q)) : rows;
  }, [rows, search]);

  if (!scope) return null;

  if (myClasses.length === 0) {
    return (
      <div className="ap-card">
        <div className="ap-card-head"><RiGroupLine /> Students</div>
        <div className="ap-empty pad">
          No classes are assigned to you yet. Once the administrator assigns you a
          class (as class teacher or for a subject), your student roster will appear here.
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="ap-head">
        <div>
          <h1 className="ap-title"><span className="ap-title-ic"><RiGroupLine /></span>Students</h1>
          <p className="ap-sub">Roster for the class(es) you are assigned to.</p>
        </div>
        <div className="ap-actions">
          <span className="ap-pill blue">{visible.length} student{visible.length === 1 ? "" : "s"}</span>
        </div>
      </div>

      <div className="ap-toolbar">
        <div className="ap-search">
          <RiSearchLine />
          <input className="ap-input" placeholder="Search by name…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="ap-input" value={cls} onChange={(e) => setCls(e.target.value)}>
          {myClasses.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button className="ap-btn" onClick={load}><RiRefreshLine /> Refresh</button>
      </div>

      <div className="ap-card">
        <div className="ap-card-head"><span className="ic"><RiGroupLine /></span> {cls || "—"} roster</div>
        {loading ? (
          <div className="ap-loading"><div className="ap-spinner" /> Loading students…</div>
        ) : (
          <div className="ap-tablewrap">
            <table className="ap-table">
              <thead>
                <tr><th>#</th><th>Student</th><th>Class</th><th>Sex</th><th>Parent contact</th><th>Result token</th></tr>
              </thead>
              <tbody>
                {visible.length === 0 ? (
                  <tr><td colSpan={6} className="ap-empty">No students match in {cls || "this class"}.</td></tr>
                ) : (
                  visible.map((s, i) => (
                    <tr key={s.id ?? `${s.name}-${i}`}>
                      <td>{i + 1}</td>
                      <td>
                        <div className="enq-row-name" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <img
                            src={passportSrc(s.passport)}
                            alt={`${s.name}'s passport`}
                            style={{ width: 34, height: 34, borderRadius: "50%", objectFit: "cover", background: "#e9edf2" }}
                          />
                          <b>{s.name}</b>
                        </div>
                      </td>
                      <td>{s.class}</td>
                      <td>{s.sex || "—"}</td>
                      <td>{s.parentcontact || "—"}</td>
                      <td><span className="ap-badge neutral">{s.token ? "Issued" : "None"}</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
