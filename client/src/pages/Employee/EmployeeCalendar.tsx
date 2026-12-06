import { useState } from "react";
import type { Balance, HolidayRequest } from "@/Types";
import { HolidayCalendar } from "@/components/HolidayCalendar";
import { RequestModal } from "@/components/Employee/RequestModal";
import { RequestsTable } from "@/components/Employee/RequestsTable";

type Props = { requests: HolidayRequest[]; balances: Balance[]; holidays: string[]; onSaved: () => void };

export function EmployeeCalendar({ requests, balances, holidays, onSaved }: Props) {
    const [selectedDay, setSelectedDay] = useState<string | null>(null);

    return (
        <>
            <HolidayCalendar requests={requests} holidays={holidays} onDayClick={setSelectedDay} />
            {selectedDay && <RequestModal day={selectedDay} balances={balances} onClose={() => setSelectedDay(null)} onSaved={onSaved} />}
            <RequestsTable requests={requests} onSaved={onSaved} />
        </>
    );
}
