# Next Steps for AI Agents & Developers

This document serves as a guide for AI agents and developers who continue building the Looply Frontend Onboarding system.

---

## 1. Project Overview & Architecture

We have implemented the **Business Onboarding Flow** based on the onboarding specifications document (`Looply-Frontend-Onboarding-Spec.pdf`). The flow handles two distinct audiences:
1. **Public SME Client**: Enters basic business information and AI training rules (Services, Prices, Tone) via a 2-step wizard.
2. **Looply's White-Glove Team**: Configures the WhatsApp Phone ID, WhatsApp display number, and Meta access token, and triggers the activation call.

### Codebase Map
- **Server-Side API Bridge**: [`src/server/onboard.ts`](file:///C:/Users/pc/dev/web-dev/looply-fe/src/server/onboard.ts)
  - Uses TanStack Start `createServerFn` to execute calls strictly on the server.
  - Keeps the backend secret (`x-looply-secret`) and Meta access tokens hidden from the client browser.
  - Implements **timeout protection (8 seconds)** and **automatic retry-once** behavior for network or timeout issues.
- **Onboarding Form Wizard**: [`src/routes/onboard.tsx`](file:///C:/Users/pc/dev/web-dev/looply-fe/src/routes/onboard.tsx)
  - Interactive multi-step form (Step 1: Basics, Step 2: AI Settings).
  - Features validation (e.g. client-side international country code checking for `owner_phone`).
  - Embeds an expandable "White-Glove Admin Settings" panel that is saved to `localStorage` (so admins don't need to re-type credentials repeatedly).
  - Handles success/error messaging (including duplicate number errors).
- **Admin Dashboard**: [`src/routes/admin.tsx`](file:///C:/Users/pc/dev/web-dev/looply-fe/src/routes/admin.tsx)
  - Lists pending activations (registrations saved by public users without Meta credentials).
  - Lists successfully activated businesses.
  - Allows the admin team to input/pre-fill Meta settings and trigger the activation call.
- **Home/Landing Page**: [`src/routes/index.tsx`](file:///C:/Users/pc/dev/web-dev/looply-fe/src/routes/index.tsx)
  - Simulates the post-checkout screen with links to Onboarding and Admin Portal.

---

## 2. Setup Requirements

To run the application locally or in production:
1. Copy the `.env.example` file (to be created) into a `.env` file in the root directory.
2. Define the `LOOPLY_SECRET` environment variable with the secret obtained from Looply.

```bash
# Start Vite development server
bun --bun run dev
```

---

## 3. Recommended Next Steps

Here are the 3 major next steps for the next AI agent or developer:

### Step 1: Implement Server-Side Persistence (Database Integration)
* **Goal**: Replace the current mock persistence (`localStorage`) used for the Admin Portal lists with a real database.
* **Details**: Since TanStack Start runs server-side, you can integrate a database driver (e.g., PostgreSQL, SQLite via D1, or Prisma) in the server functions to write/read pending and onboarded businesses. This is necessary because `localStorage` is isolated to the admin's device.
* **Location to update**: Create database schemas and rewrite lists loading in [`src/routes/admin.tsx`](file:///C:/Users/pc/dev/web-dev/looply-fe/src/routes/admin.tsx) to call server queries.

### Step 2: Phase 2: Automate Meta Embedded Signup
* **Goal**: Automate the setup of `whatsapp_phone_number_id`, `whatsapp_display_number`, and `meta_access_token`.
* **Details**: Integrate the Meta Embedded Signup SDK. When a user clicks "Connect WhatsApp", it should pop up Meta's OAuth dialog, complete the handshake, retrieve the credentials, and send them directly to the API without requiring Looply's team to manually configure them.
* **Location to update**: Replace the Admin Panel in [`src/routes/onboard.tsx`](file:///C:/Users/pc/dev/web-dev/looply-fe/src/routes/onboard.tsx) with the Meta Embedded Signup SDK script and button handler.

### Step 3: Implement Integration & End-to-End Tests
* **Goal**: Write tests for form validations, the server function bridge, and error responses.
* **Details**: Create Vitest files (e.g., `src/routes/onboard.test.tsx` and `src/server/onboard.test.ts`) using the Vitest configurations. Mock the webhook API call (`https://arcadechamps.app.n8n.cloud/webhook/looply-onboard`) and test validation failures, successful response parsing, timeouts, and automatic retries.
