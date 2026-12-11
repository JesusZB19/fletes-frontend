<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api'
import {
  asignarViaje,
  cambiarEstadoViaje,
  crearViaje,
  listarChoferes,
  listarClientes,
  listarEstadosViaje,
  listarRutas,
  listarVehiculos,
  listarViajes,
  obtenerViaje,
  reasignarViaje,
  type Chofer,
  type Cliente,
  type DatosViaje,
  type EstadoViaje,
  type Ruta,
  type Vehiculo,
  type Viaje,
} from '@/api'
import { alternarOrden, indicadorOrden, ordenarPor, type Orden } from '@/utils/ordenamiento'

const route = useRoute()
const router = useRouter()
const modo = computed(() => String(route.name))
const esDetalle = computed(() => modo.value === 'viaje-detalle')
const titulo = computed(() => {
  if (modo.value === 'viaje-nuevo') return 'Nuevo viaje'
  if (modo.value === 'viaje-asignacion') return 'Asignación de viaje'
  if (modo.value === 'viaje-estado') return 'Cambio de estado'
  if (esDetalle.value) return 'Detalle del viaje'
  return 'Viajes'
})
const descripcion = computed(() => {
  if (modo.value === 'viaje-nuevo') return 'Registra un viaje con su cliente solicitante y ruta.'
  if (modo.value === 'viaje-asignacion') return 'Asigna o reasigna chofer y vehículo juntos.'
  if (modo.value === 'viaje-estado') return 'Avanza el viaje por el ciclo operativo.'
  if (esDetalle.value) return 'Consulta la información operativa y el histórico de asignaciones.'
  return 'Listado de viajes registrados y consulta básica.'
})

const viajes = ref<Viaje[]>([])
const viaje = ref<Viaje | null>(null)
const clientes = ref<Cliente[]>([])
const rutas = ref<Ruta[]>([])
const choferes = ref<Chofer[]>([])
const vehiculos = ref<Vehiculo[]>([])
const estados = ref<EstadoViaje[]>([])
const viajeId = ref(Number(route.query.viaje) || 0)
const formulario = ref<DatosViaje>({
  id_cliente: 0,
  id_ruta: 0,
  fecha_solicitud: new Date().toISOString().slice(0, 10),
  fecha_entrega_estimada: null,
  descripcion_carga: '',
  peso_kg: null,
  volumen_m3: null,
})
const idOrigen = ref(0)
const idDestino = ref(0)
const idChofer = ref(0)
const idVehiculo = ref(0)
const fechaAsignacion = ref(new Date().toISOString().slice(0, 10))
const idEstado = ref(0)
const motivoCancelacion = ref('')
const cargando = ref(false)
const guardando = ref(false)
const error = ref('')
const mensaje = ref('')
const orden = ref<Orden>({ clave: '', direccion: 'asc' })
const ordenHistorial = ref<Orden>({ clave: '', direccion: 'asc' })

const viajeSeleccionado = computed(
  () => viajes.value.find((registro) => registro.id === viajeId.value) ?? null,
)
const viajesFiltrados = computed(() => {
  const cliente = Number(route.query.cliente)
  const ruta = Number(route.query.ruta)
  const estado = Number(route.query.estado)

  return viajes.value.filter(
    (viaje) =>
      (!cliente || viaje.id_cliente === cliente) &&
      (!ruta || viaje.id_ruta === ruta) &&
      (!estado || viaje.id_estado_viaje === estado),
  )
})
const viajesOrdenados = computed(() =>
  ordenarPor(viajesFiltrados.value, orden.value, (registro, clave) => {
    const valores: Record<string, unknown> = {
      id: registro.id,
      cliente: registro.cliente?.nombre,
      origen: registro.ruta?.origen?.nombre,
      destino: registro.ruta?.destino?.nombre,
      estado: registro.estado?.nombre,
      fecha_solicitud: registro.fecha_solicitud,
    }
    return valores[clave]
  }),
)
const asignacionesOrdenadas = computed(() =>
  ordenarPor(viajeActual.value?.asignaciones ?? [], ordenHistorial.value, (asignacion, clave) => {
    const valores: Record<string, unknown> = {
      chofer: asignacion.chofer?.nombre,
      vehiculo: asignacion.vehiculo?.placa,
      inicio: asignacion.fecha_asignacion,
      fin: asignacion.fecha_fin ?? 'Vigente',
    }
    return valores[clave]
  }),
)
const viajeActual = computed(() => viaje.value ?? viajeSeleccionado.value)
const esReasignacion = computed(() => Boolean(viajeActual.value?.asignacion_vigente))
const esAccionDeViaje = computed(() => Boolean(route.query.viaje))
const choferesDisponibles = computed(() =>
  choferes.value.filter((chofer) => chofer.estatus === 'Disponible'),
)
const vehiculosDisponibles = computed(() =>
  vehiculos.value.filter((vehiculo) => vehiculo.estatus === 'Disponible'),
)
const estadosPermitidos = computed(() => {
  const transiciones: Record<string, string[]> = {
    Solicitado: ['Cancelado'],
    Asignado: ['En tránsito', 'Cancelado'],
    'En tránsito': ['Entregado', 'Cancelado'],
  }
  const permitidos = transiciones[viajeActual.value?.estado?.nombre ?? ''] ?? []

  return estados.value.filter((estado) => permitidos.includes(estado.nombre))
})
const estadoSeleccionado = computed(
  () => estados.value.find((estado) => estado.id === idEstado.value)?.nombre,
)
const puedeAsignar = computed(
  () => !['Entregado', 'Cancelado'].includes(viajeActual.value?.estado?.nombre ?? ''),
)
const origenesDisponibles = computed(() => {
  const vistos = new Set<number>()
  return rutas.value
    .filter((ruta) => {
      if (!ruta.origen || vistos.has(ruta.id_origen)) return false
      vistos.add(ruta.id_origen)
      return true
    })
    .map((ruta) => ruta.origen!)
})
const destinosDisponibles = computed(() => {
  const vistos = new Set<number>()
  return rutas.value
    .filter((ruta) => ruta.id_origen === idOrigen.value && ruta.destino)
    .filter((ruta) => {
      if (vistos.has(ruta.id_destino)) return false
      vistos.add(ruta.id_destino)
      return true
    })
    .map((ruta) => ruta.destino!)
})
const rutaSeleccionada = computed(() =>
  rutas.value.find(
    (ruta) => ruta.id_origen === idOrigen.value && ruta.id_destino === idDestino.value,
  ),
)
const nombreRutaSeleccionada = computed(
  () => rutaSeleccionada.value?.nombre ?? 'Selecciona origen y destino',
)

async function cargar(): Promise<void> {
  cargando.value = true
  error.value = ''
  try {
    if (modo.value === 'viajes') {
      viajes.value = await listarViajes()
    } else if (modo.value === 'viaje-nuevo') {
      ;[clientes.value, rutas.value] = await Promise.all([listarClientes(), listarRutas()])
      idOrigen.value = 0
      idDestino.value = 0
      formulario.value.id_ruta = 0
    } else if (modo.value === 'viaje-asignacion') {
      const datosViaje = esAccionDeViaje.value
        ? obtenerViaje(Number(route.query.viaje))
        : Promise.resolve(null)
      ;[viajes.value, viaje.value, choferes.value, vehiculos.value] = await Promise.all([
        esAccionDeViaje.value ? Promise.resolve([]) : listarViajes(),
        datosViaje,
        listarChoferes(),
        listarVehiculos(),
      ])
      if (esAccionDeViaje.value) {
        viajeId.value = Number(route.query.viaje)
        idChofer.value = viaje.value?.asignacion_vigente?.id_chofer ?? 0
        idVehiculo.value = viaje.value?.asignacion_vigente?.id_vehiculo ?? 0
      } else {
        seleccionarViaje(viajeId.value || viajes.value[0]?.id || 0)
      }
    } else if (modo.value === 'viaje-estado') {
      const datosViaje = esAccionDeViaje.value
        ? obtenerViaje(Number(route.query.viaje))
        : Promise.resolve(null)
      ;[viajes.value, viaje.value, estados.value] = await Promise.all([
        esAccionDeViaje.value ? Promise.resolve([]) : listarViajes(),
        datosViaje,
        listarEstadosViaje(),
      ])
      if (esAccionDeViaje.value) {
        viajeId.value = Number(route.query.viaje)
        idEstado.value = 0
        motivoCancelacion.value = ''
      } else {
        seleccionarViaje(viajeId.value || viajes.value[0]?.id || 0)
      }
    } else if (esDetalle.value) {
      ;[viaje.value, estados.value] = await Promise.all([
        obtenerViaje(Number(route.params.id)),
        listarEstadosViaje(),
      ])
    }
  } catch (exception) {
    error.value = mensajeError(exception, 'No se pudieron cargar los datos.')
  } finally {
    cargando.value = false
  }
}

function cambiarOrigen(): void {
  idDestino.value = 0
  formulario.value.id_ruta = 0
}

function cambiarDestino(): void {
  const ruta = rutas.value.find(
    (registro) => registro.id_origen === idOrigen.value && registro.id_destino === idDestino.value,
  )
  formulario.value.id_ruta = ruta?.id ?? 0
}

function seleccionarViaje(id: number): void {
  viajeId.value = id
  const seleccionado = viajes.value.find((registro) => registro.id === id)
  if (seleccionado) {
    viaje.value = seleccionado
    idEstado.value = 0
    motivoCancelacion.value = ''
  }
}

async function guardarViaje(): Promise<void> {
  guardando.value = true
  error.value = ''
  try {
    const creado = await crearViaje(formulario.value)
    await router.push({ name: 'viaje-detalle', params: { id: creado.id } })
  } catch (exception) {
    error.value = mensajeError(exception, 'No se pudo registrar el viaje.')
  } finally {
    guardando.value = false
  }
}

async function guardarAsignacion(): Promise<void> {
  if (!viajeId.value) return
  guardando.value = true
  error.value = ''
  try {
    const datos = {
      id_chofer: idChofer.value,
      id_vehiculo: idVehiculo.value,
      fecha_asignacion: fechaAsignacion.value,
    }
    if (esReasignacion.value) {
      await reasignarViaje(viajeId.value, datos)
    } else {
      await asignarViaje(viajeId.value, datos)
    }
    await router.push({ name: 'viaje-detalle', params: { id: viajeId.value } })
  } catch (exception) {
    error.value = mensajeError(exception, 'No se pudo guardar la asignación.')
  } finally {
    guardando.value = false
  }
}

async function guardarEstado(): Promise<void> {
  if (!viajeId.value || !idEstado.value) return
  guardando.value = true
  error.value = ''
  try {
    viaje.value = await cambiarEstadoViaje(
      viajeId.value,
      idEstado.value,
      motivoCancelacion.value.trim() || undefined,
    )
    mensaje.value = 'Estado actualizado correctamente.'
    viajes.value = viajes.value.map((registro) =>
      registro.id === viaje.value?.id ? viaje.value : registro,
    )
  } catch (exception) {
    error.value = mensajeError(exception, 'No se pudo cambiar el estado.')
  } finally {
    guardando.value = false
  }
}

function mensajeError(exception: unknown, predeterminado: string): string {
  return exception instanceof ApiError ? exception.message : predeterminado
}

function cambiarOrden(clave: string): void {
  orden.value = alternarOrden(orden.value, clave)
}

function cambiarOrdenHistorial(clave: string): void {
  ordenHistorial.value = alternarOrden(ordenHistorial.value, clave)
}

function validarMotivoCancelacion(evento: Event): void {
  const campo = evento.target as HTMLTextAreaElement

  campo.setCustomValidity(
    campo.value.trim() ? '' : 'Escribe el motivo de cancelación para continuar.',
  )
}

function limpiarValidacionMotivo(evento: Event): void {
  ;(evento.target as HTMLTextAreaElement).setCustomValidity('')
}

async function regresar(): Promise<void> {
  if (window.history.length > 1) {
    router.back()
    return
  }

  await router.push({ name: 'viajes' })
}

function claseEstado(nombre: string | undefined): string {
  const clases: Record<string, string> = {
    Solicitado: 'estado-solicitado',
    Asignado: 'estado-asignado',
    'En tránsito': 'estado-transito',
    Entregado: 'estado-entregado',
    Cancelado: 'estado-cancelado',
  }

  return clases[nombre ?? ''] ?? 'estado-desconocido'
}

watch(
  () => route.fullPath,
  () => {
    void cargar()
  },
  { immediate: true },
)
</script>

<template>
  <section class="vista">
    <header class="vista-cabecera">
      <div>
        <p class="etiqueta">Operación</p>
        <h1>{{ titulo }}</h1>
        <p class="texto-suave">{{ descripcion }}</p>
      </div>
      <RouterLink v-if="modo === 'viajes'" class="btn primario" :to="{ name: 'viaje-nuevo' }">
        Nuevo viaje
      </RouterLink>
      <button
        v-else-if="
          esDetalle ||
          modo === 'viaje-nuevo' ||
          modo === 'viaje-asignacion' ||
          modo === 'viaje-estado'
        "
        class="btn"
        type="button"
        @click="regresar"
      >
        Regresar
      </button>
    </header>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="mensaje" class="mensaje-exito">{{ mensaje }}</p>
    <p v-if="cargando" class="texto-suave">Cargando…</p>

    <div v-else-if="modo === 'viajes'" class="tarjeta vista-tarjeta">
      <div class="tabla viajes-tabla">
        <div class="tabla-fila tabla-cabecera">
          <button class="tabla-orden" type="button" @click="cambiarOrden('id')">
            Folio {{ indicadorOrden(orden, 'id') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('cliente')">
            Cliente {{ indicadorOrden(orden, 'cliente') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('origen')">
            Origen {{ indicadorOrden(orden, 'origen') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('destino')">
            Destino {{ indicadorOrden(orden, 'destino') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('estado')">
            Estado {{ indicadorOrden(orden, 'estado') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('fecha_solicitud')">
            Solicitud {{ indicadorOrden(orden, 'fecha_solicitud') }}
          </button>
          <span>Acciones</span>
        </div>
        <div v-for="registro in viajesOrdenados" :key="registro.id" class="tabla-fila viajes-fila">
          <span class="dato-mono">#{{ registro.id }}</span>
          <span>{{ registro.cliente?.nombre ?? `#${registro.id_cliente}` }}</span>
          <span>{{ registro.ruta?.origen?.nombre ?? '—' }}</span>
          <span>{{ registro.ruta?.destino?.nombre ?? '—' }}</span>
          <span :class="['pill', claseEstado(registro.estado?.nombre)]">{{
            registro.estado?.nombre ?? '—'
          }}</span>
          <span>{{ registro.fecha_solicitud }}</span>
          <span class="acciones-fila">
            <RouterLink
              class="btn btn-pequeno"
              :to="{ name: 'viaje-detalle', params: { id: registro.id } }"
            >
              Detalle
            </RouterLink>
          </span>
        </div>
        <p v-if="!viajesOrdenados.length" class="tabla-vacio">No hay viajes asociados.</p>
      </div>
    </div>

    <div v-else-if="modo === 'viaje-nuevo'" class="tarjeta vista-tarjeta">
      <form class="formulario" @submit.prevent="guardarViaje">
        <div class="campo">
          <label for="viaje-cliente">Cliente solicitante *</label>
          <select id="viaje-cliente" v-model.number="formulario.id_cliente" required>
            <option :value="0" disabled>Selecciona un cliente</option>
            <option v-for="cliente in clientes" :key="cliente.id" :value="cliente.id">
              {{ cliente.nombre }}
            </option>
          </select>
        </div>
        <div class="campo">
          <label for="viaje-origen">Origen *</label>
          <select id="viaje-origen" v-model.number="idOrigen" required @change="cambiarOrigen">
            <option :value="0" disabled>Selecciona un origen</option>
            <option
              v-for="ubicacion in origenesDisponibles"
              :key="ubicacion.id"
              :value="ubicacion.id"
            >
              {{ ubicacion.nombre }}
            </option>
          </select>
        </div>
        <div class="campo">
          <label for="viaje-destino">Destino *</label>
          <select
            id="viaje-destino"
            v-model.number="idDestino"
            required
            :disabled="!idOrigen"
            @change="cambiarDestino"
          >
            <option :value="0" disabled>Selecciona un destino</option>
            <option
              v-for="ubicacion in destinosDisponibles"
              :key="ubicacion.id"
              :value="ubicacion.id"
            >
              {{ ubicacion.nombre }}
            </option>
          </select>
        </div>
        <div class="campo campo-autocompletado campo-ancho">
          <label for="viaje-ruta">Ruta seleccionada</label>
          <input id="viaje-ruta" :value="nombreRutaSeleccionada" type="text" readonly />
        </div>
        <div class="campo">
          <label for="fecha-solicitud">Fecha de solicitud *</label>
          <input id="fecha-solicitud" v-model="formulario.fecha_solicitud" type="date" required />
        </div>
        <div class="campo">
          <label for="fecha-entrega">Entrega estimada</label>
          <input id="fecha-entrega" v-model="formulario.fecha_entrega_estimada" type="date" />
        </div>
        <div class="campo campo-ancho">
          <label for="descripcion-carga">Descripción de la carga</label>
          <input id="descripcion-carga" v-model="formulario.descripcion_carga" type="text" />
        </div>
        <div class="campo">
          <label for="peso-carga">Peso (kg)</label>
          <input
            id="peso-carga"
            v-model.number="formulario.peso_kg"
            type="number"
            min="0"
            step="0.01"
          />
        </div>
        <div class="campo">
          <label for="volumen-carga">Volumen (m³)</label>
          <input
            id="volumen-carga"
            v-model.number="formulario.volumen_m3"
            type="number"
            min="0"
            step="0.01"
          />
        </div>
        <div class="vista-acciones acciones-form campo-ancho">
          <button class="btn primario" type="submit" :disabled="guardando">Guardar viaje</button>
          <button class="btn" type="button" @click="regresar">Cancelar</button>
        </div>
      </form>
    </div>

    <div
      v-else-if="modo === 'viaje-asignacion' || modo === 'viaje-estado'"
      class="tarjeta vista-tarjeta"
    >
      <form
        class="formulario"
        @submit.prevent="modo === 'viaje-asignacion' ? guardarAsignacion() : guardarEstado()"
      >
        <div v-if="!esAccionDeViaje" class="campo campo-ancho">
          <label for="viaje-seleccionado">Viaje *</label>
          <select
            id="viaje-seleccionado"
            v-model.number="viajeId"
            required
            @change="seleccionarViaje(viajeId)"
          >
            <option :value="0" disabled>Selecciona un viaje</option>
            <option v-for="registro in viajes" :key="registro.id" :value="registro.id">
              #{{ registro.id }} · {{ registro.cliente?.nombre }} · {{ registro.estado?.nombre }}
            </option>
          </select>
        </div>
        <div v-else class="campo campo-ancho">
          <label>Viaje seleccionado</label>
          <input
            :value="`#${viajeActual?.id ?? viajeId} · ${viajeActual?.cliente?.nombre ?? ''}`"
            type="text"
            readonly
          />
        </div>
        <template v-if="modo === 'viaje-asignacion'">
          <div class="campo">
            <label for="asignacion-chofer">Chofer *</label>
            <select id="asignacion-chofer" v-model.number="idChofer" required>
              <option :value="0" disabled>Selecciona un chofer</option>
              <option v-for="chofer in choferesDisponibles" :key="chofer.id" :value="chofer.id">
                {{ chofer.nombre }} · {{ chofer.estatus }}
              </option>
            </select>
            <small v-if="!choferesDisponibles.length" class="texto-suave">
              No hay choferes disponibles.
            </small>
          </div>
          <div class="campo">
            <label for="asignacion-vehiculo">Vehículo *</label>
            <select id="asignacion-vehiculo" v-model.number="idVehiculo" required>
              <option :value="0" disabled>Selecciona un vehículo</option>
              <option
                v-for="vehiculo in vehiculosDisponibles"
                :key="vehiculo.id"
                :value="vehiculo.id"
              >
                {{ vehiculo.placa }} · {{ vehiculo.tipo }}
              </option>
            </select>
            <small v-if="!vehiculosDisponibles.length" class="texto-suave">
              No hay vehículos disponibles.
            </small>
          </div>
          <div class="campo">
            <label for="fecha-asignacion">Fecha de asignación *</label>
            <input id="fecha-asignacion" v-model="fechaAsignacion" type="date" required />
          </div>
        </template>
        <div v-else class="campo">
          <label for="nuevo-estado">Nuevo estado *</label>
          <select
            id="nuevo-estado"
            v-model.number="idEstado"
            required
            :disabled="!estadosPermitidos.length"
          >
            <option :value="0" disabled>Selecciona un estado</option>
            <option v-for="estado in estadosPermitidos" :key="estado.id" :value="estado.id">
              {{ estado.nombre }}
            </option>
          </select>
          <small v-if="!estadosPermitidos.length" class="texto-suave">
            Este viaje no tiene transiciones de estado disponibles.
          </small>
        </div>
        <div v-if="estadoSeleccionado === 'Cancelado'" class="campo">
          <label for="motivo-cancelacion">Motivo de cancelación *</label>
          <textarea
            id="motivo-cancelacion"
            v-model="motivoCancelacion"
            required
            maxlength="1000"
            rows="4"
            placeholder="Describe el motivo de la cancelación"
            @invalid="validarMotivoCancelacion"
            @input="limpiarValidacionMotivo"
          ></textarea>
        </div>
        <div class="vista-acciones acciones-form campo-ancho">
          <button
            class="btn primario"
            type="submit"
            :disabled="guardando || (modo === 'viaje-estado' && !estadosPermitidos.length)"
          >
            {{ modo === 'viaje-asignacion' ? 'Guardar asignación' : 'Cambiar estado' }}
          </button>
          <button class="btn" type="button" @click="regresar">Cancelar</button>
        </div>
      </form>
    </div>

    <div v-else-if="esDetalle && viajeActual" class="tarjeta vista-tarjeta">
      <div class="detalle-cabecera">
        <span :class="['pill', claseEstado(viajeActual.estado?.nombre)]"
          >Estado: {{ viajeActual.estado?.nombre }}</span
        >
        <RouterLink
          v-if="puedeAsignar"
          class="btn"
          :to="{ name: 'viaje-asignacion', query: { viaje: viajeActual.id } }"
        >
          {{ viajeActual.asignacion_vigente ? 'Reasignar' : 'Asignar' }}
        </RouterLink>
        <RouterLink
          v-if="estadosPermitidos.length"
          class="btn"
          :to="{ name: 'viaje-estado', query: { viaje: viajeActual.id } }"
        >
          Cambiar estado
        </RouterLink>
      </div>
      <div class="detalle-bloques">
        <div class="detalle-bloque">
          <h2>Viaje #{{ viajeActual.id }}</h2>
          <span>Cliente: {{ viajeActual.cliente?.nombre }}</span>
          <span>Solicitud: {{ viajeActual.fecha_solicitud }}</span>
          <span>Entrega estimada: {{ viajeActual.fecha_entrega_estimada ?? '—' }}</span>
          <span>Fecha de entrega: {{ viajeActual.fecha_entrega ?? '—' }}</span>
          <span v-if="viajeActual.motivo_cancelacion"
            >Motivo de cancelación: {{ viajeActual.motivo_cancelacion }}</span
          >
          <span>Carga: {{ viajeActual.descripcion_carga ?? '—' }}</span>
          <span
            >Peso: {{ viajeActual.peso_kg ?? '—' }} kg · Volumen:
            {{ viajeActual.volumen_m3 ?? '—' }} m³</span
          >
        </div>
        <div class="detalle-bloque">
          <h2>Ruta</h2>
          <span>Origen: {{ viajeActual.ruta?.origen?.nombre }}</span>
          <span>Destino: {{ viajeActual.ruta?.destino?.nombre }}</span>
        </div>
        <div class="detalle-bloque">
          <h2>Asignación vigente</h2>
          <span v-if="viajeActual.asignacion_vigente">
            Chofer: {{ viajeActual.asignacion_vigente.chofer?.nombre }}
          </span>
          <span v-if="viajeActual.asignacion_vigente">
            Vehículo: {{ viajeActual.asignacion_vigente.vehiculo?.placa }}
          </span>
          <span v-else>Sin asignación vigente.</span>
        </div>
      </div>
      <div
        v-if="viajeActual.asignaciones && viajeActual.asignaciones.length > 1"
        class="detalle-historial"
      >
        <h2>Historial de reasignaciones</h2>
        <div class="tabla historial-tabla">
          <div class="tabla-fila tabla-cabecera">
            <button class="tabla-orden" type="button" @click="cambiarOrdenHistorial('chofer')">
              Chofer {{ indicadorOrden(ordenHistorial, 'chofer') }}
            </button>
            <button class="tabla-orden" type="button" @click="cambiarOrdenHistorial('vehiculo')">
              Vehículo {{ indicadorOrden(ordenHistorial, 'vehiculo') }}
            </button>
            <button class="tabla-orden" type="button" @click="cambiarOrdenHistorial('inicio')">
              Inicio {{ indicadorOrden(ordenHistorial, 'inicio') }}
            </button>
            <button class="tabla-orden" type="button" @click="cambiarOrdenHistorial('fin')">
              Fin {{ indicadorOrden(ordenHistorial, 'fin') }}
            </button>
          </div>
          <div v-for="asignacion in asignacionesOrdenadas" :key="asignacion.id" class="tabla-fila">
            <span>{{ asignacion.chofer?.nombre ?? `#${asignacion.id_chofer}` }}</span>
            <span>{{ asignacion.vehiculo?.placa ?? `#${asignacion.id_vehiculo}` }}</span>
            <span>{{ asignacion.fecha_asignacion }}</span>
            <span>{{ asignacion.fecha_fin ?? 'Vigente' }}</span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
