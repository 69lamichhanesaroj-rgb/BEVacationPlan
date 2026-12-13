import { defineConfig } from "@playwright/test";
import os from "node:os";
import path from "node:path";

// The E2E tests start the real API (with a fresh database every run) and the real client,
// then click through the app in a browser like a user would.
const dbPath = path.join(os.tmpdir(), "holiday-e2e.db");

export default defineConfig({
    testDir: "./e2e",
    workers: 1, // the tests share one database, so they run one after another
    use: {
        baseURL: "http://localhost:3000",
    },
    webServer: [
        {
            command: `rm -f ${dbPath} && dotnet run --project ../server/API --urls http://localhost:5251`,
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
