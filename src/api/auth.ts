import { apiClient } from './client'
import { guardarToken } from './token'

export interface Usuario {
  id: number
  usuario: string
  id_rol: number | null
  rol: string
}

export interface RespuestaLogin {
  token: string
  token_type: string
  user: Usuario
}

export interface RespuestaSesion {
  user: Usuario
}

/** POST /login: valida credenciales y guarda el token Bearer en el cliente. */
export async function iniciarSesion(usuario: string, password: string): Promise<Usuario> {
  const { data } = await apiClient.post<RespuestaLogin>('/login', { usuario, password })
  guardarToken(data.token)
  return data.user
}

/** GET /me: usuario asociado al token vigente. */
export async function obtenerUsuario(): Promise<Usuario> {
  const { data } = await apiClient.get<RespuestaSesion>('/me')
  return data.user
}

/** POST /logout: revoca únicamente el token usado en la petición. */
export async function revocarToken(): Promise<void> {
  await apiClient.post('/logout')
}
