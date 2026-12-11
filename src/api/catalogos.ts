import { apiClient } from './client'

export interface Chofer {
  id: number
  nombre: string
  licencia: string
  telefono: string
  id_estatus_chofer: number
  estatus: string | null
  created_at: string
  updated_at: string
}

export interface DatosChofer {
  nombre: string
  licencia: string
  telefono: string
  id_estatus_chofer: number
}

export interface Vehiculo {
  id: number
  placa: string
  id_tipo_vehiculo: number
  tipo: string | null
  capacidad: number
  id_estatus_vehiculo: number
  estatus: string | null
  created_at: string
  updated_at: string
}

export interface DatosVehiculo {
  placa: string
  id_tipo_vehiculo: number
  capacidad: number
  id_estatus_vehiculo: number
}

export interface Ubicacion {
  id: number
  id_cliente: number | null
  nombre: string
  direccion: string
  referencia: string | null
  ciudad: string
  estado: string
  codigo_postal: string
  pais: string
  activo: boolean
  created_at: string
  updated_at: string
}

export interface DatosUbicacion {
  id_cliente: number | null
  nombre: string
  direccion: string
  referencia: string
  ciudad: string
  estado: string
  codigo_postal: string
  pais: string
  activo: boolean
}

export interface Ruta {
  id: number
  nombre: string
  id_origen: number
  id_destino: number
  origen?: Ubicacion
  destino?: Ubicacion
  activo: boolean
  created_at: string
  updated_at: string
}

export interface OpcionCatalogo {
  id: number
  nombre: string
}

export interface DatosRuta {
  nombre: string
  id_origen: number | null
  id_destino: number | null
  activo: boolean
}

interface RespuestaColeccion<T> {
  data: T[]
}

interface RespuestaRecurso<T> {
  data: T
}

async function listar<T>(recurso: string): Promise<T[]> {
  const { data } = await apiClient.get<RespuestaColeccion<T>>(`/${recurso}`)
  return data.data
}

async function crear<T>(recurso: string, datos: unknown): Promise<T> {
  const { data } = await apiClient.post<RespuestaRecurso<T>>(`/${recurso}`, datos)
  return data.data
}

async function actualizar<T>(recurso: string, id: number, datos: unknown): Promise<T> {
  const { data } = await apiClient.put<RespuestaRecurso<T>>(`/${recurso}/${id}`, datos)
  return data.data
}

async function eliminar(recurso: string, id: number): Promise<void> {
  await apiClient.delete(`/${recurso}/${id}`)
}

export const listarChoferes = (): Promise<Chofer[]> => listar<Chofer>('choferes')
export const crearChofer = (datos: DatosChofer): Promise<Chofer> => crear<Chofer>('choferes', datos)
export const actualizarChofer = (id: number, datos: DatosChofer): Promise<Chofer> =>
  actualizar<Chofer>('choferes', id, datos)
export const eliminarChofer = (id: number): Promise<void> => eliminar('choferes', id)

export const listarVehiculos = (): Promise<Vehiculo[]> => listar<Vehiculo>('vehiculos')
export const listarEstatusChofer = (): Promise<OpcionCatalogo[]> =>
  listar<OpcionCatalogo>('catalogos/estatus-chofer')
export const listarEstatusVehiculo = (): Promise<OpcionCatalogo[]> =>
  listar<OpcionCatalogo>('catalogos/estatus-vehiculo')
export const listarTiposVehiculo = (): Promise<OpcionCatalogo[]> =>
  listar<OpcionCatalogo>('catalogos/tipos-vehiculo')
export const crearVehiculo = (datos: DatosVehiculo): Promise<Vehiculo> =>
  crear<Vehiculo>('vehiculos', datos)
export const actualizarVehiculo = (id: number, datos: DatosVehiculo): Promise<Vehiculo> =>
  actualizar<Vehiculo>('vehiculos', id, datos)
export const eliminarVehiculo = (id: number): Promise<void> => eliminar('vehiculos', id)

export const listarUbicaciones = (): Promise<Ubicacion[]> => listar<Ubicacion>('ubicaciones')
export const crearUbicacion = (datos: DatosUbicacion): Promise<Ubicacion> =>
  crear<Ubicacion>('ubicaciones', datos)
export const actualizarUbicacion = (id: number, datos: DatosUbicacion): Promise<Ubicacion> =>
  actualizar<Ubicacion>('ubicaciones', id, datos)
export const eliminarUbicacion = (id: number): Promise<void> => eliminar('ubicaciones', id)

export const listarRutas = (): Promise<Ruta[]> => listar<Ruta>('rutas')
export const crearRuta = (datos: DatosRuta): Promise<Ruta> => crear<Ruta>('rutas', datos)
export const actualizarRuta = (id: number, datos: DatosRuta): Promise<Ruta> =>
  actualizar<Ruta>('rutas', id, datos)
export const eliminarRuta = (id: number): Promise<void> => eliminar('rutas', id)
