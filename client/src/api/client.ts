import { Api } from "@/api/Api";
import type { Role, User } from "@/Types";

// The logged in user and their token are kept in localStorage, so a page reload keeps you logged in.


// A JWT is three base64 parts; the middle one holds "exp" (expiry, in seconds)
function isExpired(token: string): boolean {
    try {
        const payload = JSON.parse(atob(token.split(".")[1]!.replace(/-/g, "+").replace(/_/g, "/")));
        return payload.exp * 1000 < Date.now();
    } catch {
        return true; // not a readable token, treat it as expired
    }
}
export function getSavedUser(): User | null {
    const token = localStorage.getItem("token");
    const json = localStorage.getItem("user");

    // No token, or an expired one. forget the saved login so the app starts at /login
    if (!token || !json || isExpired(token)) {
        clearLogin();
        return null;
    }
    return JSON.parse(json);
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
        // The page is leaving. Never resolving stops the generated client from
        // trying to parse the empty 401 body and throwing the JSON error.
        return new Promise<Response>(() => {});
    }
    return response;
}

// Where the backend runs, change this when the API is deployed
const apiUrl = "http://localhost:5251";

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
