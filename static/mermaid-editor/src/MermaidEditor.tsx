import React, { useCallback, useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import ErrorBoundary from './ErrorBoundary';
import MermaidDiagram from './MermaidDiagram';
import {
  DiagramCodeSchema,
  DiagramSize,
  MacroConfig,
  MacroConfigSchema,
  MAX_DIAGRAM_CODE_LENGTH,
  MermaidTheme,
  MermaidThemeSchema,
} from './types';

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;
// Sensitivity factor for smooth continuous trackpad pinch / wheel zooming.
const WHEEL_ZOOM_SENSITIVITY = 0.008;

const TEMPLATE_KEYS = [
  'flowchart',
  'sequence',
  'classDiagram',
  'stateDiagram',
  'erDiagram',
  'gantt',
] as const;

const TemplateKeySchema = z.enum(TEMPLATE_KEYS);
type TemplateKey = z.infer<typeof TemplateKeySchema>;

// Starter Mermaid diagrams so users can quickly scaffold common chart types.
const TEMPLATES: Record<TemplateKey, string> = {
  flowchart: `flowchart TD
    A[Start] --> B{Is it working?}
    B -->|Yes| C[Ship it!]
    B -->|No| D[Debug & Fix]
    D --> B`,
  sequence: `sequenceDiagram
    participant User
    participant Confluence
    participant Mermaid
    User->>Confluence: Edit Mermaid Macro
    Confluence->>Mermaid: Render diagram preview
    Mermaid-->>User: Display SVG chart`,
  classDiagram: `classDiagram
    class Page {
      +String title
      +render()
    }
    class MermaidMacro {
      +String code
      +String theme
      +save()
    }
    Page "1" --> "*" MermaidMacro`,
  stateDiagram: `stateDiagram-v2
    [*] --> Draft
    Draft --> InReview: Submit
    InReview --> Published: Approve
    InReview --> Draft: Request Changes
    Published --> [*]`,
  erDiagram: `erDiagram
    SPACE ||--o{ PAGE : contains
    PAGE ||--o{ MACRO : embeds
    USER ||--o{ PAGE : edits`,
  gantt: `gantt
    title Project Roadmap
    dateFormat YYYY-MM-DD
    section Planning
    Design spec       :a1, 2026-01-01, 7d
    section Build
    Implementation    :after a1, 14d
    Testing & Launch  :7d`,
};

const THEMES: ReadonlyArray<{ value: MermaidTheme; label: string }> = [
  { value: 'default', label: 'Default' },
  { value: 'neutral', label: 'Neutral' },
  { value: 'forest', label: 'Forest' },
  { value: 'dark', label: 'Dark' },
  { value: 'base', label: 'Base' },
];

export interface MermaidEditorProps {
  /** Previously saved Mermaid code (if any). */
  initialCode: string;
  /** Previously saved Mermaid theme (if any). */
  initialTheme: MermaidTheme;
  /** Async callback invoked with `{ code, theme }` when Save is clicked. */
  onSave: (config: MacroConfig) => Promise<void>;
  /** Callback invoked when Cancel is clicked. */
  onCancel: () => void;
}

interface PanState {
  active: boolean;
  startX: number;
  startY: number;
  startScrollLeft: number;
  startScrollTop: number;
}

/**
 * Two-panel side-by-side editor shown when configuring/editing the Mermaid
 * macro on a Confluence page:
 * - Left panel: raw Mermaid code editor
 * - Right panel: live rendered chart preview with zoom and drag-to-pan
 *
 * Includes a draggable vertical divider so users can resize the left and
 * right panels to suit wide diagrams or long code lines.
 */
function MermaidEditor({
  initialCode,
  initialTheme,
  onSave,
  onCancel,
}: MermaidEditorProps): React.ReactElement {
  const resolvedInitialCode = z
    .string()
    .min(1)
    .catch(TEMPLATES.flowchart)
    .parse(initialCode);
  const resolvedInitialTheme = MermaidThemeSchema.catch('default').parse(
    initialTheme
  );

  const [code, setCode] = useState<string>(resolvedInitialCode);
  const [theme, setTheme] = useState<MermaidTheme>(resolvedInitialTheme);
  // Debounced copy of `code` so the right preview updates smoothly without
  // re-parsing on every single keystroke.
  const [previewCode, setPreviewCode] = useState<string>(resolvedInitialCode);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Percentage width (20% - 80%) allocated to the left code panel.
  const [leftPanelPercent, setLeftPanelPercent] = useState<number>(45);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);

  // Zoom & drag-to-pan state for inspecting large diagrams in the preview window.
  const previewCanvasRef = useRef<HTMLDivElement | null>(null);
  const [zoomMode, setZoomMode] = useState<'fit' | 'custom'>('fit');
  const [customZoom, setCustomZoom] = useState<number>(1);
  const [naturalSize, setNaturalSize] = useState<DiagramSize | null>(null);
  const [viewportSize, setViewportSize] = useState<DiagramSize>({
    width: 0,
    height: 0,
  });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const panStateRef = useRef<PanState>({
    active: false,
    startX: 0,
    startY: 0,
    startScrollLeft: 0,
    startScrollTop: 0,
  });

  const handleNaturalSize = useCallback((size: DiagramSize | null) => {
    setNaturalSize(size);
  }, []);

  // Track the preview canvas dimensions so Fit mode stays accurate when the
  // window is resized or the user drags the split divider.
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) {
      return;
    }

    function updateSize() {
      if (!canvas) {
        return;
      }
      setViewportSize({
        width: canvas.clientWidth,
        height: canvas.clientHeight,
      });
    }

    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateSize);
      observer.observe(canvas);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Calculate the active zoom scale. In 'fit' mode, scale down large diagrams
  // to fit both width and height of the preview pane (never upscaling past 100%).
  const fitZoom =
    naturalSize && viewportSize.width > 32 && viewportSize.height > 32
      ? Math.min(
          1,
          Math.max(
            0.1,
            Math.min(
              (viewportSize.width - 32) / naturalSize.width,
              (viewportSize.height - 32) / naturalSize.height
            )
          )
        )
      : 1;

  const effectiveZoom = zoomMode === 'fit' ? fitZoom : customZoom;

  // Keep latest zoom in a ref so the native `{ passive: false }` wheel listener
  // can compute continuous deltas without re-binding on every zoom tick.
  const effectiveZoomRef = useRef<number>(effectiveZoom);
  effectiveZoomRef.current = effectiveZoom;

  // Pending scroll adjustment to keep the diagram anchored under the pointer
  // after a smooth wheel/trackpad zoom re-renders the scaled SVG.
  const pendingScrollRef = useRef<{ left: number; top: number } | null>(null);

  useEffect(() => {
    if (!pendingScrollRef.current || !previewCanvasRef.current) {
      return;
    }
    const { left, top } = pendingScrollRef.current;
    pendingScrollRef.current = null;
    previewCanvasRef.current.scrollLeft = Math.max(0, left);
    previewCanvasRef.current.scrollTop = Math.max(0, top);
  }, [effectiveZoom]);

  // Attach a native `{ passive: false }` wheel listener so trackpad pinch-to-zoom
  // (which fires `wheel` with `ctrlKey: true`) zooms continuously and does not
  // trigger browser page-zoom.
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) {
      return;
    }

    function handleWheel(event: WheelEvent) {
      if (!event.ctrlKey && !event.metaKey) {
        return;
      }
      event.preventDefault();

      // Normalize deltaY across pixel, line, and page scroll modes.
      let deltaY = event.deltaY;
      if (event.deltaMode === 1) {
        deltaY *= 16;
      } else if (event.deltaMode === 2) {
        deltaY *= 100;
      }

      // Clamp extreme single-event spikes and apply smooth exponential scaling.
      const clampedDelta = Math.max(-100, Math.min(100, deltaY));
      const prevZoom = effectiveZoomRef.current;
      const nextZoom = Math.min(
        MAX_ZOOM,
        Math.max(
          MIN_ZOOM,
          prevZoom * Math.exp(-clampedDelta * WHEEL_ZOOM_SENSITIVITY)
        )
      );

      if (Math.abs(nextZoom - prevZoom) < 0.0005 || !canvas) {
        return;
      }

      // Anchor zoom around the cursor position so the chart stays under the pointer.
      const rect = canvas.getBoundingClientRect();
      const pointerX = event.clientX - rect.left;
      const pointerY = event.clientY - rect.top;
      const ratio = nextZoom / prevZoom;
      pendingScrollRef.current = {
        left: (canvas.scrollLeft + pointerX) * ratio - pointerX,
        top: (canvas.scrollTop + pointerY) * ratio - pointerY,
      };

      setZoomMode('custom');
      setCustomZoom(nextZoom);
    }

    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      canvas.removeEventListener('wheel', handleWheel);
    };
  }, []);

  // Determine whether the scaled diagram overflows the preview viewport so we
  // can show grab/grabbing cursors for click-and-drag repositioning.
  const canPan = Boolean(
    naturalSize &&
      (naturalSize.width * effectiveZoom > viewportSize.width - 24 ||
        naturalSize.height * effectiveZoom > viewportSize.height - 24)
  );

  // Debounce live preview updates by 250ms while typing.
  useEffect(() => {
    const timer = setTimeout(() => {
      setPreviewCode(code);
    }, 250);

    return () => clearTimeout(timer);
  }, [code]);

  // Attach window mouse listeners for both the split divider and canvas panning.
  useEffect(() => {
    function handleMouseMove(event: MouseEvent) {
      if (isDraggingRef.current && splitContainerRef.current) {
        const rect = splitContainerRef.current.getBoundingClientRect();
        if (rect.width > 0) {
          const relativeX = event.clientX - rect.left;
          const nextPercent = Math.min(
            80,
            Math.max(20, (relativeX / rect.width) * 100)
          );
          setLeftPanelPercent(nextPercent);
        }
        return;
      }

      if (panStateRef.current.active && previewCanvasRef.current) {
        const dx = event.clientX - panStateRef.current.startX;
        const dy = event.clientY - panStateRef.current.startY;
        previewCanvasRef.current.scrollLeft =
          panStateRef.current.startScrollLeft - dx;
        previewCanvasRef.current.scrollTop =
          panStateRef.current.startScrollTop - dy;
      }
    }

    function handleMouseUp() {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }

      if (panStateRef.current.active) {
        panStateRef.current.active = false;
        setIsPanning(false);
        document.body.style.userSelect = '';
      }
    }

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  function startResizing() {
    isDraggingRef.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }

  function handleCanvasMouseDown(event: React.MouseEvent<HTMLDivElement>) {
    // Only pan on primary mouse button when the diagram overflows the viewport.
    if (event.button !== 0 || !canPan || !previewCanvasRef.current) {
      return;
    }
    panStateRef.current = {
      active: true,
      startX: event.clientX,
      startY: event.clientY,
      startScrollLeft: previewCanvasRef.current.scrollLeft,
      startScrollTop: previewCanvasRef.current.scrollTop,
    };
    setIsPanning(true);
    document.body.style.userSelect = 'none';
  }

  function handleZoomIn() {
    const base = zoomMode === 'fit' ? effectiveZoom : customZoom;
    // Snap upward to the next 25% step for predictable zoom increments.
    const next = Math.min(
      MAX_ZOOM,
      Math.round((base + ZOOM_STEP) / ZOOM_STEP) * ZOOM_STEP
    );
    setZoomMode('custom');
    setCustomZoom(Math.max(MIN_ZOOM, next));
  }

  function handleZoomOut() {
    const base = zoomMode === 'fit' ? effectiveZoom : customZoom;
    const next = Math.max(
      MIN_ZOOM,
      Math.round((base - ZOOM_STEP) / ZOOM_STEP) * ZOOM_STEP
    );
    setZoomMode('custom');
    setCustomZoom(next);
  }

  function handleZoomReset() {
    setZoomMode('custom');
    setCustomZoom(1);
  }

  function handleZoomFit() {
    setZoomMode('fit');
  }

  async function handleSave() {
    const validation = MacroConfigSchema.safeParse({ code, theme });
    if (!validation.success) {
      setSaveError(
        validation.error.issues[0]?.message ??
          'Invalid Mermaid diagram configuration.'
      );
      return;
    }

    setIsSaving(true);
    setSaveError(null);
    try {
      await onSave(validation.data);
    } catch (err: unknown) {
      setSaveError(
        err instanceof Error && err.message
          ? err.message
          : 'Failed to save Mermaid diagram.'
      );
      setIsSaving(false);
    }
  }

  function handleTemplateChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const parsedKey = TemplateKeySchema.safeParse(event.target.value);
    if (parsedKey.success) {
      const template = TEMPLATES[parsedKey.data];
      setCode(template);
      setPreviewCode(template);
      setSaveError(null);
    }
    // Reset dropdown back to placeholder so the user can pick another template anytime.
    event.target.value = '';
  }

  /**
   * Improve ergonomics inside the code textarea:
   * - Tab inserts two spaces instead of moving focus out of the editor.
   */
  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Tab') {
      event.preventDefault();
      const target = event.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = `${code.substring(0, start)}  ${code.substring(end)}`;
      if (!DiagramCodeSchema.safeParse(updated).success) {
        return;
      }
      setCode(updated);

      // Restore cursor position right after the inserted spaces.
      requestAnimationFrame(() => {
        target.selectionStart = start + 2;
        target.selectionEnd = start + 2;
      });
    }
  }

  return (
    <div className="editor-shell">
      {/* Main side-by-side split workspace: Left = Mermaid Code, Right = Chart Preview */}
      <div className="editor-split" ref={splitContainerRef}>
        {/* LEFT PANEL: Mermaid Code Editor */}
        <section
          className="editor-panel code-panel"
          style={{ flexBasis: `${leftPanelPercent}%` }}
          aria-label="Mermaid Code"
        >
          <div className="panel-header">
            <span className="panel-title">Mermaid Code</span>
            <span className="panel-hint">Tab to indent</span>
          </div>

          <textarea
            className="code-textarea"
            value={code}
            maxLength={MAX_DIAGRAM_CODE_LENGTH}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            placeholder="flowchart TD&#10;  A[Start] --> B[End]"
            aria-label="Mermaid chart code"
          />
        </section>

        {/* Draggable vertical splitter between left and right panels */}
        <div
          className="split-divider"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize code and preview panels"
          onMouseDown={startResizing}
          title="Drag to resize panels"
        >
          <span className="split-divider-grip" />
        </div>

        {/* RIGHT PANEL: Live Chart Preview */}
        <section
          className="editor-panel preview-panel"
          style={{ flexBasis: `${100 - leftPanelPercent}%` }}
          aria-label="Chart Preview"
        >
          <div className="panel-header">
            <span className="panel-title">Chart Preview</span>
            <div className="panel-controls">
              <label className="control-label" htmlFor="mermaid-theme-select">
                Theme
                <select
                  id="mermaid-theme-select"
                  className="control-select"
                  value={theme}
                  onChange={(e) => {
                    const parsedTheme = MermaidThemeSchema.safeParse(
                      e.target.value
                    );
                    if (parsedTheme.success) {
                      setTheme(parsedTheme.data);
                    }
                  }}
                >
                  {THEMES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              <select
                aria-label="Insert starter template"
                className="control-select"
                defaultValue=""
                onChange={handleTemplateChange}
              >
                <option value="" disabled>
                  Insert template...
                </option>
                <option value="flowchart">Flowchart</option>
                <option value="sequence">Sequence Diagram</option>
                <option value="classDiagram">Class Diagram</option>
                <option value="stateDiagram">State Diagram</option>
                <option value="erDiagram">ER Diagram</option>
                <option value="gantt">Gantt Chart</option>
              </select>
            </div>
          </div>

          <div className="preview-stage">
            <div
              ref={previewCanvasRef}
              className={`preview-canvas ${
                theme === 'dark' ? 'preview-canvas-dark' : ''
              } ${canPan ? 'preview-canvas-pannable' : ''} ${
                isPanning ? 'preview-canvas-panning' : ''
              }`}
              onMouseDown={handleCanvasMouseDown}
            >
              <ErrorBoundary resetKey={`${previewCode}:${theme}`}>
                <MermaidDiagram
                  code={previewCode}
                  theme={theme}
                  zoom={effectiveZoom}
                  onNaturalSize={handleNaturalSize}
                  emptyMessage="Enter Mermaid syntax on the left to preview your chart."
                />
              </ErrorBoundary>
            </div>

            {/* Floating zoom & fit controls for navigating large diagrams */}
            {naturalSize && (
              <div
                className="zoom-toolbar"
                role="toolbar"
                aria-label="Chart preview zoom controls"
              >
                <button
                  type="button"
                  className="zoom-btn"
                  onClick={handleZoomOut}
                  disabled={zoomMode === 'custom' && customZoom <= MIN_ZOOM}
                  title="Zoom out"
                  aria-label="Zoom out"
                >
                  &minus;
                </button>
                <button
                  type="button"
                  className={`zoom-btn zoom-readout ${
                    zoomMode === 'custom' && customZoom === 1
                      ? 'zoom-btn-active'
                      : ''
                  }`}
                  onClick={handleZoomReset}
                  title="Reset to 100%"
                  aria-label="Reset zoom to 100%"
                >
                  {Math.round(effectiveZoom * 100)}%
                </button>
                <button
                  type="button"
                  className="zoom-btn"
                  onClick={handleZoomIn}
                  disabled={zoomMode === 'custom' && customZoom >= MAX_ZOOM}
                  title="Zoom in"
                  aria-label="Zoom in"
                >
                  +
                </button>
                <span className="zoom-separator" aria-hidden="true" />
                <button
                  type="button"
                  className={`zoom-btn zoom-fit-btn ${
                    zoomMode === 'fit' ? 'zoom-btn-active' : ''
                  }`}
                  onClick={handleZoomFit}
                  title="Fit chart to preview window"
                >
                  Fit
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Footer action bar */}
      <footer className="editor-footer">
        <div className="footer-status">
          {saveError && (
            <span className="footer-error" role="alert">
              {saveError}
            </span>
          )}
        </div>
        <div className="footer-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={isSaving}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </footer>
    </div>
  );
}

export default MermaidEditor;
