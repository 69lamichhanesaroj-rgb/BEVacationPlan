import { useState } from "react";
import type { HolidayRequest } from "@/Types";
import { api, errorMessage } from "@/api/client";

type Props = { request: HolidayRequest; onClose: () => void; onSaved: () => void };

export function ObstacleModal({ request, onClose, onSaved }: Props) {
    const [type, setType] = useState("Illness");
    const [from, setFrom] = useState(request.startDate);
    const [to, setTo] = useState(request.startDate);
    const [docRef, setDocRef] = useState("");
    const [error, setError] = useState<string | null>(null);

    async function submit() {
        try {
            await api.obstacleReport({
                holidayRequestId: request.id,
                type,
                fromDate: from,
                toDate: to,
                documentationReference: docRef,
            });
            onSaved();
            onClose();
        } catch (e) {
            setError(await errorMessage(e));
        }
    }

    return (
        <div className="modal">
            <div className="modal-box">
                <h3>Report illness / obstacle</h3>
                <p>Holiday {request.startDate}–{request.endDate}. Choose the days inside it that were affected.</p>
                <select value={type} onChange={(e) => setType(e.target.value)}>
                    <option value="Illness">Illness</option>
                    <option value="ParentalLeave">Parental leave</option>
                    <option value="Strike">Strike</option>
                    <option value="Other">Other</option>
                </select>
                <label>
                    From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
                </label>
                <label>
                    To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
                </label>
                <label>
                    Documentation ref <input value={docRef} onChange={(e) => setDocRef(e.target.value)} />
                </label>
                <p>
                    Ill before the holiday: the days come back. Ill during weeks 1–5: replacement days after the first 5
                    sick days. Week 6: only in special cases. The accountant decides.
                </p>
                {error && <p className="error">{error}</p>}
                <div className="modal-actions">
                    <button className="btn btn-primary" onClick={submit}>Save</button>
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
