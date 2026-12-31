import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import {
  DiagramCodeSchema,
  DiagramSize,
  DiagramSizeSchema,
  MermaidTheme,
  MermaidThemeSchema,
} from './types';

// Counter used to generate unique DOM IDs for every mermaid.render() call.
// Mermaid requires a unique element ID each time it renders an SVG.
let renderCounter = 0;

export interface MermaidDiagramProps {
  /** The Mermaid diagram syntax to render. */
  code: string;
  /** Mermaid theme ('default', 'neutral', 'dark', 'forest', 'base'). */
  theme?: MermaidTheme;
  /** Message displayed when `code` is empty. */
  emptyMessage?: string;
  /** Optional explicit zoom multiplier (used in the editor preview pane). */
  zoom?: number | null;
  /** Callback invoked with the SVG's natural viewBox dimensions once measured. */
  onNaturalSize?: (size: DiagramSize | null) => void;
}

/**
 * Renders a Mermaid diagram string as an SVG inside a responsive container.
 *
 * Security note: Mermaid is initialized with `securityLevel: 'strict'` so that
 * user-supplied diagram definitions cannot inject executable scripts or unsafe
 * HTML into the Confluence page.
 */
function MermaidDiagram({
  code,
  theme = 'default',
  emptyMessage = 'No Mermaid diagram configured.',
  zoom = null,
  onNaturalSize,
}: MermaidDiagramProps): React.ReactElement {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [naturalSize, setNaturalSize] = useState<DiagramSize | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isRendering, setIsRendering] = useState<boolean>(false);

  const safeCode = typeof code === 'string' ? code : '';
  const safeTheme: MermaidTheme = MermaidThemeSchema.catch('default').parse(
    theme
  );

  useEffect(() => {
    // Reject inputs exceeding `MAX_DIAGRAM_CODE_LENGTH` via Zod before calling
    // `.trim()` or `mermaid.render()` (which runs frontmatter/directive parsing
    // prior to Mermaid's internal `maxTextSize` check).
    const codeValidation = DiagramCodeSchema.safeParse(safeCode);
    if (!codeValidation.success) {
      setSvgMarkup('');
      setNaturalSize(null);
      setErrorMessage(
        codeValidation.error.issues[0]?.message ??
          'Invalid Mermaid diagram input.'
      );
      setIsRendering(false);
      if (onNaturalSize) {
        onNaturalSize(null);
      }
      return;
    }

    const trimmedCode = codeValidation.data.trim();

    // If there is no diagram code yet, clear any previous SVG or error state.
    if (!trimmedCode) {
      setSvgMarkup('');
      setNaturalSize(null);
      setErrorMessage(null);
      setIsRendering(false);
      if (onNaturalSize) {
        onNaturalSize(null);
      }
      return;
    }

    // Track whether this effect run is still active so rapid edits never let an
    // older async render overwrite a newer one.
    let cancelled = false;
    setIsRendering(true);

    // Re-initialize Mermaid with the selected theme and strict security mode
    // before rendering. `suppressErrorRendering: true` prevents Mermaid from
    // appending raw error SVGs directly to document.body on syntax mistakes.
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      suppressErrorRendering: true,
      theme: safeTheme,
    });

    renderCounter += 1;
    const diagramId = `mermaid-diagram-${renderCounter}`;

    mermaid
      .render(diagramId, trimmedCode)
      .then(({ svg }) => {
        if (cancelled) {
          return;
        }
        setSvgMarkup(svg);
        setErrorMessage(null);
        setIsRendering(false);
      })
      .catch((err: unknown) => {
        if (cancelled) {
          return;
        }
        // Clean up any temporary element Mermaid may have left in the DOM.
        const strayElement = document.getElementById(`d${diagramId}`);
        if (strayElement && strayElement.parentNode) {
          strayElement.parentNode.removeChild(strayElement);
        }

        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Unable to parse Mermaid diagram syntax.';
        setErrorMessage(message);
        setIsRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [safeCode, safeTheme, onNaturalSize]);

  // Measure the SVG's natural viewBox dimensions after it is inserted into the DOM
  // so parent components (like the editor preview) can calculate Fit/100% zoom accurately.
  useEffect(() => {
    if (!svgMarkup || !containerRef.current) {
      return;
    }

    const svgEl = containerRef.current.querySelector('svg');
    if (!svgEl) {
      return;
    }

    let width = 0;
    let height = 0;

    if (
      svgEl.viewBox &&
      svgEl.viewBox.baseVal &&
      svgEl.viewBox.baseVal.width > 0 &&
      svgEl.viewBox.baseVal.height > 0
    ) {
      width = svgEl.viewBox.baseVal.width;
      height = svgEl.viewBox.baseVal.height;
    } else {
      const rect = svgEl.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
    }

    const parsedSize = DiagramSizeSchema.safeParse({ width, height });
    if (parsedSize.success) {
      setNaturalSize(parsedSize.data);
      if (onNaturalSize) {
        onNaturalSize(parsedSize.data);
      }
    }
  }, [svgMarkup, onNaturalSize]);

  const renderCodeValidation = DiagramCodeSchema.safeParse(safeCode);
  if (renderCodeValidation.success && !renderCodeValidation.data.trim()) {
    return <div className="mermaid-empty">{emptyMessage}</div>;
  }

  // When an explicit zoom factor is provided (e.g. inside the editor preview),
  // size the container to the exact scaled vector dimensions so scrolling and
  // drag-to-pan match the chart bounds with razor-sharp SVG rendering.
  const scaledStyle: React.CSSProperties | undefined =
    zoom && naturalSize
      ? {
          width: `${Math.max(1, Math.round(naturalSize.width * zoom))}px`,
          height: `${Math.max(1, Math.round(naturalSize.height * zoom))}px`,
        }
      : undefined;

  return (
    <div
      className={`mermaid-diagram-wrapper ${
        scaledStyle ? 'mermaid-diagram-scaled' : ''
      }`}
    >
      {errorMessage && (
        <div className="mermaid-error" role="alert">
          <div className="mermaid-error-title">Diagram syntax error</div>
          <pre className="mermaid-error-details">{errorMessage}</pre>
        </div>
      )}

      {!errorMessage && isRendering && !svgMarkup && (
        <div className="mermaid-status">Rendering diagram...</div>
      )}

      {/* Render the sanitized SVG output generated by Mermaid in strict mode. */}
      {svgMarkup && !errorMessage && (
        <div
          ref={containerRef}
          className={`mermaid-svg-container ${
            scaledStyle ? 'mermaid-svg-scaled' : ''
          }`}
          style={scaledStyle}
          dangerouslySetInnerHTML={{ __html: svgMarkup }}
        />
      )}
    </div>
  );
}

export default MermaidDiagram;
