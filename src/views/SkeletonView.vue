<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import type { Pantalla } from '@/router/pantallas'

const route = useRoute()

const pantalla = computed(
  (): Pantalla =>
    (route.meta.pantalla as Pantalla | undefined) ?? {
      nombre: 'pantalla',
      ruta: '',
      titulo: 'Pantalla',
      descripcion: '',
      grupo: 'Operación',
      icono: 'menu',
      tipo: 'lista',
    },
)

const columnas = computed(() => pantalla.value.columnas ?? [])
const campos = computed(() => pantalla.value.campos ?? [])
const notas = computed(() => pantalla.value.notas ?? [])
</script>

<template>
  <section class="vista">
    <header class="vista-cabecera">
      <div>
        <p class="etiqueta">{{ pantalla.grupo }}</p>
        <h1>{{ pantalla.titulo }}</h1>
        <p class="texto-suave">{{ pantalla.descripcion }}</p>
      </div>
      <span class="aviso">Vista previa</span>
    </header>

    <div class="tarjeta vista-tarjeta">
      <template v-if="pantalla.tipo === 'lista'">
        <div class="vista-acciones">
          <button v-if="!pantalla.soloLectura" class="btn primario" type="button" disabled>
            Nuevo
          </button>
          <div v-else />
          <div class="acciones-derecha">
            <RouterLink
              v-if="pantalla.nombre === 'viajes'"
              class="btn"
              :to="{ name: 'viaje-detalle', params: { id: 1 } }"
            >
              Ver detalle
            </RouterLink>
            <div class="hueso hueso-busqueda" aria-hidden="true" />
          </div>
        </div>

        <div class="tabla">
          <div class="tabla-fila tabla-cabecera">
            <span v-for="(columna, indice) in columnas" :key="indice">{{ columna }}</span>
          </div>
          <div v-for="fila in 4" :key="fila" class="tabla-fila">
            <span
              v-for="(columna, indice) in columnas"
              :key="indice"
              class="hueso"
              :style="{ width: `${55 + ((fila * 13 + indice * 17) % 40)}%` }"
              aria-hidden="true"
            />
          </div>
        </div>
      </template>

      <template v-else-if="pantalla.tipo === 'formulario'">
        <div class="formulario">
          <div v-for="(campo, indice) in campos" :key="indice" class="campo">
            <label :for="`campo-${indice}`">{{ campo }}</label>
            <input :id="`campo-${indice}`" type="text" disabled :placeholder="campo" />
          </div>
        </div>
        <div class="vista-acciones acciones-form">
          <button class="btn primario" type="button" disabled>Guardar</button>
          <button class="btn" type="button" disabled>Cancelar</button>
        </div>
      </template>

      <template v-else>
        <div class="detalle-cabecera">
          <span class="pill">Estado: —</span>
          <button class="btn" type="button" disabled>Asignar chofer y vehículo</button>
          <button class="btn" type="button" disabled>Cambiar estado</button>
        </div>
        <div class="detalle-bloques">
          <div
            v-for="bloque in ['Viaje', 'Origen', 'Destino', 'Asignación vigente']"
            :key="bloque"
            class="detalle-bloque"
          >
            <h2>{{ bloque }}</h2>
            <span
              v-for="linea in 3"
              :key="linea"
              class="hueso"
              :style="{ width: `${60 + linea * 10}%` }"
              aria-hidden="true"
            />
          </div>
        </div>
      </template>
    </div>

    <ul v-if="notas.length" class="notas">
      <li v-for="(nota, indice) in notas" :key="indice">{{ nota }}</li>
    </ul>
  </section>
</template>
