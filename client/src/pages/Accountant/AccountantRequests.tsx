import { useState } from "react";
import { accountName, type EmployeeWithBalances, type HolidayRequest, type TransferRequest } from "@/Types";
import { ReviewRequestModal } from "@/components/Accountant/ReviewRequestModal";
import { ReviewTransferModal } from "@/components/Accountant/ReviewTransferModal";

type Props = {
    employees: EmployeeWithBalances[];
    requests: HolidayRequest[];
    transfers: TransferRequest[];
    onSaved: () => void;
};

function needsReview(request: HolidayRequest): boolean {
    return request.status === "Pending" || request.status === "Cancelling";
}

export function AccountantRequests({ employees, requests, transfers, onSaved }: Props) {
    const [review, setReview] = useState<HolidayRequest | null>(null);
    const [reviewTransfer, setReviewTransfer] = useState<TransferRequest | null>(null);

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
                            <td className="capitalize">{request.status}</td>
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
                            <td>{transfer.hours.toFixed(2)}</td>
                            <td className="capitalize">{transfer.status}</td>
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
        </>
    );
}
