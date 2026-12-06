import { useEffect, useState } from "react";
import type { Balance, HolidayRequest, User } from "@/Types";
import { getHolidays, getMyBalances, getMyRequests } from "@/api/FakeApi";
import { TopBar } from "@/components/TopBar";
import { EmployeeDashboard } from "@/pages/Employee/EmployeeDashboard";
import { EmployeeCalendar } from "@/pages/Employee/EmployeeCalendar";

const tabs = ["Dashboard", "Calendar"];

type Props = { me: User; onLogout: () => void };

export function EmployeeMain({ me, onLogout }: Props) {
    const [tab, setTab] = useState("Dashboard");
    const [balances, setBalances] = useState<Balance[]>([]);
    const [requests, setRequests] = useState<HolidayRequest[]>([]);
    const [holidays, setHolidays] = useState<string[]>([]);

    async function load() {
        setBalances(await getMyBalances());
        setRequests(await getMyRequests());
        setHolidays(await getHolidays());
    }

    useEffect(() => {
        load();
    }, []);

    function renderTab() {
        switch (tab) {
            case "Dashboard":
                return <EmployeeDashboard balances={balances} requests={requests} onSaved={load} />;
            case "Calendar":
                return <EmployeeCalendar requests={requests} balances={balances} holidays={holidays} onSaved={load} />;
        }
    }

    return (
        <main>
            <TopBar username={me.username} tabs={tabs} active={tab} onTab={setTab} onLogout={onLogout} />
            {renderTab()}
        </main>
    );
}
