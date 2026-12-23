# Atlassian Marketplace Submission Kit — Open Mermaid for Confluence

This guide contains everything required to publish **Open Mermaid for Confluence** to `marketplace.atlassian.com` under your personal Atlassian account—including CLI commands, exact listing copy, asset paths, and pre-filled answers for every Marketplace review & security questionnaire.

---

## Phase 1: Push Repository & Verify Public Links

Push your latest changes to `https://github.com/haydenbr/mermaid-confluence` (`main` branch) so all public URLs required by the Marketplace listing resolve cleanly:

| Field | URL |
|---|---|
| **Documentation URL** | `https://github.com/haydenbr/mermaid-confluence/blob/main/docs/USER_GUIDE.md` |
| **Privacy Policy URL** | `https://github.com/haydenbr/mermaid-confluence/blob/main/PRIVACY.md` |
| **EULA / Terms of Service URL** | `https://github.com/haydenbr/mermaid-confluence/blob/main/EULA.md` |
| **Support / Issue Tracker URL** | `https://github.com/haydenbr/mermaid-confluence/issues` |
| **Source Code URL** | `https://github.com/haydenbr/mermaid-confluence` |

---

## Phase 2: Register & Deploy Under Your Personal Atlassian Account

> **Why a personal account?** Your current Forge CLI login (`hayden.braxton@flocksafety.com`) and app ID belong to Developer Space `hayden-braxton-flock-dev`. Publishing a Developer Space to Marketplace permanently makes that space's name and contact email public and creates a Marketplace Partner profile that cannot be unpublished.

1. **Create an Atlassian API Token** for your **personal** Atlassian account at https://id.atlassian.com/manage-profile/security/api-tokens.
2. **Switch Forge CLI to your personal Atlassian account**:
   ```bash
   forge logout
   forge login
   forge whoami
   ```
3. **Register this repository as a new Forge app** inside your personal Developer Space (this replaces `app.id` in `manifest.yml` with a brand-new App ID owned by your personal account):
   ```bash
   forge register "Open Mermaid for Confluence"
   ```
   *(Commit the updated `manifest.yml` app ID if you want the repo to track your personal production app ID.)*
4. **Build, lint, and deploy to `production`**:
   ```bash
   cd static/mermaid-editor && npm run typecheck && npm run build
   cd ../..
   forge lint
   forge deploy --non-interactive -e production
   ```
5. **Confirm Runs on Atlassian eligibility on `production`**:
   ```bash
   forge eligibility --non-interactive -e production
   ```
   Expected output: `The version of your app [...] that's deployed to [production] is eligible for the Runs on Atlassian program.`
6. **Sanity-test on a personal/free Confluence Cloud dev site**:
   ```bash
   forge install --non-interactive --site <your-personal-site>.atlassian.net --product confluence --environment production
   ```
   Open a Confluence page, type `/mermaid`, insert **Mermaid Diagram**, test editing/themes/zoom/saving, and publish the page.

---

## Phase 3: Enable Distribution & Publish Your Developer Space

1. Open the **Atlassian Developer Console**: https://developer.atlassian.com/console/myapps/ (logged in with your personal Atlassian account).
2. **Set up your Developer Space** (Settings → Developer Space):
   - Set **Developer Space profile name** to `Hayden Braxton` (this becomes your public Marketplace Partner name; once published, it is edited via Marketplace).
   - Set up a **Billing account** and provide **billing consent** (required by Forge before a Developer Space can be published to Marketplace, even for free apps; standard Forge free-tier allowances apply).
   - Under **Make public on Marketplace**, click **Review & publish**, accept the **Atlassian Marketplace Partner Agreement**, and click **Accept & publish**.
3. **Enable Sharing on the Forge app**:
   - Open **Open Mermaid for Confluence** in Developer Console → **Distribution** → **Edit**.
   - Select **Sharing** *(must be **Sharing**, not "Not sharing" or "Sharing within organization")*.
   - Fill in the distribution app details (Privacy Policy, Terms, Support URLs from Phase 1) and click **Save changes**.
4. **Register on Atlassian Developer Community** (required by App Approval Guidelines):
   - Log in at https://community.developer.atlassian.com/ with the same personal Atlassian account at least once so your partner contact is registered.

---

## Phase 4: Create the Marketplace Listing

Open https://marketplace.atlassian.com/manage/apps/create (logged into your personal Atlassian account):

1. **Vendor**: Select `Hayden Braxton` (must match the published Developer Space where your Forge app lives).
2. **Framework**: Select **Forge** → choose **Open Mermaid for Confluence** from the **Choose a Forge app** dropdown.
3. **Pricing**: Select **Free** (License type: **MIT License** / Open Source).
4. **Compatibility**: Automatically detected as **Confluence Cloud** from `manifest.yml`.

### Listing Metadata (Copy & Paste)

- **App Name** *(27 / 60 chars)*:
  ```text
  Open Mermaid for Confluence
  ```
- **Tagline** *(127 / 130 chars)*:
  ```text
  Author and render Mermaid diagrams in Confluence with live preview, themes, and zoom — 100% client-side, free, and open source.
  ```
- **Summary** *(242 / 250 chars)*:
  ```text
  Create flowcharts, sequence, class, state, ER, and Gantt diagrams directly inside Confluence pages. Features a split-pane live editor, 5 themes, starter templates, and zoom/pan. Runs on Atlassian with zero external egress and zero API scopes.
  ```
- **More Details** *(under 1000 chars)*:
  ```text
  Turn plain-text Mermaid definitions into crisp, versioned diagrams directly inside your Confluence Cloud pages — with no paid subscriptions, external accounts, or third-party servers.

  Why teams use Open Mermaid for Confluence:
  • Fast diagram authoring: Write or paste Mermaid code on the left and watch the SVG preview update live on the right, with Tab indentation and a draggable split divider.
  • Built for complex diagrams: Smooth trackpad pinch-to-zoom, toolbar zoom controls (Fit / 100% / + / −), and click-and-drag panning make large architectures easy to inspect.
  • Ready out of the box: Includes 6 starter templates (Flowchart, Sequence, Class, State, ER, Gantt), 5 built-in themes (Default, Neutral, Forest, Dark, Base), and support for all Mermaid 12.x diagram types.
  • Enterprise-friendly trust posture: Runs on Atlassian with zero external egress, zero OAuth scopes, Mermaid strict security mode, and native Confluence page-history storage.
  • Free & open source: MIT licensed and publicly auditable on GitHub.
  ```
- **Categories**: `Diagramming`, `Documentation` (select matching Marketplace categories in the form).
- **Support Details**:
  - Support URL: `https://github.com/haydenbr/mermaid-confluence/issues`
  - Support note: `Community-supported via GitHub Issues (best-effort response within 5 business days).`

### Visual Assets (Ready to Upload from `marketplace/assets/`)

| Marketplace Field | File | Dimensions | Alt Text / Caption |
|---|---|---|---|
| **Partner Logo** | `marketplace/assets/partner-logo.png` | 144×144 px | `Hayden Braxton partner logo` |
| **App Logo** | `marketplace/assets/app-logo.png` | 144×144 px | `Open Mermaid for Confluence logo` |
| **App Banner** | `marketplace/assets/app-banner.png` | 1120×548 px | `Open Mermaid for Confluence banner showing a Mermaid diagram editor` |
| **Screenshot 1** | `marketplace/assets/screenshot-1-editor.png` | 1840×900 px | *Caption:* `Side-by-side Mermaid editor with live SVG preview, draggable split divider, starter templates, and zoom controls.` |
| **Screenshot 2** | `marketplace/assets/screenshot-2-page-view.png` | 1840×900 px | *Caption:* `Clean, responsive Mermaid SVG rendered directly on a published Confluence page with zero editor clutter.` |
| **Screenshot 3** | `marketplace/assets/screenshot-3-themes.png` | 1840×900 px | *Caption:* `Switch between Default, Neutral, Forest, Dark, and Base Mermaid themes with smooth zoom and drag-to-pan.` |
| **Highlight 1 Image** | `marketplace/assets/highlight-1-editor.png` | 580×330 px | *Title:* `Live Split-Pane Mermaid Editor` · *Summary:* `Write Mermaid syntax on the left and see instant SVG updates on the right. Resize the split divider, indent with Tab, zoom smoothly with pinch or buttons, and click-and-drag to pan large diagrams.` |
| **Highlight 2 Image** | `marketplace/assets/highlight-2-diagrams.png` | 580×330 px | *Title:* `Starter Templates & Built-In Themes` · *Summary:* `Start fast with built-in templates for Flowcharts, Sequence, Class, State, ER, and Gantt charts, plus all Mermaid diagram types and 5 themes (Default, Neutral, Forest, Dark, Base).` |
| **Highlight 3 Image** | `marketplace/assets/highlight-3-security.png` | 580×330 px | *Title:* `100% Client-Side & Runs on Atlassian` · *Summary:* `Every diagram renders strictly inside your browser using Mermaid strict security mode. Zero external servers, zero OAuth scopes, zero telemetry, and native Confluence page-history storage.` |

---

## Phase 5: Complete Security & Privacy Questionnaires

### A. Privacy & Security Tab (Mandatory for Cloud Apps)

Open **Manage partner account → Open Mermaid for Confluence → Privacy and Security**:

| Question | Answer |
|---|---|
| Does your app store End-User Data outside of Atlassian products and services? | **No** |
| Does your app process End-User Data outside of Atlassian products and services or outside of the end-user's browser? | **No** |
| Does your app log End-User Data? | **No** |
| Does your app process and/or store End-User Data in logs outside of Atlassian products and services? | **No** |
| Does your app expose any remote REST APIs for integration with other tools? | **No** |
| Does your app share End-User Data with any third party entities (e.g. sub-processors)? | **No** |
| Does your app share logs that include End-User Data with any third-party entities? | **No** |
| Does your app require end users to provide Atlassian Personal Access Tokens (PATs)? | **No** |
| **Permission / Scope justification** | `This app requests zero Atlassian OAuth 2.0 API scopes and declares zero external egress domains. Its only manifest permission is permissions.content.styles: ['unsafe-inline'], which is required by Mermaid's client-side SVG renderer (which embeds scoped <style> blocks inside generated SVGs) and dynamic inline sizing for the zoom/pan preview container.` |

Click **Save and preview** → **Submit and publish**.

### B. Forge App Security Questionnaire (During Approval)

| # | Question | Recommended Answer |
|---|---|---|
| 1 | Does your Forge app functionality include user interactions? | **Yes** |
| 1a | If yes, does your app use `asUser()` where applicable? | **Yes** *(or N/A — the app makes zero backend or REST API calls; macro config is persisted only via `@forge/bridge` `view.submit()` in the active user's Confluence editor session)* |
| 2 | Does your app use Forge remote? | **No** |
| 3 | Before invoking calls using `asApp()` on user-specific actions, do you check permissions? | **Not Applicable** *(the app has no backend resolvers and never calls `asApp()`)* |
| 4 | Does your Forge app use web triggers? | **No** |
| 5 | Does your Forge app use display conditions? | **No** |
| 6 | Does your Forge app egress data to external hosts? | **No** |
| 7 | Does your Forge app adhere to the principle of least privilege? | **Yes** *(0 OAuth scopes, 0 external egress)* |
| 8 | Does your app log sensitive information (PII, credentials, tokens, API keys) in Forge logs? | **No** |
| 9 | Have you implemented controls to validate and sanitize all user inputs? | **Yes** |
| 9a | Explain input validations implemented | `Mermaid is initialized with securityLevel: 'strict' (which sanitizes diagram definitions via DOMPurify and strips executable scripts/event handlers before SVG output) and suppressErrorRendering: true. Theme selection is strictly constrained to Mermaid's built-in theme enum ('default', 'neutral', 'forest', 'dark', 'base'). The app runs inside Forge's sandboxed Custom UI iframe with strict CSP (no unsafe-eval, no external scripts/connect/frames) and performs no backend queries or URL fetches.` |
| 10 | Did you review 3rd-party dependencies for vulnerabilities using automated tools, and do you plan to keep them up to date? | **Yes** *(verified via `npm audit` with 0 vulnerabilities prior to release; dependencies are pinned and periodically audited)* |
| 11 | Does your app collect Atlassian user account credentials (passwords/API tokens)? | **No** |
| 12 | Does your app collect any 3rd party service's credentials or tokens? | **No** |
| 13 | Does your app expose any secrets in plain text in URLs, source code, or repositories? | **No** |
| 14 | Do you perform vulnerability scans and review results? | **Yes** → select **Software composition analysis (SCA)** (`npm audit`) and **Static application security testing (SAST)** (`forge lint` + TypeScript strict type checking) |
| 15 | Have you read Atlassian's Marketplace Security Bug Fix policy? | **Yes** *(review at https://developer.atlassian.com/platform/marketplace/security-bugfix-policy/)* |
| 16 | Do you plan to notify customers and Atlassian in case of a security incident or critical vulnerability? | **Yes** |

### C. Partner Verification (KYC / KYB) & Partner Security Questionnaire

After you submit the app, Atlassian automatically opens two ECOHELP tickets:
1. **Partner Verification ticket** (one-time requirement, ~2–3 business days):
   - Complete the **Identity Information Collection** form attached to the ticket within 14 days (select **Sole Proprietor** if publishing as an individual without an LLC/corp, using your personal tax ID and address).
   - Complete the **Partner Security Questionnaire** (informational; answer honestly for your development workstation—FDE/FileVault, OS patching, MFA on GitHub & Atlassian accounts).
   - Complete **Stripe Identity** verification on your phone (driver's license/passport + selfie).
2. **App Approval ticket** (~5–10 business days):
   - Automated **Ecoscanner** vulnerability check runs automatically (our dependencies are audited to 0 vulnerabilities).
   - A Marketplace reviewer tests installing and using the macro in Confluence Cloud and checks listing guidelines, Privacy Policy, EULA, and User Guide.
   - Monitor email / ECOHELP comments in case the reviewer asks a follow-up question.
