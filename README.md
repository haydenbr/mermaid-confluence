# Open Mermaid for Confluence

A free, open-source Confluence Cloud Forge macro for authoring and rendering [Mermaid](https://mermaid.js.org/) diagrams directly inside Confluence pages. All diagram rendering runs 100% client-side in the browser with Mermaid's `strict` security mode, zero API scopes, and zero external egress (**Runs on Atlassian** eligible).

It's almost 2027. Every other wiki app or authoring tool has native support for mermaid charts. Confluence does not. Existing plugins require payment, signin, or other hurdles. Mermaid chart authoring in Confluence should be easy, open, and free. In the post-LLM age, we can have the tools that we want.

This plugin was shamelessly LLM-generated. The actual job that it does is not that complex. Mermaid itself does all of the heavy-lifting. This plugin just glues the mermaid package to the Forge interface.

## Documentation & Policies

- [User Guide](docs/USER_GUIDE.md)
- [Privacy Policy](PRIVACY.md)
- [End User License Agreement (EULA)](EULA.md)
- [Support & Issue Tracker](https://github.com/haydenbr/mermaid-confluence/issues)
- [Atlassian Marketplace Submission Kit](docs/MARKETPLACE_SUBMISSION.md)

## Features

- **Page View Mode**: Renders only the clean, responsive Mermaid SVG chart output on the Confluence page.
- **Page Edit Mode (Macro Configuration)**: Opens a side-by-side two-panel editor with a draggable vertical divider:
  - **Left panel**: Monospace Mermaid code editor with `Tab` indentation.
  - **Right panel**: Live chart preview with theme selector (`default`, `neutral`, `forest`, `dark`, `base`), starter templates (Flowchart, Sequence, Class, State, ER, Gantt), smooth zoom controls (`−`, `100%`, `+`, `Fit`, and trackpad pinch), and click-and-drag panning.
- **Native Macro Persistence**: Saves diagram code and theme directly in the Confluence macro's configuration via `@forge/bridge` (`view.submit`), so diagrams work automatically with drafts, page history, and multiple charts per page.

## Quick start

Both npm projects use the public npm registry through their project-specific
`.npmrc` files. Environment variables, command-line options, or scoped registry
settings can override that configuration. Direct dependencies are pinned to exact
versions, and npm saves new dependencies with exact versions by default.

For VS Code IntelliSense, open a TypeScript file, run **TypeScript: Select
TypeScript Version**, and choose **Use Workspace Version**. This uses the
editor's installed TypeScript version.

The frontend uses Vite and requires Node.js 20.19.x or 22.12 and later.

1. Install frontend dependencies:
   ```bash
   cd static/mermaid-editor && npm install
   ```

2. Typecheck and build the frontend bundle:
   ```bash
   cd static/mermaid-editor && npm run typecheck && npm run build
   ```

3. Lint the Forge app from the repository root:
   ```bash
   forge lint
   ```

4. Deploy to your development environment:
   ```bash
   forge deploy --non-interactive -e development
   ```

5. Install (or upgrade if already installed, since `permissions.content.styles` was added) on your Confluence site:
   ```bash
   forge install --non-interactive --site <your-site>.atlassian.net --product confluence --environment development
   ```
   *(Add `--upgrade` if the app is already installed on your site.)*

## Local UI preview

You can preview both Edit Mode and View Mode locally in a browser outside Confluence:
```bash
cd static/mermaid-editor && npm start
```

## License

[MIT](LICENSE)

