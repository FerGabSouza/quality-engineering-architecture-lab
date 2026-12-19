import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import YAML from 'yaml';

export const SPEC_PATH = join(import.meta.dirname, '../../apps/shop-api/openapi.yaml');
export const SCHEMA_DIR = join(import.meta.dirname, '../json-schema');

type JsonObject = { [key: string]: unknown };

export function loadSpec(): JsonObject {
  return YAML.parse(readFileSync(SPEC_PATH, 'utf8'));
}

/** Components exported for JVM suites (REST Assured uses a draft-04 validator). */
export const EXPORTED = [
  'Product',
  'ProductList',
  'Order',
  'OrderEvent',
  'Problem',
  'Health',
] as const;

function inline(node: unknown, components: JsonObject): unknown {
  if (Array.isArray(node)) return node.map((child) => inline(child, components));
  if (node && typeof node === 'object') {
    const object = node as JsonObject;
    if (typeof object.$ref === 'string') {
      const name = object.$ref.replace('#/components/schemas/', '');
      return inline(components[name], components);
    }
    return Object.fromEntries(
      Object.entries(object).map(([key, value]) => [key, inline(value, components)]),
    );
  }
  return node;
}

export function buildJsonSchemas(spec: JsonObject = loadSpec()): Record<string, JsonObject> {
  const components = (spec.components as { schemas: JsonObject }).schemas;
  return Object.fromEntries(
    EXPORTED.map((name) => [
      name,
      {
        $schema: 'http://json-schema.org/draft-04/schema#',
        title: name,
        description: `Generated from apps/shop-api/openapi.yaml (#/components/schemas/${name}). Do not edit.`,
        ...(inline(components[name], components) as JsonObject),
      },
    ]),
  );
}

export const fileNameFor = (name: string) =>
  `${name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}.schema.json`;
