export const MERMAID_THEMES = [
  'default',
  'neutral',
  'forest',
  'dark',
  'base',
] as const;

export type MermaidTheme = (typeof MERMAID_THEMES)[number];

const ALLOWED_MERMAID_THEMES: ReadonlySet<string> = new Set<string>(
  MERMAID_THEMES
);

/**
 * Runtime allowlist check ensuring untrusted theme strings match one of the
 * five supported Mermaid themes.
 */
export function isMermaidTheme(value: unknown): value is MermaidTheme {
  return typeof value === 'string' && ALLOWED_MERMAID_THEMES.has(value);
}

export interface DiagramSize {
  width: number;
  height: number;
}

export interface MacroConfig {
  code: string;
  theme: MermaidTheme;
}

/**
 * Validates and normalizes untrusted macro configuration payloads received
 * across the `@forge/bridge` host boundary.
 */
export function parseMacroConfig(raw: unknown): MacroConfig {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    return { code: '', theme: 'default' };
  }

  const record = raw as Record<string, unknown>;
  const rawCode = Object.prototype.hasOwnProperty.call(record, 'code')
    ? record.code
    : undefined;
  const rawTheme = Object.prototype.hasOwnProperty.call(record, 'theme')
    ? record.theme
    : undefined;

  return {
    code: typeof rawCode === 'string' ? rawCode : '',
    theme: isMermaidTheme(rawTheme) ? rawTheme : 'default',
  };
}

export interface ForgeMacroExtension {
  config?: unknown;
  isEditing?: unknown;
  macro?: {
    isConfiguring?: unknown;
    isInserting?: unknown;
  } | null;
}

export interface ForgeMacroContext {
  extension?: ForgeMacroExtension | null;
}
