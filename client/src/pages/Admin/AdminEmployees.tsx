import { useState } from "react";
import type { EmployeeDto } from "@/api/Api";
import { EmployeeModal } from "@/components/Admin/EmployeeModal";
import { EndDateModal } from "@/components/Admin/EndDateModal";
import { EditEmployeeModal } from "@/components/Admin/EditEmployeeModal";

type Props = { employees: EmployeeDto[]; onSaved: () => void };

export function AdminEmployees({ employees, onSaved }: Props) {
    const [showAdd, setShowAdd] = useState(false);
    const [endFor, setEndFor] = useState<EmployeeDto | null>(null);
    const [editFor, setEditFor] = useState<EmployeeDto | null>(null);

    return (
        <>
            <div className="section-head">
                <div>
                    <h3>Employees</h3>
                    <p className="hint">Every employee gets a work schedule when they are created.</p>
                </div>
                <button className="btn btn-outline" onClick={() => setShowAdd(true)}>Add employee</button>
            </div>

            <div className="table-wrap">
                <table className="table">
                    <thead>
                    <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Start date</th>
                        <th>End date</th>
                        <th>Hours per week</th>
                        <th></th>
                    </tr>
                    </thead>
                    <tbody>
                    {employees.map((employee) => (
                        <tr key={employee.id}>
                            <td>{employee.fullName}</td>
                            <td>{employee.email}</td>
                            <td>{employee.hireDate}</td>
                            <td>{employee.endDate ?? "—"}</td>
                            <td>{employee.weeklyHours.toFixed(2)}</td>
                            <td>
                                <button className="btn btn-outline btn-sm" onClick={() => setEditFor(employee)}>
                                    Edit
                                </button>
                                <button className="btn btn-outline btn-sm" onClick={() => setEndFor(employee)}>
                                    Set end date
                                </button>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>

            {showAdd && <EmployeeModal onClose={() => setShowAdd(false)} onSaved={onSaved} />}
            {endFor && <EndDateModal employee={endFor} onClose={() => setEndFor(null)} onSaved={onSaved} />}
            {editFor && <EditEmployeeModal employee={editFor} onClose={() => setEditFor(null)} onSaved={onSaved} />}
        </>
    );
}
