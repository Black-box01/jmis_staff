"use client";

import React, { useState } from "react";
import { supabase } from "../supabaseClient.js";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { RiLockPasswordLine, RiMailLine, RiTeamLine, RiEyeLine, RiEyeOffLine } from "react-icons/ri";
import "../styles/AdminPages.css";
import "../styles/StaffShell.css";

// Staff portal sign-in — email + password only (accounts are provisioned by
// the admin on the Staff Accounts page; no Google sign-in here).
export default function StaffLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [showRecovery, setShowRecovery] = useState(false);

  const signIn = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      // successful sign-in -> layout redirects to /home automatically
    } catch (err) {
      toast.error(err.message || "Invalid email or password");
    } finally {
      setBusy(false);
    }
  };

  const sendRecovery = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(recoveryEmail, {
        redirectTo: typeof window !== "undefined" ? `${window.location.origin}/profile` : undefined,
      });
      if (error) throw error;
      toast.success("Password reset link sent — check your inbox, then open this portal and set a new password on your Profile page.");
      setShowRecovery(false);
    } catch (err) {
      toast.error(err.message || "Could not send reset link");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="staff-login-wrap">
      <ToastContainer position="top-center" />
      <div className="staff-login-card">
        <div className="staff-login-brand">
          <img src="/logo.jpg" alt="JMIS logo" />
          <div>
            <h1>Staff Portal</h1>
            <p>Jeshurun Montessori International School</p>
          </div>
        </div>

        {!showRecovery ? (
          <form onSubmit={signIn} className="staff-login-form">
            <label className="ap-label"><RiMailLine /> Email</label>
            <input
              type="email"
              className="ap-input mb-3"
              placeholder="you@jemischool.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
            />
            <label className="ap-label"><RiLockPasswordLine /> Password</label>
            <div className="position-relative mb-2">
              <input
                type={showPassword ? "text" : "password"}
                className="ap-input"
                style={{ paddingRight: 40 }}
                placeholder="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="staff-pw-toggle"
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((s) => !s)}
              >
                {showPassword ? <RiEyeOffLine /> : <RiEyeLine />}
              </button>
            </div>
            <button type="button" className="staff-link-btn mb-3" onClick={() => setShowRecovery(true)}>
              Forgot password?
            </button>
            <button type="submit" className="staff-login-submit" disabled={busy}>
              {busy ? "Signing in..." : "Sign in"}
            </button>
            <p className="staff-login-hint">
              <RiTeamLine /> Accounts are created by the school administrator. If this is your first login,
              use the password you were given and change it on your Profile page.
            </p>
          </form>
        ) : (
          <form onSubmit={sendRecovery} className="staff-login-form">
            <label className="ap-label"><RiMailLine /> Your registered email</label>
            <input
              type="email"
              className="ap-input mb-3"
              placeholder="you@jemischool.com"
              value={recoveryEmail}
              onChange={(e) => setRecoveryEmail(e.target.value)}
              required
            />
            <button type="submit" className="staff-login-submit" disabled={busy}>
              {busy ? "Sending..." : "Send reset link"}
            </button>
            <button type="button" className="staff-link-btn mt-2" onClick={() => setShowRecovery(false)}>
              ← Back to sign in
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
