import { cpSync, existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";

const root = process.cwd();
const apiDir = path.join(root, "src/app/api");
const parkedApi = path.join(root, "src/api-parked");

mkdirSync(path.join(root, "public/data"), { recursive: true });
cpSync(path.join(root, "data/availability-seed.json"), path.join(root, "public/data/availability-seed.json"));
writeFileSync(path.join(root, "public/.nojekyll"), "");

if (existsSync(parkedApi)) rmSync(parkedApi, { recursive: true, force: true });
if (existsSync(apiDir)) renameSync(apiDir, parkedApi);

const result = spawnSync("npx", ["next", "build"], {
  stdio: "inherit",
  env: {
    ...process.env,
    GITHUB_PAGES: "1",
    NEXT_PUBLIC_BASE_PATH: "/Devs_Bach",
  },
});

if (existsSync(parkedApi)) renameSync(parkedApi, apiDir);
process.exit(result.status ?? 1);
