const SUGGESTED = ['🛒', '🍎', '🏠', '💡', '💧', '🔥', '📱', '💊', '🩺', '❤️‍🩹', '💪', '🚌', '🚗', '⛽', '🎉', '🎬', '🍽️', '☕', '👕', '💇', '🎁', '📚', '✈️', '🐶', '🧾', '💰', '🐷', '🤖'];

/** Elegir un emoji para un sobre: toca uno de la lista (tocar el elegido lo quita). */
export function EmojiPicker({ value, onChange }: { value: string; onChange: (emoji: string) => void }) {
  return (
    <div className="emoji-picker" role="group" aria-label="Icono del sobre">
      {SUGGESTED.map((e) => (
        <button key={e} type="button" className={value === e ? 'on' : ''} aria-pressed={value === e} aria-label={`Icono ${e}`}
          onClick={() => onChange(value === e ? '' : e)}>{e}</button>
      ))}
    </div>
  );
}
