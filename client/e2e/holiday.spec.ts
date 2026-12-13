import { expect, test } from "@playwright/test";
import { futureMonday, iso, login, logout } from "./helpers";

// The main story: the employee asks for holiday, the accountant approves it, the employee sees it approved.
test("employee requests holiday and the accountant approves it", async ({ page }) => {
    const monday = futureMonday(5);
    const wednesday = new Date(monday);
    wednesday.setDate(monday.getDate() + 2);
    const start = iso(monday);
    const end = iso(wednesday);

    // Employee: pick a day in the calendar, then change the dates in the request form
    await login(page, "employee@businessesbjerg.com", "employee123");
    await page.getByRole("link", { name: "Calendar" }).click();
    await page.getByRole("button", { name: /15th/ }).click();
    await page.getByRole("button", { name: "Request holiday" }).click();
    await page.getByRole("textbox", { name: "From", exact: true }).fill(start);
    await page.getByRole("textbox", { name: "To", exact: true }).fill(end);
    await expect(page.getByText("available after")).toBeVisible(); // the backend preview has loaded
    await page.getByRole("button", { name: "Submit" }).click();

    const myRow = page.getByRole("row", { name: new RegExp(start) });
    await expect(myRow).toContainText("Pending");
    await logout(page);

    // Accountant: review the request and approve it
    await login(page, "accountant@businessesbjerg.com", "accountant123");
    await page.getByRole("link", { name: "Requests" }).click();
    const row = page.getByRole("row", { name: new RegExp(start) });
    await row.getByRole("button", { name: "Review" }).click();
    await page.getByRole("button", { name: "Approve", exact: true }).click();
    await expect(row).toContainText("Approved");
    await logout(page);

    // Employee: the request is now approved
    await login(page, "employee@businessesbjerg.com", "employee123");
    await expect(page.getByRole("row", { name: new RegExp(start) })).toContainText("Approved");
});
