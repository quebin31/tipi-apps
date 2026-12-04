import fs from "node:fs/promises";
import path from "node:path";
import yaml from "js-yaml";

// Called by Renovate (postUpgradeTasks) after it bumped an image tag in an app's docker-compose.yml:
//   bun ./scripts/update-config.ts <packageFile> <newVersion> [packageName]
// Renovate has already rewritten the image tag; this only keeps config.json in sync.

type AppConfig = {
  tipi_version: number;
  version: string;
  updated_at: number;
  [key: string]: unknown;
};

type ComposeYaml = {
  services?: Record<string, { image?: string; "x-runtipi"?: { is_main?: boolean } }>;
};

// Splits "registry:5000/owner/name:tag@sha256:..." into name and tag (a registry port is not a tag).
export const parseImage = (image: string) => {
  const withoutDigest = image.split("@")[0] ?? "";
  const slash = withoutDigest.lastIndexOf("/");
  const colon = withoutDigest.lastIndexOf(":");
  if (colon <= slash) return { name: withoutDigest, tag: undefined };
  return { name: withoutDigest.slice(0, colon), tag: withoutDigest.slice(colon + 1) };
};

// "docker.io/library/nginx", "library/nginx" and "nginx" are the same Docker Hub image.
const normalizeName = (name: string) => name.replace(/^(index\.)?docker\.io\//, "").replace(/^library\//, "");

export const updateAppConfig = async (packageFile: string, newVersion: string, packageName?: string) => {
  const appDir = path.dirname(packageFile);
  const configPath = path.join(appDir, "config.json");
  const composePath = path.join(appDir, "docker-compose.yml");

  const config = JSON.parse(await fs.readFile(configPath, "utf-8")) as AppConfig;
  const compose = yaml.load(await fs.readFile(composePath, "utf-8")) as ComposeYaml;

  const mainService = Object.values(compose?.services ?? {}).find((service) => service["x-runtipi"]?.is_main);
  const mainImage = parseImage(mainService?.image ?? "");

  // Only the main service's image defines the app version; sidecar bumps just bump tipi_version.
  const isMainImage = packageName ? normalizeName(mainImage.name) === normalizeName(packageName) : true;
  if (isMainImage && mainImage.tag === newVersion) {
    config.version = newVersion;
  }

  config.tipi_version = config.tipi_version + 1;
  config.updated_at = Date.now();

  await fs.writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`);
};

if (import.meta.main) {
  const [packageFile, newVersion, packageName] = process.argv.slice(2);

  if (!packageFile || !newVersion) {
    console.error("Usage: bun ./scripts/update-config.ts <packageFile> <newVersion> [packageName]");
    process.exit(1);
  }

  try {
    await updateAppConfig(packageFile, newVersion, packageName);
  } catch (e) {
    console.error(`Failed to update app config, error: ${e}`);
    process.exit(1);
  }
}
