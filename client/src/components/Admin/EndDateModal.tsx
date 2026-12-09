import { useState } from "react";
import type { EmployeeDto } from "@/api/Api";
import { api, errorMessage } from "@/api/client";

type Props = { employee: EmployeeDto; onClose: () => void; onSaved: () => void };

export function EndDateModal({ employee, onClose, onSaved }: Props) {
    const [endDate, setEndDate] = useState(employee.endDate ?? "");
    const [error, setError] = useState<string | null>(null);

    async function save() {
        if (endDate === "") {
            setError("Choose an end date.");
            return;
        }
        try {
            await api.employeeDeactivate(employee.id, { endDate });
            onSaved();
            onClose();
        } catch (e) {
            setError(await errorMessage(e));
        }
    }

    return (
        <div className="modal">
            <div className="modal-box">
                <h3>End employment — {employee.fullName}</h3>
                <label>
                    End date
                    <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                </label>
                <p>An end date stops accrual. The employee and their history are kept.</p>
                {error && <p className="error">{error}</p>}

                <div className="modal-actions">
                    <button className="btn btn-primary" onClick={save}>Save</button>
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
