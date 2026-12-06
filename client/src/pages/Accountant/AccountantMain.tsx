import { useEffect, useState } from "react";
import type { Absence, Employee, HolidayRequest, TransferRequest, User } from "@/Types";
import { getAbsences, getEmployees, getHolidays, getRequests, getTransfers } from "@/api/FakeApi";
import { TopBar } from "@/components/TopBar";
import { AccountantEmployees } from "@/pages/Accountant/AccountantEmployees";
import { AccountantRequests } from "@/pages/Accountant/AccountantRequests";
import { AccountantCalendar } from "@/pages/Accountant/AccountantCalendar";

const tabs = ["Employees", "Requests", "Calendar"];

type Props = { me: User; onLogout: () => void };

export function AccountantMain({ me, onLogout }: Props) {
    const [tab, setTab] = useState("Employees");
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

    function renderTab() {
        switch (tab) {
            case "Employees":
                return <AccountantEmployees employees={employees} requests={requests} />;
            case "Requests":
                return <AccountantRequests employees={employees} requests={requests} transfers={transfers} onSaved={load} />;
            case "Calendar":
                return <AccountantCalendar requests={requests} absences={absences} holidays={holidays} />;
        }
    }

    return (
        <main>
            <TopBar username={me.username} tabs={tabs} active={tab} onTab={setTab} onLogout={onLogout} />
            {renderTab()}
        </main>
    );
}
