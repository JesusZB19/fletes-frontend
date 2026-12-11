<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '@/stores/auth'

const router = useRouter()
const route = useRoute()
const { cargando, login } = useAuth()

const usuario = ref('')
const password = ref('')
const error = ref('')

async function enviar(): Promise<void> {
  error.value = ''
  try {
    await login(usuario.value, password.value)

    const destino = route.query.redirect
    const ruta =
      typeof destino === 'string' && destino.startsWith('/') && destino !== '/login' ? destino : '/'
    await router.push(ruta)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No se pudo iniciar sesión.'
  }
}
</script>

<template>
  <div class="pantalla-login">
    <form class="tarjeta login" @submit.prevent="enviar">
      <div class="marca">
        <span>Gestión de fletes</span>
      </div>

      <div class="encabezado">
        <h1>Iniciar sesión</h1>
        <p class="texto-suave">Panel de despacho</p>
      </div>

      <div class="campo">
        <label for="usuario">Usuario</label>
        <input
          id="usuario"
          v-model="usuario"
          type="text"
          autocomplete="username"
          placeholder="admin"
          required
          autofocus
        />
      </div>

      <div class="campo">
        <label for="password">Contraseña</label>
        <input
          id="password"
          v-model="password"
          type="password"
          autocomplete="current-password"
          placeholder="Contraseña"
          required
        />
      </div>

      <p v-if="error" class="error" role="alert">{{ error }}</p>

      <button class="btn primario" type="submit" :disabled="cargando">
        {{ cargando ? 'Ingresando…' : 'Ingresar' }}
      </button>

      <p class="pie texto-suave">Acceso interno</p>
    </form>
  </div>
</template>
