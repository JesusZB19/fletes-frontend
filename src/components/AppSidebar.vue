<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { pantallas } from '@/router/pantallas'
import { useAuth } from '@/stores/auth'

defineProps<{ abierto: boolean }>()
const emit = defineEmits<{ cerrar: [] }>()

const router = useRouter()
const { usuario, esAdmin, logout } = useAuth()

const grupos = computed(() => {
  const visibles = pantallas.filter(
    (pantalla) => !pantalla.oculto && (pantalla.nombre !== 'usuarios' || esAdmin.value),
  )
  return ['Operación', 'Catálogos'].map((nombre) => ({
    nombre,
    items: visibles.filter((pantalla) => pantalla.grupo === nombre),
  }))
})

function navegar(): void {
  emit('cerrar')
}

async function salir(): Promise<void> {
  await logout()
  emit('cerrar')
  await router.push({ name: 'login' })
}
</script>

<template>
  <aside class="sidebar" :class="{ abierto }">
    <RouterLink class="sidebar-marca" :to="{ name: 'inicio' }" @click="navegar">
      <span class="marca-simbolo">F</span>
      <span>Gestión de fletes</span>
    </RouterLink>

    <nav class="sidebar-nav" aria-label="Navegación principal">
      <RouterLink class="nav-item" :to="{ name: 'inicio' }" @click="navegar">
        <span>Inicio</span>
      </RouterLink>

      <div v-for="grupo in grupos" :key="grupo.nombre" class="nav-grupo">
        <p class="nav-titulo">{{ grupo.nombre }}</p>
        <RouterLink
          v-for="item in grupo.items"
          :key="item.nombre"
          class="nav-item"
          :to="{ name: item.nombre }"
          @click="navegar"
        >
          <span>{{ item.titulo }}</span>
        </RouterLink>
      </div>
    </nav>

    <div class="sidebar-pie">
      <div class="perfil">
        <span class="avatar">{{ usuario?.usuario?.charAt(0).toUpperCase() ?? '?' }}</span>
        <span class="perfil-datos">
          <strong>{{ usuario?.usuario }}</strong>
          <small>{{ usuario?.rol ?? 'despacho' }}</small>
        </span>
      </div>
      <button type="button" class="btn" @click="salir">Cerrar sesión</button>
    </div>
  </aside>
</template>
