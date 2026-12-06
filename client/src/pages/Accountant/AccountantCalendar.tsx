import { useState } from "react";
import { accountName, type Employee, type HolidayRequest } from "@/Types";
import { HolidayCalendar } from "@/components/HolidayCalendar";

type Props = { employees: Employee[]; requests: HolidayRequest[]; holidays: string[] };

export function AccountantCalendar({ employees, requests, holidays }: Props) {
    const [day, setDay] = useState<string | null>(null);

    const dayRequests = day
        ? requests.filter((r) => r.status !== "rejected" && r.from <= day && day <= r.to)
        : [];

    return (
        <>
            <HolidayCalendar
                requests={requests}
                holidays={holidays}
                onDayClick={setDay}
                hint="Click a day to see who is on holiday"
            />

            <section className="card">
                <h2>{day ? `Holiday on ${day}` : "Holiday details"}</h2>
                {dayRequests.length === 0 ? (
                    <div className="hint">
                        {day ? "No one is on holiday on this day." : "Click a day in the calendar to see who is on holiday."}
                    </div>
                ) : (
                    <ul className="day-list">
                        {dayRequests.map((request) => {
                            const employee = employees.find((e) => e.user.id === request.employeeId);
                            return (
                                <li key={request.id}>
                                    <strong>{employee ? employee.user.username : "Unknown"}</strong>
                                    <span>
                                        {accountName(request.account)}
                                        {" · "}
                                        <span className="capitalize">{request.status}</span>
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </section>
        </>
    );
}
