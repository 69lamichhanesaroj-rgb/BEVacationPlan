import type { Preset } from "@/Types";
import { applyPreset } from "@/api/FakeApi";

type Props = { presets: Preset[]; onSaved: () => void };

export function AdminPresets({ presets, onSaved }: Props) {
    async function usePreset(id: number) {
        await applyPreset(id);
        onSaved();
    }

    return (
        <>
            <div className="section-head">
                <div>
                    <h3>Rule presets</h3>
                    <p className="hint">Selecting a preset fills the parameters. Changing a value afterwards makes it a custom rule set.</p>
                </div>
            </div>

            <div className="cards">
                {presets.length === 0 ? (
                    <section className="card">
                        <h2>Presets</h2>
                        <div className="hint">No presets are available yet.</div>
                    </section>
                ) : (
                    presets.map((preset) => (
                        <section className="card" key={preset.id}>
                            <h2>{preset.name}</h2>
                            <div className="hint">{preset.description}</div>
                            <button className="btn btn-outline btn-sm card-button" onClick={() => usePreset(preset.id)}>
                                Use preset
                            </button>
                        </section>
                    ))
                )}
            </div>
        </>
    );
}
