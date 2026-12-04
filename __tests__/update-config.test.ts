import { expect, test, describe } from "bun:test";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { parseImage, updateAppConfig } from "../scripts/update-config";

const setup = async (compose: string[]) => {
  const appDir = await fs.mkdtemp(path.join(os.tmpdir(), "update-config-"));
  await fs.writeFile(path.join(appDir, "config.json"), JSON.stringify({ version: "1.2.4", tipi_version: 3, updated_at: 1000 }));
  await fs.writeFile(path.join(appDir, "docker-compose.yml"), compose.join("\n"));
  const read = async () => JSON.parse(await fs.readFile(path.join(appDir, "config.json"), "utf-8"));
  return { packageFile: path.join(appDir, "docker-compose.yml"), read };
};

describe("parseImage", () => {
  test("splits names and tags", () => {
    expect(parseImage("ghcr.io/owner/app:2.8.1")).toEqual({ name: "ghcr.io/owner/app", tag: "2.8.1" });
    expect(parseImage("owner/app:1.13.1")).toEqual({ name: "owner/app", tag: "1.13.1" });
    expect(parseImage("registry:5000/app")).toEqual({ name: "registry:5000/app", tag: undefined });
    expect(parseImage("registry:5000/app:v1@sha256:abc")).toEqual({ name: "registry:5000/app", tag: "v1" });
  });
});

describe("updateAppConfig", () => {
  test("syncs the version when the main image was bumped", async () => {
    const { packageFile, read } = await setup(["services:", "  demo:", "    image: ghcr.io/example/demo:1.2.5", "    x-runtipi:", "      is_main: true"]);
    await updateAppConfig(packageFile, "1.2.5", "ghcr.io/example/demo");
    const config = await read();
    expect(config.version).toBe("1.2.5");
    expect(config.tipi_version).toBe(4);
    expect(config.updated_at).toBeGreaterThan(1000);
  });

  test("matches Docker Hub images given with a docker.io prefix", async () => {
    const { packageFile, read } = await setup(["services:", "  demo:", "    image: owner/demo:2.0.0", "    x-runtipi:", "      is_main: true"]);
    await updateAppConfig(packageFile, "2.0.0", "docker.io/owner/demo");
    expect((await read()).version).toBe("2.0.0");
  });

  test("only bumps tipi_version for a sidecar image", async () => {
    const { packageFile, read } = await setup([
      "services:",
      "  demo:",
      "    image: ghcr.io/example/demo:1.2.4",
      "    x-runtipi:",
      "      is_main: true",
      "  cache:",
      "    image: valkey/valkey:8.1",
    ]);
    await updateAppConfig(packageFile, "8.1", "valkey/valkey");
    const config = await read();
    expect(config.version).toBe("1.2.4");
    expect(config.tipi_version).toBe(4);
  });
});
