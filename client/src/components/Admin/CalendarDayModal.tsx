import { useState } from "react";
import { api, errorMessage } from "@/api/client";

type Props = { onClose: () => void; onSaved: () => void };

export function CalendarDayModal({ onClose, onSaved }: Props) {
    const [date, setDate] = useState("");
    const [name, setName] = useState("");
    const [error, setError] = useState<string | null>(null);

    async function save() {
        if (date === "" || name.trim() === "") {
            setError("Enter a date and a name.");
            return;
        }
        try {
            await api.nonWorkingDayAddCompanyDay({ date, name });
            onSaved();
            onClose();
        } catch (e) {
            setError(await errorMessage(e));
        }
    }

    return (
        <div className="modal">
            <div className="modal-box">
                <h3>Add company day</h3>

                <label>
                    Date
                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </label>
                <label>
                    Name
                    <input value={name} onChange={(e) => setName(e.target.value)} />
                </label>
                <p>Company days cost 0 hours in holiday requests.</p>
                {error && <p className="error">{error}</p>}

                <div className="modal-actions">
                    <button className="btn btn-primary" onClick={save}>Save</button>
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
