import { expect, type Page } from "@playwright/test";

export async function login(page: Page, email: string, password: string) {
    await page.goto("/login");
    await page.getByPlaceholder("Enter email").fill(email);
    await page.getByPlaceholder("Enter password").fill(password);
    await page.getByRole("button", { name: "Log in" }).click();
}

export async function logout(page: Page) {
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/login/);
}

// A Monday some weeks from now as "yyyy-mm-dd", so the holiday is always in the future
export function futureMonday(weeksAhead: number): Date {
    const day = new Date();
    day.setDate(day.getDate() + 7 * weeksAhead);
    while (day.getDay() !== 1) day.setDate(day.getDate() + 1);
    return day;
}

export function iso(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
}
