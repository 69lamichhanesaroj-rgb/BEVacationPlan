import { useState } from "react";
import type { Employee, EmployeeInput, WorkDay } from "@/Types";
import { createEmployee, updateEmployee } from "@/api/FakeApi";
import { ScheduleFields } from "@/components/Admin/ScheduleFields";

type Props = { employee: Employee | null; onClose: () => void; onSaved: () => void };

const defaultWeek: WorkDay[] = [
    { from: "08:00", to: "15:30" },
    { from: "08:00", to: "15:30" },
    { from: "08:00", to: "15:30" },
    { from: "08:00", to: "15:30" },
    { from: "08:00", to: "15:00" },
];

export function EmployeeModal({ employee, onClose, onSaved }: Props) {
    const [name, setName] = useState(employee ? employee.user.username : "");
    const [email, setEmail] = useState(employee ? employee.user.email : "");
    const [startDate, setStartDate] = useState(employee ? employee.startDate : "");
    const [endDate, setEndDate] = useState(employee ? employee.endDate : "");
    const [days, setDays] = useState<WorkDay[]>(defaultWeek);
    const [error, setError] = useState<string | null>(null);

    async function save() {
        if (name.trim() === "" || email.trim() === "" || startDate === "") {
            setError("Name, email and start date are required.");
            return;
        }

        const input: EmployeeInput = { name, email, startDate, endDate };

        if (employee) {
            await updateEmployee(employee.user.id, input);
        } else {
            await createEmployee(input, days);
        }
        onSaved();
        onClose();
    }

    return (
        <div className="modal">
            <div className="modal-box wide">
                <h3>{employee ? "Edit employee" : "Add employee"}</h3>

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
                        Start date
                        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                    </label>
                    <label>
                        End date
                        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                    </label>
                </div>

                {!employee && (
                    <>
                        <p>Work schedule from the start date. Leave a day empty for a day off.</p>
                        <ScheduleFields days={days} onChange={setDays} />
                    </>
                )}

                <p>An end date stops accrual.</p>
                {error && <p className="error">{error}</p>}

                <div className="modal-actions">
                    <button className="btn btn-primary" onClick={save}>Save</button>
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
