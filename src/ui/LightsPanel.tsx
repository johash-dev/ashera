import { useState } from 'react';

/** One light as the panel shows it: its name, whether it is on, and its brightness as a share (0 to 1). */
export interface LightRow {
  readonly id: string;
  readonly label: string;
  readonly on: boolean;
  readonly level: number;
}

/** What the panel can ask for: a light switched, or dimmed to a share (0 to 1) of its full brightness. */
export interface LightRowChange {
  readonly on?: boolean;
  readonly level?: number;
}

/** The Lights panel: a button that opens one row per light, each with an on/off switch and a dimmer. */
export function LightsPanel({
  lights,
  onChange,
}: {
  lights: readonly LightRow[];
  onChange: (id: string, change: LightRowChange) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className="hud-lights" aria-label="Lights">
      {open && (
        <ul className="hud-lights-list" data-testid="lights-panel">
          {lights.map((light) => (
            <li key={light.id} className="hud-lights-row">
              <label className="hud-lights-name">
                <input
                  type="checkbox"
                  role="switch"
                  checked={light.on}
                  onChange={(event) => onChange(light.id, { on: event.target.checked })}
                />
                {light.label}
              </label>
              <input
                type="range"
                className="hud-lights-dimmer"
                aria-label={`${light.label} brightness`}
                min={0}
                max={100}
                step={1}
                value={Math.round(light.level * 100)}
                onChange={(event) => onChange(light.id, { level: Number(event.target.value) / 100 })}
              />
              <span className="hud-lights-percent">{Math.round(light.level * 100)}%</span>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        className="hud-view-button hud-lights-button"
        aria-pressed={open}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        Lights
      </button>
    </section>
  );
}
