<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api'
import {
  asignarViaje,
  cambiarEstadoViaje,
  cambiarDestinoViaje,
  crearRuta,
  crearViaje,
  actualizarViaje,
  actualizarOdometros,
  actualizarOdometrosAsignacion,
  listarChoferes,
  listarClientes,
  listarEstadosViaje,
  listarRutas,
  listarVehiculos,
  listarUbicaciones,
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
  type Ubicacion,
} from '@/api'
import { useAuth } from '@/stores/auth'
import { alternarOrden, indicadorOrden, ordenarPor, type Orden } from '@/utils/ordenamiento'

const route = useRoute()
const router = useRouter()
const { puedeOperar } = useAuth()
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
  if (modo.value === 'viaje-nuevo')
    return 'Registra un viaje y crea la ruta si la combinación no existe.'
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
  importe_cliente_mxn: null,
})
const editandoDatos = ref(false)
const formularioEdicion = ref<DatosViaje>({ ...formulario.value })
const editandoAsignacion = ref(false)
const editandoOdometros = ref(false)
const odometroDetalleInicio = ref<number | null>(null)
const odometroDetalleFin = ref<number | null>(null)
const lecturasHistorial = ref<
  Record<number, { inicio: number | null; fin: number | null; editando: boolean }>
>({})
const idOrigen = ref(0)
const idDestino = ref(0)
const idChofer = ref(0)
const idVehiculo = ref(0)
const fechaAsignacion = ref(new Date().toISOString().slice(0, 10))
const odometroInicio = ref<number | null>(null)
const odometroFin = ref<number | null>(null)
const ubicaciones = ref<Ubicacion[]>([])
const idDestinoNuevo = ref(0)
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
      destino: registro.destino_vigente?.ruta?.destino?.nombre ?? registro.ruta?.destino?.nombre,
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
const asignacionActual = computed(() => viajeActual.value?.asignacion_vigente ?? null)
const esAccionDeViaje = computed(() => Boolean(route.query.viaje))
const choferesDisponibles = computed(() =>
  agregarRecursoActual(
    choferes.value.filter((chofer) => chofer.estatus === 'Disponible'),
    asignacionActual.value?.chofer,
  ),
)
const vehiculosDisponibles = computed(() =>
  agregarRecursoActual(
    vehiculos.value.filter((vehiculo) => vehiculo.estatus === 'Disponible'),
    asignacionActual.value?.vehiculo,
  ),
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
const puedeCapturarOdometroFinalEstado = computed(
  () =>
    estadoSeleccionado.value === 'Entregado' ||
    (estadoSeleccionado.value === 'Cancelado' &&
      viajeActual.value?.estado?.nombre !== 'Solicitado'),
)
const puedeAsignar = computed(
  () =>
    puedeOperar.value &&
    !['Entregado', 'Cancelado'].includes(viajeActual.value?.estado?.nombre ?? ''),
)
const destinoActual = computed(
  () => viajeActual.value?.destino_vigente?.ruta?.destino ?? viajeActual.value?.ruta?.destino,
)
const rutaDestinoSeleccionada = computed(() =>
  rutas.value.find(
    (ruta) =>
      ruta.id_origen === viajeActual.value?.ruta?.id_origen &&
      ruta.id_destino === idDestinoNuevo.value,
  ),
)
const destinosCambio = computed(() =>
  ubicaciones.value.filter(
    (ubicacion) =>
      ubicacion.id !== viajeActual.value?.ruta?.id_origen &&
      ubicacion.id !==
        (viajeActual.value?.destino_vigente?.ruta?.id_destino ??
          viajeActual.value?.ruta?.id_destino),
  ),
)
const origenesDisponibles = computed(() =>
  ubicaciones.value.filter((ubicacion) => ubicacion.activo),
)
const destinosDisponibles = computed(() =>
  ubicaciones.value.filter((ubicacion) => ubicacion.activo && ubicacion.id !== idOrigen.value),
)
const rutaSeleccionada = computed(() =>
  rutas.value.find(
    (ruta) => ruta.id_origen === idOrigen.value && ruta.id_destino === idDestino.value,
  ),
)
const nombreRutaSeleccionada = computed(() =>
  idOrigen.value && idDestino.value
    ? `${nombreUbicacion(idOrigen.value)} → ${nombreUbicacion(idDestino.value)}`
    : 'Selecciona origen y destino',
)
const puedeGuardarViaje = computed(() =>
  Boolean(formulario.value.id_ruta || (idOrigen.value && idDestino.value)),
)

async function cargar(): Promise<void> {
  cargando.value = true
  error.value = ''
  try {
    if (modo.value === 'viajes') {
      viajes.value = await listarViajes()
    } else if (modo.value === 'viaje-nuevo') {
      ;[clientes.value, rutas.value, ubicaciones.value] = await Promise.all([
        listarClientes(),
        listarRutas(),
        listarUbicaciones(),
      ])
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
        cargarDatosAsignacionActual()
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
        odometroFin.value = null
      } else {
        seleccionarViaje(viajeId.value || viajes.value[0]?.id || 0)
      }
    } else if (esDetalle.value) {
      viajeId.value = Number(route.params.id)
      ;[
        viaje.value,
        estados.value,
        ubicaciones.value,
        clientes.value,
        choferes.value,
        vehiculos.value,
        rutas.value,
      ] = await Promise.all([
        obtenerViaje(Number(route.params.id)),
        listarEstadosViaje(),
        listarUbicaciones(),
        listarClientes(),
        listarChoferes(),
        listarVehiculos(),
        listarRutas(),
      ])
      iniciarEdicion(viaje.value)
      iniciarEdicionAsignacion(viaje.value)
      iniciarEdicionOdometros(viaje.value)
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

function nombreUbicacion(id: number): string {
  return ubicaciones.value.find((ubicacion) => ubicacion.id === id)?.nombre ?? `#${id}`
}

function seleccionarViaje(id: number): void {
  viajeId.value = id
  const seleccionado = viajes.value.find((registro) => registro.id === id)
  if (seleccionado) {
    viaje.value = seleccionado
    idEstado.value = 0
    motivoCancelacion.value = ''
    cargarDatosAsignacionActual()
  }
}

function cargarDatosAsignacionActual(): void {
  const asignacion = viajeActual.value?.asignacion_vigente
  idChofer.value = asignacion?.id_chofer ?? 0
  idVehiculo.value = asignacion?.id_vehiculo ?? 0
  fechaAsignacion.value = asignacion?.fecha_asignacion ?? new Date().toISOString().slice(0, 10)
  odometroInicio.value = asignacion?.odometro_inicio ?? null
  odometroFin.value = asignacion?.odometro_fin ?? null
}

function iniciarEdicionAsignacion(datos: Viaje | null): void {
  const asignacion = datos?.asignacion_vigente
  idChofer.value = asignacion?.id_chofer ?? 0
  idVehiculo.value = asignacion?.id_vehiculo ?? 0
  fechaAsignacion.value = asignacion?.fecha_asignacion ?? new Date().toISOString().slice(0, 10)
  odometroInicio.value = asignacion?.odometro_inicio ?? null
  odometroFin.value = asignacion?.odometro_fin ?? null
  editandoAsignacion.value = false
}

function cancelarEdicionAsignacion(): void {
  iniciarEdicionAsignacion(viajeActual.value)
}

async function guardarAsignacionDesdeDetalle(): Promise<void> {
  if (!viajeActual.value || !idChofer.value || !idVehiculo.value || !fechaAsignacion.value) return

  guardando.value = true
  error.value = ''
  try {
    const datos = {
      id_chofer: idChofer.value,
      id_vehiculo: idVehiculo.value,
      fecha_asignacion: fechaAsignacion.value,
      odometro_inicio: viajeActual.value.asignacion_vigente ? null : odometroInicio.value,
    }
    if (viajeActual.value.asignacion_vigente) {
      await reasignarViaje(viajeActual.value.id, datos)
    } else {
      await asignarViaje(viajeActual.value.id, datos)
    }
    viaje.value = await obtenerViaje(viajeActual.value.id)
    iniciarEdicionAsignacion(viaje.value)
    iniciarEdicionOdometros(viaje.value)
    mensaje.value = 'Asignación actualizada correctamente.'
  } catch (exception) {
    error.value = mensajeError(exception, 'No se pudo actualizar la asignación.')
  } finally {
    guardando.value = false
  }
}

function agregarRecursoActual<T extends { id: number }>(recursos: T[], actual?: T): T[] {
  if (!actual || recursos.some((recurso) => recurso.id === actual.id)) return recursos

  return [actual, ...recursos]
}

function iniciarEdicion(datos: Viaje | null): void {
  if (!datos) return
  formularioEdicion.value = {
    id_cliente: datos.id_cliente,
    id_ruta: datos.id_ruta,
    fecha_solicitud: datos.fecha_solicitud,
    fecha_entrega_estimada: datos.fecha_entrega_estimada,
    descripcion_carga: datos.descripcion_carga ?? '',
    peso_kg: datos.peso_kg,
    volumen_m3: datos.volumen_m3,
    importe_cliente_mxn: datos.importe_cliente_mxn,
  }
}

function cancelarEdicion(): void {
  iniciarEdicion(viajeActual.value)
  editandoDatos.value = false
}

function iniciarEdicionOdometros(datos: Viaje | null): void {
  odometroDetalleInicio.value = datos?.asignacion_vigente?.odometro_inicio ?? null
  odometroDetalleFin.value = datos?.asignacion_vigente?.odometro_fin ?? null
  editandoOdometros.value = false
  lecturasHistorial.value = Object.fromEntries(
    (datos?.asignaciones ?? [])
      .filter((asignacion) => asignacion.id !== datos?.asignacion_vigente?.id)
      .map((asignacion) => [
        asignacion.id,
        {
          inicio: asignacion.odometro_inicio,
          fin: asignacion.odometro_fin,
          editando: false,
        },
      ]),
  )
}

function cancelarEdicionOdometros(): void {
  iniciarEdicionOdometros(viajeActual.value)
}

async function guardarOdometros(): Promise<void> {
  if (!viajeActual.value?.asignacion_vigente) return
  guardando.value = true
  error.value = ''
  try {
    const datos: {
      odometro_inicio: number | null
      odometro_fin?: number | null
    } = { odometro_inicio: odometroDetalleInicio.value }
    const asignacion = await actualizarOdometros(viajeActual.value.id, datos)
    viaje.value = {
      ...viajeActual.value,
      asignacion_vigente: asignacion,
      asignaciones: viajeActual.value.asignaciones?.map((registro) =>
        registro.id === asignacion.id ? asignacion : registro,
      ),
    }
    editandoOdometros.value = false
    mensaje.value = 'Lecturas de odómetro actualizadas correctamente.'
  } catch (exception) {
    error.value = mensajeError(exception, 'No se pudieron actualizar las lecturas de odómetro.')
  } finally {
    guardando.value = false
  }
}

async function guardarLecturasHistorial(asignacionId: number): Promise<void> {
  const lectura = lecturasHistorial.value[asignacionId]
  if (!viajeActual.value || !lectura) return

  guardando.value = true
  error.value = ''
  try {
    const asignacion = await actualizarOdometrosAsignacion(viajeActual.value.id, asignacionId, {
      odometro_inicio: lectura.inicio,
      odometro_fin: lectura.fin,
    })
    viaje.value = {
      ...viajeActual.value,
      asignaciones: viajeActual.value.asignaciones?.map((registro) =>
        registro.id === asignacion.id ? asignacion : registro,
      ),
    }
    lectura.editando = false
    mensaje.value = 'Lecturas de odómetro actualizadas correctamente.'
  } catch (exception) {
    error.value = mensajeError(exception, 'No se pudieron actualizar las lecturas de odómetro.')
  } finally {
    guardando.value = false
  }
}

async function guardarEdicion(): Promise<void> {
  if (!viajeActual.value) return
  guardando.value = true
  error.value = ''
  try {
    viaje.value = await actualizarViaje(viajeActual.value.id, formularioEdicion.value)
    editandoDatos.value = false
    mensaje.value = 'Datos generales actualizados correctamente.'
  } catch (exception) {
    error.value = mensajeError(exception, 'No se pudieron actualizar los datos generales.')
  } finally {
    guardando.value = false
  }
}

async function guardarViaje(): Promise<void> {
  guardando.value = true
  error.value = ''
  try {
    if (!formulario.value.id_ruta) {
      const rutaNueva = await crearRuta({
        id_origen: idOrigen.value,
        id_destino: idDestino.value,
        activo: true,
      })
      formulario.value.id_ruta = rutaNueva.id
      rutas.value.push(rutaNueva)
    }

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
      odometro_inicio: odometroInicio.value,
      odometro_fin: esReasignacion.value ? odometroFin.value : null,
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
      odometroFin.value,
    )
    idEstado.value = 0
    motivoCancelacion.value = ''
    odometroFin.value = null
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

async function guardarDestino(): Promise<void> {
  if (!viajeId.value || !idDestinoNuevo.value) return
  let ruta = rutaDestinoSeleccionada.value

  guardando.value = true
  error.value = ''
  try {
    if (!ruta) {
      ruta = await crearRuta({
        id_origen: viajeActual.value?.ruta?.id_origen ?? 0,
        id_destino: idDestinoNuevo.value,
        activo: true,
      })
      rutas.value.push(ruta)
    }
    await cambiarDestinoViaje(viajeId.value, idDestinoNuevo.value, ruta.id)
    viaje.value = await obtenerViaje(viajeId.value)
    idDestinoNuevo.value = 0
    mensaje.value = 'Destino actualizado correctamente.'
  } catch (exception) {
    error.value = mensajeError(exception, 'No se pudo cambiar el destino.')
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
      <RouterLink
        v-if="modo === 'viajes' && puedeOperar"
        class="btn primario"
        :to="{ name: 'viaje-nuevo' }"
      >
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
          <span>{{
            registro.destino_vigente?.ruta?.destino?.nombre ?? registro.ruta?.destino?.nombre ?? '—'
          }}</span>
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
          <label for="importe-cliente">Importe cliente (MXN)</label>
          <input
            id="importe-cliente"
            v-model.number="formulario.importe_cliente_mxn"
            type="number"
            min="0"
            step="0.01"
            placeholder="Opcional"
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
          <button class="btn primario" type="submit" :disabled="guardando || !puedeGuardarViaje">
            Guardar viaje
          </button>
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
          <div v-if="esReasignacion && asignacionActual" class="asignacion-actual campo-ancho">
            <strong>Asignación actual</strong>
            <div class="asignacion-actual-datos">
              <span>
                <b>Chofer:</b>
                {{ asignacionActual.chofer?.nombre ?? `#${asignacionActual.id_chofer}` }}
              </span>
              <span>
                <b>Vehículo:</b>
                {{ asignacionActual.vehiculo?.placa ?? `#${asignacionActual.id_vehiculo}` }}
              </span>
              <span><b>Desde:</b> {{ asignacionActual.fecha_asignacion }}</span>
              <span>
                <b>Odómetro inicial actual:</b>
                {{ asignacionActual.odometro_inicio ?? '—' }} km
              </span>
            </div>
            <small class="texto-suave">
              Puedes conservar o cambiar el chofer, vehículo y lecturas. El odómetro final
              corresponde al cierre de esta asignación.
            </small>
          </div>
          <div class="campo">
            <label for="asignacion-chofer"> Chofer * </label>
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
            <label for="asignacion-vehiculo"> Vehículo * </label>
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
          <div class="campo">
            <label for="odometro-inicio">Odómetro inicial (km)</label>
            <input
              id="odometro-inicio"
              v-model.number="odometroInicio"
              type="number"
              min="0"
              step="0.01"
            />
          </div>
          <div v-if="esReasignacion" class="campo">
            <label for="odometro-fin-reasignacion">Odómetro final del tramo (km)</label>
            <input
              id="odometro-fin-reasignacion"
              v-model.number="odometroFin"
              type="number"
              min="0"
              step="0.01"
            />
          </div>
        </template>
        <div v-else class="campo">
          <div class="datos-actuales campo-ancho">
            <strong>Datos actuales</strong>
            <span>Estado: {{ viajeActual?.estado?.nombre ?? '—' }}</span>
            <span v-if="viajeActual?.asignacion_vigente">
              Odómetro actual:
              {{ viajeActual.asignacion_vigente.odometro_inicio ?? '—' }} →
              {{ viajeActual.asignacion_vigente.odometro_fin ?? 'vigente' }} km
            </span>
          </div>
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
        <div v-if="puedeCapturarOdometroFinalEstado" class="campo">
          <label for="odometro-fin">Odómetro final del tramo (km)</label>
          <input id="odometro-fin" v-model.number="odometroFin" type="number" min="0" step="0.01" />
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
      </div>
      <div class="detalle-secciones">
        <section class="detalle-seccion">
          <h2>Datos generales · Viaje #{{ viajeActual.id }}</h2>
          <div class="detalle-fila">
            <strong>Cliente</strong>
            <span v-if="!editandoDatos">{{ viajeActual.cliente?.nombre ?? '—' }}</span>
            <select
              v-else
              id="editar-cliente"
              v-model.number="formularioEdicion.id_cliente"
              required
            >
              <option :value="0" disabled>Selecciona un cliente</option>
              <option v-for="cliente in clientes" :key="cliente.id" :value="cliente.id">
                {{ cliente.nombre }}
              </option>
            </select>
          </div>
          <div class="detalle-fila">
            <strong>Fecha de solicitud</strong>
            <span v-if="!editandoDatos">{{ viajeActual.fecha_solicitud }}</span>
            <input
              v-else
              id="editar-fecha-solicitud"
              v-model="formularioEdicion.fecha_solicitud"
              type="date"
              required
            />
          </div>
          <div class="detalle-fila">
            <strong>Entrega estimada</strong>
            <span v-if="!editandoDatos">{{ viajeActual.fecha_entrega_estimada ?? '—' }}</span>
            <input
              v-else
              id="editar-fecha-entrega"
              v-model="formularioEdicion.fecha_entrega_estimada"
              type="date"
            />
          </div>
          <div class="detalle-fila">
            <strong>Fecha de entrega</strong>
            <span>{{ viajeActual.fecha_entrega ?? '—' }}</span>
          </div>
          <div v-if="viajeActual.motivo_cancelacion" class="detalle-fila">
            <strong>Motivo de cancelación</strong>
            <span>{{ viajeActual.motivo_cancelacion }}</span>
          </div>
          <div class="detalle-fila">
            <strong>Descripción de la carga</strong>
            <span v-if="!editandoDatos">{{ viajeActual.descripcion_carga ?? '—' }}</span>
            <input
              v-else
              id="editar-descripcion"
              v-model="formularioEdicion.descripcion_carga"
              type="text"
            />
          </div>
          <div class="detalle-fila">
            <strong>Peso</strong>
            <span v-if="!editandoDatos">{{ viajeActual.peso_kg ?? '—' }} kg</span>
            <input
              v-else
              id="editar-peso"
              v-model.number="formularioEdicion.peso_kg"
              type="number"
              min="0"
              step="0.01"
            />
          </div>
          <div class="detalle-fila">
            <strong>Volumen</strong>
            <span v-if="!editandoDatos">{{ viajeActual.volumen_m3 ?? '—' }} m³</span>
            <input
              v-else
              id="editar-volumen"
              v-model.number="formularioEdicion.volumen_m3"
              type="number"
              min="0"
              step="0.01"
            />
          </div>
          <div class="detalle-fila">
            <strong>Importe del cliente</strong>
            <span v-if="!editandoDatos">{{ viajeActual.importe_cliente_mxn ?? '—' }} MXN</span>
            <input
              v-else
              id="editar-importe"
              v-model.number="formularioEdicion.importe_cliente_mxn"
              type="number"
              min="0"
              step="0.01"
              placeholder="Opcional"
            />
          </div>
          <div v-if="puedeOperar" class="detalle-fila detalle-fila-accion">
            <strong>Acciones</strong>
            <span class="acciones-fila">
              <template v-if="editandoDatos">
                <button
                  class="btn btn-pequeno primario"
                  type="button"
                  :disabled="guardando"
                  @click="guardarEdicion"
                >
                  Guardar cambios
                </button>
                <button class="btn btn-pequeno" type="button" @click="cancelarEdicion">
                  Cancelar
                </button>
              </template>
              <button v-else class="btn btn-pequeno" type="button" @click="editandoDatos = true">
                Editar datos generales
              </button>
            </span>
          </div>
        </section>
        <section id="detalle-estado" class="detalle-seccion">
          <h2>Estado</h2>
          <div class="detalle-fila">
            <strong>Estado actual</strong>
            <span :class="['pill', claseEstado(viajeActual.estado?.nombre)]">
              {{ viajeActual.estado?.nombre ?? '—' }}
            </span>
          </div>
          <div v-if="estadosPermitidos.length" class="detalle-fila detalle-fila-accion">
            <strong>Nuevo estado</strong>
            <span class="acciones-fila">
              <select id="detalle-nuevo-estado" v-model.number="idEstado">
                <option :value="0" disabled>Selecciona un estado</option>
                <option v-for="estado in estadosPermitidos" :key="estado.id" :value="estado.id">
                  {{ estado.nombre }}
                </option>
              </select>
              <button
                class="btn btn-pequeno"
                type="button"
                :disabled="guardando || !idEstado"
                @click="guardarEstado"
              >
                Cambiar estado
              </button>
            </span>
          </div>
          <div v-if="estadoSeleccionado === 'Cancelado'" class="detalle-fila detalle-fila-accion">
            <strong>Motivo de cancelación</strong>
            <span>
              <textarea
                id="detalle-motivo-cancelacion"
                v-model="motivoCancelacion"
                rows="2"
                maxlength="1000"
                placeholder="Describe el motivo de la cancelación"
              ></textarea>
            </span>
          </div>
          <div v-if="puedeCapturarOdometroFinalEstado" class="detalle-fila detalle-fila-accion">
            <strong>Odómetro final del tramo</strong>
            <span>
              <input
                id="estado-odometro-fin"
                v-model.number="odometroFin"
                type="number"
                min="0"
                step="0.01"
                placeholder="Opcional"
              />
            </span>
          </div>
        </section>
        <section class="detalle-seccion">
          <h2>Ruta</h2>
          <div class="detalle-fila">
            <strong>Combinación</strong>
            <span>
              {{ viajeActual.ruta?.origen?.nombre ?? '—' }} →
              {{ viajeActual.ruta?.destino?.nombre ?? '—' }}
            </span>
          </div>
          <div class="detalle-fila">
            <strong>Identificador de ruta</strong>
            <span>{{ viajeActual.ruta?.id ?? '—' }}</span>
          </div>
          <div class="detalle-fila">
            <strong>Origen</strong>
            <span>{{ viajeActual.ruta?.origen?.nombre ?? '—' }}</span>
          </div>
          <div class="detalle-fila">
            <strong>Destino vigente</strong>
            <span>{{ destinoActual?.nombre ?? '—' }}</span>
          </div>
          <div
            v-if="
              puedeOperar && !['Entregado', 'Cancelado'].includes(viajeActual.estado?.nombre ?? '')
            "
            class="detalle-fila detalle-fila-accion"
          >
            <strong>Cambiar destino</strong>
            <span class="acciones-fila">
              <select v-model.number="idDestinoNuevo">
                <option :value="0" disabled>Selecciona un destino</option>
                <option
                  v-for="ubicacion in destinosCambio"
                  :key="ubicacion.id"
                  :value="ubicacion.id"
                >
                  {{ ubicacion.nombre }}
                </option>
              </select>
              <button
                class="btn btn-pequeno"
                type="button"
                :disabled="guardando || !idDestinoNuevo"
                @click="guardarDestino"
              >
                Guardar destino
              </button>
            </span>
          </div>
          <div v-if="viajeActual.destinos?.length" class="detalle-subtabla">
            <strong>Historial de destinos</strong>
            <div class="tabla historial-destinos-tabla">
              <div class="tabla-fila tabla-cabecera">
                <span>Destino</span>
                <span>Desde</span>
                <span>Hasta</span>
                <span>Estado</span>
              </div>
              <div v-for="destino in viajeActual.destinos" :key="destino.id" class="tabla-fila">
                <span>{{ destino.ruta?.destino?.nombre ?? `Ruta #${destino.id_ruta}` }}</span>
                <span>{{ destino.fecha_asignacion }}</span>
                <span>{{ destino.fecha_fin ?? '—' }}</span>
                <span>{{ destino.fecha_fin ? 'Histórico' : 'Vigente' }}</span>
              </div>
            </div>
          </div>
        </section>
        <section class="detalle-seccion">
          <h2>Asignación vigente</h2>
          <template v-if="viajeActual.asignacion_vigente">
            <div class="detalle-fila">
              <strong>Chofer</strong>
              <span v-if="!editandoAsignacion">
                {{ viajeActual.asignacion_vigente.chofer?.nombre ?? '—' }}
              </span>
              <select v-else v-model.number="idChofer">
                <option :value="0" disabled>Selecciona un chofer</option>
                <option v-for="chofer in choferesDisponibles" :key="chofer.id" :value="chofer.id">
                  {{ chofer.nombre }}
                </option>
              </select>
            </div>
            <div class="detalle-fila">
              <strong>Vehículo</strong>
              <span v-if="!editandoAsignacion">
                {{ viajeActual.asignacion_vigente.vehiculo?.placa ?? '—' }}
              </span>
              <select v-else v-model.number="idVehiculo">
                <option :value="0" disabled>Selecciona un vehículo</option>
                <option
                  v-for="vehiculo in vehiculosDisponibles"
                  :key="vehiculo.id"
                  :value="vehiculo.id"
                >
                  {{ vehiculo.placa }} · {{ vehiculo.tipo }}
                </option>
              </select>
            </div>
            <div class="detalle-fila">
              <strong>Fecha de asignación</strong>
              <span v-if="!editandoAsignacion">
                {{ viajeActual.asignacion_vigente.fecha_asignacion }}
              </span>
              <input v-else v-model="fechaAsignacion" type="date" />
            </div>
            <div v-if="editandoAsignacion" class="detalle-fila detalle-fila-accion">
              <strong>Acciones</strong>
              <span class="acciones-fila">
                <button
                  class="btn btn-pequeno primario"
                  type="button"
                  :disabled="guardando || !idChofer || !idVehiculo"
                  @click="guardarAsignacionDesdeDetalle"
                >
                  Guardar asignación
                </button>
                <button class="btn btn-pequeno" type="button" @click="cancelarEdicionAsignacion">
                  Cancelar
                </button>
              </span>
            </div>
            <div v-else-if="puedeAsignar" class="detalle-fila detalle-fila-accion">
              <strong>Asignación</strong>
              <span>
                <button class="btn btn-pequeno" type="button" @click="editandoAsignacion = true">
                  Editar asignación
                </button>
              </span>
            </div>
            <div class="detalle-fila">
              <strong>Odómetro inicial</strong>
              <span v-if="!editandoOdometros">
                {{ viajeActual.asignacion_vigente.odometro_inicio ?? '—' }} km
              </span>
              <input
                v-else
                id="detalle-odometro-inicio"
                v-model.number="odometroDetalleInicio"
                type="number"
                min="0"
                step="0.01"
                placeholder="Opcional"
              />
            </div>
            <div class="detalle-fila">
              <strong>Odómetro final</strong>
              <span v-if="!editandoOdometros">
                {{ viajeActual.asignacion_vigente.odometro_fin ?? '—' }} km
              </span>
              <input
                v-else
                id="detalle-odometro-fin"
                v-model.number="odometroDetalleFin"
                type="number"
                min="0"
                step="0.01"
                placeholder="Opcional"
                disabled
              />
            </div>
            <div v-if="puedeOperar" class="detalle-fila detalle-fila-accion">
              <strong>Lecturas</strong>
              <span class="acciones-fila">
                <template v-if="editandoOdometros">
                  <button
                    class="btn btn-pequeno primario"
                    type="button"
                    :disabled="guardando"
                    @click="guardarOdometros"
                  >
                    Guardar lecturas
                  </button>
                  <button class="btn btn-pequeno" type="button" @click="cancelarEdicionOdometros">
                    Cancelar
                  </button>
                </template>
                <button
                  v-else
                  class="btn btn-pequeno"
                  type="button"
                  @click="editandoOdometros = true"
                >
                  Editar lecturas
                </button>
              </span>
            </div>
            <small v-if="editandoOdometros" class="texto-suave">
              La lectura final se registra al entregar o cancelar el viaje.
            </small>
          </template>
          <div v-else class="detalle-fila">
            <strong>Estado</strong>
            <span>Sin asignación vigente.</span>
          </div>
          <div
            v-if="!viajeActual.asignacion_vigente && puedeAsignar"
            class="detalle-fila detalle-fila-accion"
          >
            <strong>Asignación</strong>
            <span>
              <button class="btn btn-pequeno" type="button" @click="editandoAsignacion = true">
                Asignar viaje
              </button>
            </span>
          </div>
          <div
            v-if="!viajeActual.asignacion_vigente && editandoAsignacion"
            class="detalle-fila detalle-fila-accion"
          >
            <strong>Nueva asignación</strong>
            <span class="acciones-fila">
              <select v-model.number="idChofer">
                <option :value="0" disabled>Selecciona un chofer</option>
                <option v-for="chofer in choferesDisponibles" :key="chofer.id" :value="chofer.id">
                  {{ chofer.nombre }}
                </option>
              </select>
              <select v-model.number="idVehiculo">
                <option :value="0" disabled>Selecciona un vehículo</option>
                <option
                  v-for="vehiculo in vehiculosDisponibles"
                  :key="vehiculo.id"
                  :value="vehiculo.id"
                >
                  {{ vehiculo.placa }} · {{ vehiculo.tipo }}
                </option>
              </select>
              <input v-model="fechaAsignacion" type="date" />
              <button
                class="btn btn-pequeno primario"
                type="button"
                :disabled="guardando || !idChofer || !idVehiculo"
                @click="guardarAsignacionDesdeDetalle"
              >
                Guardar
              </button>
              <button class="btn btn-pequeno" type="button" @click="cancelarEdicionAsignacion">
                Cancelar
              </button>
            </span>
          </div>
        </section>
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
            <span>Odómetro</span>
            <span>Acciones</span>
          </div>
          <div v-for="asignacion in asignacionesOrdenadas" :key="asignacion.id" class="tabla-fila">
            <span>{{ asignacion.chofer?.nombre ?? `#${asignacion.id_chofer}` }}</span>
            <span>{{ asignacion.vehiculo?.placa ?? `#${asignacion.id_vehiculo}` }}</span>
            <span>{{ asignacion.fecha_asignacion }}</span>
            <span>{{ asignacion.fecha_fin ?? 'Vigente' }}</span>
            <span v-if="!lecturasHistorial[asignacion.id]?.editando">
              {{ asignacion.odometro_inicio ?? '—' }} → {{ asignacion.odometro_fin ?? '—' }} km
            </span>
            <span v-else class="acciones-fila">
              <input
                v-model.number="lecturasHistorial[asignacion.id]!.inicio"
                type="number"
                min="0"
                step="0.01"
                placeholder="Inicial"
              />
              <input
                v-model.number="lecturasHistorial[asignacion.id]!.fin"
                type="number"
                min="0"
                step="0.01"
                placeholder="Final"
              />
            </span>
            <span>
              <template v-if="asignacion.fecha_fin && lecturasHistorial[asignacion.id]">
                <template v-if="lecturasHistorial[asignacion.id]!.editando">
                  <button
                    class="btn btn-pequeno primario"
                    type="button"
                    :disabled="guardando"
                    @click="guardarLecturasHistorial(asignacion.id)"
                  >
                    Guardar
                  </button>
                  <button
                    class="btn btn-pequeno"
                    type="button"
                    @click="lecturasHistorial[asignacion.id]!.editando = false"
                  >
                    Cancelar
                  </button>
                </template>
                <button
                  v-else
                  class="btn btn-pequeno"
                  type="button"
                  @click="lecturasHistorial[asignacion.id]!.editando = true"
                >
                  Editar
                </button>
              </template>
              <span v-else>—</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
