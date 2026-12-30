import React, { useEffect, useRef, useState } from 'react';
import MermaidDiagram from './MermaidDiagram';
import MermaidEditor from './MermaidEditor';
import { ForgeMacroContext, MacroConfig, parseMacroConfig } from './types';
import './App.css';

type BridgeView = typeof import('@forge/bridge')['view'];

/**
 * Root component for the Confluence Mermaid Chart macro.
 *
 * Forge renders this single Custom UI bundle in two distinct contexts:
 * 1. Macro Configuration Modal (`context.extension.macro.isConfiguring === true`):
 *    Displayed when inserting or editing the macro on a Confluence page.
 *    Renders the side-by-side editor (left: Mermaid code, right: live chart preview)
 *    and persists changes into the macro's built-in config via `view.submit()`.
 *
 * 2. Page View / Editor Canvas (`isConfiguring === false`):
 *    Displayed directly on the Confluence page. Renders only the final
 *    Mermaid SVG chart output with no editor chrome.
 */
function App(): React.ReactElement {
  const bridgeViewRef = useRef<BridgeView | null>(null);
  const [context, setContext] = useState<ForgeMacroContext | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Local-preview fallback state (only used when running `npm start` outside Confluence).
  const [isLocalDev, setIsLocalDev] = useState<boolean>(false);
  const [localMode, setLocalMode] = useState<'edit' | 'view'>('edit');
  const [localConfig, setLocalConfig] = useState<MacroConfig>({
    code: '',
    theme: 'default',
  });

  useEffect(() => {
    let mounted = true;

    // Dynamically import `@forge/bridge` because it throws immediately at module
    // evaluation time if the page is opened outside a Forge/Confluence iframe.
    import('@forge/bridge')
      .then(({ view }) => {
        bridgeViewRef.current = view;
        return view.getContext();
      })
      .then((ctx) => {
        if (!mounted) {
          return;
        }
        setContext(ctx as ForgeMacroContext);
        setIsLoading(false);
      })
      .catch(() => {
        // When opened directly in a browser outside Confluence (e.g. `npm start`),
        // fall back to local preview mode so both Edit and View layouts can be tested.
        if (!mounted) {
          return;
        }
        setIsLocalDev(true);
        setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  if (isLoading) {
    return <div className="mermaid-status">Loading Mermaid chart...</div>;
  }

  // Local browser preview mode for testing both Edit and View layouts outside Confluence.
  if (isLocalDev) {
    return (
      <div className="local-dev-wrapper">
        <div className="local-dev-bar">
          <span>
            <strong>Local Preview Mode</strong> (outside Confluence)
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              setLocalMode((prev) => (prev === 'edit' ? 'view' : 'edit'))
            }
          >
            Switch to {localMode === 'edit' ? 'View Mode' : 'Edit Mode'}
          </button>
        </div>

        {localMode === 'edit' ? (
          <MermaidEditor
            initialCode={localConfig.code}
            initialTheme={localConfig.theme}
            onSave={async (nextConfig) => {
              setLocalConfig(nextConfig);
              setLocalMode('view');
            }}
            onCancel={() => setLocalMode('view')}
          />
        ) : (
          <div className="view-mode-container">
            <MermaidDiagram
              code={localConfig.code}
              theme={localConfig.theme}
              emptyMessage="No Mermaid diagram configured yet."
            />
          </div>
        )}
      </div>
    );
  }

  const extension =
    context &&
    typeof context.extension === 'object' &&
    context.extension !== null
      ? context.extension
      : {};
  const { code: savedCode, theme: savedTheme } = parseMacroConfig(
    extension.config
  );
  const isConfiguring = Boolean(
    extension.macro &&
      typeof extension.macro === 'object' &&
      extension.macro.isConfiguring === true
  );
  const isEditingPage = extension.isEditing === true;

  // EDIT MODE (Macro configuration modal):
  // Show left Mermaid code panel + right live chart preview panel.
  if (isConfiguring) {
    return (
      <MermaidEditor
        initialCode={savedCode}
        initialTheme={savedTheme}
        onSave={async (nextConfig) => {
          // Persist the validated diagram code and theme directly into Confluence's
          // macro configuration. Forge saves this on the page and closes the modal.
          if (!bridgeViewRef.current) {
            throw new Error('Confluence Forge bridge is unavailable.');
          }
          const validatedConfig = parseMacroConfig(nextConfig);
          await bridgeViewRef.current.submit({
            config: validatedConfig,
          });
        }}
        onCancel={() => {
          if (bridgeViewRef.current) {
            bridgeViewRef.current.close();
          }
        }}
      />
    );
  }

  // VIEW MODE (Confluence published page or editor canvas):
  // Simply show the rendered Mermaid chart output.
  return (
    <div className="view-mode-container">
      <MermaidDiagram
        code={savedCode}
        theme={savedTheme}
        emptyMessage={
          isEditingPage
            ? 'No Mermaid chart yet. Click the Edit button on this macro to add Mermaid code.'
            : 'No Mermaid diagram configured.'
        }
      />
    </div>
  );
}

export default App;
