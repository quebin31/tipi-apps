import { type } from "arktype";

// Schema for schema-v2 docker-compose.yml files with x-runtipi metadata.
//
// The published @runtipi/common package (1.1.3) still ships an older YAML schema that requires
// x-runtipi.overrides and rejects files without it, while Runtipi itself (packages/common/src/schemas/
// compose-yaml.ts in runtipi/runtipi) has since made overrides optional and requires schema_version.
// This mirrors the rules Runtipi applies at install time; switch back to the package export once a
// release catches up.

const xRuntipiService = type({
  is_main: "boolean?",
  internal_port: "number | string?",
  add_to_main_network: "boolean?",
});

const service = type({
  image: "string",
  networks: type({ "[string]": "unknown" }).or("string[]").optional(),
  ports: type("unknown[]").optional(),
  labels: type({ "[string]": "string | number | boolean" }).or("string[]").optional(),
  "x-runtipi": xRuntipiService.optional(),
  "[string]": "unknown",
});

export const composeSchema = type({
  services: type({ "[string]": service }),
  networks: type({ "[string]": "unknown" }).optional(),
  "x-runtipi": type({
    schema_version: "1 | 2",
    overrides: type({
      architecture: '"arm64" | "amd64"',
      services: type({ "[string]": service.partial().and({ image: "string" }) }),
    })
      .array()
      .optional(),
  }),
  "[string]": "unknown",
});
