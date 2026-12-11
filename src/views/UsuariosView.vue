<script setup lang="ts">
import { onMounted, ref } from 'vue'
import {
  ApiError,
  actualizarRolUsuario,
  listarRoles,
  listarUsuarios,
  type Rol,
  type UsuarioGestion,
} from '@/api'

const usuarios = ref<UsuarioGestion[]>([])
const roles = ref<Rol[]>([])
const cargando = ref(true)
const guardando = ref<number | null>(null)
const error = ref('')
const mensaje = ref('')

async function cargar(): Promise<void> {
  cargando.value = true
  error.value = ''
  try {
    ;[usuarios.value, roles.value] = await Promise.all([listarUsuarios(), listarRoles()])
  } catch (exception) {
    error.value =
      exception instanceof ApiError ? exception.message : 'No se pudieron cargar los usuarios.'
  } finally {
    cargando.value = false
  }
}

async function cambiarRol(usuario: UsuarioGestion, event: Event): Promise<void> {
  const idRol = Number((event.target as HTMLSelectElement).value)
  if (!idRol || usuario.rol === 'admin') return
  guardando.value = usuario.id
  error.value = ''
  mensaje.value = ''
  try {
    const actualizado = await actualizarRolUsuario(usuario.id, idRol)
    usuarios.value = usuarios.value.map((registro) =>
      registro.id === actualizado.id ? actualizado : registro,
    )
    mensaje.value = 'Rol actualizado correctamente.'
  } catch (exception) {
    error.value =
      exception instanceof ApiError ? exception.message : 'No se pudo actualizar el rol.'
  } finally {
    guardando.value = null
  }
}

onMounted(() => void cargar())
</script>

<template>
  <section class="vista">
    <header class="vista-cabecera">
      <div>
        <p class="etiqueta">Configuración</p>
        <h1>Usuarios y roles</h1>
        <p class="texto-suave">Administra los permisos básicos de acceso.</p>
      </div>
    </header>
    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="mensaje" class="mensaje-exito">{{ mensaje }}</p>
    <p v-if="cargando" class="texto-suave">Cargando…</p>
    <div v-else class="tarjeta vista-tarjeta">
      <div class="tabla usuarios-tabla">
        <div class="tabla-fila tabla-cabecera">
          <span>Usuario</span>
          <span>Rol</span>
          <span>Permisos</span>
        </div>
        <div v-for="usuario in usuarios" :key="usuario.id" class="tabla-fila">
          <span>{{ usuario.usuario }}</span>
          <select
            :value="usuario.id_rol ?? undefined"
            :disabled="usuario.rol === 'admin' || guardando === usuario.id"
            @change="cambiarRol(usuario, $event)"
          >
            <option v-for="rol in roles" :key="rol.id" :value="rol.id">
              {{ rol.nombre }}
            </option>
          </select>
          <span class="texto-suave">
            {{ usuario.rol === 'solo consulta' ? 'Solo lectura' : usuario.rol }}
          </span>
        </div>
      </div>
      <p class="texto-suave">El rol admin está reservado y no puede cambiarse desde aquí.</p>
    </div>
  </section>
</template>
