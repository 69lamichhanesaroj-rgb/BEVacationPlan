import { useState } from "react";
import type { CalendarDay } from "@/Types";
import { api, errorMessage } from "@/api/client";
import { CalendarDayModal } from "@/components/Admin/CalendarDayModal";

type Props = { calendarDays: CalendarDay[]; onSaved: () => void };

export function AdminCalendar({ calendarDays, onSaved }: Props) {
    const [showModal, setShowModal] = useState(false);
    const [year, setYear] = useState(new Date().getFullYear());
    const [error, setError] = useState<string | null>(null);

    async function importYear() {
        setError(null);
        try {
            await api.nonWorkingDayImportPublicHolidays(year);
            onSaved();
        } catch (e) {
            setError(await errorMessage(e));
        }
    }

    async function remove(day: CalendarDay) {
        setError(null);
        try {
            await api.nonWorkingDayRemoveCompanyDay(day.id);
            onSaved();
        } catch (e) {
            setError(await errorMessage(e));
        }
    }

    return (
        <>
            <div className="section-head">
                <div>
                    <h3>Calendar</h3>
                    <p className="hint">Danish public holidays and company days. These days cost 0 hours.</p>
                </div>
                <input className="date-input year-input" type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} />
                <button className="btn btn-outline" onClick={importYear}>Import public holidays</button>
                <button className="btn btn-outline" onClick={() => setShowModal(true)}>Add company day</button>
            </div>
            {error && <p className="error">{error}</p>}

            <div className="table-wrap">
                <table className="table">
                    <thead>
                    <tr>
                        <th>Date</th>
                        <th>Name</th>
                        <th>Type</th>
                        <th></th>
                    </tr>
                    </thead>
                    <tbody>
                    {calendarDays.map((day) => (
                        <tr key={day.id}>
                            <td>{day.date}</td>
                            <td>{day.name}</td>
                            <td>{day.kind === "CompanyDay" ? "Company day" : "Public holiday"}</td>
                            <td>
                                {day.kind === "CompanyDay" && (
                                    <button className="btn btn-outline btn-sm" onClick={() => remove(day)}>
                                        Delete
                                    </button>
                                )}
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>

            {showModal && <CalendarDayModal onClose={() => setShowModal(false)} onSaved={onSaved} />}
        </>
    );
}
