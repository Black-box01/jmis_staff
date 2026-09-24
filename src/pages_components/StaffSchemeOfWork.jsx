"use client";

import React from "react";
import { RiNodeTree } from "react-icons/ri";
import { makeAcademicsPage } from "./AcademicsKit.jsx";

// Termly scheme of work per class+subject (document + summary topic).
const SchemeOfWorkPage = makeAcademicsPage({
  table: "jmis_scheme_of_work",
  title: "Scheme of Work",
  icon: RiNodeTree,
  blurb: "File your termly scheme of work for each class/subject you teach.",
  withTerm: true,
  withSession: true,
  withFile: "file_url",
  columns: [
    { key: "class", label: "Class", type: "select", required: true },
    { key: "subject", label: "Subject", type: "select", required: true },
    { key: "topic", label: "Topic / coverage", placeholder: "e.g. Fractions — weeks 1-4" },
    { key: "content", label: "Notes / outline", type: "textarea", full: true, rows: 4 },
  ],
  listColumns: [
    { key: "topic", label: "Topic", render: (r) => r.topic || "—" },
    { key: "class", label: "Class" },
    { key: "subject", label: "Subject" },
    { key: "term", label: "Term", render: (r) => [r.academic_session, r.term].filter(Boolean).join(" · ") || "—" },
    { key: "file_url", label: "File", render: (r) => (r.file_url ? <a href={r.file_url} target="_blank" rel="noopener noreferrer">open</a> : "—") },
    { key: "created_at", label: "Added", render: (r) => (r.created_at ? new Date(r.created_at).toLocaleDateString() : "—") },
  ],
});
export default SchemeOfWorkPage;
