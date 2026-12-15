import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import type { Absence, HolidayRequest, TransferRequest, User } from "@/Types";
import type { CalendarDayDto, ObstacleDto } from "@/api/Api";
import { api, loadCalendar } from "@/api/client";
import { TopBar } from "@/components/TopBar";
import { EmployeeDashboard } from "@/pages/Employee/EmployeeDashboard";
import { EmployeeCalendar } from "@/pages/Employee/EmployeeCalendar";

const tabs = ["Dashboard", "Calendar"];

type Props = { me: User; onLogout: () => void };

export function EmployeeMain({ me, onLogout }: Props) {
    const [requests, setRequests] = useState<HolidayRequest[]>([]);
    const [transfers, setTransfers] = useState<TransferRequest[]>([]);
    const [obstacles, setObstacles] = useState<ObstacleDto[]>([]);
    const [absences, setAbsences] = useState<Absence[]>([]);
    const [calendarDays, setCalendarDays] = useState<CalendarDayDto[]>([]);
    const [holidays, setHolidays] = useState<string[]>([]);

    async function load() {
        // Start all requests at the same time instead of one after the other
        const [mine, days, transferList, obstacleList, calendar] = await Promise.all([
            api.holidayRequestMine(),
            api.nonWorkingDayGetRange(),
            api.transferMine(),
            api.obstacleMine(),
            loadCalendar(),
        ]);
        setRequests(mine);
        setHolidays(days.map((d) => d.date));
        setTransfers(transferList);
        setObstacles(obstacleList);
        setAbsences(calendar.absences);
        setCalendarDays(calendar.days);
    }

    useEffect(() => {
        load().catch((e) => console.error("load failed", e));
    }, []);

    return (
        <main>
            <TopBar email={me.email} basePath="/employee" tabs={tabs} onLogout={onLogout} />
            <Routes>
                <Route
                    path="dashboard"
                    element={<EmployeeDashboard requests={requests} transfers={transfers} obstacles={obstacles} onSaved={load} />}
                />
                <Route
                    path="calendar"
                    element={<EmployeeCalendar requests={requests} absences={absences} days={calendarDays} holidays={holidays} onSaved={load} />}
                />
                <Route path="*" element={<Navigate to="/employee/dashboard" />} />
            </Routes>
        </main>
    );
}
