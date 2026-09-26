# Email Notification Service

<cite>
**Referenced Files in This Document**
- [emailNotificationService.js](file://src/api/emailNotificationService.js)
- [Result.jsx](file://src/pages_components/Result.jsx)
- [CbtQuestions.jsx](file://src/pages_components/CbtQuestions.jsx)
- [package.json](file://package.json)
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
10. [Appendices](#appendices)

## Introduction
This document describes the email notification service used by the staff application to send operational and academic notifications. It explains how recipients are resolved, how emails are composed and sent, where configuration is expected, and how errors are handled. It also clarifies current integration points with EmailJS and outlines recommended improvements for template management, delivery reliability, and security.

## Project Structure
The email notification capability is implemented as a client-side utility that:
- Resolves recipients from Supabase settings
- Composes subject and message content
- Sends an HTTP POST to a Next.js API route for delivery
- Returns structured results for success or failure

```mermaid
graph TB
A["Pages (Result.jsx, CbtQuestions.jsx)"] --> B["emailNotificationService.js"]
B --> C["Supabase jmis_settings<br/>adminEmail, additionalemails"]
B --> D["Next.js API Route /api/send-email"]
D --> E["Email Provider (e.g., EmailJS)"]
```

**Diagram sources**
- [emailNotificationService.js:24-56](file://src/api/emailNotificationService.js#L24-L56)
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)
- [Result.jsx:1360-1490](file://src/pages_components/Result.jsx#L1360-L1490)
- [CbtQuestions.jsx:580-720](file://src/pages_components/CbtQuestions.jsx#L580-L720)

**Section sources**
- [emailNotificationService.js:1-127](file://src/api/emailNotificationService.js#L1-L127)
- [Result.jsx:1360-1490](file://src/pages_components/Result.jsx#L1360-L1490)
- [CbtQuestions.jsx:580-720](file://src/pages_components/CbtQuestions.jsx#L580-L720)

## Core Components
- Recipient resolution: Reads admin and additional emails from Supabase settings table and returns a deduplicated list.
- Admin email helper: Extracts the primary admin email from the recipient list.
- Email sender: Accepts subject, message, and optional recipients; resolves recipients if not provided; posts to /api/send-email; returns a result object indicating success/failure and includes provider-specific identifiers when available.

Key responsibilities:
- Centralize recipient discovery so UI components do not hardcode addresses.
- Normalize input to ensure recipients are always arrays before sending.
- Provide consistent error handling and logging across all callers.

**Section sources**
- [emailNotificationService.js:24-67](file://src/api/emailNotificationService.js#L24-L67)
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)

## Architecture Overview
The service follows a simple request-response flow:
1. UI triggers a notification action (e.g., upload result, update/delete CBT question).
2. The page calls sendEmailNotification with subject, message, and optional recipients.
3. If recipients are omitted, the service queries Supabase for configured recipients.
4. The service POSTs to /api/send-email with payload { subject, message, recipients }.
5. The API route uses an email provider (such as EmailJS) to deliver the message and returns a response with messageId on success.
6. The UI handles success or failure based on the returned result.

```mermaid
sequenceDiagram
participant UI as "UI Page"
participant Svc as "emailNotificationService"
participant DB as "Supabase jmis_settings"
participant API as "/api/send-email"
participant EP as "Email Provider"
UI->>Svc : sendEmailNotification(subject, message, recipients?)
alt recipients not provided
Svc->>DB : select adminEmail, additionalemails
DB-->>Svc : recipients[]
end
Svc->>API : POST { subject, message, recipients }
API->>EP : Send email
EP-->>API : messageId
API-->>Svc : { success, messageId }
Svc-->>UI : { success, messageId } | { success, error, details }
```

**Diagram sources**
- [emailNotificationService.js:24-56](file://src/api/emailNotificationService.js#L24-L56)
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)

## Detailed Component Analysis

### Recipient Management
- Source of truth: Supabase table jmis_settings with fields adminEmail and additionalemails.
- Resolution logic:
  - Fetches a single settings row.
  - Adds adminEmail if present.
  - Splits additionalemails by comma, trims whitespace, filters empty entries, and adds them to the list.
  - Returns null if no recipients are found; otherwise returns an array of strings.
- Admin email helper: Returns the first recipient if available.

Notes:
- No class-based distribution is implemented in this service. Distribution is either explicit recipients passed by the caller or global recipients from settings.
- Duplicate emails can be introduced if both adminEmail and additionalemails contain the same address; consider adding deduplication at the service layer.

**Section sources**
- [emailNotificationService.js:24-67](file://src/api/emailNotificationService.js#L24-L67)

### Email Composition and Delivery
- Composition:
  - Subject and message are supplied by the calling component.
  - Message length is logged for diagnostics.
- Delivery:
  - Uses fetch to POST to /api/send-email with JSON body containing subject, message, and recipients.
  - On success, returns { success: true, messageId }.
  - On non-OK response, returns { success: false, error, details }.
  - On network or parsing errors, returns { success: false, error: error.message }.

Important:
- The actual provider integration (e.g., EmailJS) resides in the server-side API route /api/send-email, which is not included in this repository snapshot. Ensure that route is implemented to handle EmailJS or another provider securely.

**Section sources**
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)

### Usage in Pages
- Result page:
  - Sends notifications for new result uploads, updates, and publication.
  - Can pass explicit recipients or rely on configured recipients.
- CBT Questions page:
  - Sends notifications on delete and update operations.
  - Builds detailed messages including question lists and metadata.

Examples of usage patterns:
- Hardcoded recipients for specific workflows (e.g., test accounts).
- Dynamic recipients via settings when none are provided.

**Section sources**
- [Result.jsx:1360-1490](file://src/pages_components/Result.jsx#L1360-L1490)
- [CbtQuestions.jsx:580-720](file://src/pages_components/CbtQuestions.jsx#L580-L720)

### Error Handling Patterns
- Missing recipients: Logs a warning and returns a failure result without attempting delivery.
- Network or API errors: Caught and returned as structured failures with error messages.
- Non-OK responses: Propagates provider error and details back to the caller.
- Callers should surface user-friendly feedback (e.g., toast warnings) while preserving logs for debugging.

Recommended enhancements:
- Add retry logic with exponential backoff for transient failures.
- Implement idempotency keys to avoid duplicate sends on retries.
- Persist failed attempts to an audit log for later review.

**Section sources**
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)

### Template Management
Current state:
- Templates are not managed centrally. Each page composes its own subject and message inline.

Recommendations:
- Introduce a templates module that maps notification types to predefined subjects and message bodies.
- Support dynamic variables (e.g., student name, class, term) to reduce duplication and improve consistency.
- Store templates in Supabase or a config file to allow non-developer updates.

Example mapping:
- result_upload -> subject + message template with placeholders
- result_update -> subject + message template with placeholders
- result_publish -> subject + message template with placeholders
- cbt_question_delete/update -> subject + message template with placeholders

[No sources needed since this section proposes future improvements]

### Configuration Requirements for EmailJS
- Dependencies: The project includes @emailjs/browser in dependencies.
- Integration point: The client service does not call EmailJS directly; it delegates to /api/send-email. Therefore, EmailJS credentials and template IDs should be configured in the server-side API route.
- Required setup in /api/send-email:
  - Initialize EmailJS with public key.
  - Use template ID(s) and parameters for each notification type.
  - Validate and sanitize inputs before sending.
  - Return a standardized response including messageId.

Security considerations:
- Do not expose EmailJS private keys or secrets to the client.
- Validate recipients and message content server-side.
- Enforce rate limiting and quotas per user or IP.

**Section sources**
- [package.json:11-13](file://package.json#L11-L13)
- [emailNotificationService.js:91-102](file://src/api/emailNotificationService.js#L91-L102)

### Supported Notification Types
Observed in code:
- Result notifications:
  - New result uploaded
  - Result updated
  - Result published
- CBT question notifications:
  - Question deleted
  - Question updated

These are triggered by specific actions in the Result and CBT pages and use the shared service for delivery.

**Section sources**
- [Result.jsx:1360-1490](file://src/pages_components/Result.jsx#L1360-L1490)
- [CbtQuestions.jsx:580-720](file://src/pages_components/CbtQuestions.jsx#L580-L720)

### Recipient Management Details
- Global recipients:
  - adminEmail and additionalemails from jmis_settings.
- Explicit recipients:
  - Callers may pass an array of email addresses to override defaults.
- Class-based distribution:
  - Not currently implemented. To add, extend getEmailRecipients to accept a class filter and query a classes-to-emails mapping table.

Best practices:
- Deduplicate recipients before sending.
- Normalize email addresses (lowercase, trim).
- Validate email format server-side.

**Section sources**
- [emailNotificationService.js:24-67](file://src/api/emailNotificationService.js#L24-L67)

## Dependency Analysis
- Client-side dependency:
  - @emailjs/browser is listed as a dependency but is not used by the emailNotificationService. It may be used elsewhere or intended for future direct client-side sending.
- Internal dependencies:
  - emailNotificationService depends on Supabase for recipient resolution.
  - Depends on Next.js API route /api/send-email for delivery.
- External dependencies:
  - Email provider (e.g., EmailJS) integrated within the API route.

```mermaid
graph LR
Pkg["@emailjs/browser"] -.not used by service.-> Svc["emailNotificationService"]
Svc --> Supa["Supabase jmis_settings"]
Svc --> API["/api/send-email"]
API --> EP["Email Provider"]
```

**Diagram sources**
- [package.json:11-13](file://package.json#L11-L13)
- [emailNotificationService.js:24-56](file://src/api/emailNotificationService.js#L24-L56)
- [emailNotificationService.js:91-102](file://src/api/emailNotificationService.js#L91-L102)

**Section sources**
- [package.json:11-13](file://package.json#L11-L13)
- [emailNotificationService.js:24-121](file://src/api/emailNotificationService.js#L24-L121)

## Performance Considerations
- Avoid redundant recipient lookups by caching settings in memory for the session when appropriate.
- Batch multiple notifications into a single API call if supported by the provider.
- Minimize payload size by using concise subjects and templated messages.
- Implement server-side rate limiting to protect against abuse.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No recipients configured:
  - Symptom: Warning logged and failure returned.
  - Fix: Ensure jmis_settings has adminEmail or additionalemails populated.
- API route missing or misconfigured:
  - Symptom: Network error or non-OK response.
  - Fix: Implement /api/send-email and configure EmailJS credentials and templates.
- Invalid email addresses:
  - Symptom: Provider rejects addresses.
  - Fix: Validate and normalize emails before sending.
- Duplicate recipients:
  - Symptom: Multiple identical emails delivered.
  - Fix: Deduplicate recipients in the service.

Operational tips:
- Log messageId on successful sends for traceability.
- Capture and store error details for failed deliveries.
- Surface user-facing messages while keeping technical details in logs.

**Section sources**
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)

## Conclusion
The email notification service centralizes recipient resolution and provides a consistent interface for sending notifications from UI components. While templates and provider integration are not fully centralized in this snapshot, the architecture supports easy extension to include robust template management, reliable delivery with retries, and enhanced security controls. Implementing the /api/send-email route with EmailJS and adopting the recommendations above will complete a production-ready notification system.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Example Workflows

#### Sending a Result Upload Notification
- Trigger: After saving or updating results.
- Inputs: Subject, message with student/class/term/scores, optional recipients.
- Flow: Call sendEmailNotification; handle success or failure; show user feedback.

**Section sources**
- [Result.jsx:1360-1490](file://src/pages_components/Result.jsx#L1360-L1490)
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)

#### Sending a CBT Question Update/Delete Notification
- Trigger: When a CBT question is created, updated, or deleted.
- Inputs: Subject and detailed message including question metadata.
- Flow: Call sendEmailNotification; handle outcome; refresh UI.

**Section sources**
- [CbtQuestions.jsx:580-720](file://src/pages_components/CbtQuestions.jsx#L580-L720)
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)

### Security Checklist
- Never embed secrets (EmailJS private keys) in client code.
- Validate and sanitize all inputs server-side.
- Restrict who can trigger notifications (role-based checks).
- Rate limit and monitor for abuse.
- Protect sensitive data in messages (avoid PII unless necessary and consented).

[No sources needed since this section provides general guidance]