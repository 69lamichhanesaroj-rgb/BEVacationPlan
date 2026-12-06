import { useState } from "react";
import type { ContractType, Employee } from "@/Types";
import { EmployeeModal } from "@/components/Admin/EmployeeModal";

type Props = { employees: Employee[]; onSaved: () => void };

function contractName(type: ContractType): string {
    if (type === "student-intern") return "Student in paid internship";
    return "Salaried";
}

function flagText(employee: Employee): string {
    const flags: string[] = [];
    if (employee.retirement) flags.push("Retirement");
    if (employee.leavingMarket) flags.push("Leaving market");
    if (employee.death) flags.push("Death");
    return flags.length > 0 ? flags.join(", ") : "—";
}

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
                    <p className="hint">Contract details and employment flags. Mid-month start/end is pro-rated. Monthly salary values are kept by the accountant.</p>
                </div>
                <button className="btn btn-outline" onClick={addEmployee}>Add employee</button>
            </div>

            <div className="table-wrap">
                <table className="table">
                    <thead>
                    <tr>
                        <th>Name</th>
                        <th>Start date</th>
                        <th>End date</th>
                        <th>FTE</th>
                        <th>Contract</th>
                        <th>Flags</th>
                        <th></th>
                    </tr>
                    </thead>
                    <tbody>
                    {employees.map((employee) => (
                        <tr key={employee.user.id}>
                            <td>{employee.user.username}</td>
                            <td>{employee.startDate}</td>
                            <td>{employee.endDate || "—"}</td>
                            <td>{employee.fte}%</td>
                            <td>{contractName(employee.contractType)}</td>
                            <td>{flagText(employee)}</td>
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
