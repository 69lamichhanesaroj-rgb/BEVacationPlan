import { useState, type FormEvent } from "react";
import { api, saveLogin, toRole } from "@/api/client";
import type { User } from "@/Types";

type Props = { onLogin: (user: User) => void };

export function LoginPage({ onLogin }: Props) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const response = await api.authLogin({ email, password });
            const user: User = { id: response.id, email: response.email, username: response.email, role: toRole(response.role) };
            saveLogin(response.token, user);
            onLogin(user);
        } catch {
            setError("Invalid email or password");
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="login">
            <h1>BUSINESS ESBJERG</h1>

            <p className="error" style={{ visibility: error ? "visible" : "hidden" }}>{error ?? "placeholder"}</p>

            <form onSubmit={handleSubmit}>
                <label>
                    <h3>Email: </h3>
                    <input
                        className="login-input"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter email"
                    />
                </label>

                <label>
                    <h3>Password: </h3>
                    <input
                        className="login-input"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                    />
                </label>
                <label className="login-checkbox">
                    <input
                        type="checkbox"
                        checked={showPassword}
                        onChange={(e) => setShowPassword(e.target.checked)}
                    />
                    Show password
                </label>
                <button className="btn btn-primary" type="submit" disabled={loading}>
                    {loading ? "Logging in..." : "Log in"}
                </button>
            </form>
        </main>
    );
}
