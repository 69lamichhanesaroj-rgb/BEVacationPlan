import { useEffect, useState } from "react";
import type { Account } from "@/Types";
import type { RequestPreviewDto } from "@/api/Api";
import { api, errorMessage } from "@/api/client";

type Props = { day: string; onClose: () => void; onSaved: () => void };

export function RequestModal({ day, onClose, onSaved }: Props) {
    const [account, setAccount] = useState<Account>("Week15");
    const [from, setFrom] = useState(day);
    const [to, setTo] = useState(day);
    const [preview, setPreview] = useState<RequestPreviewDto | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Ask the backend what the request would cost every time the account or dates change
    async function loadPreview() {
        setPreview(null);
        setError(null);
        if (from === "" || to === "") return;
        try {
            setPreview(await api.holidayRequestPreview({ account, startDate: from, endDate: to }));
        } catch (e) {
            setError(await errorMessage(e));
        }
    }

    useEffect(() => {
        loadPreview();
    }, [account, from, to]);

    async function submit() {
        try {
            await api.holidayRequestSubmit({ account, startDate: from, endDate: to });
            onSaved();
            onClose();
        } catch (e) {
            setError(await errorMessage(e));
        }
    }

    return (
        <div className="modal">
            <div className="modal-box">
                <h3>New request</h3>
                <label>
                    Account{" "}
                    <select value={account} onChange={(e) => setAccount(e.target.value as Account)}>
                        <option value="Week15">Weeks 1–5</option>
                        <option value="Week6">Week 6</option>
                    </select>
                </label>
                <label>
                    From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
                </label>
                <label>
                    To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
                </label>

                {preview && (
                    <p>
                        {preview.totalHours.toFixed(2)}h · available after: {preview.availableAfter.toFixed(2)}h
                    </p>
                )}
                {preview && preview.problems.map((problem) => (
                    <p key={problem} className="error">{problem}</p>
                ))}
                {error && <p className="error">{error}</p>}

                <div className="modal-actions">
                    <button className="btn btn-primary" onClick={submit} disabled={!preview || !preview.canSubmit}>
                        Submit
                    </button>
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
