<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ApiError } from '@/api'
import {
  actualizarCliente,
  crearCliente,
  eliminarCliente,
  listarClientes,
  listarViajes,
  type Cliente,
  type DatosCliente,
  type Viaje,
} from '@/api'
import { alternarOrden, indicadorOrden, ordenarPor, type Orden } from '@/utils/ordenamiento'
import { useAuth } from '@/stores/auth'

const { puedeOperar } = useAuth()
const clientes = ref<Cliente[]>([])
const viajes = ref<Viaje[]>([])
const cargando = ref(false)
const guardando = ref(false)
const error = ref('')
const mensaje = ref('')
const formularioVisible = ref(false)
const clienteEditando = ref<number | null>(null)
const orden = ref<Orden>({ clave: '', direccion: 'asc' })

const formulario = reactive<DatosCliente>(datosVacios())
const clientesOrdenados = computed(() =>
  ordenarPor(clientes.value, orden.value, (cliente, clave) => {
    const valores: Record<string, unknown> = {
      nombre: cliente.nombre,
      rfc: cliente.rfc,
      contacto: cliente.contacto,
      telefono: cliente.telefono,
      correo: cliente.correo,
    }
    return valores[clave]
  }),
)

function datosVacios(): DatosCliente {
  return {
    nombre: '',
    rfc: '',
    contacto: '',
    telefono: '',
    correo: '',
  }
}

async function cargarClientes(): Promise<void> {
  cargando.value = true
  error.value = ''
  try {
    ;[clientes.value, viajes.value] = await Promise.all([listarClientes(), listarViajes()])
  } catch (exception) {
    error.value = mensajeError(exception, 'No se pudieron cargar los clientes.')
  } finally {
    cargando.value = false
  }
}

function cantidadViajesCliente(idCliente: number): number {
  return viajes.value.filter((viaje) => viaje.id_cliente === idCliente).length
}

function abrirNuevo(): void {
  Object.assign(formulario, datosVacios())
  clienteEditando.value = null
  mensaje.value = ''
  error.value = ''
  formularioVisible.value = true
}

function abrirEdicion(cliente: Cliente): void {
  Object.assign(formulario, {
    nombre: cliente.nombre,
    rfc: cliente.rfc ?? '',
    contacto: cliente.contacto ?? '',
    telefono: cliente.telefono ?? '',
    correo: cliente.correo ?? '',
  })
  clienteEditando.value = cliente.id
  mensaje.value = ''
  error.value = ''
  formularioVisible.value = true
}

function cerrarFormulario(): void {
  formularioVisible.value = false
  clienteEditando.value = null
}

async function guardar(): Promise<void> {
  guardando.value = true
  error.value = ''
  mensaje.value = ''

  try {
    const datos = { ...formulario }
    if (clienteEditando.value === null) {
      await crearCliente(datos)
      mensaje.value = 'Cliente creado.'
    } else {
      await actualizarCliente(clienteEditando.value, datos)
      mensaje.value = 'Cliente actualizado.'
    }
    cerrarFormulario()
    await cargarClientes()
  } catch (exception) {
    error.value = mensajeError(exception, 'No se pudo guardar el cliente.')
  } finally {
    guardando.value = false
  }
}

async function eliminar(cliente: Cliente): Promise<void> {
  if (!window.confirm(`¿Eliminar a ${cliente.nombre}?`)) {
    return
  }

  error.value = ''
  mensaje.value = ''
  try {
    await eliminarCliente(cliente.id)
    mensaje.value = 'Cliente eliminado.'
    await cargarClientes()
  } catch (exception) {
    error.value = mensajeError(exception, 'No se pudo eliminar el cliente.')
  }
}

function mensajeError(exception: unknown, predeterminado: string): string {
  if (exception instanceof ApiError) {
    return exception.message
  }
  return exception instanceof Error ? exception.message : predeterminado
}

function cambiarOrden(clave: string): void {
  orden.value = alternarOrden(orden.value, clave)
}

function personalizarValidacion(event: Event): void {
  const campo = event.target as HTMLInputElement

  if (campo.validity.valueMissing) {
    campo.setCustomValidity('Este campo es obligatorio.')
  } else if (campo.validity.typeMismatch) {
    campo.setCustomValidity('Ingresa un correo electrónico válido.')
  } else if (campo.validity.tooLong) {
    campo.setCustomValidity('El valor ingresado es demasiado largo.')
  } else {
    campo.setCustomValidity('')
  }
}

function limpiarValidacion(event: Event): void {
  ;(event.target as HTMLInputElement).setCustomValidity('')
}

onMounted(cargarClientes)
</script>

<template>
  <section class="vista clientes-vista">
    <header class="vista-cabecera">
      <div>
        <p class="etiqueta">Catálogos</p>
        <h1>Clientes</h1>
        <p class="texto-suave">Contratantes del servicio de flete.</p>
      </div>
      <button v-if="puedeOperar" class="btn primario" type="button" @click="abrirNuevo">
        Nuevo cliente
      </button>
    </header>

    <p v-if="mensaje" class="mensaje-exito" role="status">{{ mensaje }}</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <form
      v-if="formularioVisible"
      class="tarjeta formulario-cliente"
      @submit.prevent="guardar"
      @invalid.capture="personalizarValidacion"
      @input.capture="limpiarValidacion"
    >
      <div class="formulario-cabecera">
        <h2>{{ clienteEditando === null ? 'Nuevo cliente' : 'Editar cliente' }}</h2>
        <button class="btn" type="button" @click="cerrarFormulario">Cancelar</button>
      </div>

      <div class="formulario-grid">
        <div class="campo">
          <label for="cliente-nombre">Nombre *</label>
          <input
            id="cliente-nombre"
            v-model="formulario.nombre"
            type="text"
            required
            maxlength="255"
          />
        </div>
        <div class="campo">
          <label for="cliente-rfc">RFC</label>
          <input id="cliente-rfc" v-model="formulario.rfc" type="text" maxlength="13" />
        </div>
        <div class="campo">
          <label for="cliente-contacto">Contacto</label>
          <input id="cliente-contacto" v-model="formulario.contacto" type="text" maxlength="255" />
        </div>
        <div class="campo">
          <label for="cliente-telefono">Teléfono</label>
          <input id="cliente-telefono" v-model="formulario.telefono" type="tel" maxlength="30" />
        </div>
        <div class="campo">
          <label for="cliente-correo">Correo</label>
          <input id="cliente-correo" v-model="formulario.correo" type="email" maxlength="255" />
        </div>
      </div>

      <div class="formulario-acciones">
        <button v-if="puedeOperar" class="btn primario" type="submit" :disabled="guardando">
          {{ guardando ? 'Guardando…' : 'Guardar' }}
        </button>
      </div>
    </form>

    <div class="tarjeta vista-tarjeta clientes-tabla">
      <div class="tabla">
        <div class="tabla-fila tabla-cabecera">
          <button class="tabla-orden" type="button" @click="cambiarOrden('nombre')">
            Nombre {{ indicadorOrden(orden, 'nombre') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('rfc')">
            RFC {{ indicadorOrden(orden, 'rfc') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('contacto')">
            Contacto {{ indicadorOrden(orden, 'contacto') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('telefono')">
            Teléfono {{ indicadorOrden(orden, 'telefono') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('correo')">
            Correo {{ indicadorOrden(orden, 'correo') }}
          </button>
          <span>Acciones</span>
        </div>

        <div v-if="cargando" class="tabla-vacio">Cargando…</div>
        <div v-else-if="clientes.length === 0" class="tabla-vacio">Sin clientes registrados.</div>
        <div
          v-for="cliente in clientesOrdenados"
          v-else
          :key="cliente.id"
          class="tabla-fila tabla-datos"
        >
          <span>{{ cliente.nombre }}</span>
          <span class="dato-mono">{{ cliente.rfc || '—' }}</span>
          <span>{{ cliente.contacto || '—' }}</span>
          <span class="dato-mono">{{ cliente.telefono || '—' }}</span>
          <span>{{ cliente.correo || '—' }}</span>
          <span class="acciones-fila">
            <button
              v-if="puedeOperar"
              class="btn btn-pequeno"
              type="button"
              @click="abrirEdicion(cliente)"
            >
              Editar
            </button>
            <button
              v-if="puedeOperar"
              class="btn btn-pequeno peligro"
              type="button"
              @click="eliminar(cliente)"
            >
              Eliminar
            </button>
            <RouterLink
              v-if="cantidadViajesCliente(cliente.id)"
              class="btn btn-pequeno"
              :to="{ name: 'viajes', query: { cliente: cliente.id } }"
            >
              Ver viajes ({{ cantidadViajesCliente(cliente.id) }})
            </RouterLink>
          </span>
        </div>
      </div>
    </div>
  </section>
</template>
