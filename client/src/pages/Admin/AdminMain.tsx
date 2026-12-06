import { useEffect, useState } from "react";
import type {
    CalendarDay,
    Employee,
    HistoryEntry,
    Parameter,
    Preset,
    User,
    WorkSchedule,
} from "@/Types";
import {
    getCalendarDays,
    getEmployees,
    getHistory,
    getParameters,
    getPresets,
    getSchedules,
} from "@/api/FakeApi";
import { TopBar } from "@/components/TopBar";
import { AdminParameters } from "@/pages/Admin/AdminParameters";
import { AdminPresets } from "@/pages/Admin/AdminPresets";
import { AdminCalendarSchedules } from "@/pages/Admin/AdminCalendarSchedules";
import { AdminEmployees } from "@/pages/Admin/AdminEmployees";

const tabs = ["Parameters", "Presets", "Calendar & Schedules", "Employees"];

type Props = { me: User; onLogout: () => void };

export function AdminMain({ me, onLogout }: Props) {
    const [tab, setTab] = useState("Parameters");
    const [parameters, setParameters] = useState<Parameter[]>([]);
    const [presets, setPresets] = useState<Preset[]>([]);
    const [calendarDays, setCalendarDays] = useState<CalendarDay[]>([]);
    const [schedules, setSchedules] = useState<WorkSchedule[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [history, setHistory] = useState<HistoryEntry[]>([]);

    async function load() {
        const [parameterList, presetList, calendarList, scheduleList, employeeList, historyList] = await Promise.all([
            getParameters(),
            getPresets(),
            getCalendarDays(),
            getSchedules(),
            getEmployees(),
            getHistory(),
        ]);

        setParameters(parameterList);
        setPresets(presetList);
        setCalendarDays(calendarList);
        setSchedules(scheduleList);
        setEmployees(employeeList);
        setHistory(historyList);
    }

    useEffect(() => {
        load();
    }, []);

    function renderTab() {
        switch (tab) {
            case "Parameters":
                return <AdminParameters parameters={parameters} history={history} onSaved={load} />;
            case "Presets":
                return <AdminPresets presets={presets} onSaved={load} />;
            case "Calendar & Schedules":
                return <AdminCalendarSchedules employees={employees} calendarDays={calendarDays} schedules={schedules} onSaved={load} />;
            case "Employees":
                return <AdminEmployees employees={employees} onSaved={load} />;
        }
    }

    return (
        <main>
            <TopBar username={me.username} tabs={tabs} active={tab} onTab={setTab} onLogout={onLogout} />
            {renderTab()}
        </main>
    );
}
