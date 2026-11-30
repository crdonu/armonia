/**
 * Convierte un enlace de Google Drive ("Compartir → Copiar enlace") en una dirección
 * que se puede mostrar como imagen. Otros enlaces se usan tal cual.
 */
export function imageUrl(url: string): string {
  const u = url.trim();
  const m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]+)/);
  return m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w600` : u;
}

export function isHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}
