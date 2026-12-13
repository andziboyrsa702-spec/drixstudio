const fs = require("node:fs");
const path = require("node:path");

/**
 * electron-builder omits nested node_modules directories inside extraResources by default.
 * Copying .next/standalone/node_modules here ensures the packaged app-server contains
 * Next.js and every traced runtime dependency needed to boot cleanly after installation.
 */
exports.default = async function afterPack(context) {
  const repoRoot = path.resolve(__dirname, "../..");
  const standaloneDir = path.join(repoRoot, ".next", "standalone");
  const standaloneNodeModules = path.join(standaloneDir, "node_modules");

  const resourcesDir =
    context.electronPlatformName === "darwin"
      ? path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`, "Contents", "Resources")
      : path.join(context.appOutDir, "resources");

  const targetServerDir = path.join(resourcesDir, "app-server");
  const targetNodeModules = path.join(targetServerDir, "node_modules");

  if (!fs.existsSync(standaloneNodeModules)) {
    throw new Error(`Standalone node_modules missing at ${standaloneNodeModules}. Run npm run build and npm run desktop:prepare first.`);
  }

  fs.mkdirSync(targetServerDir, { recursive: true });
  fs.cpSync(standaloneNodeModules, targetNodeModules, { recursive: true, force: true });

  const publicEnvSrc = path.join(standaloneDir, "public-env.json");
  if (fs.existsSync(publicEnvSrc)) {
    fs.copyFileSync(publicEnvSrc, path.join(targetServerDir, "public-env.json"));
  }

  for (const required of [
    path.join(targetServerDir, "server.js"),
    path.join(targetServerDir, ".next", "static"),
    path.join(targetNodeModules, "next", "package.json")
  ]) {
    if (!fs.existsSync(required)) {
      throw new Error(`afterPack verification failed — missing packaged resource: ${required}`);
    }
  }

  console.log(`[desktop] Verified packaged standalone server at ${targetServerDir}`);
};
