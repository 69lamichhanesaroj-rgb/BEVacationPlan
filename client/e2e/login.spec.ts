import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test("employee lands on the dashboard", async ({ page }) => {
    await login(page, "employee@businessesbjerg.com", "employee123");

    await expect(page).toHaveURL(/\/employee\/dashboard/);
    await expect(page.getByText("My balance")).toBeVisible();
});

test("accountant lands on the employee overview", async ({ page }) => {
    await login(page, "accountant@businessesbjerg.com", "accountant123");

    await expect(page).toHaveURL(/\/accountant\/employees/);
});

test("admin lands on the parameters page", async ({ page }) => {
    await login(page, "owner@businessesbjerg.com", "owner123");

    await expect(page).toHaveURL(/\/admin\/parameters/);
});

test("wrong password shows an error and stays on the login page", async ({ page }) => {
    await login(page, "employee@businessesbjerg.com", "wrong-password");

    await expect(page).toHaveURL(/\/login/);
    await expect(page.locator(".error")).toBeVisible();
});

test("employee cannot open the accountant pages", async ({ page }) => {
    await login(page, "employee@businessesbjerg.com", "employee123");
    await expect(page).toHaveURL(/\/employee\/dashboard/);

    await page.goto("/accountant/requests");

    await expect(page).not.toHaveURL(/\/accountant/);
});
