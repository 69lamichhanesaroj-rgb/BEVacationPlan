import { useEffect, useState } from "react";
import type { Absence, HolidayRequest, TransferRequest, User } from "@/Types";
import { getAbsences, getHolidays, getMyRequests, getMyTransfers } from "@/api/FakeApi";
import { TopBar } from "@/components/TopBar";
import { EmployeeDashboard } from "@/pages/Employee/EmployeeDashboard";
import { EmployeeCalendar } from "@/pages/Employee/EmployeeCalendar";

const tabs = ["Dashboard", "Calendar"];

type Props = { me: User; onLogout: () => void };

export function EmployeeMain({ me, onLogout }: Props) {
    const [tab, setTab] = useState("Dashboard");
    const [requests, setRequests] = useState<HolidayRequest[]>([]);
    const [transfers, setTransfers] = useState<TransferRequest[]>([]);
    const [absences, setAbsences] = useState<Absence[]>([]);
    const [holidays, setHolidays] = useState<string[]>([]);

    async function load() {
        setRequests(await getMyRequests());
        setTransfers(await getMyTransfers());
        setAbsences(await getAbsences());
        setHolidays(await getHolidays());
    }

    useEffect(() => {
        load();
    }, []);

    function renderTab() {
        switch (tab) {
            case "Dashboard":
                return <EmployeeDashboard requests={requests} transfers={transfers} onSaved={load} />;
            case "Calendar":
                return <EmployeeCalendar requests={requests} absences={absences} holidays={holidays} onSaved={load} />;
        }
    }

    return (
        <main>
            <TopBar username={me.username} tabs={tabs} active={tab} onTab={setTab} onLogout={onLogout} />
            {renderTab()}
        </main>
    );
}
