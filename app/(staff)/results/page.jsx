"use client";

import Result from "../../../src/pages_components/Result.jsx";
import ScopeGate from "../../../src/components/ScopeGate.jsx";

// Verbatim copy of the admin results page — ScopeGate limits the class and
// subject pickers to the teacher's assignment, and the supabase write guard
// (src/utils/writeGuard.js) rejects any out-of-scope upload defensively.
export default function Route() {
  return (
    <ScopeGate>
      <Result />
    </ScopeGate>
  );
}