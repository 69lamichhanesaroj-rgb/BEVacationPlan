import { useState } from "react";
import { accountName, type Employee, type HolidayRequest } from "@/Types";
import { updateRequest } from "@/api/FakeApi";

type Props = {
    request: HolidayRequest;
    employee: Employee;
    onClose: () => void;
    onSaved: () => void;
};

export function ReviewRequestModal({ request, employee, onClose, onSaved }: Props) {
    const [comment, setComment] = useState(request.comment);
    const [error, setError] = useState<string | null>(null);

    const balance = employee.balances.find((b) => b.account === request.account);
    const availableHours = balance?.remainingHours ?? 0;
    const enoughBalance = availableHours >= request.hours;

    async function save(status: "approved" | "rejected") {
        if (comment.trim() === "") {
            setError("A comment is required.");
            return;
        }
        await updateRequest(request.id, status, comment);
        onSaved();
        onClose();
    }

    return (
        <div className="modal">
            <div className="modal-box">
                <h3>Review request</h3>
                <p>{employee.user.username} · {accountName(request.account)}</p>
                <p>{request.from}–{request.to} · {request.workdays} workdays · {request.hours}h</p>

                <ul className="check-list">
                    <li className={enoughBalance ? "ok" : "bad"}>
                        {enoughBalance ? "✓" : "✗"} Balance: {request.hours}h needed, {availableHours}h available
                    </li>
                    <li>✓ Weekends and holidays are excluded from the workday count</li>
                    <li>
                        {request.account === "week6"
                            ? "Week 6: approve at employee request unless work makes it impossible"
                            : "Hovedferie: 15 workdays between 1 May and 30 Sep when applicable"}
                    </li>
                </ul>

                {!enoughBalance && <p className="error">Insufficient balance — this request cannot be approved.</p>}

                <label>
                    Comment
                    <textarea
                        rows={3}
                        value={comment}
                        onChange={(e) => {
                            setComment(e.target.value);
                            setError(null);
                        }}
                    />
                </label>
                {error && <p className="error">{error}</p>}

                <div className="modal-actions">
                    <button className="btn btn-primary" disabled={!enoughBalance} onClick={() => save("approved")}>
                        Approve
                    </button>
                    <button className="btn btn-outline" onClick={() => save("rejected")}>Reject</button>
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
