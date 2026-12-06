import type { BalanceLineDto } from "@/api/Api";
import type { EmployeeWithBalances, HolidayRequest } from "@/Types";

type Props = { employees: EmployeeWithBalances[]; requests: HolidayRequest[] };

function balanceText(balance: BalanceLineDto | undefined) {
    if (!balance) return "—";
    return `${balance.availableHours.toFixed(2)}h`;
}

export function AccountantEmployees({ employees, requests }: Props) {
    return (
        <div className="table-wrap">
            <table className="table">
                <thead>
                <tr>
                    <th>Employee</th>
                    <th>Email</th>
                    <th>Weeks 1–5 available</th>
                    <th>Week 6 available</th>
                    <th>Pending</th>
                </tr>
                </thead>
                <tbody>
                {employees.map((employee) => {
                    const weeks1_5 = employee.balances.find((b) => b.account === "Week15");
                    const week6 = employee.balances.find((b) => b.account === "Week6");
                    const pending = requests.filter((r) => r.employeeId === employee.id && r.status === "Pending");

                    return (
                        <tr key={employee.id}>
                            <td>{employee.fullName}</td>
                            <td>{employee.email}</td>
                            <td>{balanceText(weeks1_5)}</td>
                            <td>{balanceText(week6)}</td>
                            <td>{pending.length > 0 ? pending.length : "—"}</td>
                        </tr>
                    );
                })}
                </tbody>
            </table>
        </div>
    );
}
