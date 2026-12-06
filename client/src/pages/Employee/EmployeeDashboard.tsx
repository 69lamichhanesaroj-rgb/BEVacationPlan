import type { Balance, HolidayRequest } from "@/Types";
import { BalanceCards } from "@/components/BalanceCards";
import { RequestsTable } from "@/components/RequestsTable";

type Props = { balances: Balance[]; requests: HolidayRequest[]; onSaved: () => void };

export function EmployeeDashboard({ balances, requests, onSaved }: Props) {
    return (
        <>
            <BalanceCards balances={balances} />
            <RequestsTable requests={requests} onSaved={onSaved} />
        </>
    );
}
