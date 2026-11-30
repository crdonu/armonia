import type { ZoneState } from '../../domain/entities';

const OPTIONS: { key: ZoneState; label: string }[] = [
  { key: 'bien', label: 'Bien' },
  { key: 'molestia', label: 'Molestia' },
  { key: 'dolor', label: 'Dolor' },
];

/** Una fila por zona con Bien / Molestia / Dolor. Tocar la opción marcada la quita. */
export function ZoneRows({ zones, value, onChange }: {
  zones: string[];
  value: Record<string, ZoneState>;
  onChange: (v: Record<string, ZoneState>) => void;
}) {
  return (
    <>
      {zones.map((z) => (
        <div key={z} className="zone-row" role="group" aria-label={z}>
          <span>{z}</span>
          {OPTIONS.map((o) => {
            const on = value[z] === o.key;
            return (
              <button key={o.key} type="button" className={`zone-btn ${o.key} ${on ? 'on' : ''}`} aria-pressed={on}
                onClick={() => {
                  const next = { ...value };
                  if (on) delete next[z]; else next[z] = o.key;
                  onChange(next);
                }}>{o.label}</button>
            );
          })}
        </div>
      ))}
    </>
  );
}
