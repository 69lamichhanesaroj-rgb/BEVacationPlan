import { useState } from "react";
import { accountName, type EmployeeWithBalances, type HolidayRequest, type RequestStatus } from "@/Types";
import { updateRequest } from "@/api/FakeApi";
import { errorMessage } from "@/api/client";

type Props = {
    request: HolidayRequest;
    employee: EmployeeWithBalances;
    onClose: () => void;
    onSaved: () => void;
};

export function ReviewRequestModal({ request, employee, onClose, onSaved }: Props) {
    const [comment, setComment] = useState(request.comment ?? "");
    const [error, setError] = useState<string | null>(null);

    // "Cancelling" means the employee wants to cancel a holiday that was already approved.
    const isCancellation = request.status === "Cancelling";
    const balance = employee.balances.find((b) => b.account === request.account);
    const availableHours = balance ? balance.availableHours : 0;

    async function save(approve: boolean) {
        if (!approve && comment.trim() === "") {
            setError("A comment is required when rejecting.");
            return;
        }

        let status: RequestStatus;
        if (isCancellation) {
            status = approve ? "Cancelled" : "Approved";
        } else {
            status = approve ? "Approved" : "Rejected";
        }

        try {
            await updateRequest(request.id, status, comment);
            onSaved();
            onClose();
        } catch (e) {
            setError(errorMessage(e));
        }
    }

    return (
        <div className="modal">
            <div className="modal-box">
                <h3>{isCancellation ? "Review cancellation" : "Review request"}</h3>
                <p>{request.employeeName} · {accountName(request.account)}</p>
                <p>{request.startDate}–{request.endDate} · {request.hours.toFixed(2)}h</p>

                {isCancellation ? (
                    <p>The employee wants to cancel this approved holiday. Approving gives the hours back.</p>
                ) : (
                    <ul className="check-list">
                        <li>Balance: {request.hours.toFixed(2)}h needed, {availableHours.toFixed(2)}h available (up to 1 week of holiday debt is allowed)</li>
                        <li>Weekends and holidays are not counted in the workdays</li>
                        <li>
                            {request.account === "Week6"
                                ? "Week 6: approve at employee request unless work makes it impossible"
                                : "Main holiday: 15 workdays between 1 May and 30 Sep when applicable"}
                        </li>
                    </ul>
                )}

                <label>
                    Comment (required when rejecting)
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
                    <button className="btn btn-primary" onClick={() => save(true)}>Approve</button>
                    <button className="btn btn-outline" onClick={() => save(false)}>Reject</button>
                    <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}
