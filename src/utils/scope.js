// Scope helpers for the staff portal. Every staff page derives its
// permissions from the staff member's jmis_staff row + their
// jmis_staff_assignments for the CURRENT academic session:
//   class_teacher of X  → full access to class X (all subjects, students, results)
//   subject_teacher X/S → access to subject S in class X only
//   no assignments      → "general staff" mode: profile/announcements only

import { supabase } from "../supabaseClient.js";
import { authorField } from "./ownership.js";

const STAFF_COLS =
  "id, name, staff_no, sex, designation, department, email, phone, address, class_assigned, subjects, profile_pic, status, auth_user_id";

export async function fetchStaffScope(email, userId) {
  if (!email && !userId) return null;
  // Prefer the auth-user link: staff can replace their login email on the
  // Profile page, and their scope must keep resolving either way.
  let staff = null;
  let error = null;
  if (userId) {
    ({ data: staff, error } = await supabase
      .from("jmis_staff")
      .select(STAFF_COLS)
      .eq("auth_user_id", userId)
      .limit(1)
      .maybeSingle());
    if (error) throw error;
  }
  if (!staff && email) {
    ({ data: staff, error } = await supabase
      .from("jmis_staff")
      .select(STAFF_COLS)
      .ilike("email", email)
      .limit(1)
      .maybeSingle());
    if (error) throw error;
  }
  if (!staff) return null;

  // current session + term for page-level filtering
  let session = "";
  let term = "";
  try {
    const { data: settings } = await supabase.from("jmis_settings").select("session, term").limit(1);
    session = settings?.[0]?.session || "";
    term = settings?.[0]?.term || "";
  } catch (_) {/* optional */}

  let assignments = [];
  try {
    const { data } = await supabase
      .from("jmis_staff_assignments")
      .select("id, class, subject, assignment_type, academic_session")
      .eq("staff_id", staff.id);
    // keep rows without a session set (legacy) or matching the current session
    assignments = (data || []).filter((a) => !a.academic_session || !session || a.academic_session === session);
  } catch (_) {/* table may be empty/missing — general mode */}

  // Legacy fallback: an admin may have assigned a class/subjects directly on the
  // staff form (jmis_staff.class_assigned / .subjects) without creating
  // jmis_staff_assignments rows. Surface that so the portal still reflects it.
  if (assignments.length === 0) {
    const legacyClass = String(staff.class_assigned || "").trim();
    const legacySubjects = String(staff.subjects || "")
      .split(/[,;]/).map((s) => s.trim()).filter(Boolean);
    if (legacyClass) {
      assignments = [
        { id: "legacy-ct", class: legacyClass, subject: null, assignment_type: "class_teacher", academic_session: session },
        ...legacySubjects.map((sub, i) => ({
          id: `legacy-sub-${i}`, class: legacyClass, subject: sub,
          assignment_type: "subject_teacher", academic_session: session,
        })),
      ];
    }
  }

  const classTeacherClasses = [
    ...new Set(assignments.filter((a) => a.assignment_type === "class_teacher").map((a) => a.class)),
  ];
  const subjectPairs = assignments
    .filter((a) => a.assignment_type === "subject_teacher" && a.subject)
    .map((a) => ({ class: a.class, subject: a.subject }));
  const allClasses = [...new Set(assignments.map((a) => a.class))];

  return {
    staff,
    session,
    term,
    assignments,
    classTeacherClasses,
    subjectPairs,
    allClasses,
    isGeneral: assignments.length === 0,
    // Non-Academic staff (minders, assistants, security, cleaners…) may not
    // touch anything academic-related, even if a class assignment exists.
    isAcademic: String(staff.department || "").toLowerCase() !== "non-academic",
    isClassTeacherOf: (cls) => classTeacherClasses.includes(cls),
    // subjects a staff may touch in a given class (class teacher → null = all)
    subjectsOf: (cls) => {
      if (classTeacherClasses.includes(cls)) return null; // all subjects
      return subjectPairs.filter((p) => p.class === cls).map((p) => p.subject);
    },
    mayTeach: (cls, subject) =>
      classTeacherClasses.includes(cls) ||
      subjectPairs.some((p) => p.class === cls && p.subject === subject),
  };
}

// Class names are spelled differently across the schema ("Year 1" in
// jmis_staff_assignments vs "Year1" in jmis_result). Normalize before any
// scope comparison so the guard matches regardless of source formatting.
export function normCls(v) {
  return String(v || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}
export function normSub(v) {
  return String(v || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

// Is a stored row from the CURRENT academic session? Rows with no session
// tag (legacy) are kept so older data does not silently disappear; anything
// explicitly tagged to a different session is hidden once a session is set.
export function inCurrentSession(row, session) {
  const s = String(row?.academic_session || "").trim();
  if (!s || !session) return true;
  return s === session;
}

// Subject-level integrity for result writes.
//
// guardWrite() is synchronous (writeGuard patches the builder before the
// request fires) so it cannot diff an incoming jmis_result row against the
// stored one to see which subjects actually changed. Instead it enforces the
// CLASS here, and Result.jsx does the merge-preserving save. This helper is
// the explicit pre-flight the page calls BEFORE saving: given a class and the
// list of subject names the teacher is about to write with a score, it returns
// any subject that falls outside their assignment. Class teachers own the whole
// class, so they are never blocked.
export function resultSubjectGuard(scope, cls, subjectNames) {
  const list = (subjectNames || []).filter(Boolean);
  if (!scope || scope.isGeneral) {
    return { ok: false, blocked: list, reason: "No class assignment — result editing is disabled." };
  }
  if (!cls || !scope.allClasses.some((c) => normCls(c) === normCls(cls))) {
    return { ok: false, blocked: list, reason: `You may only edit results for your assigned classes (${scope.allClasses.join(", ")}).` };
  }
  const isFormTeacher = scope.classTeacherClasses.some((c) => normCls(c) === normCls(cls));
  if (isFormTeacher) return { ok: true, blocked: [], reason: "" };
  const allowed = scope.subjectPairs
    .filter((p) => normCls(p.class) === normCls(cls))
    .map((p) => p.subject);
  const blocked = list.filter((s) => !allowed.some((a) => normSub(a) === normSub(s)));
  if (blocked.length) {
    return {
      ok: false,
      blocked,
      reason: `You are not assigned ${blocked.join(", ")} for ${cls}. Your subjects in this class: ${allowed.join(", ") || "none"}.`,
    };
  }
  return { ok: true, blocked: [], reason: "" };
}

// Defensive re-check for verbatim-copied pages (Result, CbtQuestions):
// returns true when `scope` may write this row of `table`, plus a reason.
// `op` is the builder method ("insert" | "update" | "upsert") when known.
export function guardWrite(scope, table, rows, op) {
  if (!scope || scope.isGeneral) return { ok: false, reason: "No class assignment — portal write access is disabled." };
  const email = String(scope.staff?.email || "").toLowerCase();
  const t = String(table || "").toLowerCase();
  const ACADEMIC_TABLES = ["jmis_result", "jmis_notes", "jmis_assignments", "jmis_lesson_plans", "jmis_attendance"];
  if (scope.isAcademic === false && (t.startsWith("jmis_cbt") || ACADEMIC_TABLES.includes(t))) {
    return { ok: false, reason: "Non-academic staff cannot use academic features — ask the administrator if your department is wrong." };
  }
  const list = Array.isArray(rows) ? rows : [rows];
  const mayClass = (cls) => !!cls && scope.allClasses.some((c) => normCls(c) === normCls(cls));
  const mayPair = (cls, subject) => {
    if (!mayClass(cls)) return false;
    if (scope.classTeacherClasses.some((c) => normCls(c) === normCls(cls))) return true;
    return scope.subjectPairs.some(
      (p) => normCls(p.class) === normCls(cls) && normSub(p.subject) === normSub(subject)
    );
  };
  // A payload may never claim another teacher as the author, and a new
  // notes/assignment/lesson-plan row must be attributed to the writer.
  const authorOk = (row) => {
    const field = authorField(t);
    const owner = String(row?.[field] || "").trim().toLowerCase();
    if (owner && owner !== email) {
      return { ok: false, reason: `Only the teacher who created this entry can change it (${field} must be your own account).` };
    }
    if (!owner && op === "insert" && ["jmis_notes", "jmis_assignments", "jmis_lesson_plans"].includes(t)) {
      return { ok: false, reason: `New entries must record their author in the ${field} column.` };
    }
    return { ok: true };
  };

  for (const raw of list) {
    const row = raw || {};
    if (t === "jmis_auditlogs" || t === "jmis_staff_attendance") continue; // logging + own gate record
    if (t === "jmis_result") {
      // Class-level only. Subject-level integrity is enforced by
      // resultSubjectGuard() + the merge-preserving save in Result.jsx, because
      // this synchronous guard cannot compare against the stored term array.
      const cls = row.studentClass ?? row.class;
      if (!mayClass(cls)) {
        return {
          ok: false,
          reason: `You may only upload results for your assigned classes (${scope.allClasses.join(", ")}).${
            scope.classTeacherClasses.length
              ? ` You are form teacher of: ${scope.classTeacherClasses.join(", ")}.`
              : ""
          }`,
        };
      }
    } else if (t.startsWith("jmis_cbt")) {
      if (!mayPair(row.class, row.subject)) {
        return { ok: false, reason: `You may only create CBT sessions for: ${scope.subjectPairs.map((p) => `${p.subject} (${p.class})`).join(", ") || scope.allClasses.join(", ")}.` };
      }
      const a = authorOk(row);
      if (!a.ok) return a;
    } else if (t === "jmis_announcements") {
      const aud = String(row.audience || "");
      const cls = aud.startsWith("class:") ? aud.slice(6) : null;
      // staff may post to all staff, all students, or one of their assigned classes
      if (aud !== "all_staff" && aud !== "all_students" && !(cls && mayClass(cls))) {
        return { ok: false, reason: "Announcements may target all staff, all students, or one of your assigned classes only." };
      }
      if (row.created_by && String(row.created_by).toLowerCase() !== email) {
        return { ok: false, reason: "Announcements must be created under your own account." };
      }
    } else if (t === "jmis_notes" || t === "jmis_assignments" || t === "jmis_lesson_plans") {
      const subjectOk =
        scope.classTeacherClasses.some((c) => normCls(c) === normCls(row.class)) ||
        scope.subjectPairs.some((p) => normCls(p.class) === normCls(row.class) && normSub(p.subject) === normSub(row.subject));
      if (!mayClass(row.class) || !subjectOk) {
        return { ok: false, reason: `This resource targets a class/subject outside your assignment (${row.class} · ${row.subject}).` };
      }
      const a = authorOk(row);
      if (!a.ok) return a;
    } else if (t === "jmis_attendance") {
      // class attendance — class teachers only
      if (!scope.classTeacherClasses.some((c) => normCls(c) === normCls(row.class))) {
        return { ok: false, reason: "Only class teachers may take attendance for a class." };
      }
    }
    // other tables: student profile edits etc. — allowed, pages validate
  }
  return { ok: true };
}

export async function signOutSupabase() {
  try { await supabase.auth.signOut(); } catch (_) {/* best effort */}
}
