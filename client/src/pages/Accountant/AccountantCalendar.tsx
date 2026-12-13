import { useState } from "react";
import type { Absence, HolidayRequest } from "@/Types";
import type { CalendarDayDto } from "@/api/Api";
import { HolidayCalendar } from "@/components/HolidayCalendar";
import { AbsenceList } from "@/components/AbsenceList";

type Props = { requests: HolidayRequest[]; absences: Absence[]; days: CalendarDayDto[]; holidays: string[] };

export function AccountantCalendar({ requests, absences, days, holidays }: Props) {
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
            <AbsenceList day={day} absences={absences} days={days} />
        </div>
    );
}
