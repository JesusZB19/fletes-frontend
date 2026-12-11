import axios from 'axios'
import { leerToken } from './token'

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api'

/** Error de la API con el código HTTP original, útil para distinguir un 401. */
export class ApiError extends Error {
  constructor(
    mensaje: string,
    readonly status?: number,
  ) {
    super(mensaje)
    this.name = 'ApiError'
  }
}

export const apiClient = axios.create({
  baseURL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

// Único lugar donde se añade la cabecera de autenticación.
apiClient.interceptors.request.use((config) => {
  const token = leerToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const data = error.response?.data as
        { message?: string; errors?: Record<string, string[]> } | undefined
      const errores = data?.errors ? Object.values(data.errors).flat() : []
      let mensaje =
        errores[0] ?? data?.message ?? error.message ?? 'Error de comunicación con la API'
      if (error.response?.status === 429) {
        const reintentar = error.response.headers['retry-after']
        if (reintentar) {
          mensaje += ` Inténtalo de nuevo en ${reintentar} s.`
        }
      }
      return Promise.reject(new ApiError(mensaje, error.response?.status))
    }
    return Promise.reject(error)
  },
)
