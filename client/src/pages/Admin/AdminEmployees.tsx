import { useState } from "react";
import type { Employee } from "@/Types";
import { EmployeeModal } from "@/components/Admin/EmployeeModal";

type Props = { employees: Employee[]; onSaved: () => void };

export function AdminEmployees({ employees, onSaved }: Props) {
    const [showModal, setShowModal] = useState(false);
    const [edit, setEdit] = useState<Employee | null>(null);

    function addEmployee() {
        setEdit(null);
        setShowModal(true);
    }

    function editEmployee(employee: Employee) {
        setEdit(employee);
        setShowModal(true);
    }

    return (
        <>
            <div className="section-head">
                <div>
                    <h3>Employees</h3>
                    <p className="hint">Every employee gets a work schedule when they are created.</p>
                </div>
                <button className="btn btn-outline" onClick={addEmployee}>Add employee</button>
            </div>

            <div className="table-wrap">
                <table className="table">
                    <thead>
                    <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Start date</th>
                        <th>End date</th>
                        <th></th>
                    </tr>
                    </thead>
                    <tbody>
                    {employees.map((employee) => (
                        <tr key={employee.user.id}>
                            <td>{employee.user.username}</td>
                            <td>{employee.user.email}</td>
                            <td>{employee.startDate}</td>
                            <td>{employee.endDate || "—"}</td>
                            <td>
                                <button className="btn btn-outline btn-sm" onClick={() => editEmployee(employee)}>
                                    Edit
                                </button>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>

            {showModal && <EmployeeModal employee={edit} onClose={() => setShowModal(false)} onSaved={onSaved} />}
        </>
    );
}
