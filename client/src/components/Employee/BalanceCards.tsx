import { accountName } from "@/Types";
import type { BalanceLineDto } from "@/api/Api";

export function BalanceCards({ balances }: { balances: BalanceLineDto[] }) {
    return (
        <div className="cards">
            {balances.map((b) => (
                <section key={b.account} className="card">
                    <h2>{accountName(b.account)}</h2>
                    <p>{b.availableHours.toFixed(2)}h available</p>
                    <p>{b.totalHours.toFixed(2)}h earned in total</p>
                </section>
            ))}
        </div>
    );
}
