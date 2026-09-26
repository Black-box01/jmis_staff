# Subject Utilities

<cite>
**Referenced Files in This Document**
- [subjectUtils.js](file://src/utils/subjectUtils.js)
- [Result.jsx](file://src/pages_components/Result.jsx)
- [AcademicsKit.jsx](file://src/pages_components/AcademicsKit.jsx)
- [CbtQuestions.jsx](file://src/pages_components/CbtQuestions.jsx)
- [scope.js](file://src/utils/scope.js)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Troubleshooting Guide](#troubleshooting-guide)
9. [Conclusion](#conclusion)

## Introduction
This document explains the subject management utilities used across the staff portal. It focuses on how subjects are represented, normalized, abbreviated, and mapped to class levels. It also documents how these utilities integrate with scope resolution and result entry workflows. The goal is to help developers understand subject naming conventions, data consistency rules, lookup patterns, and extension points for adding new subjects or categories.

The application does not implement a formal “core vs elective” classification system. Instead, subjects are organized by class level through a central mapping, and business logic determines which subjects apply to each class. Scope-based permissions then control whether a staff member may work with a given class and subject combination.

## Project Structure
Subject-related functionality lives primarily in a dedicated utility module and is consumed by several pages:

- Utility module:
  - `src/utils/subjectUtils.js` — canonical subject lists per class, abbreviation mappings, normalization helpers, and standardized remarks.
- Consumers:
  - `src/pages_components/Result.jsx` — uses subject lists and normalization when loading and merging term subjects.
  - `src/pages_components/AcademicsKit.jsx` — derives a global subject list from the utility and integrates it with scoped options.
  - `src/pages_components/CbtQuestions.jsx` — builds a global subject list for question sets.
- Scope integration:
  - `src/utils/scope.js` — provides class and subject normalization helpers used throughout the portal, including comparisons that affect subject visibility and write guards.

```mermaid
graph TB
SU["subjectUtils.js"]
R["Result.jsx"]
AK["AcademicsKit.jsx"]
CBT["CbtQuestions.jsx"]
SC["scope.js"]
SU --> R
SU --> AK
SU --> CBT
SC --> AK
SC --> R
```

**Diagram sources**
- [subjectUtils.js:1-392](file://src/utils/subjectUtils.js#L1-L392)
- [Result.jsx:6-95](file://src/pages_components/Result.jsx#L6-L95)
- [AcademicsKit.jsx:7-24](file://src/pages_components/AcademicsKit.jsx#L7-L24)
- [CbtQuestions.jsx:11-44](file://src/pages_components/CbtQuestions.jsx#L11-L44)
- [scope.js:69-77](file://src/utils/scope.js#L69-L77)

**Section sources**
- [subjectUtils.js:1-392](file://src/utils/subjectUtils.js#L1-L392)
- [Result.jsx:6-95](file://src/pages_components/Result.jsx#L6-L95)
- [AcademicsKit.jsx:7-24](file://src/pages_components/AcademicsKit.jsx#L7-L24)
- [CbtQuestions.jsx:11-44](file://src/pages_components/CbtQuestions.jsx#L11-L44)
- [scope.js:69-77](file://src/utils/scope.js#L69-L77)

## Core Components
The subject utilities provide three main capabilities:

1. Canonical subject hierarchy by class level
   - A single object maps class keys such as early years, primary, and secondary levels to arrays of subject names.
   - Consumers derive default subject lists for a class label by matching the label to one of these keys.

2. Subject name normalization and abbreviation handling
   - Abbreviations map full subject names to short forms and vice versa.
   - Normalization converts user input into a canonical subject name using a normalization map and abbreviation expansion.
   - Standardized remarks and grade-to-remark mappings support consistent reporting.

3. Global subject set derivation
   - Consumers flatten all class-level subject arrays to produce a unique, sorted list of all subjects taught by the school.

Key responsibilities:
- Maintain canonical subject names.
- Provide safe lookup functions for class-specific subjects.
- Normalize inconsistent inputs before storage or comparison.
- Support display abbreviations where needed.

**Section sources**
- [subjectUtils.js:4-34](file://src/utils/subjectUtils.js#L4-L34)
- [subjectUtils.js:37-63](file://src/utils/subjectUtils.js#L37-L63)
- [subjectUtils.js:104-185](file://src/utils/subjectUtils.js#L104-L185)
- [subjectUtils.js:190-391](file://src/utils/subjectUtils.js#L190-L391)

## Architecture Overview
The subject utilities act as a centralized source of truth for subject data. Pages import either:
- The full class-to-subjects mapping, or
- Derived global subject lists.

Normalization and abbreviation utilities are used during result loading and UI interactions to ensure consistent subject names across the application. Scope utilities provide additional normalization for class and subject comparisons used by permission checks.

```mermaid
sequenceDiagram
participant UI as "Result.jsx"
participant SU as "subjectUtils.js"
participant DB as "Supabase"
UI->>SU : "normalizeSubjectName(subject.subjectName)"
SU-->>UI : "canonical subject name"
UI->>DB : "load existing result rows"
DB-->>UI : "term subjects array"
UI->>SU : "lookup schoolSubjects[classKey]"
SU-->>UI : "default subjects for class"
UI->>UI : "merge defaults with loaded subjects"
UI-->>UI : "render normalized subject list"
```

**Diagram sources**
- [Result.jsx:622-701](file://src/pages_components/Result.jsx#L622-L701)
- [Result.jsx:670-694](file://src/pages_components/Result.jsx#L670-L694)
- [subjectUtils.js:164-185](file://src/utils/subjectUtils.js#L164-L185)
- [subjectUtils.js:190-391](file://src/utils/subjectUtils.js#L190-L391)

## Detailed Component Analysis

### Subject Data Model and Hierarchy
The central data model is a class-keyed mapping of subject arrays. Keys include early years classes and Year 1 through Year 9. Each value is an ordered list of canonical subject names.

Important characteristics:
- Early years and lower primary use foundational subjects such as Literacy, Numeracy, General Subjects, Pre-writing, Christian Religious Knowledge, Arts and Craft, Diction, Basic Science, Physical and Health Education, Information & Communication Technology, Pre-Vocational, Critical Thinking, Geography, Music, and Handwriting.
- Upper primary and secondary add academic subjects such as History, Literature, Biology, Business Studies, Civic Education, Social Studies, Agriculture Studies, Physics, Chemistry, Mathematics, and English.
- Some entries appear more than once under different labels (for example, variations of physical education), reflecting legacy naming or display preferences.

```mermaid
flowchart TD
Start(["Class Label"]) --> Normalize["Normalize class label<br/>remove spaces and punctuation"]
Normalize --> Match{"Match against known keys?"}
Match --> |Yes| ReturnSubjects["Return canonical subject array"]
Match --> |No| Empty["Return empty array"]
```

**Diagram sources**
- [Result.jsx:86-95](file://src/pages_components/Result.jsx#L86-L95)
- [subjectUtils.js:190-391](file://src/utils/subjectUtils.js#L190-L391)

**Section sources**
- [subjectUtils.js:190-391](file://src/utils/subjectUtils.js#L190-L391)

### Subject Name Normalization and Abbreviation Handling
Normalization ensures that different textual representations of the same subject resolve to a canonical form. The process includes:
- Lowercasing and trimming.
- Collapsing multiple spaces.
- Direct lookup in a normalization map covering common variations and typos.
- Reverse lookup against abbreviation mappings.
- Fallback to the original input if no mapping exists.

Abbreviation handling supports:
- Mapping full subject names to display abbreviations.
- Expanding abbreviations back to full names.
- Partial matching for compound subject names.

```mermaid
flowchart TD
Input["Input subject name"] --> Clean["Lowercase, trim, collapse spaces"]
Clean --> MapCheck{"In normalization map?"}
MapCheck --> |Yes| Canonical["Return canonical name"]
MapCheck --> |No| AbbrCheck{"Matches abbreviation?"}
AbbrCheck --> |Yes| Expand["Expand to full name"]
AbbrCheck --> |No| Original["Return original input"]
```

**Diagram sources**
- [subjectUtils.js:104-185](file://src/utils/subjectUtils.js#L104-L185)
- [subjectUtils.js:4-34](file://src/utils/subjectUtils.js#L4-L34)

**Section sources**
- [subjectUtils.js:4-34](file://src/utils/subjectUtils.js#L4-L34)
- [subjectUtils.js:104-185](file://src/utils/subjectUtils.js#L104-L185)

### Subject Lookup Operations in Result Entry
When loading results, the page:
1. Determines the effective class key from the student’s class label.
2. Retrieves default subjects for that class from the utility.
3. Loads stored term subjects from the database.
4. Normalizes stored subject names.
5. Deduplicates subjects while preferring entries with actual scores.
6. Merges defaults with stored subjects to build the final subject list.

```mermaid
sequenceDiagram
participant Page as "Result.jsx"
participant Utils as "subjectUtils.js"
participant Store as "Database"
Page->>Page : "resolve class key from student class"
Page->>Utils : "schoolSubjects[classKey]"
Utils-->>Page : "default subjects"
Page->>Store : "fetch term subjects"
Store-->>Page : "raw subject entries"
Page->>Utils : "normalizeSubjectName(entry.subjectName)"
Utils-->>Page : "canonical subject name"
Page->>Page : "deduplicate and merge"
Page-->>Page : "final subject list"
```

**Diagram sources**
- [Result.jsx:622-701](file://src/pages_components/Result.jsx#L622-L701)
- [Result.jsx:670-694](file://src/pages_components/Result.jsx#L670-L694)
- [subjectUtils.js:164-185](file://src/utils/subjectUtils.js#L164-L185)

**Section sources**
- [Result.jsx:622-701](file://src/pages_components/Result.jsx#L622-L701)
- [Result.jsx:670-694](file://src/pages_components/Result.jsx#L670-L694)
- [subjectUtils.js:164-185](file://src/utils/subjectUtils.js#L164-L185)

### Global Subject List Derivation
Two consumers derive a global list of all subjects:
- AcademicsKit flattens all values from the class-to-subjects mapping and deduplicates them.
- CbtQuestions similarly flattens and sorts the global subject list for question creation.

This pattern ensures that UI dropdowns and filters present a consistent set of subjects regardless of the current class filter.

**Section sources**
- [AcademicsKit.jsx:24](file://src/pages_components/AcademicsKit.jsx#L24)
- [CbtQuestions.jsx:42-44](file://src/pages_components/CbtQuestions.jsx#L42-L44)
- [subjectUtils.js:190-391](file://src/utils/subjectUtils.js#L190-L391)

### Integration with Scope Resolution
Scope resolution controls which classes and subjects a staff member may access. While subject utilities define canonical subject names, scope utilities provide normalization helpers used for comparisons:
- `normCls` normalizes class names.
- `normSub` normalizes subject names.
- Write guards check whether a staff member may create or update records for a given class and subject.

These helpers are important because class and subject names can vary across tables and user input.

```mermaid
classDiagram
class ScopeHelpers {
+normCls(value) string
+normSub(value) string
+guardWrite(scope, table, rows) object
}
class SubjectUtilities {
+abbreviateSubject(name) string
+expandSubjectAbbreviation(abbr) string
+normalizeSubjectName(name) string
+getStandardRemarks(grade) string[]
+isStandardRemark(remark) boolean
+schoolSubjects : object
}
ScopeHelpers <.. SubjectUtilities : "used alongside for consistent comparisons"
```

**Diagram sources**
- [scope.js:72-77](file://src/utils/scope.js#L72-L77)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)
- [subjectUtils.js:37-63](file://src/utils/subjectUtils.js#L37-L63)
- [subjectUtils.js:164-185](file://src/utils/subjectUtils.js#L164-L185)

**Section sources**
- [scope.js:72-77](file://src/utils/scope.js#L72-L77)
- [scope.js:81-134](file://src/utils/scope.js#L81-L134)

## Dependency Analysis
The following diagram shows how subject utilities depend on and are consumed by other modules.

```mermaid
graph LR
SU["subjectUtils.js"]
R["Result.jsx"]
AK["AcademicsKit.jsx"]
CBT["CbtQuestions.jsx"]
SC["scope.js"]
SU --> R
SU --> AK
SU --> CBT
SC --> AK
SC --> R
```

Observations:
- `subjectUtils.js` has no runtime dependencies beyond JavaScript built-ins.
- Consumers import either the full mapping or derived global subject lists.
- `scope.js` is independent of `subjectUtils.js`, but both contribute to consistent class and subject comparisons.

**Diagram sources**
- [subjectUtils.js:1-392](file://src/utils/subjectUtils.js#L1-L392)
- [Result.jsx:6-95](file://src/pages_components/Result.jsx#L6-L95)
- [AcademicsKit.jsx:7-24](file://src/pages_components/AcademicsKit.jsx#L7-L24)
- [CbtQuestions.jsx:11-44](file://src/pages_components/CbtQuestions.jsx#L11-L44)
- [scope.js:69-77](file://src/utils/scope.js#L69-L77)

**Section sources**
- [subjectUtils.js:1-392](file://src/utils/subjectUtils.js#L1-L392)
- [Result.jsx:6-95](file://src/pages_components/Result.jsx#L6-L95)
- [AcademicsKit.jsx:7-24](file://src/pages_components/AcademicsKit.jsx#L7-L24)
- [CbtQuestions.jsx:11-44](file://src/pages_components/CbtQuestions.jsx#L11-L44)
- [scope.js:69-77](file://src/utils/scope.js#L69-L77)

## Performance Considerations
- Class-to-subject lookup is O(1) after normalization because it uses direct property access on a plain object.
- Normalization performs string operations and map lookups; complexity is dominated by the length of the input and the size of the normalization map.
- Global subject list derivation flattens all class arrays once per consumer; this is acceptable for the current dataset size but should be memoized if recomputed frequently.
- Deduplication in result loading uses a Map keyed by normalized subject names, providing efficient insertion and lookup.

Recommendations:
- Avoid repeated normalization of the same values inside tight loops without caching.
- If the number of classes or subjects grows significantly, consider indexing normalized subject names to a lookup table.
- Keep normalization maps small and focused on high-frequency variations to reduce lookup cost.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

Common issues and resolutions:

1. Subject names do not match expected canonical forms
   - Cause: User input contains typos, extra spaces, or alternate spellings.
   - Resolution: Use `normalizeSubjectName` before storing or comparing subject names.
   - Reference: [subjectUtils.js:164-185](file://src/utils/subjectUtils.js#L164-L185)

2. Abbreviated subjects render incorrectly
   - Cause: Display code expects abbreviations but receives full names, or vice versa.
   - Resolution: Use `abbreviateSubject` for display and `expandSubjectAbbreviation` for conversion back to full names.
   - Reference: [subjectUtils.js:37-63](file://src/utils/subjectUtils.js#L37-L63)

3. Results show missing or duplicate subjects
   - Cause: Stored subjects were not normalized, or defaults were not merged correctly.
   - Resolution: Ensure result loading normalizes stored subjects and merges them with defaults.
   - Reference: [Result.jsx:670-701](file://src/pages_components/Result.jsx#L670-L701)

4. Staff cannot edit a class or subject
   - Cause: Scope assignment does not include the class or subject pair.
   - Resolution: Verify staff assignments and use `mayTeach` or `subjectsOf` from scope context.
   - Reference: [scope.js:57-66](file://src/utils/scope.js#L57-L66)

5. Class or subject comparisons fail across tables
   - Cause: Different formatting between schema fields and UI values.
   - Resolution: Use `normCls` and `normSub` for consistent comparisons.
   - Reference: [scope.js:72-77](file://src/utils/scope.js#L72-L77)

**Section sources**
- [subjectUtils.js:37-63](file://src/utils/subjectUtils.js#L37-L63)
- [subjectUtils.js:164-185](file://src/utils/subjectUtils.js#L164-L185)
- [Result.jsx:670-701](file://src/pages_components/Result.jsx#L670-L701)
- [scope.js:57-77](file://src/utils/scope.js#L57-L77)

## Conclusion
The subject utilities provide a clear, centralized approach to managing academic subjects:
- Canonical subject lists are defined per class level.
- Normalization and abbreviation utilities ensure consistent subject names across the application.
- Consumers derive default subjects for classes and global subject lists for UI components.
- Scope utilities complement subject utilities by enforcing permissions and normalizing comparisons.

There is no explicit core versus elective classification in the current implementation. Classification is effectively achieved by associating subjects with specific class levels and controlling access through scope. To extend the system:
- Add new class keys and subject arrays to the central mapping.
- Extend normalization maps for new subject name variations.
- Update abbreviation mappings if new display codes are required.
- Ensure consumers derive global subject lists from the updated mapping.

[No sources needed since this section summarizes without analyzing specific files]