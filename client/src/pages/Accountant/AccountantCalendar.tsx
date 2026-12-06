import { useState } from "react";
import type { Absence, HolidayRequest } from "@/Types";
import { HolidayCalendar } from "@/components/HolidayCalendar";
import { AbsenceList } from "@/components/AbsenceList";

type Props = { requests: HolidayRequest[]; absences: Absence[]; holidays: string[] };

export function AccountantCalendar({ requests, absences, holidays }: Props) {
    const [day, setDay] = useState<string | null>(null);

    return (
        <div className="calendar-layout">
            <HolidayCalendar
                requests={requests}
                holidays={holidays}
                selectedDay={day}
                onDayClick={setDay}
                hint="Click a day to see who is on holiday"
            />
            <AbsenceList day={day} absences={absences} />
        </div>
    );
}
