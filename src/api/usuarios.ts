import { apiClient } from './client'

export interface Rol {
  id: number
  nombre: string
}

export interface UsuarioGestion {
  id: number
  usuario: string
  id_rol: number | null
  rol: string
}

interface RespuestaColeccion<T> {
  data: T[]
}

interface RespuestaRecurso<T> {
  data: T
}

export async function listarUsuarios(): Promise<UsuarioGestion[]> {
  const { data } = await apiClient.get<RespuestaColeccion<UsuarioGestion>>('/usuarios')
  return data.data
}

export async function listarRoles(): Promise<Rol[]> {
  const { data } = await apiClient.get<RespuestaColeccion<Rol>>('/usuarios/roles')
  return data.data
}

export async function actualizarRolUsuario(id: number, idRol: number): Promise<UsuarioGestion> {
  const { data } = await apiClient.put<RespuestaRecurso<UsuarioGestion>>(`/usuarios/${id}/rol`, {
    id_rol: idRol,
  })
  return data.data
}
