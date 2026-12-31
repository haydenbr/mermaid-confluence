#!/usr/bin/env node

/**
 * Offline Forge manifest invariant checker for CI and local validation.
 *
 * Executed directly by Node 24's built-in TypeScript type stripping (`node scripts/check-manifest.mts`).
 * Uses `z.strictObject` as an allowlist so any unexpected key—such as OAuth scopes,
 * external egress, unsafe script CSP rules, backend functions, or unused Lambda
 * runtime knobs (`memoryMB`, `architecture`)—fails CI automatically.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..');
const MANIFEST_PATH = path.join(REPO_ROOT, 'manifest.yml');

const nonEmptyString = z.string().trim().min(1);

/**
 * Strict allowlist schema for `manifest.yml`.
 * Anything not declared here (e.g. `permissions.scopes`, `permissions.external`,
 * `permissions.content.scripts`, `app.runtime.memoryMB`, `app.runtime.architecture`,
 * `remotes`, `providers`, `modules.function`) is rejected automatically.
 */
const BaseManifestSchema = z.strictObject({
  app: z.strictObject({
    id: z.string().regex(/^ari:cloud:ecosystem::app\/[0-9a-f-]{36}$/i, {
      error: 'must be a valid Forge app ARI (ari:cloud:ecosystem::app/<uuid>)',
    }),
    runtime: z.strictObject({
      name: nonEmptyString,
    }),
  }),
  permissions: z
    .strictObject({
      content: z
        .strictObject({
          styles: z.array(z.literal('unsafe-inline')),
        })
        .optional(),
    })
    .optional(),
  resources: z
    .array(
      z.strictObject({
        key: nonEmptyString,
        path: nonEmptyString,
      })
    )
    .min(1),
  modules: z.strictObject({
    macro: z
      .array(
        z.strictObject({
          key: nonEmptyString,
          resource: nonEmptyString,
          title: nonEmptyString,
          description: nonEmptyString.optional(),
          icon: nonEmptyString.optional(),
          config: z
            .strictObject({
              resource: nonEmptyString,
              viewportSize: nonEmptyString.optional(),
            })
            .optional(),
        })
      )
      .min(1),
  }),
});

export type ForgeManifest = z.infer<typeof BaseManifestSchema>;

export interface ValidateManifestOptions {
  repoRoot?: string;
  checkBuildArtifacts?: boolean;
}

function isWithinDirectory(baseDir: string, targetPath: string): boolean {
  const relative = path.relative(baseDir, targetPath);
  return !relative.startsWith('..') && !path.isAbsolute(relative);
}

/**
 * Builds the full manifest schema including cross-reference and build-artifact
 * invariants via `.superRefine(...)`.
 */
export function createManifestSchema({
  repoRoot = REPO_ROOT,
  checkBuildArtifacts = true,
}: ValidateManifestOptions = {}) {
  return BaseManifestSchema.superRefine((data, ctx) => {
    const resourceDirs = new Map<string, string>();

    // Verify unique resource keys, safe paths, and built `index.html` artifacts.
    data.resources.forEach((resource, index) => {
      if (resourceDirs.has(resource.key)) {
        ctx.addIssue({
          code: 'custom',
          path: ['resources', index, 'key'],
          message: `Duplicate resource key "${resource.key}".`,
        });
        return;
      }

      const resolvedDir = path.resolve(repoRoot, resource.path);
      if (!isWithinDirectory(repoRoot, resolvedDir)) {
        ctx.addIssue({
          code: 'custom',
          path: ['resources', index, 'path'],
          message: `Resource path "${resource.path}" escapes repository root.`,
        });
        return;
      }

      resourceDirs.set(resource.key, resolvedDir);

      if (checkBuildArtifacts) {
        const indexHtmlPath = path.join(resolvedDir, 'index.html');
        if (!fs.existsSync(indexHtmlPath)) {
          ctx.addIssue({
            code: 'custom',
            path: ['resources', index, 'path'],
            message: `Built artifact missing: expected ${path.relative(repoRoot, indexHtmlPath)} (run \`npm run build\` first).`,
          });
        }
      }
    });

    // Verify every macro resource/config/icon reference resolves to a declared resource.
    data.modules.macro.forEach((macro, index) => {
      if (!resourceDirs.has(macro.resource)) {
        ctx.addIssue({
          code: 'custom',
          path: ['modules', 'macro', index, 'resource'],
          message: `Unknown resource "${macro.resource}".`,
        });
      }

      if (macro.config && !resourceDirs.has(macro.config.resource)) {
        ctx.addIssue({
          code: 'custom',
          path: ['modules', 'macro', index, 'config', 'resource'],
          message: `Unknown resource "${macro.config.resource}".`,
        });
      }

      if (macro.icon?.startsWith('resource:')) {
        const [resourceKey, iconRelativePath] = macro.icon.slice('resource:'.length).split(';');
        const resourceDir = resourceKey ? resourceDirs.get(resourceKey) : undefined;

        if (!resourceDir || !iconRelativePath) {
          ctx.addIssue({
            code: 'custom',
            path: ['modules', 'macro', index, 'icon'],
            message: `Icon "${macro.icon}" does not reference a valid resource and file.`,
          });
          return;
        }

        const iconFullPath = path.resolve(resourceDir, iconRelativePath);
        if (!isWithinDirectory(resourceDir, iconFullPath)) {
          ctx.addIssue({
            code: 'custom',
            path: ['modules', 'macro', index, 'icon'],
            message: `Icon "${macro.icon}" escapes its resource directory.`,
          });
        } else if (checkBuildArtifacts && !fs.existsSync(iconFullPath)) {
          ctx.addIssue({
            code: 'custom',
            path: ['modules', 'macro', index, 'icon'],
            message: `Icon missing from build output: expected ${path.relative(repoRoot, iconFullPath)}.`,
          });
        }
      }
    });
  });
}

export const ManifestSchema = createManifestSchema();

/**
 * Validates a parsed `manifest.yml` value and returns formatted error messages
 * (empty array when all invariants pass).
 */
export function validateManifest(
  manifest: unknown,
  options: ValidateManifestOptions = {}
): string[] {
  const result = createManifestSchema(options).safeParse(manifest);
  if (result.success) {
    return [];
  }

  return result.error.issues.map((issue) =>
    issue.path.length > 0 ? `${issue.path.join('.')}: ${issue.message}` : issue.message
  );
}

function main(): void {
  const skipBuildCheck = process.argv.includes('--skip-build-check');

  if (!fs.existsSync(MANIFEST_PATH)) {
    console.error('Error: manifest.yml not found at repository root.');
    process.exit(1);
  }

  let rawManifest: unknown;
  try {
    rawManifest = parseYaml(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  } catch (error: unknown) {
    console.error(
      `Error: Failed to parse manifest.yml: ${error instanceof Error ? error.message : String(error)}`
    );
    process.exit(1);
  }

  const errors = validateManifest(rawManifest, {
    repoRoot: REPO_ROOT,
    checkBuildArtifacts: !skipBuildCheck,
  });

  if (errors.length > 0) {
    console.error('Manifest invariant check failed:');
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    'Manifest invariants verified (strict schema, zero scopes, zero egress, artifacts present).'
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === SCRIPT_PATH) {
  main();
}
