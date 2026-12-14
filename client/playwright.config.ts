import fs from "node:fs";
import { defineConfig } from "@playwright/test";
import os from "node:os";
import path from "node:path";

const dbPath = path.join(os.tmpdir(), "holiday-e2e.db");

// Fresh database every run — otherwise last run's approved requests
// block this run's submissions (overlap → Submit stays disabled).
try { fs.rmSync(dbPath, { force: true }); } catch {}

export default defineConfig({
    testDir: "./e2e",
    workers: 1, // the tests share one database, so they run one after another
    use: {
        baseURL: "http://localhost:3000",
    },
    webServer: [
        {
            command: "dotnet run --project ../server/API --urls http://localhost:5251",
            url: "http://localhost:5251/swagger/v1/swagger.json",
            timeout: 120_000,
            env: {
                ConnectionStrings__Default: `Data Source=${dbPath}`,
                Jwt__Key: "e2e-test-key-that-is-at-least-32-characters-long",
            },
        },
        {
            command: "bun src/index.ts",
            url: "http://localhost:3000",
            timeout: 60_000,
        },
    ],
});
