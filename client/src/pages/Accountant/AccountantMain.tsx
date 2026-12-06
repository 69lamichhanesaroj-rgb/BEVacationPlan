import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import type { Absence, Employee, HolidayRequest, TransferRequest, User } from "@/Types";
import { getAbsences, getEmployees, getHolidays, getRequests, getTransfers } from "@/api/FakeApi";
import { TopBar } from "@/components/TopBar";
import { AccountantEmployees } from "@/pages/Accountant/AccountantEmployees";
import { AccountantRequests } from "@/pages/Accountant/AccountantRequests";
import { AccountantCalendar } from "@/pages/Accountant/AccountantCalendar";

const tabs = ["Employees", "Requests", "Calendar"];

type Props = { me: User; onLogout: () => void };

export function AccountantMain({ me, onLogout }: Props) {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [requests, setRequests] = useState<HolidayRequest[]>([]);
    const [transfers, setTransfers] = useState<TransferRequest[]>([]);
    const [absences, setAbsences] = useState<Absence[]>([]);
    const [holidays, setHolidays] = useState<string[]>([]);

    async function load() {
        setEmployees(await getEmployees());
        setRequests(await getRequests());
        setTransfers(await getTransfers());
        setAbsences(await getAbsences());
        setHolidays(await getHolidays());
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
                <Route path="calendar" element={<AccountantCalendar requests={requests} absences={absences} holidays={holidays} />} />
                <Route path="*" element={<Navigate to="/accountant/employees" />} />
            </Routes>
        </main>
    );
}
