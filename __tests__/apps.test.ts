import { expect, test, describe } from "bun:test";
import { appInfoSchema } from "@runtipi/common/schemas";
import { composeSchema } from "./compose-schema";
import fs from "node:fs";
import path from "node:path";
import { type } from "arktype";
import yaml from "js-yaml";
import { parseImage } from "../scripts/update-config";

const appsDir = path.join(process.cwd(), "apps");

const getApps = () =>
  fs.readdirSync(appsDir).filter((app) => fs.statSync(path.join(appsDir, app)).isDirectory());

const readFile = (app: string, file: string) => {
  try {
    return fs.readFileSync(path.join(appsDir, app, file), "utf-8");
  } catch {
    return null;
  }
};

type FormField = { type: string; env_variable: string; required?: boolean; min?: number; max?: number };
type AppConfig = { id: string; port?: number; version: string; form_fields?: FormField[]; created_at: number; updated_at: number };
type ComposeService = { image?: string; "x-runtipi"?: { is_main?: boolean; internal_port?: number } };
type Compose = { services: Record<string, ComposeService>; "x-runtipi"?: { schema_version?: number } };

const getConfig = (app: string) => JSON.parse(readFile(app, "config.json") || "{}") as AppConfig;
const getCompose = (app: string) => yaml.load(readFile(app, "docker-compose.yml") || "") as Compose;

const apps = getApps();

test("the store should contain at least one app", () => {
  expect(apps.length).toBeGreaterThan(0);
});

describe("each app should have the required files", () => {
  for (const app of apps) {
    for (const file of ["config.json", "docker-compose.yml", "metadata/logo.jpg", "metadata/description.md"]) {
      test(`app ${app} should have ${file}`, () => {
        expect(readFile(app, file)).not.toBeNull();
      });
    }

    test(`app ${app} logo should be a JPEG`, () => {
      const logo = fs.readFileSync(path.join(appsDir, app, "metadata/logo.jpg"));
      expect(logo.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]));
    });
  }
});

describe("each app should have a valid config.json", () => {
  for (const app of apps) {
    test(`app ${app} should have a valid config.json`, () => {
      const parsed = appInfoSchema.omit("urn")(JSON.parse(readFile(app, "config.json") || "{}"));

      if (parsed instanceof type.errors) {
        console.error(`Error parsing config.json for app ${app}:`, parsed.summary);
      }

      expect(parsed instanceof type.errors).toBe(false);
    });

    test(`app ${app} id should match its folder name`, () => {
      expect(getConfig(app).id).toBe(app);
    });

    test(`app ${app} should have sane created_at / updated_at`, () => {
      const { created_at, updated_at } = getConfig(app);
      expect(created_at).toBeGreaterThan(new Date("2023-01-01").getTime());
      expect(updated_at).toBeGreaterThanOrEqual(created_at);
      expect(updated_at).toBeLessThanOrEqual(Date.now());
    });

    test(`app ${app} random form fields should not be required`, () => {
      for (const field of getConfig(app).form_fields ?? []) {
        if (field.type === "random") expect(Boolean(field.required)).toBe(false);
      }
    });
  }

  test("every app should use a different port", () => {
    const ports = apps.map((app) => getConfig(app).port).filter(Boolean);
    expect(new Set(ports).size).toBe(ports.length);
  });
});

describe("each app should have a valid docker-compose.yml", () => {
  for (const app of apps) {
    test(`app ${app} should have a valid docker-compose.yml`, () => {
      const parsed = composeSchema(getCompose(app));

      if (parsed instanceof type.errors) {
        console.error(`Error parsing docker-compose.yml for app ${app}:`, parsed.summary);
      }

      expect(parsed instanceof type.errors).toBe(false);
      expect(getCompose(app)["x-runtipi"]?.schema_version).toBe(2);
    });

    test(`app ${app} should have exactly one main service with an internal port`, () => {
      const main = Object.values(getCompose(app).services).filter((service) => service["x-runtipi"]?.is_main);
      expect(main.length).toBe(1);
      expect(main[0]?.["x-runtipi"]?.internal_port).toBeNumber();
    });

    test(`app ${app} should pin every image to a version tag`, () => {
      for (const service of Object.values(getCompose(app).services)) {
        const { tag } = parseImage(service.image ?? "");
        expect(tag).toBeDefined();
        expect(tag).not.toBe("latest");
      }
    });

    test(`app ${app} config version should match the main image tag`, () => {
      const main = Object.values(getCompose(app).services).find((service) => service["x-runtipi"]?.is_main);
      expect(parseImage(main?.image ?? "").tag).toBe(getConfig(app).version);
    });

    test(`app ${app} should only use variables Runtipi provides or the form defines`, () => {
      const runtipiVars = ["APP_DATA_DIR", "APP_DOMAIN", "APP_HOST", "APP_PORT", "APP_PROTOCOL", "APP_ID", "APP_EXPOSED", "LOCAL_DOMAIN", "TZ", "RUNTIPI_MEDIA_DIR", "ROOT_FOLDER_HOST", "INTERNAL_IP", "UID", "GID"];
      const formVars = (getConfig(app).form_fields ?? []).map((field) => field.env_variable);
      const used = [...(readFile(app, "docker-compose.yml") ?? "").matchAll(/\$\{([A-Z0-9_]+)/g)].map((m) => m[1]);
      for (const variable of used) {
        expect([...runtipiVars, ...formVars]).toContain(variable);
      }
    });
  }
});
