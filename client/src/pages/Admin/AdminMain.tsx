import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import type { CalendarDay, Employee, HistoryEntry, Parameter, User, WorkSchedule } from "@/Types";
import type { EmployeeDto } from "@/api/Api";
import { getEmployees, getHistory, getSchedules } from "@/api/FakeApi";
import { api } from "@/api/client";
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
    const [presets, setPresets] = useState<string[]>([]);
    const [calendarDays, setCalendarDays] = useState<CalendarDay[]>([]);
    const [employees, setEmployees] = useState<EmployeeDto[]>([]);
    const [schedules, setSchedules] = useState<WorkSchedule[]>([]);
    const [scheduleEmployees, setScheduleEmployees] = useState<Employee[]>([]);
    const [history, setHistory] = useState<HistoryEntry[]>([]);

    async function load() {
        setParameters(await api.holidayRuleGetCurrent());
        setPresets(await api.holidayRuleGetPresets());
        setCalendarDays(await api.nonWorkingDayGetRange());
        setEmployees(await api.employeeGetEmployees());

        setSchedules(await getSchedules());
        setScheduleEmployees(await getEmployees());
        setHistory(await getHistory());
    }

    useEffect(() => {
        load().catch((e) => console.error("load failed", e));
    }, []);

    return (
        <main>
            <TopBar email={me.email} basePath="/admin" tabs={tabs} onLogout={onLogout} />
            <Routes>
                <Route path="parameters" element={<AdminParameters parameters={parameters} onSaved={load} />} />
                <Route path="presets" element={<AdminPresets presets={presets} onSaved={load} />} />
                <Route path="calendar" element={<AdminCalendar calendarDays={calendarDays} onSaved={load} />} />
                <Route path="schedules" element={<AdminSchedules employees={scheduleEmployees} schedules={schedules} onSaved={load} />} />
                <Route path="employees" element={<AdminEmployees employees={employees} onSaved={load} />} />
                <Route path="log" element={<AdminLog history={history} />} />
                <Route path="*" element={<Navigate to="/admin/parameters" />} />
            </Routes>
        </main>
    );
}
