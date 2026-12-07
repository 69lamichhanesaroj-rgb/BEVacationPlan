import type { Balance, Employee, HolidayRequest } from "@/Types";

type Props = { employees: Employee[]; requests: HolidayRequest[] };

function balanceText(balance: Balance | undefined) {
    if (!balance) return "—";
    return (
        <>
            {balance.remainingHours.toFixed(2)}h ({balance.remainingDays}d)
            <br />
            <span className="hint">expires {balance.expiry}</span>
        </>
    );
}

export function AccountantEmployees({ employees, requests }: Props) {
    return (
        <div className="table-wrap">
            <table className="table">
                <thead>
                <tr>
                    <th>Employee</th>
                    <th>Weeks 1–5 left</th>
                    <th>Week 6 left</th>
                    <th>Pending</th>
                    <th>Obstacle</th>
                </tr>
                </thead>
                <tbody>
                {employees.map((employee) => {
                    const weeks1_5 = employee.balances.find((b) => b.account === "weeks1_5");
                    const week6 = employee.balances.find((b) => b.account === "week6");
                    const pending = requests.filter((r) => r.employeeId === employee.user.id && r.status === "pending");

                    return (
                        <tr key={employee.user.id}>
                            <td>{employee.user.username}</td>
                            <td>{balanceText(weeks1_5)}</td>
                            <td>{balanceText(week6)}</td>
                            <td>{pending.length > 0 ? pending.length : "—"}</td>
                            <td>{employee.obstacle || "—"}</td>
                        </tr>
                    );
                })}
                </tbody>
            </table>
        </div>
    );
}
