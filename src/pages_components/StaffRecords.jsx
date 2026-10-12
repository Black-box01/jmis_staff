"use client";

import React, { useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { StaffContext } from "../components/StaffShell.jsx";
import { downloadCsv } from "../utils/exportCsv.js";
import {
  RiTeamLine,
  RiGroupLine,
  RiPriceTagLine,
  RiTimeLine,
  RiBarChartBoxLine,
  RiSearchLine,
  RiRefreshLine,
  RiDownloadLine,
  RiForbidLine,
} from "react-icons/ri";
import "../styles/AdminPages.css";

// School-wide READ-ONLY records view for admin/secretarial designations
// (see RECORDS_VIEWER_DESIGNATIONS in src/utils/scope.js). The signed-in staff
// member sees EVERY record across all classes for five datasets — Staff,
// Students, Payments, Attendance, Results — and can download the currently
// filtered rows as CSV. This page performs NO insert/update/delete: a
// Secretary has no class assignment so isGeneral stays true and the write
// guard keeps rejecting any mutation; the page simply never issues one.
//
// Data is fetched school-wide (no roster filter) on purpose — the gate is the
// designation, checked below, not the per-class assignment scope.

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

// jmis_result stores one array of subject rows per term. Flatten to a compact
// readable string for the table + CSV, e.g. "Mathematics 80(A); English 75(B)".
function fmtSubjects(arr) {
  const list = Array.isArray(arr) ? arr : [];
  return list
    .map((s) => {
      const name = s.subjectName || s.subject || "?";
      const total = s.total != null && s.total !== "" ? ` ${s.total}` : "";
      const grade = s.grade ? `(${s.grade})` : "";
      return `${name}${total}${grade}`.trim();
    })
    .join("; ");
}

const joinList = (v) => (Array.isArray(v) ? v.join(", ") : String(v || ""));

// One config per tab: how to fetch, the class/term filter fields (null = no
// such filter), the fields the search box matches, and the columns shared by
// the table (render) and the CSV export (get).
const TABS = [
  {
    id: "staff",
    label: "Staff",
    icon: RiTeamLine,
    classKey: null,
    termKey: null,
    searchKeys: ["name", "staff_no", "designation", "department", "class_assigned", "email", "phone"],
    fetch: () =>
      supabase
        .from("jmis_staff")
        .select("id, staff_no, name, sex, designation, department, email, phone, class_assigned, subjects, status")
        .order("name", { ascending: true }),
    columns: [
      { key: "staff_no", label: "Staff No" },
      { key: "name", label: "Name" },
      { key: "sex", label: "Sex" },
      { key: "designation", label: "Designation" },
      { key: "department", label: "Department" },
      { key: "class_assigned", label: "Class", get: (r) => r.class_assigned || "—" },
      { key: "subjects", label: "Subjects", get: (r) => joinList(r.subjects) || "—" },
      { key: "email", label: "Email" },
      { key: "phone", label: "Phone" },
      {
        key: "status",
        label: "Status",
        render: (r) => (
          <span className={"ap-badge " + (r.status === "active" || !r.status ? "ok" : r.status === "suspended" ? "warn" : "danger")}>
            {r.status || "active"}
          </span>
        ),
      },
    ],
  },
  {
    id: "students",
    label: "Students",
    icon: RiGroupLine,
    classKey: "class",
    termKey: null,
    searchKeys: ["name", "class", "sex", "parentcontact"],
    fetch: () =>
      supabase
        .from("jmis_student")
        .select("id, name, class, sex, parentcontact, passport, token")
        .order("name", { ascending: true }),
    columns: [
      { key: "name", label: "Name" },
      { key: "class", label: "Class" },
      { key: "sex", label: "Sex", get: (r) => r.sex || "—" },
      { key: "parentcontact", label: "Parent Contact", get: (r) => r.parentcontact || "—" },
      { key: "token", label: "Result Token", get: (r) => (r.token ? "Issued" : "None") },
    ],
  },
  {
    id: "payments",
    label: "Payments",
    icon: RiPriceTagLine,
    classKey: "class",
    termKey: "currentterm",
    searchKeys: ["name", "class", "description"],
    fetch: () =>
      supabase.from("jmis_paymentsinfo").select("*").order("date", { ascending: false }),
    columns: [
      { key: "name", label: "Student" },
      { key: "class", label: "Class", get: (r) => r.class || "—" },
      { key: "description", label: "Payment Type", get: (r) => r.description || "—" },
      { key: "amountpaid", label: "Amount", get: (r) => r.amountpaid ?? "—" },
      { key: "currentterm", label: "Term", get: (r) => r.currentterm || "—" },
      { key: "date", label: "Date", get: (r) => r.date || "—" },
    ],
  },
  {
    id: "attendance",
    label: "Attendance",
    icon: RiTimeLine,
    classKey: "class",
    termKey: "term",
    searchKeys: ["student_name", "class", "status"],
    fetch: () =>
      supabase
        .from("jmis_attendance")
        .select("student_name, class, term, date, status, check_in_time, check_out_time, method")
        .order("date", { ascending: false })
        .limit(5000),
    columns: [
      { key: "student_name", label: "Student", get: (r) => r.student_name || "(unknown)" },
      { key: "class", label: "Class", get: (r) => r.class || "—" },
      { key: "term", label: "Term", get: (r) => r.term || "—" },
      { key: "date", label: "Date", get: (r) => r.date || "—" },
      {
        key: "status",
        label: "Status",
        render: (r) => {
          const s = String(r.status || "present").toLowerCase();
          return <span className={"ap-badge " + (s === "absent" ? "red" : s === "late" ? "warn" : "ok")} style={{ textTransform: "capitalize" }}>{s}</span>;
        },
        get: (r) => r.status || "present",
      },
      { key: "check_in_time", label: "Check-in", get: (r) => r.check_in_time || "—" },
      { key: "check_out_time", label: "Check-out", get: (r) => r.check_out_time || "—" },
      { key: "method", label: "Method", get: (r) => r.method || "—" },
    ],
  },
  {
    id: "results",
    label: "Results",
    icon: RiBarChartBoxLine,
    classKey: "studentClass",
    termKey: null, // one row holds all three terms, so a term filter is not meaningful
    searchKeys: ["studentName", "studentClass"],
    fetch: () =>
      supabase
        .from("jmis_result")
        .select("studentName, studentClass, term1Subjects, term2Subjects, term3Subjects")
        .order("studentName", { ascending: true })
        .limit(5000),
    columns: [
      { key: "studentName", label: "Student" },
      { key: "studentClass", label: "Class", get: (r) => r.studentClass || "—" },
      { key: "term1Subjects", label: "1st Term", render: (r) => <Trunc text={fmtSubjects(r.term1Subjects)} />, get: (r) => fmtSubjects(r.term1Subjects) },
      { key: "term2Subjects", label: "2nd Term", render: (r) => <Trunc text={fmtSubjects(r.term2Subjects)} />, get: (r) => fmtSubjects(r.term2Subjects) },
      { key: "term3Subjects", label: "3rd Term", render: (r) => <Trunc text={fmtSubjects(r.term3Subjects)} />, get: (r) => fmtSubjects(r.term3Subjects) },
    ],
  },
];

const Trunc = ({ text }) => (
  <span title={text} style={{ display: "inline-block", maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", verticalAlign: "bottom" }}>
    {text || "—"}
  </span>
);

export default function StaffRecords() {
  const scope = useContext(StaffContext);
  const [tabId, setTabId] = useState("staff");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [cls, setCls] = useState("");
  const [term, setTerm] = useState("");

  const tab = TABS.find((t) => t.id === tabId) || TABS[0];

  const load = () => {
    setLoading(true);
    setError("");
    tab
      .fetch()
      .then(({ data, error: err }) => {
        if (err) { setError(err.message); setRows([]); }
        else setRows(data || []);
      })
      .catch((e) => setError(e?.message || String(e)))
      .finally(() => setLoading(false));
  };

  // Refetch whenever the active tab changes.
  useEffect(() => {
    if (!scope?.recordsAccess) return;
    load();
    // reset per-tab filters on tab switch
    setSearch("");
    setCls("");
    setTerm("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabId, scope?.recordsAccess]);

  // Class + term option lists, derived from the loaded rows (no external
  // class-list dependency, so nothing can drift between builds).
  const classOptions = useMemo(() => {
    if (!tab.classKey) return [];
    return [...new Set(rows.map((r) => r[tab.classKey]).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b)));
  }, [rows, tab]);
  const termOptions = useMemo(() => {
    if (!tab.termKey) return [];
    return [...new Set(rows.map((r) => r[tab.termKey]).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b)));
  }, [rows, tab]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (tab.classKey && cls && String(r[tab.classKey] || "") !== cls) return false;
      if (tab.termKey && term && String(r[tab.termKey] || "") !== term) return false;
      if (!q) return true;
      return tab.searchKeys.some((k) => String(r[k] ?? "").toLowerCase().includes(q));
    });
  }, [rows, search, cls, term, tab]);

  if (!scope) return null;

  // Authoritative gate: the nav item is only the convenience layer. Anyone who
  // reaches this route without the designation gets the restricted card.
  if (!scope.recordsAccess) {
    return (
      <div className="ap-card">
        <div className="ap-card-head"><RiForbidLine /> Restricted</div>
        <div className="ap-empty pad">
          The Records overview is available only to administrative designations
          (Secretary, Registrar, Administrative Officer, Bursar, Accountant). If
          you believe you should have access, ask the school administrator to
          update your staff designation.
        </div>
      </div>
    );
  }

  const onDownload = () => {
    const fname = `jmis-${tab.id}-${new Date().toISOString().slice(0, 10)}.csv`;
    downloadCsv(fname, tab.columns, visible);
  };

  return (
    <div>
      <div className="ap-head">
        <div>
          <h1 className="ap-title"><span className="ap-title-ic"><RiTeamLine /></span>Records Overview</h1>
          <p className="ap-sub">
            School-wide, read-only view of staff, students, payments, attendance and results.
            You can view and download any record, but editing is not available from this page.
          </p>
        </div>
        <div className="ap-actions">
          <span className="ap-pill blue">{visible.length} record{visible.length === 1 ? "" : "s"}</span>
          <button className="ap-btn" onClick={onDownload} disabled={visible.length === 0}>
            <RiDownloadLine /> Download CSV
          </button>
        </div>
      </div>

      <div className="ap-toolbar" style={{ marginBottom: 8 }}>
        {TABS.map((t) => (
          <button key={t.id} className={"ap-btn " + (t.id === tabId ? "primary" : "ghost")} onClick={() => setTabId(t.id)}>
            <t.icon /> {t.label}
          </button>
        ))}
      </div>

      <div className="ap-toolbar">
        <div className="ap-search">
          <RiSearchLine />
          <input className="ap-input" placeholder={`Search ${tab.label.toLowerCase()}…`} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {tab.classKey && (
          <select className="ap-input" value={cls} onChange={(e) => setCls(e.target.value)} style={{ maxWidth: 200 }}>
            <option value="">All classes</option>
            {classOptions.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        )}
        {tab.termKey && (
          <select className="ap-input" value={term} onChange={(e) => setTerm(e.target.value)} style={{ maxWidth: 180 }}>
            <option value="">All terms</option>
            {termOptions.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        )}
        <button className="ap-btn" onClick={load}><RiRefreshLine /> Refresh</button>
      </div>

      <div className="ap-card">
        <div className="ap-card-head">
          <span className="ic"><tab.icon /></span> {tab.label}
        </div>
        {loading ? (
          <div className="ap-loading"><div className="ap-spinner" /> Loading {tab.label.toLowerCase()}…</div>
        ) : error ? (
          <div className="ap-empty pad">Could not load {tab.label.toLowerCase()}: {error}</div>
        ) : (
          <div className="ap-tablewrap">
            <table className="ap-table">
              <thead>
                <tr>
                  <th>#</th>
                  {tab.id === "students" && <th>Photo</th>}
                  {tab.columns.map((c) => <th key={c.key}>{c.label}</th>)}
                </tr>
              </thead>
              <tbody>
                {visible.length === 0 ? (
                  <tr><td colSpan={tab.columns.length + 1 + (tab.id === "students" ? 1 : 0)} className="ap-empty">No records match the current filters.</td></tr>
                ) : (
                  visible.map((r, i) => (
                    <tr key={r.id ?? `${tab.id}-${i}`}>
                      <td>{i + 1}</td>
                      {tab.id === "students" && (
                        <td>
                          <img
                            src={passportSrc(r.passport)}
                            alt={`${r.name}'s passport`}
                            style={{ width: 34, height: 34, borderRadius: "50%", objectFit: "cover", background: "#e9edf2" }}
                          />
                        </td>
                      )}
                      {tab.columns.map((c) => (
                        <td key={c.key}>{c.render ? c.render(r) : String(r[c.key] ?? "—")}</td>
                      ))}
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
