import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import type { Absence, EmployeeWithBalances, HolidayRequest, TransferRequest, User } from "@/Types";
import type { CalendarDayDto, ObstacleDto } from "@/api/Api";
import { api, loadCalendar } from "@/api/client";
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
    const [obstacles, setObstacles] = useState<ObstacleDto[]>([]);
    const [absences, setAbsences] = useState<Absence[]>([]);
    const [calendarDays, setCalendarDays] = useState<CalendarDayDto[]>([]);
    const [holidays, setHolidays] = useState<string[]>([]);

    async function load() {
        const list: EmployeeWithBalances[] = [];
        for (const employee of await api.employeeGetEmployees()) {
            const balance = await api.ledgerEmployeeBalance(employee.id);
            list.push({ ...employee, balances: balance.accounts });
        }
        setEmployees(list);

        setRequests(await api.holidayRequestGetAll());
        const days = await api.nonWorkingDayGetRange();
        setHolidays(days.map((d) => d.date));
        setTransfers(await api.transferGetAll());
        setObstacles(await api.obstacleGetAll());

        const calendar = await loadCalendar();
        setAbsences(calendar.absences);
        setCalendarDays(calendar.days);
    }

    useEffect(() => {
        load().catch((e) => console.error("load failed", e));
    }, []);

    return (
        <main>
            <TopBar email={me.email} basePath="/accountant" tabs={tabs} onLogout={onLogout} />
            <Routes>
                <Route path="employees" element={<AccountantEmployees employees={employees} requests={requests} />} />
                <Route path="requests" element={<AccountantRequests employees={employees} requests={requests} transfers={transfers} obstacles={obstacles} onSaved={load} />} />
                <Route path="calendar" element={<AccountantCalendar requests={requests} absences={absences} days={calendarDays} holidays={holidays} />} />
                <Route path="*" element={<Navigate to="/accountant/employees" />} />
            </Routes>
        </main>
    );
}
