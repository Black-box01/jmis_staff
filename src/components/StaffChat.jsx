"use client";

import React, { useMemo } from "react";
import Chat from "./Chat.jsx";
import { useStaff } from "./StaffShell.jsx";
import { supabase } from "../supabaseClient.js";
import "../styles/Chat.css";

// Teacher view of the shared chat. A teacher may message the parents/guardians
// of students in their assigned classes only (scoped by class/role).
export default function StaffChat() {
  const scope = useStaff();
  const staff = scope?.staff;
  const classes = scope?.allClasses || [];

  const me = useMemo(
    () => ({ side: "school", key: `staff:${staff?.id}`, name: staff?.name || "Teacher" }),
    [staff?.id, staff?.name]
  );
  const listFilter = useMemo(() => ({ teacherStaffId: staff?.id }), [staff?.id]);

  const loadContacts = async () => {
    if (!staff?.id || !classes.length) return [];
    const { data: students, error } = await supabase
      .from("jmis_student").select("id, name, class").in("class", classes).limit(500);
    if (error) throw error;
    return (students || []).map((s) => ({
      key: `stu:${s.id}`, kind: "student",
      title: s.name, subtitle: s.class,
      studentId: s.id, studentName: s.name, studentClass: s.class,
      schoolType: "teacher", teacherStaffId: staff.id, schoolLabel: staff.name,
    }));
  };

  // In a parent<->teacher thread the peer is the parent (student_name/class).
  // In an office<->staff thread (started from the admin dashboard) the staff is
  // stored in student_name, so the peer the teacher sees is the school office.
  const getPeer = (conv) =>
    conv.school_type === "admin"
      ? { title: conv.school_label || "School Admin/Office", subtitle: "School office" }
      : { title: conv.student_name || "Parent", subtitle: conv.student_class || "" };

  if (!staff) return null;
  return <Chat me={me} listFilter={listFilter} loadContacts={loadContacts} getPeer={getPeer} placeholder="Message the parent…" />;
}
