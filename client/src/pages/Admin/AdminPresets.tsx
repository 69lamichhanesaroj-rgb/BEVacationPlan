import { useState } from "react";
import { firstOfNextMonth } from "@/Types";
import { api, errorMessage } from "@/api/client";

type Props = { presets: string[]; onSaved: () => void };

export function AdminPresets({ presets, onSaved }: Props) {
    const [effectiveFrom, setEffectiveFrom] = useState(firstOfNextMonth());
    const [message, setMessage] = useState<string | null>(null);

    async function usePreset(presetName: string) {
        try {
            await api.holidayRuleApplyPreset({ presetName, effectiveFrom });
            setMessage(`"${presetName}" applies from ${effectiveFrom}.`);
            onSaved();
        } catch (e) {
            setMessage(await errorMessage(e));
        }
    }

    return (
        <>
            <div className="section-head">
                <div>
                    <h3>Rule presets</h3>
                    <p className="hint">Using a preset adds its rules as new versions from the chosen date.</p>
                </div>
                <input className="date-input" type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} />
            </div>
            {message && <p className="hint">{message}</p>}

            <div className="cards">
                {presets.length === 0 ? (
                    <section className="card">
                        <h2>Presets</h2>
                        <div className="hint">No presets are available yet.</div>
                    </section>
                ) : (
                    presets.map((preset) => (
                        <section className="card" key={preset}>
                            <h2>{preset}</h2>
                            <button className="btn btn-outline btn-sm card-button" onClick={() => usePreset(preset)}>
                                Use preset
                            </button>
                        </section>
                    ))
                )}
            </div>
        </>
    );
}
