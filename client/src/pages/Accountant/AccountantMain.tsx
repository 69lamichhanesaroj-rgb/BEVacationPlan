import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import type { EmployeeWithBalances, HolidayRequest, TransferRequest, User } from "@/Types";
import { getTransfers } from "@/api/FakeApi";
import { api } from "@/api/client";
import { TopBar } from "@/components/TopBar";
import { AccountantEmployees } from "@/pages/Accountant/AccountantEmployees";
import { AccountantRequests } from "@/pages/Accountant/AccountantRequests";
import { AccountantCalendar } from "@/pages/Accountant/AccountantCalendar";

const tabs = ["Employees", "Requests", "Calendar"];

type Props = { me: User; onLogout: () => void };

export function AccountantMain({ me, onLogout }: Props) {
    const [employees, setEmployees] = useState<EmployeeWithBalances[]>([]);
    const [requests, setRequests] = useState<HolidayRequest[]>([]);
    const [transfers, setTransfers] = useState<TransferRequest[]>([]);
    const [holidays, setHolidays] = useState<string[]>([]);

    async function load() {
        // The employee list has no balances, so we ask for each employee's balance today
        const list: EmployeeWithBalances[] = [];
        for (const employee of await api.employeeGetEmployees()) {
            const balance = await api.ledgerEmployeeBalance(employee.id);
            list.push({ ...employee, balances: balance.accounts });
        }
        setEmployees(list);

        setRequests(await api.holidayRequestGetAll());
        const days = await api.nonWorkingDayGetRange();
        setHolidays(days.map((d) => d.date));
        setTransfers(await getTransfers());
    }

    useEffect(() => {
        load();
    }, []);

    return (
        <main>
            <TopBar username={me.username} basePath="/accountant" tabs={tabs} onLogout={onLogout} />
            <Routes>
                <Route path="employees" element={<AccountantEmployees employees={employees} requests={requests} />} />
                <Route path="requests" element={<AccountantRequests employees={employees} requests={requests} transfers={transfers} onSaved={load} />} />
                <Route path="calendar" element={<AccountantCalendar requests={requests} holidays={holidays} />} />
                <Route path="*" element={<Navigate to="/accountant/employees" />} />
            </Routes>
        </main>
    );
}
