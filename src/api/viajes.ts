import { apiClient } from './client'
import type { Chofer, Ruta, Ubicacion, Vehiculo } from './catalogos'
import type { Cliente } from './clientes'

export interface EstadoViaje {
  id: number
  nombre: string
}

export interface AsignacionViaje {
  id: number
  id_viaje: number
  id_chofer: number
  id_vehiculo: number
  fecha_asignacion: string
  fecha_fin: string | null
  chofer?: Chofer
  vehiculo?: Vehiculo
}

export interface Viaje {
  id: number
  id_cliente: number
  id_ruta: number
  id_estado_viaje: number
  fecha_solicitud: string
  fecha_entrega_estimada: string | null
  fecha_inicio: string | null
  fecha_entrega: string | null
  fecha_fin: string | null
  motivo_cancelacion: string | null
  descripcion_carga: string | null
  peso_kg: number | null
  volumen_m3: number | null
  cliente?: Cliente
  ruta?: Ruta & {
    origen?: Ubicacion
    destino?: Ubicacion
  }
  estado?: EstadoViaje
  asignacion_vigente?: AsignacionViaje | null
  asignaciones?: AsignacionViaje[]
  created_at: string
  updated_at: string
}

export interface DatosViaje {
  id_cliente: number
  id_ruta: number
  fecha_solicitud?: string
  fecha_entrega_estimada: string | null
  descripcion_carga: string
  peso_kg: number | null
  volumen_m3: number | null
}

export interface DatosAsignacion {
  id_chofer: number
  id_vehiculo: number
  fecha_asignacion?: string
}

interface RespuestaColeccion<T> {
  data: T[]
}

interface RespuestaRecurso<T> {
  data: T
}

export async function listarViajes(): Promise<Viaje[]> {
  const { data } = await apiClient.get<RespuestaColeccion<Viaje>>('/viajes')
  return data.data
}

export async function obtenerViaje(id: number): Promise<Viaje> {
  const { data } = await apiClient.get<RespuestaRecurso<Viaje>>(`/viajes/${id}`)
  return data.data
}

export async function crearViaje(datos: DatosViaje): Promise<Viaje> {
  const { data } = await apiClient.post<RespuestaRecurso<Viaje>>('/viajes', datos)
  return data.data
}

export async function asignarViaje(id: number, datos: DatosAsignacion): Promise<AsignacionViaje> {
  const { data } = await apiClient.post<RespuestaRecurso<AsignacionViaje>>(
    `/viajes/${id}/asignacion`,
    datos,
  )
  return data.data
}

export async function reasignarViaje(id: number, datos: DatosAsignacion): Promise<AsignacionViaje> {
  const { data } = await apiClient.put<RespuestaRecurso<AsignacionViaje>>(
    `/viajes/${id}/asignacion`,
    datos,
  )
  return data.data
}

export async function cambiarEstadoViaje(
  id: number,
  idEstadoViaje: number,
  motivoCancelacion?: string,
): Promise<Viaje> {
  const { data } = await apiClient.patch<RespuestaRecurso<Viaje>>(`/viajes/${id}/estado`, {
    id_estado_viaje: idEstadoViaje,
    motivo_cancelacion: motivoCancelacion,
  })
  return data.data
}

export async function listarEstadosViaje(): Promise<EstadoViaje[]> {
  const { data } = await apiClient.get<RespuestaColeccion<EstadoViaje>>('/estados-viaje')
  return data.data
}
