import { Api, type CalendarDayDto } from "@/api/Api";
import type { Absence, Role, User } from "@/Types";

// The logged in user and their token are kept in localStorage, so a page reload keeps you logged in.

export function getSavedUser(): User | null {
    const json = localStorage.getItem("user");
    const token = localStorage.getItem("token");
    if (!json || !token) return null;

    // A saved login whose token has expired counts as logged out
    if (tokenExpired(token)) {
        clearLogin();
        return null;
    }
    return JSON.parse(json);
}

// The middle part of a JWT is base64 encoded JSON. "exp" is when it expires, in seconds since 1970.
function tokenExpired(token: string): boolean {
    try {
        const middle = token.split(".")[1]!.replace(/-/g, "+").replace(/_/g, "/");
        const payload = JSON.parse(atob(middle));
        return payload.exp * 1000 < Date.now();
    } catch {
        return true; // not a token we can read
    }
}

export function saveLogin(token: string, user: User) {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
}

export function clearLogin() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
}

// The backend calls the admin "systemowner"
export function toRole(backendRole: string): Role {
    if (backendRole === "systemowner") return "admin";
    return backendRole as Role;
}

// Adds the token to every request, and sends you back to the login page when it has expired
async function fetchWithToken(input: RequestInfo | URL, init: RequestInit = {}) {
    const token = localStorage.getItem("token");
    const headers = new Headers(init.headers);
    if (token) headers.set("Authorization", `Bearer ${token}`);

    const response = await fetch(input, { ...init, headers });

    if (response.status === 401 && token) {
        clearLogin();
        window.location.href = "/login";
        // The browser is leaving the page, so never answer: the page then doesn't show an error first
        return new Promise<Response>(() => {});
    }
    return response;
}

// Where the backend runs: the local API while developing (and in the E2E tests),
// the deployed API on Fly otherwise. Change the Fly address if you rename the app in server/fly.toml.
const apiUrl = window.location.hostname === "localhost"
    ? "http://localhost:5251"
    : "https://bevacationplan-api.fly.dev";

export const api = new Api({
    baseUrl: apiUrl,
    customFetch: fetchWithToken as typeof fetch,
}).api;

// The backend sends errors as { message: "..." }.
// For typed endpoints the generated client has already read it into "error",
// for the others we read the response body ourselves.
export async function errorMessage(e: any): Promise<string> {
    if (e?.error?.message) return e.error.message;
    if (e instanceof Response) {
        try {
            const body = await e.json();
            if (body?.message) return body.message;
        } catch {
            // the body was empty or not JSON
        }
    }
    return e?.message ?? "Something went wrong, please try again.";
}

// Everyone's holiday for the calendar, from the start of this month and one year ahead
// (the backend gives at most a year at a time). Days has how many people are present/absent each day.
export async function loadCalendar(): Promise<{ absences: Absence[]; days: CalendarDayDto[] }> {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const from = `${now.getFullYear()}-${month}-01`;
    const lastDay = new Date(now.getFullYear() + 1, now.getMonth(), 0); // the day before the same month next year
    const to = `${lastDay.getFullYear()}-${String(lastDay.getMonth() + 1).padStart(2, "0")}-${String(lastDay.getDate()).padStart(2, "0")}`;

    const calendar = await api.calendarGet({ from, to });

    const absences: Absence[] = [];
    for (const employee of calendar.employees) {
        for (const period of employee.periods) {
            absences.push({ employeeName: employee.name, startDate: period.startDate, endDate: period.endDate, status: period.status });
        }
    }
    return { absences, days: calendar.days };
}