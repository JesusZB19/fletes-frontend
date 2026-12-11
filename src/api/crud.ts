import { apiClient } from './client'

export interface CRUD<T, TCrear = Partial<T>, TActualizar = Partial<T>> {
  listar: (params?: Record<string, unknown>) => Promise<T[]>
  obtener: (id: number | string) => Promise<T>
  crear: (datos: TCrear) => Promise<T>
  actualizar: (id: number | string, datos: TActualizar) => Promise<T>
  eliminar: (id: number | string) => Promise<void>
}

export function crearCRUD<T, TCrear = Partial<T>, TActualizar = Partial<T>>(
  recurso: string,
): CRUD<T, TCrear, TActualizar> {
  const ruta = `/${recurso.replace(/^\/+|\/+$/g, '')}`

  return {
    async listar(params) {
      const { data } = await apiClient.get<T[]>(ruta, { params })
      return data
    },
    async obtener(id) {
      const { data } = await apiClient.get<T>(`${ruta}/${id}`)
      return data
    },
    async crear(datos) {
      const { data } = await apiClient.post<T>(ruta, datos)
      return data
    },
    async actualizar(id, datos) {
      const { data } = await apiClient.put<T>(`${ruta}/${id}`, datos)
      return data
    },
    async eliminar(id) {
      await apiClient.delete(`${ruta}/${id}`)
    },
  }
}
