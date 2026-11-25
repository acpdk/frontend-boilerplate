import { readFileSync, writeFileSync } from "node:fs";
import openapiTS, { astToString } from "openapi-typescript";

interface Spec {
  paths: Record<string, Record<string, { operationId?: string }>>;
}

const spec: Spec = JSON.parse(readFileSync(new URL("../openapi.json", import.meta.url), "utf8"));

for (const [path, operations] of Object.entries(spec.paths)) {
  for (const [method, operation] of Object.entries(operations)) {
    operation.operationId = `${method} ${path}`;
  }
}

const ast = await openapiTS(JSON.stringify(spec), { emptyObjectsUnknown: true });
writeFileSync(new URL("../src/core/api/schema.d.ts", import.meta.url), astToString(ast));
