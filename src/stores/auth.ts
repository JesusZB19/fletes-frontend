import { computed, ref } from 'vue'
import {
  ApiError,
  borrarToken,
  iniciarSesion,
  leerToken,
  obtenerUsuario,
  revocarToken,
  type Usuario,
} from '@/api'

// Estado compartido: un único objeto para toda la aplicación.
const usuario = ref<Usuario | null>(null)
const cargando = ref(false)
const inicializado = ref(false)

const autenticado = computed(() => usuario.value !== null)

/** Inicia sesión y deja el token listo para las siguientes peticiones. */
async function login(nombreUsuario: string, password: string): Promise<void> {
  cargando.value = true
  try {
    usuario.value = await iniciarSesion(nombreUsuario, password)
  } finally {
    cargando.value = false
  }
}

/**
 * Recupera la sesión al cargar la aplicación. Un 401 descarta el token;
 * un fallo de red lo conserva para reintentar en otro momento.
 */
async function restaurarSesion(): Promise<void> {
  if (!leerToken()) {
    inicializado.value = true
    return
  }
  try {
    usuario.value = await obtenerUsuario()
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      borrarToken()
      usuario.value = null
    }
  } finally {
    inicializado.value = true
  }
}

/** Cierra la sesión en la API y descarta el token localmente, incluso si falla. */
async function logout(): Promise<void> {
  try {
    await revocarToken()
  } catch {
    // El token se descarta igualmente en el cliente.
  }
  borrarToken()
  usuario.value = null
}

export function useAuth() {
  const esAdmin = computed(() => usuario.value?.rol === 'admin')
  const puedeOperar = computed(() => ['admin', 'despacho'].includes(usuario.value?.rol ?? ''))

  return {
    usuario,
    autenticado,
    cargando,
    inicializado,
    esAdmin,
    puedeOperar,
    login,
    logout,
    restaurarSesion,
  }
}
