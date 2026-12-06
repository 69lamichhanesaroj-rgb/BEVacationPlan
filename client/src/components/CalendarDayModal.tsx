import { useState } from "react";
import type { CalendarDay } from "@/Types";
import { createCalendarDay, updateCalendarDay } from "@/api/FakeApi";

type Props = { day: CalendarDay | null; onClose: () => void; onSaved: () => void };

export function CalendarDayModal({ day, onClose, onSaved }: Props) {
    const [date, setDate] = useState(day ? day.date : "");
    const [name, setName] = useState(day ? day.name : "");
    const [error, setError] = useState<string | null>(null);

    async function save() {
        if (date === "" || name.trim() === "") {
            setError("Enter a date and a name.");
            return;
        }
        if (day) {
            await updateCalendarDay(day.id, date, name);
        } else {
            await createCalendarDay(date, name);
        }
        onSaved();
        onClose();
    }

    return (
        <div className="modal">
            <div className="modal-box">
                <h3>{day ? "Edit calendar day" : "Add calendar day"}</h3>

                <label>
                    Date
                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </label>
                <label>
                    Name
                    <input value={name} onChange={(e) => setName(e.target.value)} />
                </label>
                <p>Public holidays and company days cost 0 hours in holiday requests.</p>
                {error && <p className="error">{error}</p>}

                <div className="modal-actions">
                    <button className="btn btn-primary" onClick={save}>Save</button>
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
