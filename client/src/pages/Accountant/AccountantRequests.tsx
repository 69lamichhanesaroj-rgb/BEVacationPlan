import { useState } from "react";
import { accountName, type EmployeeWithBalances, type HolidayRequest, type TransferRequest } from "@/Types";
import { ReviewRequestModal } from "@/components/Accountant/ReviewRequestModal";
import { ReviewTransferModal } from "@/components/Accountant/ReviewTransferModal";
import { ReviewObstacleModal } from "@/components/Accountant/ReviewObstacleModal";
import type { ObstacleDto } from "@/api/Api";

type Props = {
    employees: EmployeeWithBalances[];
    requests: HolidayRequest[];
    transfers: TransferRequest[];
    obstacles: ObstacleDto[];
    onSaved: () => void;
};

function needsReview(request: HolidayRequest): boolean {
    return request.status === "Pending" || request.status === "CancellationRequested";
}

export function AccountantRequests({ employees, requests, transfers, obstacles, onSaved }: Props) {
    const [review, setReview] = useState<HolidayRequest | null>(null);
    const [reviewTransfer, setReviewTransfer] = useState<TransferRequest | null>(null);
    const [reviewObstacle, setReviewObstacle] = useState<ObstacleDto | null>(null);

    // Requests that need a decision are shown first.
    const sorted = [...requests.filter(needsReview), ...requests.filter((r) => !needsReview(r))];

    const reviewEmployee = review ? employees.find((e) => e.id === review.employeeId) : undefined;

    return (
        <>
            <div className="section-head">
                <h3>Holiday requests</h3>
            </div>
            <div className="table-wrap">
                <table className="table">
                    <thead>
                    <tr>
                        <th>Employee</th>
                        <th>Account</th>
                        <th>Dates</th>
                        <th>Hours</th>
                        <th>Status</th>
                        <th>Comment</th>
                        <th></th>
                    </tr>
                    </thead>
                    <tbody>
                    {sorted.map((request) => (
                        <tr key={request.id}>
                            <td>{request.employeeName}</td>
                            <td>{accountName(request.account)}</td>
                            <td>{request.startDate}–{request.endDate}</td>
                            <td>{request.hours.toFixed(2)}</td>
                            <td>{request.status}</td>
                            <td>{request.comment}</td>
                            <td>
                                {needsReview(request) && (
                                    <button className="btn btn-outline btn-sm" onClick={() => setReview(request)}>
                                        Review
                                    </button>
                                )}
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>

            <div className="section-head">
                <h3>Transfer requests</h3>
            </div>
            <div className="table-wrap">
                <table className="table">
                    <thead>
                    <tr>
                        <th>Employee</th>
                        <th>Account</th>
                        <th>From period ending</th>
                        <th>Hours</th>
                        <th>Status</th>
                        <th>Comment</th>
                        <th></th>
                    </tr>
                    </thead>
                    <tbody>
                    {transfers.map((transfer) => (
                        <tr key={transfer.id}>
                            <td>{transfer.employeeName}</td>
                            <td>{accountName(transfer.account)}</td>
                            <td>{transfer.sourceExpiresOn}</td>
                            <td>{transfer.hours.toFixed(2)}</td>
                            <td>{transfer.status}</td>
                            <td>{transfer.comment}</td>
                            <td>
                                {transfer.status === "Pending" && (
                                    <button className="btn btn-outline btn-sm" onClick={() => setReviewTransfer(transfer)}>
                                        Review
                                    </button>
                                )}
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>

            <div className="section-head">
                <h3>Illness and other obstacles</h3>
            </div>
            <div className="table-wrap">
                <table className="table">
                    <thead>
                    <tr>
                        <th>Employee</th>
                        <th>Type</th>
                        <th>Dates</th>
                        <th>Hours</th>
                        <th>Documentation</th>
                        <th>Status</th>
                        <th></th>
                    </tr>
                    </thead>
                    <tbody>
                    {obstacles.map((obstacle) => (
                        <tr key={obstacle.id}>
                            <td>{obstacle.employeeName}</td>
                            <td>{obstacle.type}</td>
                            <td>{obstacle.fromDate}–{obstacle.toDate}</td>
                            <td>{obstacle.hours.toFixed(2)}</td>
                            <td>{obstacle.documentationReference}</td>
                            <td>{obstacle.status}</td>
                            <td>
                                {obstacle.status === "Pending" && (
                                    <button className="btn btn-outline btn-sm" onClick={() => setReviewObstacle(obstacle)}>
                                        Review
                                    </button>
                                )}
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>

            {review && reviewEmployee && (
                <ReviewRequestModal
                    request={review}
                    employee={reviewEmployee}
                    onClose={() => setReview(null)}
                    onSaved={onSaved}
                />
            )}
            {reviewTransfer && (
                <ReviewTransferModal
                    transfer={reviewTransfer}
                    onClose={() => setReviewTransfer(null)}
                    onSaved={onSaved}
                />
            )}
            {reviewObstacle && (
                <ReviewObstacleModal
                    obstacle={reviewObstacle}
                    onClose={() => setReviewObstacle(null)}
                    onSaved={onSaved}
                />
            )}
        </>
    );
}
