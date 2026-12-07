import { useState } from "react";
import type { HolidayRequest } from "@/Types";
import { HolidayCalendar } from "@/components/HolidayCalendar";
import { AbsenceList } from "@/components/AbsenceList";

type Props = { requests: HolidayRequest[]; holidays: string[] };

export function AccountantCalendar({ requests, holidays }: Props) {
    const [day, setDay] = useState<string | null>(null);

    // Who is away: everything that is not rejected, withdrawn or cancelled
    const absences = requests.filter((r) => r.status === "Pending" || r.status === "Approved" || r.status === "Cancelling");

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
