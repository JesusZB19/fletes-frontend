const CLAVE_TOKEN = 'fletes.token'

/** Lee el token guardado en el navegador; null si no hay sesión. */
export function leerToken(): string | null {
  return localStorage.getItem(CLAVE_TOKEN)
}

/** Guarda el token devuelto por POST /login. */
export function guardarToken(token: string): void {
  localStorage.setItem(CLAVE_TOKEN, token)
}

/** Descarta el token localmente; no revoca el token en la API. */
export function borrarToken(): void {
  localStorage.removeItem(CLAVE_TOKEN)
}
