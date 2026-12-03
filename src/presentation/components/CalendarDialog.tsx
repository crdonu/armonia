import { useEffect, useState } from 'react';
import { MONTH_NAMES, WEEK_LETTERS, fromISO, monthGrid, todayISO } from '../../domain/dates';
import { IconChevronLeft, IconChevronRight } from './Icons';

export function CalendarDialog({ selected, marked, onPick, onClose, title }: {
  title?: string;
  selected: string;
  marked: Set<string>;
  onPick: (iso: string) => void;
  onClose: () => void;
}) {
  const sel = fromISO(selected);
  const [ym, setYm] = useState({ y: sel.getFullYear(), m: sel.getMonth() });
  const today = todayISO();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const shift = (n: number) => setYm(({ y, m }) => {
    const d = new Date(y, m + n, 1);
    return { y: d.getFullYear(), m: d.getMonth() };
  });

  return (
    <div className="scrim" onClick={onClose}>
      <section className="dialog" role="dialog" aria-modal="true" aria-label={title ?? "Elegir día"} onClick={(e) => e.stopPropagation()}>
        {title && <h2 className="sheet-title" style={{ fontSize: 24 }}>{title}</h2>}
        <div className="cal-head">
          <span>{MONTH_NAMES[ym.m]} {ym.y}</span>
          <button className="icon-btn" aria-label="Mes anterior" onClick={() => shift(-1)}><IconChevronLeft /></button>
          <button className="icon-btn" aria-label="Mes siguiente" onClick={() => shift(1)}><IconChevronRight s={20} /></button>
        </div>
        <div className="cal-grid">
          {WEEK_LETTERS.map((w) => <span key={w} className="wd">{w}</span>)}
          {monthGrid(ym.y, ym.m).map((iso, i) => iso ? (
            <button key={iso} className={[iso === selected ? 'on' : '', iso === today ? 'today' : ''].join(' ')} onClick={() => onPick(iso)}
              aria-label={iso} aria-pressed={iso === selected}>
              <span>{fromISO(iso).getDate()}{marked.has(iso) && <i className="has" />}</span>
            </button>
          ) : <span key={`b${i}`} />)}
        </div>
      </section>
    </div>
  );
}
