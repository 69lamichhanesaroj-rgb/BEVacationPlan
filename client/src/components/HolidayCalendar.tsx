import { useState } from "react";
import { DayPicker, type DayButtonProps } from "react-day-picker";
import type { HolidayRequest } from "@/Types";

type Props = {
    requests: HolidayRequest[];
    holidays: string[];
    selectedDay: string | null;
    onDayClick: (date: string) => void;
    hint?: string;
};

function pad(n: number): string {
    return String(n).padStart(2, "0");
}

function toIso(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function startOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
}

// One day in the calendar, with a coloured dot for approved or pending holiday
function DayButton({ day: _day, children, modifiers, ...props }: DayButtonProps) {
    const marker = modifiers.approved ? "approved" : modifiers.pending ? "pending" : null;

    return (
        <button {...props}>
            {children}
            {marker && <span className={`cal-dot ${marker}`} aria-hidden="true" />}
        </button>
    );
}

const THIS_YEAR = new Date().getFullYear();

export function HolidayCalendar({ requests, holidays, selectedDay, onDayClick, hint }: Props) {
    const [month, setMonth] = useState(() => startOfMonth(new Date()));

    function covers(date: Date, status: HolidayRequest["status"]): boolean {
        const iso = toIso(date);
        return requests.some((r) => r.status === status && iso >= r.startDate && iso <= r.endDate);
    }

    return (
        <section className="calendar-section">
            <div className="cal-head">
                <div>
                    <h3>Holiday calendar</h3>
                    <p className="hint">{hint ?? "Click a day to request holiday"}</p>
                </div>
                <button className="btn btn-primary" onClick={() => setMonth(startOfMonth(new Date()))}>Today</button>
            </div>

            <DayPicker
                className="holiday-calendar"
                month={month}
                onMonthChange={setMonth}
                startMonth={new Date(THIS_YEAR - 1, 0)}
                endMonth={new Date(THIS_YEAR + 2, 11)}
                captionLayout="dropdown"
                navLayout="around"
                weekStartsOn={1}
                showOutsideDays={false}
                modifiers={{
                    holiday: (date: Date) => holidays.includes(toIso(date)),
                    approved: (date: Date) => covers(date, "Approved") || covers(date, "CancellationRequested"),
                    pending: (date: Date) => covers(date, "Pending"),
                    weekend: { dayOfWeek: [0, 6] },
                    selected: (date: Date) => toIso(date) === selectedDay,
                }}
                modifiersClassNames={{
                    holiday: "cal-holiday",
                    approved: "cal-approved",
                    pending: "cal-pending",
                    weekend: "cal-weekend",
                    selected: "cal-selected",
                }}
                components={{ DayButton }}
                onDayClick={(date: Date) => onDayClick(toIso(date))}
                footer={
                    <div className="legend">
                        <span>
                            <i className="cal-swatch approved" /> Approved
                        </span>
                        <span>
                            <i className="cal-swatch pending" /> Pending
                        </span>
                        <span>
                            <i className="cal-swatch holiday" /> Holiday / company day
                        </span>
                    </div>
                }
            />
        </section>
    );
}
