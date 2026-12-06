import { Api } from "@/api/Api";
import type { Role, User } from "@/Types";

// The logged in user and their token are kept in localStorage, so a page reload keeps you logged in.

export function getSavedUser(): User | null {
    const json = localStorage.getItem("user");
    return json ? JSON.parse(json) : null;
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
    }
    return response;
}

// Where the backend runs, change this when the API is deployed
const apiUrl = "http://localhost:5251";

export const api = new Api({
    baseUrl: apiUrl,
    customFetch: fetchWithToken as typeof fetch,
}).api;

// The backend sends errors as { message: "..." }, the generated client throws them with the body in "error"
export function errorMessage(e: any): string {
    return e?.error?.message ?? e?.message ?? "Something went wrong, please try again.";
}
