<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { useAuth } from '@/stores/auth'
import type { Pantalla } from '@/router/pantallas'
import AppSidebar from './AppSidebar.vue'

const route = useRoute()
const { usuario } = useAuth()
const abierto = ref(false)

const pantalla = computed(() => route.meta.pantalla as Pantalla | undefined)
const titulo = computed(() => pantalla.value?.titulo ?? 'Inicio')
const grupo = computed(() => pantalla.value?.grupo ?? 'General')
const tema = ref<'oscuro' | 'claro'>(localStorage.getItem('tema') === 'claro' ? 'claro' : 'oscuro')

function aplicarTema(): void {
  document.documentElement.dataset.tema = tema.value
  localStorage.setItem('tema', tema.value)
}

function alternarTema(): void {
  tema.value = tema.value === 'oscuro' ? 'claro' : 'oscuro'
  aplicarTema()
}

onMounted(aplicarTema)
</script>

<template>
  <div class="shell">
    <AppSidebar :abierto="abierto" @cerrar="abierto = false" />

    <div v-if="abierto" class="telon" @click="abierto = false" />

    <div class="area">
      <header class="barra-superior">
        <button
          class="btn-menu"
          type="button"
          aria-label="Abrir menú de navegación"
          @click="abierto = true"
        >
          Menú
        </button>
        <div class="ruta">
          <span class="ruta-grupo">{{ grupo }}</span>
          <span class="separador">/</span>
          <strong>{{ titulo }}</strong>
        </div>
        <div class="barra-derecha">
          <span class="etiqueta-version">I1 / Vista previa</span>
          <button class="btn btn-tema" type="button" @click="alternarTema">
            {{ tema === 'oscuro' ? 'Tema claro' : 'Tema oscuro' }}
          </button>
          <span class="avatar">{{ usuario?.usuario?.charAt(0).toUpperCase() ?? '?' }}</span>
        </div>
      </header>

      <main class="contenido-shell">
        <RouterView />
      </main>
    </div>
  </div>
</template>
