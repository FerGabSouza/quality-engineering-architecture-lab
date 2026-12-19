import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SCHEMA_DIR, buildJsonSchemas, fileNameFor } from '../support/openapi.js';

for (const [name, schema] of Object.entries(buildJsonSchemas())) {
  const file = join(SCHEMA_DIR, fileNameFor(name));
  writeFileSync(file, `${JSON.stringify(schema, null, 2)}\n`);
  console.log(`wrote ${file}`);
}
