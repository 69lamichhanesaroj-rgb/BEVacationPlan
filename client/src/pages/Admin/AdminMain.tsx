import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router";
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
import { AdminCalendar } from "@/pages/Admin/AdminCalendar";
import { AdminSchedules } from "@/pages/Admin/AdminSchedules";
import { AdminEmployees } from "@/pages/Admin/AdminEmployees";
import { AdminLog } from "@/pages/Admin/AdminLog";

const tabs = ["Parameters", "Presets", "Calendar", "Schedules", "Employees", "Log"];

type Props = { me: User; onLogout: () => void };

export function AdminMain({ me, onLogout }: Props) {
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

    return (
        <main>
            <TopBar username={me.username} basePath="/admin" tabs={tabs} onLogout={onLogout} />
            <Routes>
                <Route path="parameters" element={<AdminParameters parameters={parameters} onSaved={load} />} />
                <Route path="presets" element={<AdminPresets presets={presets} onSaved={load} />} />
                <Route path="calendar" element={<AdminCalendar calendarDays={calendarDays} onSaved={load} />} />
                <Route path="schedules" element={<AdminSchedules employees={employees} schedules={schedules} onSaved={load} />} />
                <Route path="employees" element={<AdminEmployees employees={employees} onSaved={load} />} />
                <Route path="log" element={<AdminLog history={history} />} />
                <Route path="*" element={<Navigate to="/admin/parameters" />} />
            </Routes>
        </main>
    );
}
