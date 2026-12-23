export type MermaidTheme = 'default' | 'neutral' | 'forest' | 'dark' | 'base';

export interface DiagramSize {
  width: number;
  height: number;
}

export interface MacroConfig {
  code: string;
  theme: MermaidTheme;
}

export interface ForgeMacroExtension {
  config?: Partial<MacroConfig>;
  isEditing?: boolean;
  macro?: {
    isConfiguring?: boolean;
    isInserting?: boolean;
  };
}

export interface ForgeMacroContext {
  extension?: ForgeMacroExtension;
}
