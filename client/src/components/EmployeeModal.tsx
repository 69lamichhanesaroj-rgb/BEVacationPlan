import { useState } from "react";
import type { ContractType, Employee, EmployeeInput } from "@/Types";
import { createEmployee, updateEmployee } from "@/api/FakeApi";

type Props = { employee: Employee | null; onClose: () => void; onSaved: () => void };

export function EmployeeModal({ employee, onClose, onSaved }: Props) {
    const [name, setName] = useState(employee ? employee.user.username : "");
    const [startDate, setStartDate] = useState(employee ? employee.startDate : "");
    const [endDate, setEndDate] = useState(employee ? employee.endDate : "");
    const [fte, setFte] = useState(employee ? employee.fte : 100);
    const [contractType, setContractType] = useState<ContractType>(employee ? employee.contractType : "salaried");
    const [retirement, setRetirement] = useState(employee ? employee.retirement : false);
    const [leavingMarket, setLeavingMarket] = useState(employee ? employee.leavingMarket : false);
    const [death, setDeath] = useState(employee ? employee.death : false);
    const [error, setError] = useState<string | null>(null);

    async function save() {
        if (name.trim() === "" || startDate === "") {
            setError("Name and start date are required.");
            return;
        }

        const input: EmployeeInput = {
            name,
            startDate,
            endDate,
            fte,
            contractType,
            retirement,
            leavingMarket,
            death,
        };

        if (employee) {
            await updateEmployee(employee.user.id, input);
        } else {
            await createEmployee(input);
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
                        Contract type
                        <select value={contractType} onChange={(e) => setContractType(e.target.value as ContractType)}>
                            <option value="salaried">Salaried</option>
                            <option value="student-intern">Student in paid internship</option>
                        </select>
                    </label>
                    <label>
                        Start date
                        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                    </label>
                    <label>
                        End date
                        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                    </label>
                    <label>
                        FTE %
                        <input type="number" min="0" max="100" value={fte} onChange={(e) => setFte(Number(e.target.value))} />
                    </label>
                </div>

                <label className="check-row">
                    <input type="checkbox" checked={retirement} onChange={(e) => setRetirement(e.target.checked)} />
                    Retirement
                </label>
                <label className="check-row">
                    <input type="checkbox" checked={leavingMarket} onChange={(e) => setLeavingMarket(e.target.checked)} />
                    Leaving the labour market
                </label>
                <label className="check-row">
                    <input type="checkbox" checked={death} onChange={(e) => setDeath(e.target.checked)} />
                    Death (paid to estate)
                </label>

                <p>An end date stops accrual and enables final settlement.</p>
                {error && <p className="error">{error}</p>}

                <div className="modal-actions">
                    <button className="btn btn-primary" onClick={save}>Save</button>
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
