# Privacy Policy — Open Mermaid for Confluence

**Effective Date:** December 23, 2026  
**Publisher:** Hayden Braxton  
**Source Repository:** https://github.com/haydenbr/mermaid-confluence

## 1. Summary

**Open Mermaid for Confluence** is a free, open-source Atlassian Forge app that renders [Mermaid](https://mermaid.js.org/) diagrams 100% client-side inside your browser.

- **No external servers or storage:** We do not operate any backend servers, databases, or third-party infrastructure.
- **No external data egress:** The app declares zero external network egress permissions in its Forge manifest (`manifest.yml`).
- **No Atlassian REST API scopes:** The app requests zero OAuth 2.0 scopes and does not read, query, or export data from your Confluence site.
- **No analytics, cookies, or tracking:** We do not collect telemetry, usage metrics, personal data, or third-party analytics.
- **Runs on Atlassian:** All static assets are hosted exclusively by Atlassian Forge, and all diagram data stays inside your Confluence instance.

## 2. Data Stored and Processed

When you create or edit a Mermaid diagram on a Confluence page, the app saves only two configuration fields:

- `code` — your raw Mermaid diagram definition text
- `theme` — your selected Mermaid theme name (`default`, `neutral`, `forest`, `dark`, or `base`)

These values are stored **exclusively inside your Confluence page's native macro configuration** via the Atlassian Forge UI Bridge (`view.submit`). Because diagram definitions live inside your Confluence page content:

- They automatically inherit your Confluence site's **access controls, encryption at rest, encryption in transit, backup policies, page version history, and Atlassian Data Residency region**.
- They are never transmitted to Hayden Braxton or any third party.

## 3. Personal Data and GDPR / Privacy Compliance

Open Mermaid for Confluence does not collect, process, log, or store any Personally Identifiable Information (PII), Atlassian account identifiers, email addresses, IP addresses, or Personal Access Tokens (PATs) outside of Atlassian Confluence.

- **Data access, correction, and deletion:** Because all diagram data resides solely within your Confluence pages, site administrators and authorized page editors can view, modify, or delete diagram content directly inside Confluence at any time. Uninstalling the app removes the macro renderer without leaving data on any external system.
- **Sub-processors:** None. The app runs entirely on Atlassian's Forge platform and inside the end user's browser.

## 4. Security

- All Mermaid diagrams are rendered client-side with `securityLevel: 'strict'` enabled to mitigate cross-site scripting (XSS) and script injection.
- The complete source code is publicly auditable at https://github.com/haydenbr/mermaid-confluence under the MIT License.

## 5. Changes to This Policy

If we update this Privacy Policy, we will publish the revised version in this file with an updated effective date.

## 6. Contact

For privacy or security questions, please open an issue at:  
https://github.com/haydenbr/mermaid-confluence/issues
