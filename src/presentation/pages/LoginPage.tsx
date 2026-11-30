import { useState } from 'react';
import type { Credentials } from '../../application/ports';

export function LoginPage({ onLogin }: { onLogin: (c: Credentials) => Promise<boolean> }) {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <div className="login">
      <form onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const ok = await onLogin({ email, password: pw });
        setBusy(false);
        setError(!ok);
      }}>
        <h1>Armonía</h1>
        <p className="muted">Entra con tu cuenta</p>
        <input className="input small" type="email" placeholder="Correo" aria-label="Correo" value={email} autoFocus autoComplete="username"
          onChange={(e) => { setEmail(e.target.value); setError(false); }} />
        <input className="input small" type="password" placeholder="Contraseña" aria-label="Contraseña" value={pw} autoComplete="current-password"
          onChange={(e) => { setPw(e.target.value); setError(false); }} />
        {error && <p className="error">Correo o contraseña incorrectos.</p>}
        <button className="btn" type="submit" disabled={busy || !pw || !email}>Entrar</button>
      </form>
    </div>
  );
}
