import { useState } from "react";
import type { Absence, HolidayRequest } from "@/Types";
import type { CalendarDayDto } from "@/api/Api";
import { HolidayCalendar } from "@/components/HolidayCalendar";
import { AbsenceList } from "@/components/AbsenceList";
import { RequestModal } from "@/components/Employee/RequestModal";
import { RequestsTable } from "@/components/Employee/RequestsTable";

type Props = { requests: HolidayRequest[]; absences: Absence[]; days: CalendarDayDto[]; holidays: string[]; onSaved: () => void };

export function EmployeeCalendar({ requests, absences, days, holidays, onSaved }: Props) {
    const [selectedDay, setSelectedDay] = useState<string | null>(null);
    const [showRequest, setShowRequest] = useState(false);

    return (
        <>
            <div className="calendar-layout">
                <HolidayCalendar
                    requests={requests}
                    holidays={holidays}
                    selectedDay={selectedDay}
                    onDayClick={setSelectedDay}
                    hint="Click a day to see who is away"
                />
                <AbsenceList day={selectedDay} absences={absences} days={days} onRequest={() => setShowRequest(true)} />
            </div>

            <div className="section-head">
                <h3>My requests</h3>
            </div>
            <RequestsTable requests={requests} onSaved={onSaved} />

            {showRequest && selectedDay && (
                <RequestModal day={selectedDay} onClose={() => setShowRequest(false)} onSaved={onSaved} />
            )}
        </>
    );
}
