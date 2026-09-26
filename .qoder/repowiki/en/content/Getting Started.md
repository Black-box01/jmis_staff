# Getting Started

<cite>
**Referenced Files in This Document**
- [package.json](file://package.json)
- [next.config.mjs](file://next.config.mjs)
- [supabaseClient.js](file://src/supabaseClient.js)
- [emailNotificationService.js](file://src/api/emailNotificationService.js)
- [StaffShell.jsx](file://src/components/StaffShell.jsx)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Prerequisites](#prerequisites)
3. [Installation](#installation)
4. [Environment Setup](#environment-setup)
5. [Supabase Project Configuration](#supabase-project-configuration)
6. [Email Service Configuration](#email-service-configuration)
7. [Running the Development Server](#running-the-development-server)
8. [Building for Production](#building-for-production)
9. [Basic Troubleshooting](#basic-troubleshooting)
10. [Conclusion](#conclusion)

## Introduction
This guide helps you set up and run the JMISchool Staff Portal locally. It covers prerequisites, environment configuration (including Supabase and email), running the development server, building for production, and common troubleshooting steps.

## Prerequisites
- Node.js: The project uses Next.js 16 with React 19. Use a recent LTS version of Node.js that supports these versions.
- npm or yarn: Either package manager is supported by the scripts defined in this project.
- A Supabase project with database access configured.
- An email sending service (for example, EmailJS or any backend endpoint at /api/send-email).

[No sources needed since this section provides general guidance]

## Installation
1. Install dependencies using your preferred package manager:
   - With npm:
     - Run: npm install
   - With yarn:
     - Run: yarn install

2. Verify installation:
   - Ensure node_modules exists after installation.
   - Confirm that the following scripts are available: dev, build, start, lint.

**Section sources**
- [package.json:5-10](file://package.json#L5-L10)

## Environment Setup
The application requires several environment variables to connect to Supabase and configure UI links.

Required environment variables:
- NEXT_PUBLIC_SUPABASE_URL: Your Supabase project URL.
- NEXT_PUBLIC_SUPABASE_ANON_KEY: Your Supabase anonymous key.
- NEXT_PUBLIC_ADMIN_URL: Optional admin URL used by the app.
- NEXT_PUBLIC_WEBSITE_URL: Optional school website URL shown in the staff shell.

How to set them:
- Create a file named .env.local in the project root.
- Add the required variables with their values.
- Restart the development server after adding or changing environment variables.

Notes:
- Variables prefixed with NEXT_PUBLIC_ are exposed to the browser.
- The Next.js configuration exposes these variables to the client bundle.

**Section sources**
- [next.config.mjs:3-8](file://next.config.mjs#L3-L8)
- [supabaseClient.js:3-7](file://src/supabaseClient.js#L3-L7)
- [StaffShell.jsx:229-233](file://src/components/StaffShell.jsx#L229-L233)

## Supabase Project Configuration
To integrate with Supabase:
1. Create a Supabase project and obtain:
   - Project URL
   - Anonymous public key
2. Set the environment variables:
   - NEXT_PUBLIC_SUPABASE_URL
   - NEXT_PUBLIC_SUPABASE_ANON_KEY
3. Database schema requirements:
   - The email notification feature reads from a table named jmis_settings with columns:
     - adminEmail
     - additionalemails
   - Ensure these columns exist and contain valid email addresses.

Verification:
- The Supabase client is initialized using the environment variables.
- If the client cannot initialize due to missing variables, the app will fail to connect to Supabase.

**Section sources**
- [supabaseClient.js:1-7](file://src/supabaseClient.js#L1-L7)
- [emailNotificationService.js:24-56](file://src/api/emailNotificationService.js#L24-L56)

## Email Service Configuration
The email notification flow expects an API route at /api/send-email. If this route is not present, emails will fail to send.

What the app does:
- Retrieves recipients from jmis_settings (adminEmail and additional comma-separated emails).
- Sends a POST request to /api/send-email with subject, message, and recipients.
- Expects a JSON response indicating success or failure.

Configuration checklist:
- Implement /api/send-email on your server (Next.js API route).
- Configure your email provider credentials within that route.
- Populate jmis_settings.adminEmail and optionally jmis_settings.additionalemails.

Troubleshooting tips:
- Check console logs for recipient lists and API responses.
- Validate that the /api/send-email endpoint returns a successful JSON response.
- Ensure CORS settings allow requests from the frontend if hosted separately.

**Section sources**
- [emailNotificationService.js:24-56](file://src/api/emailNotificationService.js#L24-L56)
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)

## Running the Development Server
Start the development server:
- With npm:
  - Run: npm run dev
- With yarn:
  - Run: yarn dev

Expected behavior:
- The app compiles and starts a local development server.
- Open the displayed local URL in your browser.

Common issues:
- Port conflicts: If port 3000 is already in use, change it via environment or command-line options.
- Missing environment variables: Ensure .env.local contains all required variables.

**Section sources**
- [package.json:5-10](file://package.json#L5-L10)

## Building for Production
Build the application:
- With npm:
  - Run: npm run build
- With yarn:
  - Run: yarn build

Run the production server:
- With npm:
  - Run: npm start
- With yarn:
  - Run: yarn start

Notes:
- Build outputs optimized assets for production.
- Ensure environment variables are set correctly in the production environment.

**Section sources**
- [package.json:5-10](file://package.json#L5-L10)

## Basic Troubleshooting
- Supabase connection errors:
  - Verify NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are correct.
  - Confirm the Supabase project is active and accessible.
- Email notifications failing:
  - Ensure /api/send-email is implemented and reachable.
  - Check jmis_settings for valid adminEmail and additionalemails.
  - Inspect console logs for recipient arrays and API responses.
- Website link not showing:
  - Ensure NEXT_PUBLIC_WEBSITE_URL is set; the link appears conditionally when provided.
- Linting issues:
  - Run the linter to identify code quality problems before deployment.

**Section sources**
- [supabaseClient.js:3-7](file://src/supabaseClient.js#L3-L7)
- [emailNotificationService.js:70-121](file://src/api/emailNotificationService.js#L70-L121)
- [StaffShell.jsx:229-233](file://src/components/StaffShell.jsx#L229-L233)

## Conclusion
You now have the essential steps to install, configure, and run the JMISchool Staff Portal. Focus on setting up Supabase and the email API route, then verify connectivity and email delivery. For further customization, review the Next.js configuration and environment variables.

[No sources needed since this section summarizes without analyzing specific files]