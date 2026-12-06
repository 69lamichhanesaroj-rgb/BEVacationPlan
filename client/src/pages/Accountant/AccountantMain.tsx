import { useEffect, useState } from "react";
import type { Employee, HolidayRequest, User } from "@/Types";
import { getEmployees, getHolidays, getRequests } from "@/api/FakeApi";
import { TopBar } from "@/components/TopBar";
import { EmployeeTable } from "@/components/EmployeeTable";
import { AccountantRequests } from "@/pages/Accountant/AccountantRequests";
import { AccountantCalendar } from "@/pages/Accountant/AccountantCalendar";

const tabs = ["Dashboard", "Requests", "Calendar"];

type Props = { me: User; onLogout: () => void };

export function AccountantMain({ me, onLogout }: Props) {
    const [tab, setTab] = useState("Dashboard");
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [requests, setRequests] = useState<HolidayRequest[]>([]);
    const [holidays, setHolidays] = useState<string[]>([]);

    async function load() {
        setEmployees(await getEmployees());
        setRequests(await getRequests());
        setHolidays(await getHolidays());
    }

    useEffect(() => {
        load();
    }, []);

    function renderTab() {
        switch (tab) {
            case "Dashboard":
                return <EmployeeTable employees={employees} requests={requests} />;
            case "Requests":
                return <AccountantRequests employees={employees} requests={requests} onSaved={load} />;
            case "Calendar":
                return <AccountantCalendar employees={employees} requests={requests} holidays={holidays} />;
        }
    }

    return (
        <main>
            <TopBar username={me.username} tabs={tabs} active={tab} onTab={setTab} onLogout={onLogout} />
            {renderTab()}
        </main>
    );
}
