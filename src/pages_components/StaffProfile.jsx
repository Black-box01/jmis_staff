"use client";

import React, { useContext, useEffect, useState } from "react";
import { supabase } from "../supabaseClient.js";
import { StaffContext } from "../components/StaffShell.jsx";
import { logAction } from "../api/auditLog.js";
import { toast } from "react-toastify";
import { RiUserLine, RiLockLine, RiTimeLine, RiSaveLine, RiMailLine } from "react-icons/ri";
import "../styles/AdminPages.css";

// Own record (read-only — the admin edits staff profiles), gate sign-in/out
// history, password change (auth.updateUser works with the anon key for
// the signed-in user), and self-service replacement of the provisional login
// email (goes through /api/staff-self with the service-role key server-side).
export default function StaffProfile() {
  const scope = useContext(StaffContext);
  const [pw, setPw] = useState({ next: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState([]);
  const [emailForm, setEmailForm] = useState({ next: "", confirm: "" });
  const [emailBusy, setEmailBusy] = useState(false);

  const staff = scope?.staff;

  useEffect(() => {
    if (!staff?.id) return;
    supabase
      .from("jmis_staff_attendance")
      .select("date, check_in_time, check_out_time, method")
      .eq("staff_id", staff.id)
      .order("date", { ascending: false })
      .limit(30)
      .then(({ data }) => setHistory(data || []));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staff?.id]);

  const changePassword = async () => {
    if (pw.next.length < 6) { toast.warn("Password must be at least 6 characters."); return; }
    if (pw.next !== pw.confirm) { toast.error("Passwords do not match."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw.next });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    logAction(supabase, { email: staff?.email, role: "staff", action: "staff_password_change", targetTable: "auth", details: {} });
    setPw({ next: "", confirm: "" });
    toast.success("Password updated. Use it the next time you sign in.");
  };

  const changeEmail = async () => {
    const next = emailForm.next.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(next)) { toast.warn("Enter a valid email address."); return; }
    if (next !== emailForm.confirm.trim().toLowerCase()) { toast.error("The two emails do not match."); return; }
    setEmailBusy(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch("/api/staff-self", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token || ""}` },
        body: JSON.stringify({ newEmail: next }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || out.error) throw new Error(out.error || "Could not update email");
      logAction(supabase, { email: next, role: "staff", action: "staff_email_change", targetTable: "jmis_staff", details: { previous: staff.email } });
      setEmailForm({ next: "", confirm: "" });
      toast.success(out.unchanged ? "That is already your email." : `Login email updated to ${next}. You can still sign in with your full name too.`);
      scope.reload?.();
    } catch (err) {
      toast.error(err.message || "Could not update email");
    } finally {
      setEmailBusy(false);
    }
  };

  if (!scope || !staff) return null;

  const rows = [
    ["Staff No", staff.staff_no || "—"],
    ["Name", staff.name],
    ["Designation", staff.designation || "—"],
    ["Department", staff.department || "—"],
    ["Email", staff.email || "—"],
    ["Phone", staff.phone || "—"],
    ["Sex", staff.sex || "—"],
    ["Address", staff.address || "—"],
    ["Status", <span key="st" className={"ap-badge " + (staff.status === "active" ? "ok" : staff.status === "suspended" ? "warn" : "danger")}>{staff.status || "active"}</span>],
  ];

  return (
    <div>
      <div className="ap-head">
        <div>
          <h1 className="ap-title"><span className="ap-title-ic"><RiUserLine /></span>My Profile</h1>
          <p className="ap-sub">Your record as maintained by the school administrator.</p>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-6">
          <div className="ap-card">
            <div className="ap-card-head"><span className="ic"><RiUserLine /></span> Staff record</div>
            <div className="pad">
              <div className="d-flex align-items-center gap-3 mb-3">
                {staff.profile_pic ? (
                  <img src={staff.profile_pic} alt="" style={{ width: 64, height: 64, borderRadius: "50%", objectFit: "cover" }} />
                ) : (
                  <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#e9ecef", display: "flex", alignItems: "center", justifyContent: "center" }}><RiUserLine size={26} color="#8a93a2" /></div>
                )}
                <div>
                  <b style={{ fontSize: "1.05rem" }}>{staff.name}</b>
                  <div className="ap-muted" style={{ fontSize: "0.85rem" }}>{staff.designation || "Staff"}{staff.department ? ` · ${staff.department}` : ""}</div>
                </div>
              </div>
              <table className="ap-table">
                <tbody>
                  {rows.map(([label, value]) => (
                    <tr key={label}><td className="ap-muted" style={{ width: 140 }}>{label}</td><td>{value}</td></tr>
                  ))}
                </tbody>
              </table>
              <p className="ap-muted" style={{ fontSize: "0.8rem", marginBottom: 0 }}>
                Need a correction? Ask the school administrator — profile edits happen in the Admin Dashboard.
              </p>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="ap-card mb-3">
            <div className="ap-card-head"><span className="ic"><RiMailLine /></span> Change sign-in email</div>
            <div className="pad">
              <p className="ap-muted" style={{ fontSize: "0.82rem" }}>
                The admin created a provisional email for your first login. Replace it with your
                personal email — from then on sign in with that email (or simply your full name).
              </p>
              <div className="mb-3">
                <label className="ap-label">New email</label>
                <input className="ap-input" type="email" autoComplete="email" placeholder="you@gmail.com" value={emailForm.next} onChange={(e) => setEmailForm((p) => ({ ...p, next: e.target.value }))} />
              </div>
              <div className="mb-3">
                <label className="ap-label">Confirm new email</label>
                <input className="ap-input" type="email" autoComplete="email" value={emailForm.confirm} onChange={(e) => setEmailForm((p) => ({ ...p, confirm: e.target.value }))} />
              </div>
              <button className="ap-btn blue" disabled={emailBusy || !emailForm.next || !emailForm.confirm} onClick={changeEmail}>
                <RiSaveLine /> {emailBusy ? "Updating…" : "Update login email"}
              </button>
            </div>
          </div>

          <div className="ap-card mb-3">
            <div className="ap-card-head"><span className="ic"><RiLockLine /></span> Change password</div>
            <div className="pad">
              <div className="mb-3">
                <label className="ap-label">New password</label>
                <input className="ap-input" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))} />
              </div>
              <div className="mb-3">
                <label className="ap-label">Confirm new password</label>
                <input className="ap-input" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))} />
              </div>
              <button className="ap-btn primary" disabled={busy || !pw.next} onClick={changePassword}>
                <RiSaveLine /> {busy ? "Updating…" : "Update password"}
              </button>
            </div>
          </div>

          <div className="ap-card">
            <div className="ap-card-head"><span className="ic"><RiTimeLine /></span> Gate sign-in history</div>
            {history.length === 0 ? (
              <div className="ap-empty">No sign-in records yet — your arrivals are captured by the front-desk QR scanner.</div>
            ) : (
              <div className="ap-tablewrap">
                <table className="ap-table">
                  <thead><tr><th>Date</th><th>In</th><th>Out</th><th>Method</th></tr></thead>
                  <tbody>
                    {history.map((h, i) => (
                      <tr key={h.date ?? i}>
                        <td>{h.date}</td>
                        <td>{h.check_in_time ? new Date(h.check_in_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}</td>
                        <td>
                          {h.check_out_time
                            ? new Date(h.check_out_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                            : <span className="ap-badge ok">Still in</span>}
                        </td>
                        <td><span className="ap-badge neutral">{h.method || "qr"}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
