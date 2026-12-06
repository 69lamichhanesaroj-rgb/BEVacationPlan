import { useState } from "react";
import type { WorkDay } from "@/Types";
import { api, errorMessage } from "@/api/client";
import { ScheduleFields } from "@/components/Admin/ScheduleFields";

type Props = { onClose: () => void; onSaved: () => void };

const defaultWeek: WorkDay[] = [
    { from: "08:00", to: "15:30" },
    { from: "08:00", to: "15:30" },
    { from: "08:00", to: "15:30" },
    { from: "08:00", to: "15:30" },
    { from: "08:00", to: "15:00" },
];

export function EmployeeModal({ onClose, onSaved }: Props) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [hireDate, setHireDate] = useState("");
    const [days, setDays] = useState<WorkDay[]>(defaultWeek);
    const [error, setError] = useState<string | null>(null);

    async function save() {
        if (name.trim() === "" || email.trim() === "" || password === "" || hireDate === "") {
            setError("Name, email, password and start date are required.");
            return;
        }
        
        const workDays = days.map((day, index) => ({
            weekday: index + 1,
            from: day.from === "" ? null : day.from,
            to: day.to === "" ? null : day.to,
        }));

        try {
            await api.employeeCreateEmployee({ fullName: name, email, password, hireDate, days: workDays });
            onSaved();
            onClose();
        } catch (e) {
            setError(await errorMessage(e));
        }
    }

    return (
        <div className="modal">
            <div className="modal-box wide">
                <h3>Add employee</h3>

                <div className="form-grid">
                    <label>
                        Name
                        <input value={name} onChange={(e) => setName(e.target.value)} />
                    </label>
                    <label>
                        Email
                        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                    </label>
                    <label>
                        Password
                        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                    </label>
                    <label>
                        Start date
                        <input type="date" value={hireDate} onChange={(e) => setHireDate(e.target.value)} />
                    </label>
                </div>

                <p>Work schedule from the start date. Leave a day empty for a day off.</p>
                <ScheduleFields days={days} onChange={setDays} />

                {error && <p className="error">{error}</p>}

                <div className="modal-actions">
                    <button className="btn btn-primary" onClick={save}>Save</button>
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
