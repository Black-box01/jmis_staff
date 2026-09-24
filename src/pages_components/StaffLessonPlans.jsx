"use client";

import React from "react";
import { RiDraftLine } from "react-icons/ri";
import { makeAcademicsPage } from "./AcademicsKit.jsx";

// Weekly lesson plans — submitted for admin review (review_status stays read-only here).
const LessonPlansPage = makeAcademicsPage({
  table: "jmis_lesson_plans",
  title: "Lesson Plans",
  icon: RiDraftLine,
  blurb: "Prepare the week's lesson plan per class/subject. The academic admin reviews each submission.",
  withTerm: true,
  withSession: true,
  authorField: "submitted_by",
  columns: [
    { key: "class", label: "Class", type: "select", required: true },
    { key: "subject", label: "Subject", type: "select", required: true },
    { key: "week", label: "Week", type: "number" },
    { key: "objectives", label: "Objectives", type: "textarea", full: true, rows: 3 },
    { key: "content", label: "Content", type: "textarea", full: true, rows: 4 },
    { key: "activities", label: "Activities", type: "textarea", full: true, rows: 3 },
    { key: "resources", label: "Resources", type: "textarea", full: true, rows: 2 },
  ],
  listColumns: [
    { key: "week", label: "Week", render: (r) => (r.week != null ? `Wk ${r.week}` : "—") },
    { key: "class", label: "Class" },
    { key: "subject", label: "Subject" },
    { key: "term", label: "Term", render: (r) => [r.academic_session, r.term].filter(Boolean).join(" · ") || "—" },
    {
      key: "review_status",
      label: "Review",
      render: (r) => <span className={"ap-badge " + ({ approved: "ok", reviewed: "info", revision: "warn", pending: "neutral" }[r.review_status] || "neutral")}>{r.review_status || "pending"}</span>,
    },
    { key: "created_at", label: "Submitted", render: (r) => (r.created_at ? new Date(r.created_at).toLocaleDateString() : "—") },
  ],
});
export default LessonPlansPage;
