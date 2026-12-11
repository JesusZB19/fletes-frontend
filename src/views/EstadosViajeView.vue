<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ApiError, listarEstadosViaje, listarViajes, type EstadoViaje, type Viaje } from '@/api'
import { alternarOrden, indicadorOrden, ordenarPor, type Orden } from '@/utils/ordenamiento'

const estados = ref<EstadoViaje[]>([])
const viajes = ref<Viaje[]>([])
const cargando = ref(false)
const error = ref('')
const orden = ref<Orden>({ clave: '', direccion: 'asc' })
const estadosOrdenados = computed(() =>
  ordenarPor(estados.value, orden.value, (estado, clave) => estado[clave as keyof EstadoViaje]),
)

async function cargar(): Promise<void> {
  cargando.value = true
  try {
    ;[estados.value, viajes.value] = await Promise.all([listarEstadosViaje(), listarViajes()])
  } catch (exception) {
    error.value =
      exception instanceof ApiError ? exception.message : 'No se pudieron cargar los estados.'
  } finally {
    cargando.value = false
  }
}

function cantidadViajesEstado(idEstado: number): number {
  return viajes.value.filter((viaje) => viaje.id_estado_viaje === idEstado).length
}

function cambiarOrden(clave: string): void {
  orden.value = alternarOrden(orden.value, clave)
}

onMounted(cargar)
</script>

<template>
  <section class="vista">
    <header class="vista-cabecera">
      <div>
        <p class="etiqueta">Catálogos</p>
        <h1>Estados de viaje</h1>
        <p class="texto-suave">Estados disponibles para el ciclo operativo del viaje.</p>
      </div>
      <span class="aviso">Solo lectura</span>
    </header>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-else-if="cargando" class="texto-suave">Cargando…</p>
    <div v-else class="tarjeta vista-tarjeta">
      <div class="tabla estados-tabla">
        <div class="tabla-fila tabla-cabecera">
          <button class="tabla-orden" type="button" @click="cambiarOrden('id')">
            ID {{ indicadorOrden(orden, 'id') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('nombre')">
            Estado {{ indicadorOrden(orden, 'nombre') }}
          </button>
        </div>
        <div v-for="estado in estadosOrdenados" :key="estado.id" class="tabla-fila">
          <span class="dato-mono">{{ estado.id }}</span>
          <span>{{ estado.nombre }}</span>
          <span>
            <RouterLink
              v-if="cantidadViajesEstado(estado.id)"
              class="btn btn-pequeno"
              :to="{ name: 'viajes', query: { estado: estado.id } }"
            >
              Ver viajes ({{ cantidadViajesEstado(estado.id) }})
            </RouterLink>
          </span>
        </div>
      </div>
    </div>
  </section>
</template>
