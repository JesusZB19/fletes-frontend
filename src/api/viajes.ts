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
  odometro_inicio: number | null
  odometro_fin: number | null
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
  importe_cliente_mxn: number | null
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
  destino_vigente?: DestinoViaje | null
  destinos?: DestinoViaje[]
  created_at: string
  updated_at: string
}

export interface DestinoViaje {
  id: number
  id_viaje: number
  id_ruta: number
  fecha_asignacion: string
  fecha_fin: string | null
  ruta?: Ruta & {
    origen?: Ubicacion
    destino?: Ubicacion
  }
}

export interface DatosViaje {
  id_cliente: number
  id_ruta: number
  fecha_solicitud?: string
  fecha_entrega_estimada: string | null
  descripcion_carga: string
  peso_kg: number | null
  volumen_m3: number | null
  importe_cliente_mxn: number | null
}

export interface DatosAsignacion {
  id_chofer: number
  id_vehiculo: number
  fecha_asignacion?: string
  odometro_inicio: number | null
  odometro_fin?: number | null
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

export async function actualizarViaje(id: number, datos: Partial<DatosViaje>): Promise<Viaje> {
  const { data } = await apiClient.put<RespuestaRecurso<Viaje>>(`/viajes/${id}`, datos)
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

export async function actualizarOdometros(
  id: number,
  datos: Partial<Pick<DatosAsignacion, 'odometro_inicio' | 'odometro_fin'>>,
): Promise<AsignacionViaje> {
  const { data } = await apiClient.patch<RespuestaRecurso<AsignacionViaje>>(
    `/viajes/${id}/asignacion/odometros`,
    datos,
  )
  return data.data
}

export async function actualizarOdometrosAsignacion(
  viajeId: number,
  asignacionId: number,
  datos: Pick<DatosAsignacion, 'odometro_inicio' | 'odometro_fin'>,
): Promise<AsignacionViaje> {
  const { data } = await apiClient.patch<RespuestaRecurso<AsignacionViaje>>(
    `/viajes/${viajeId}/asignaciones/${asignacionId}/odometros`,
    datos,
  )
  return data.data
}

export async function cambiarEstadoViaje(
  id: number,
  idEstadoViaje: number,
  motivoCancelacion?: string,
  odometroFin?: number | null,
): Promise<Viaje> {
  const { data } = await apiClient.patch<RespuestaRecurso<Viaje>>(`/viajes/${id}/estado`, {
    id_estado_viaje: idEstadoViaje,
    motivo_cancelacion: motivoCancelacion,
    odometro_fin: odometroFin,
  })
  return data.data
}

export async function cambiarDestinoViaje(
  id: number,
  idUbicacionDestino: number,
  idRuta: number,
  fechaAsignacion?: string,
): Promise<DestinoViaje> {
  const { data } = await apiClient.post<RespuestaRecurso<DestinoViaje>>(`/viajes/${id}/destino`, {
    id_ubicacion_destino: idUbicacionDestino,
    id_ruta: idRuta,
    fecha_asignacion: fechaAsignacion,
  })
  return data.data
}

export async function listarEstadosViaje(): Promise<EstadoViaje[]> {
  const { data } = await apiClient.get<RespuestaColeccion<EstadoViaje>>('/estados-viaje')
  return data.data
}
