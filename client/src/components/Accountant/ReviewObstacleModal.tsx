import { useState } from "react";
import type { ObstacleDto } from "@/api/Api";
import { api, errorMessage } from "@/api/client";

type Props = {
    obstacle: ObstacleDto;
    onClose: () => void;
    onSaved: () => void;
};

export function ReviewObstacleModal({ obstacle, onClose, onSaved }: Props) {
    const [comment, setComment] = useState("");
    const [error, setError] = useState<string | null>(null);

    async function save(approve: boolean) {
        if (!approve && comment.trim() === "") {
            setError("A comment is required when rejecting.");
            return;
        }
        try {
            if (approve) await api.obstacleApprove(obstacle.id, { note: comment });
            else await api.obstacleReject(obstacle.id, { note: comment });
            onSaved();
            onClose();
        } catch (e) {
            setError(await errorMessage(e));
        }
    }

    return (
        <div className="modal">
            <div className="modal-box">
                <h3>Review obstacle</h3>
                <p>{obstacle.employeeName} · {obstacle.type} · {obstacle.fromDate}–{obstacle.toDate} · {obstacle.hours.toFixed(2)}h</p>
                <p>Documentation: {obstacle.documentationReference}</p>
                <ul className="check-list">
                    <li>Ill before the holiday: the days come back</li>
                    <li>Ill during weeks 1–5: replacement days only after the first 5 sick days, with documentation</li>
                    <li>Week 6: only in special cases, a doctor's note can be asked for at the employer's cost</li>
                </ul>
                <p>Approving gives the hours of these days back to the same account.</p>

                <label>
                    Comment (required when rejecting)
                    <textarea rows={3} value={comment} onChange={(e) => { setComment(e.target.value); setError(null); }} />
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
