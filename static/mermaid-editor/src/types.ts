import { z } from 'zod';

/**
 * Maximum diagram source length (characters), matching Mermaid's built-in
 * default `maxTextSize` (`50,000`) so oversized inputs are rejected before
 * Mermaid runs frontmatter or directive preprocessing.
 */
export const MAX_DIAGRAM_CODE_LENGTH = 50_000;

export const MERMAID_THEMES = [
  'default',
  'neutral',
  'forest',
  'dark',
  'base',
] as const;

export const MermaidThemeSchema = z.enum(MERMAID_THEMES);
export type MermaidTheme = z.infer<typeof MermaidThemeSchema>;

/**
 * Strict schema for diagram source text rendered by Mermaid or submitted by the editor.
 */
export const DiagramCodeSchema = z
  .string({ error: 'Diagram code must be a string.' })
  .max(
    MAX_DIAGRAM_CODE_LENGTH,
    `Diagram exceeds the maximum length of ${MAX_DIAGRAM_CODE_LENGTH.toLocaleString('en-US')} characters.`
  );

export const DiagramSizeSchema = z.object({
  width: z.number().finite().positive(),
  height: z.number().finite().positive(),
});
export type DiagramSize = z.infer<typeof DiagramSizeSchema>;

/**
 * Copies only own enumerable properties when `value` is a non-array object,
 * preventing prototype-inherited properties from satisfying object schemas.
 */
function sanitizePlainObjectInput(value: unknown): unknown {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return Object.fromEntries(Object.entries(value));
  }
  return value;
}

/**
 * Normalizes arbitrary unknown host values into a clean own-property object
 * (defaulting non-objects and arrays to `{}`) for resilient boundary parsing.
 */
function toOwnPropertyObject(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  return Object.fromEntries(Object.entries(value));
}

/**
 * Strict schema for user-submitted macro configuration (`onSave` / `view.submit`).
 */
export const MacroConfigSchema = z.preprocess(
  sanitizePlainObjectInput,
  z.object({
    code: DiagramCodeSchema,
    theme: MermaidThemeSchema,
  })
);
export type MacroConfig = z.infer<typeof MacroConfigSchema>;

const DEFAULT_MACRO_CONFIG: MacroConfig = {
  code: '',
  theme: 'default',
};

/**
 * Resilient schema for persisted macro config read from Confluence via
 * `@forge/bridge` (`context.extension.config`). Invalid field types fall back
 * safely without wiping unaffected fields, while oversized strings stay intact
 * so `MermaidDiagram` and `MermaidEditor` can surface a clear length error.
 */
export const StoredMacroConfigSchema = z
  .preprocess(
    toOwnPropertyObject,
    z.object({
      code: z.string().catch(''),
      theme: MermaidThemeSchema.catch('default'),
    })
  )
  .catch(DEFAULT_MACRO_CONFIG);

const ForgeMacroFlagsSchema = z
  .preprocess(
    toOwnPropertyObject,
    z.object({
      isConfiguring: z.boolean().catch(false),
      isInserting: z.boolean().catch(false),
    })
  )
  .catch({ isConfiguring: false, isInserting: false });

export const ForgeMacroExtensionSchema = z
  .preprocess(
    toOwnPropertyObject,
    z.object({
      config: StoredMacroConfigSchema,
      isEditing: z.boolean().catch(false),
      macro: ForgeMacroFlagsSchema,
    })
  )
  .catch({
    config: DEFAULT_MACRO_CONFIG,
    isEditing: false,
    macro: { isConfiguring: false, isInserting: false },
  });
export type ForgeMacroExtension = z.infer<typeof ForgeMacroExtensionSchema>;

/**
 * Schema validating the external host context returned by `@forge/bridge`
 * `view.getContext()`.
 */
export const ForgeMacroContextSchema = z
  .preprocess(
    toOwnPropertyObject,
    z.object({
      extension: ForgeMacroExtensionSchema,
    })
  )
  .catch({
    extension: {
      config: DEFAULT_MACRO_CONFIG,
      isEditing: false,
      macro: { isConfiguring: false, isInserting: false },
    },
  });
export type ForgeMacroContext = z.infer<typeof ForgeMacroContextSchema>;
