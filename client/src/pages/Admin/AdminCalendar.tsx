import { useState } from "react";
import type { CalendarDay } from "@/Types";
import { CalendarDayModal } from "@/components/Admin/CalendarDayModal";

type Props = { calendarDays: CalendarDay[]; onSaved: () => void };

export function AdminCalendar({ calendarDays, onSaved }: Props) {
    const [showModal, setShowModal] = useState(false);
    const [edit, setEdit] = useState<CalendarDay | null>(null);

    function addDay() {
        setEdit(null);
        setShowModal(true);
    }

    function editDay(day: CalendarDay) {
        setEdit(day);
        setShowModal(true);
    }

    return (
        <>
            <div className="section-head">
                <div>
                    <h3>Calendar</h3>
                    <p className="hint">Danish public holidays and company days. These days cost 0 hours.</p>
                </div>
                <button className="btn btn-outline" onClick={addDay}>Add calendar day</button>
            </div>

            <div className="table-wrap">
                <table className="table">
                    <thead>
                    <tr>
                        <th>Date</th>
                        <th>Name</th>
                        <th></th>
                    </tr>
                    </thead>
                    <tbody>
                    {calendarDays.map((day) => (
                        <tr key={day.id}>
                            <td>{day.date}</td>
                            <td>{day.name}</td>
                            <td>
                                <button className="btn btn-outline btn-sm" onClick={() => editDay(day)}>
                                    Edit
                                </button>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>

            {showModal && <CalendarDayModal day={edit} onClose={() => setShowModal(false)} onSaved={onSaved} />}
        </>
    );
}
