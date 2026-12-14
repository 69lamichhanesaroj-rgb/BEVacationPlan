import { useState } from "react";
import type { EmployeeDto } from "@/api/Api";
import { api, errorMessage } from "@/api/client";

type Props = { employee: EmployeeDto; onClose: () => void; onSaved: () => void };

export function EditEmployeeModal({ employee, onClose, onSaved }: Props) {
    const [name, setName] = useState(employee.fullName);
    const [email, setEmail] = useState(employee.email);
    const [error, setError] = useState<string | null>(null);

    async function save() {
        if (name.trim() === "" || email.trim() === "") {
            setError("Name and email are required.");
            return;
        }
        try {
            await api.employeeUpdateEmployee(employee.id, { fullName: name, email });
            onSaved();
            onClose();
        } catch (e) {
            setError(await errorMessage(e));
        }
    }

    return (
        <div className="modal">
            <div className="modal-box">
                <h3>Edit employee</h3>
                <label>
                    Name
                    <input value={name} onChange={(e) => setName(e.target.value)} />
                </label>
                <label>
                    Email (also used to log in)
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </label>
                {error && <p className="error">{error}</p>}

                <div className="modal-actions">
                    <button className="btn btn-primary" onClick={save}>Save</button>
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
