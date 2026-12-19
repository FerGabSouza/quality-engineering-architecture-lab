import SwaggerParser from '@apidevtools/swagger-parser';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SCHEMA_DIR, SPEC_PATH, buildJsonSchemas, fileNameFor } from '../../support/openapi.js';

describe('OpenAPI document', () => {
  it('is a valid OpenAPI 3.1 document with resolvable references', async () => {
    const api = (await SwaggerParser.validate(SPEC_PATH)) as { openapi?: string };
    expect(api.openapi).toBe('3.1.0');
  });

  it('declares problem+json for every 4xx/5xx response', async () => {
    const api = (await SwaggerParser.dereference(SPEC_PATH)) as unknown as {
      paths: Record<string, Record<string, { responses: Record<string, { content?: object }> }>>;
    };
    const offenders: string[] = [];
    for (const [path, operations] of Object.entries(api.paths)) {
      for (const [method, operation] of Object.entries(operations)) {
        for (const [status, response] of Object.entries(operation.responses)) {
          const isError = Number(status) >= 400 && path !== '/health';
          if (
            isError &&
            !Object.keys(response.content ?? {}).includes('application/problem+json')
          ) {
            offenders.push(`${method.toUpperCase()} ${path} ${status}`);
          }
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it.each(Object.entries(buildJsonSchemas()))(
    'exported JSON Schema for %s is in sync with the OpenAPI document',
    (name, expected) => {
      const committed = JSON.parse(readFileSync(join(SCHEMA_DIR, fileNameFor(name)), 'utf8'));
      expect(committed, 'run: npm run export:schemas -w contracts').toEqual(expected);
    },
  );
});
