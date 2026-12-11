import { apiClient } from './client'

export interface Cliente {
  id: number
  nombre: string
  rfc: string | null
  contacto: string | null
  telefono: string | null
  correo: string | null
  created_at: string
  updated_at: string
}

export interface DatosCliente {
  nombre: string
  rfc: string
  contacto: string
  telefono: string
  correo: string
}

interface RespuestaColeccion<T> {
  data: T[]
}

interface RespuestaRecurso<T> {
  data: T
}

export async function listarClientes(): Promise<Cliente[]> {
  const { data } = await apiClient.get<RespuestaColeccion<Cliente>>('/clientes')
  return data.data
}

export async function crearCliente(datos: DatosCliente): Promise<Cliente> {
  const { data } = await apiClient.post<RespuestaRecurso<Cliente>>('/clientes', datos)
  return data.data
}

export async function actualizarCliente(id: number, datos: DatosCliente): Promise<Cliente> {
  const { data } = await apiClient.put<RespuestaRecurso<Cliente>>(`/clientes/${id}`, datos)
  return data.data
}

export async function eliminarCliente(id: number): Promise<void> {
  await apiClient.delete(`/clientes/${id}`)
}
