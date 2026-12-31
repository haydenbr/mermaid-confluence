# User Guide — Open Mermaid for Confluence

**Open Mermaid for Confluence** lets your team author and render [Mermaid](https://mermaid.js.org/) diagrams directly inside Confluence Cloud pages—free, open source, and 100% client-side.

## Installation

1. Open the **Atlassian Marketplace** listing for **Open Mermaid for Confluence** (or search for **Open Mermaid for Confluence** in Confluence under **Apps → Find new apps**).
2. Click **Get it now** and select your Confluence Cloud site.
3. Confirm installation. The app requests **zero API scopes** and **zero external network egress**, so no external data connections or third-party accounts are created.

## Adding a Mermaid Diagram to a Confluence Page

1. Open any Confluence page in **Edit** mode.
2. Type `/mermaid` (or click the **+** Insert menu and search for **Mermaid Diagram**).
3. Select **Mermaid Diagram** to open the full-screen split-pane editor.
4. Write or paste Mermaid syntax in the **left panel** (**Mermaid Code**) — or choose a starter template from the **Insert template...** dropdown.
5. Inspect the live SVG output in the **right panel** (**Chart Preview**).
6. Click **Save** to embed the rendered diagram on your Confluence page, then **Publish** or **Update** the page.

## Editor Features

- **Live Split-Pane Preview**: Updates automatically as you type (250ms debounce) with clear syntax error messages if something needs fixing.
- **Draggable Divider**: Drag the vertical splitter between the code editor and preview pane to give more room to wide diagrams or long code lines.
- **Tab Indentation**: Press `Tab` in the editor to insert two spaces without leaving the code textarea.
- **Built-In Themes**: Switch between `Default`, `Neutral`, `Forest`, `Dark`, and `Base` Mermaid themes.
- **Starter Templates**: Quickly scaffold common diagram types:
  - Flowchart
  - Sequence Diagram
  - Class Diagram
  - State Diagram
  - Entity Relationship (ER) Diagram
  - Gantt Chart
    _(All diagram types supported by Mermaid 12.x work directly in the code editor—including pie charts, git graphs, mind maps, timelines, C4 diagrams, architecture diagrams, quadrant charts, and more.)_
- **Smooth Zoom & Pan**:
  - Use the floating bottom-right toolbar (`−`, `100%`, `+`, `Fit`) to inspect large diagrams.
  - Pinch-to-zoom on a trackpad (or `Ctrl` / `Cmd` + mouse wheel) zooms smoothly anchored under your cursor.
  - Click and drag anywhere on an enlarged chart to pan around.

## Page View Behavior

- On published Confluence pages, only the crisp, responsive Mermaid SVG is displayed—no editor toolbars or chrome.
- Diagrams are stored natively inside Confluence's macro configuration, so they automatically work with:
  - Confluence drafts and collaborative editing
  - Page version history and rollback
  - Multiple independent Mermaid diagrams on the same page

## Privacy & Security

- **Runs on Atlassian**: All assets are hosted by Atlassian Forge with zero external servers or egress.
- **Strict Security Mode**: Mermaid renders every diagram with `securityLevel: 'strict'` to prevent script injection and unsafe HTML.
- **Zero Permissions Needed**: The app declares zero OAuth scopes and never accesses your Confluence REST APIs.

See our [Privacy Policy](../PRIVACY.md) and [EULA](../EULA.md) for full details.

## Troubleshooting & FAQ

**Q: My diagram shows a "Diagram syntax error" box.**  
A: Check the error message displayed directly in the preview panel—it points to the exact line or token Mermaid couldn't parse. You can refer to the [Mermaid documentation](https://mermaid.js.org/intro/) for syntax examples.

**Q: Can I edit an existing diagram later?**  
A: Yes. Edit the Confluence page, click the Mermaid diagram macro, and click the pencil (**Edit**) icon on the macro toolbar to reopen the split-pane editor.

**Q: Does this app send my diagram text to an external server?**  
A: No. Everything renders locally in your browser using the bundled Mermaid library, and diagram text is saved only inside your Confluence page.

## Support & Feedback

- **Bug reports & feature requests:** https://github.com/haydenbr/mermaid-confluence/issues
- **Source code (MIT License):** https://github.com/haydenbr/mermaid-confluence
