<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ApiError } from '@/api'
import {
  actualizarChofer,
  actualizarRuta,
  actualizarUbicacion,
  actualizarVehiculo,
  crearChofer,
  crearRuta,
  crearUbicacion,
  crearVehiculo,
  eliminarChofer,
  eliminarRuta,
  eliminarUbicacion,
  eliminarVehiculo,
  listarChoferes,
  listarClientes,
  listarEstatusChofer,
  listarEstatusVehiculo,
  listarRutas,
  listarTiposVehiculo,
  listarUbicaciones,
  listarVehiculos,
  listarViajes,
  type Chofer,
  type Cliente,
  type DatosChofer,
  type DatosRuta,
  type DatosUbicacion,
  type DatosVehiculo,
  type Ruta,
  type Ubicacion,
  type Vehiculo,
  type Viaje,
} from '@/api'
import type { Pantalla } from '@/router/pantallas'
import { alternarOrden, indicadorOrden, ordenarPor, type Orden } from '@/utils/ordenamiento'
import { useAuth } from '@/stores/auth'

type TipoCatalogo = 'choferes' | 'vehiculos' | 'ubicaciones' | 'rutas'
type ValorFormulario = string | number | boolean | null
type Formulario = Record<string, ValorFormulario>

const route = useRoute()
const { puedeOperar } = useAuth()
const pantalla = computed(() => route.meta.pantalla as Pantalla)
const tipo = computed(() => pantalla.value.nombre as TipoCatalogo)

const registros = ref<Array<Chofer | Vehiculo | Ubicacion | Ruta>>([])
const viajes = ref<Viaje[]>([])
const clientes = ref<Cliente[]>([])
const ubicaciones = ref<Ubicacion[]>([])
const estatusChoferes = ref<Array<{ id: number; nombre: string }>>([])
const estatusVehiculos = ref<Array<{ id: number; nombre: string }>>([])
const tiposVehiculo = ref<Array<{ id: number; nombre: string }>>([])
const cargando = ref(false)
const guardando = ref(false)
const error = ref('')
const mensaje = ref('')
const formularioVisible = ref(false)
const registroEditando = ref<number | null>(null)
const formulario = reactive<Formulario>({})
const orden = ref<Orden>({ clave: '', direccion: 'asc' })

const esChofer = computed(() => tipo.value === 'choferes')
const esVehiculo = computed(() => tipo.value === 'vehiculos')
const esUbicacion = computed(() => tipo.value === 'ubicaciones')
const esRuta = computed(() => tipo.value === 'rutas')
const choferes = computed(() => registros.value as Chofer[])
const vehiculos = computed(() => registros.value as Vehiculo[])
const ubicacionesCatalogo = computed(() => registros.value as Ubicacion[])
const rutas = computed(() => registros.value as Ruta[])
const choferesOrdenados = computed(() =>
  ordenarPor(choferes.value, orden.value, (chofer, clave) => {
    const valores: Record<string, unknown> = {
      nombre: chofer.nombre,
      licencia: chofer.licencia,
      telefono: chofer.telefono,
      estatus: chofer.estatus,
    }
    return valores[clave]
  }),
)
const vehiculosOrdenados = computed(() =>
  ordenarPor(vehiculos.value, orden.value, (vehiculo, clave) => {
    const valores: Record<string, unknown> = {
      placa: vehiculo.placa,
      tipo: vehiculo.tipo,
      capacidad: vehiculo.capacidad,
      estatus: vehiculo.estatus,
    }
    return valores[clave]
  }),
)
const ubicacionesOrdenadas = computed(() =>
  ordenarPor(ubicacionesCatalogo.value, orden.value, (ubicacion, clave) => {
    const valores: Record<string, unknown> = {
      nombre: ubicacion.nombre,
      direccion: ubicacion.direccion,
      cliente: nombreCliente(ubicacion.id_cliente),
      referencia: ubicacion.referencia,
      ciudad: ubicacion.ciudad,
    }
    return valores[clave]
  }),
)
const rutasOrdenadas = computed(() =>
  ordenarPor(rutas.value, orden.value, (ruta, clave) => {
    const valores: Record<string, unknown> = {
      origen: nombreUbicacion(ruta.id_origen),
      destino: nombreUbicacion(ruta.id_destino),
      activo: ruta.activo ? 'Sí' : 'No',
    }
    return valores[clave]
  }),
)
const ubicacionesActivas = computed(() => ubicaciones.value.filter((ubicacion) => ubicacion.activo))
const nombreSingular = computed(() => {
  const nombres: Record<TipoCatalogo, string> = {
    choferes: 'chofer',
    vehiculos: 'vehículo',
    ubicaciones: 'ubicación',
    rutas: 'ruta',
  }
  return nombres[tipo.value]
})

function formularioVacio(): Formulario {
  if (esChofer.value) {
    return { nombre: '', licencia: '', telefono: '', id_estatus_chofer: 0 }
  }
  if (esVehiculo.value) {
    return { placa: '', id_tipo_vehiculo: 0, capacidad: 0, id_estatus_vehiculo: 0 }
  }
  if (esUbicacion.value) {
    return {
      id_cliente: null,
      nombre: '',
      direccion: '',
      referencia: '',
      ciudad: '',
      estado: '',
      codigo_postal: '',
      pais: 'México',
      activo: true,
    }
  }
  return { id_origen: null, id_destino: null, activo: true }
}

function recurso(): string {
  return tipo.value
}

async function cargar(): Promise<void> {
  cargando.value = true
  error.value = ''
  try {
    if (esChofer.value) {
      const [datos, viajesDisponibles, catalogoEstatus] = await Promise.all([
        listarChoferes(),
        listarViajes(),
        listarEstatusChofer(),
      ])
      registros.value = datos
      viajes.value = viajesDisponibles
      estatusChoferes.value = catalogoEstatus
    } else if (esVehiculo.value) {
      const [datos, viajesDisponibles, catalogoEstatus, catalogoTipos] = await Promise.all([
        listarVehiculos(),
        listarViajes(),
        listarEstatusVehiculo(),
        listarTiposVehiculo(),
      ])
      registros.value = datos
      viajes.value = viajesDisponibles
      estatusVehiculos.value = catalogoEstatus
      tiposVehiculo.value = catalogoTipos
    } else if (esUbicacion.value) {
      const [datos, clientesDisponibles] = await Promise.all([
        listarUbicaciones(),
        listarClientes(),
      ])
      registros.value = datos
      clientes.value = clientesDisponibles
    } else {
      const [datos, ubicacionesDisponibles, viajesDisponibles] = await Promise.all([
        listarRutas(),
        listarUbicaciones(),
        listarViajes(),
      ])
      registros.value = datos
      ubicaciones.value = ubicacionesDisponibles
      viajes.value = viajesDisponibles
    }
  } catch (exception) {
    error.value = mensajeError(
      exception,
      `No se pudieron cargar ${pantalla.value.titulo.toLowerCase()}.`,
    )
  } finally {
    cargando.value = false
  }
}

function abrirNuevo(): void {
  Object.assign(formulario, formularioVacio())
  registroEditando.value = null
  error.value = ''
  mensaje.value = ''
  formularioVisible.value = true
}

function abrirEdicion(registro: Chofer | Vehiculo | Ubicacion | Ruta): void {
  Object.assign(formulario, datosDeRegistro(registro))
  registroEditando.value = registro.id
  error.value = ''
  mensaje.value = ''
  formularioVisible.value = true
}

function datosDeRegistro(registro: Chofer | Vehiculo | Ubicacion | Ruta): Formulario {
  if (esChofer.value) {
    const chofer = registro as Chofer
    return {
      nombre: chofer.nombre,
      licencia: chofer.licencia,
      telefono: chofer.telefono,
      id_estatus_chofer: chofer.id_estatus_chofer,
    }
  }
  if (esVehiculo.value) {
    const vehiculo = registro as Vehiculo
    return {
      placa: vehiculo.placa,
      id_tipo_vehiculo: vehiculo.id_tipo_vehiculo,
      capacidad: vehiculo.capacidad,
      id_estatus_vehiculo: vehiculo.id_estatus_vehiculo,
    }
  }
  if (esUbicacion.value) {
    const ubicacion = registro as Ubicacion
    return {
      id_cliente: ubicacion.id_cliente,
      nombre: ubicacion.nombre,
      direccion: ubicacion.direccion,
      referencia: ubicacion.referencia ?? '',
      ciudad: ubicacion.ciudad,
      estado: ubicacion.estado,
      codigo_postal: ubicacion.codigo_postal,
      pais: ubicacion.pais,
      activo: ubicacion.activo,
    }
  }
  const ruta = registro as Ruta
  return {
    id_origen: ruta.id_origen,
    id_destino: ruta.id_destino,
    activo: ruta.activo,
  }
}

function datosParaGuardar(): Formulario {
  const datos = { ...formulario }
  if (esVehiculo.value) {
    datos.capacidad = Number(datos.capacidad)
  }
  if (esUbicacion.value) {
    datos.id_cliente = datos.id_cliente === null ? null : Number(datos.id_cliente)
  }
  if (esRuta.value) {
    datos.id_origen = datos.id_origen === null ? null : Number(datos.id_origen)
    datos.id_destino = datos.id_destino === null ? null : Number(datos.id_destino)
  }
  return datos
}

async function guardar(): Promise<void> {
  guardando.value = true
  error.value = ''
  mensaje.value = ''
  const datos = datosParaGuardar()

  try {
    if (esChofer.value) {
      if (registroEditando.value === null) {
        await crearChofer(datos as unknown as DatosChofer)
      } else {
        await actualizarChofer(registroEditando.value, datos as unknown as DatosChofer)
      }
    } else if (esVehiculo.value) {
      if (registroEditando.value === null) {
        await crearVehiculo(datos as unknown as DatosVehiculo)
      } else {
        await actualizarVehiculo(registroEditando.value, datos as unknown as DatosVehiculo)
      }
    } else if (esUbicacion.value) {
      if (registroEditando.value === null) {
        await crearUbicacion(datos as unknown as DatosUbicacion)
      } else {
        await actualizarUbicacion(registroEditando.value, datos as unknown as DatosUbicacion)
      }
    } else if (registroEditando.value === null) {
      await crearRuta(datos as unknown as DatosRuta)
    } else {
      await actualizarRuta(registroEditando.value, datos as unknown as DatosRuta)
    }
    mensaje.value = `${nombreSingular.value} ${registroEditando.value === null ? 'creado' : 'actualizado'}.`
    cerrarFormulario()
    await cargar()
  } catch (exception) {
    error.value = mensajeError(
      exception,
      `No se pudo guardar ${pantalla.value.titulo.toLowerCase()}.`,
    )
  } finally {
    guardando.value = false
  }
}

async function eliminar(registro: Chofer | Vehiculo | Ubicacion | Ruta): Promise<void> {
  if (!window.confirm(`¿Eliminar este registro de ${pantalla.value.titulo.toLowerCase()}?`)) {
    return
  }
  error.value = ''
  mensaje.value = ''
  try {
    if (esChofer.value) {
      await eliminarChofer(registro.id)
    } else if (esVehiculo.value) {
      await eliminarVehiculo(registro.id)
    } else if (esUbicacion.value) {
      await eliminarUbicacion(registro.id)
    } else {
      await eliminarRuta(registro.id)
    }
    mensaje.value = 'Registro eliminado.'
    await cargar()
  } catch (exception) {
    error.value = mensajeError(exception, 'No se pudo eliminar el registro.')
  }
}

function cerrarFormulario(): void {
  formularioVisible.value = false
  registroEditando.value = null
}

function nombreCliente(id: number | null): string {
  return clientes.value.find((cliente) => cliente.id === id)?.nombre ?? 'Tercero'
}

function nombreUbicacion(id: number): string {
  return ubicaciones.value.find((ubicacion) => ubicacion.id === id)?.nombre ?? `#${id}`
}

function viajeActivoDeChofer(idChofer: number): Viaje | undefined {
  return viajes.value.find((viaje) => viaje.asignacion_vigente?.id_chofer === idChofer)
}

function viajeActivoDeVehiculo(idVehiculo: number): Viaje | undefined {
  return viajes.value.find((viaje) => viaje.asignacion_vigente?.id_vehiculo === idVehiculo)
}

function tieneViajeActivoChofer(idChofer: number): boolean {
  return Boolean(viajeActivoDeChofer(idChofer))
}

function tieneViajeActivoVehiculo(idVehiculo: number): boolean {
  return Boolean(viajeActivoDeVehiculo(idVehiculo))
}

function claseEstatus(nombre: string | null): string {
  const clases: Record<string, string> = {
    Disponible: 'estado-disponible',
    'En ruta': 'estado-transito',
    Mantenimiento: 'estado-mantenimiento',
    Descanso: 'estado-descanso',
    Inactivo: 'estado-cancelado',
    Incapacitado: 'estado-incapacitado',
  }

  return clases[nombre ?? ''] ?? 'estado-desconocido'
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

function cantidadViajesRuta(idRuta: number): number {
  return viajes.value.filter((viaje) => viaje.id_ruta === idRuta).length
}

onMounted(cargar)
watch(
  () => route.name,
  () => {
    cerrarFormulario()
    cargar()
  },
)
</script>

<template>
  <section class="vista catalogo-vista">
    <header class="vista-cabecera">
      <div>
        <p class="etiqueta">Catálogos</p>
        <h1>{{ pantalla.titulo }}</h1>
        <p class="texto-suave">{{ pantalla.descripcion }}</p>
      </div>
      <button v-if="puedeOperar" class="btn primario" type="button" @click="abrirNuevo">
        Nuevo {{ nombreSingular }}
      </button>
    </header>

    <p v-if="mensaje" class="mensaje-exito" role="status">{{ mensaje }}</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <form v-if="formularioVisible" class="tarjeta formulario-cliente" @submit.prevent="guardar">
      <div class="formulario-cabecera">
        <h2>{{ registroEditando === null ? 'Nuevo registro' : 'Editar registro' }}</h2>
        <button class="btn" type="button" @click="cerrarFormulario">Cancelar</button>
      </div>

      <div class="formulario-grid">
        <div v-if="esChofer" class="campo">
          <label for="catalogo-nombre">Nombre *</label>
          <input id="catalogo-nombre" v-model="formulario.nombre" required maxlength="255" />
        </div>
        <div v-if="esChofer" class="campo">
          <label for="catalogo-licencia">Licencia *</label>
          <input id="catalogo-licencia" v-model="formulario.licencia" required maxlength="255" />
        </div>
        <div v-if="esChofer" class="campo">
          <label for="catalogo-telefono">Teléfono *</label>
          <input id="catalogo-telefono" v-model="formulario.telefono" required maxlength="30" />
        </div>
        <div v-if="esChofer" class="campo">
          <label for="catalogo-estatus">Estatus *</label>
          <select
            id="catalogo-estatus"
            v-model.number="formulario.id_estatus_chofer"
            required
            :disabled="registroEditando !== null && tieneViajeActivoChofer(registroEditando)"
          >
            <option :value="0" disabled>Selecciona un estatus</option>
            <option v-for="estatus in estatusChoferes" :key="estatus.id" :value="estatus.id">
              {{ estatus.nombre }}
            </option>
          </select>
          <small
            v-if="registroEditando !== null && tieneViajeActivoChofer(registroEditando)"
            class="texto-suave"
          >
            Reasigna primero el viaje activo para cambiar este estatus.
          </small>
        </div>

        <div v-if="esVehiculo" class="campo">
          <label for="vehiculo-placa">Placa *</label>
          <input id="vehiculo-placa" v-model="formulario.placa" required maxlength="255" />
        </div>
        <div v-if="esVehiculo" class="campo">
          <label for="vehiculo-tipo">Tipo *</label>
          <select id="vehiculo-tipo" v-model.number="formulario.id_tipo_vehiculo" required>
            <option :value="0" disabled>Selecciona un tipo</option>
            <option v-for="tipo in tiposVehiculo" :key="tipo.id" :value="tipo.id">
              {{ tipo.nombre }}
            </option>
          </select>
        </div>
        <div v-if="esVehiculo" class="campo">
          <label for="vehiculo-capacidad">Capacidad (toneladas) *</label>
          <input
            id="vehiculo-capacidad"
            v-model="formulario.capacidad"
            type="number"
            min="0.01"
            step="0.01"
            required
          />
        </div>
        <div v-if="esVehiculo" class="campo">
          <label for="vehiculo-estatus">Estatus *</label>
          <select
            id="vehiculo-estatus"
            v-model.number="formulario.id_estatus_vehiculo"
            required
            :disabled="registroEditando !== null && tieneViajeActivoVehiculo(registroEditando)"
          >
            <option :value="0" disabled>Selecciona un estatus</option>
            <option v-for="estatus in estatusVehiculos" :key="estatus.id" :value="estatus.id">
              {{ estatus.nombre }}
            </option>
          </select>
          <small
            v-if="registroEditando !== null && tieneViajeActivoVehiculo(registroEditando)"
            class="texto-suave"
          >
            Reasigna primero el viaje activo para cambiar este estatus.
          </small>
        </div>

        <template v-if="esUbicacion">
          <div class="campo">
            <label for="ubicacion-nombre">Nombre *</label>
            <input id="ubicacion-nombre" v-model="formulario.nombre" required maxlength="255" />
          </div>
          <div class="campo campo-ancho">
            <label for="ubicacion-direccion">Dirección *</label>
            <input id="ubicacion-direccion" v-model="formulario.direccion" required />
          </div>
          <div class="campo">
            <label for="ubicacion-cliente">Cliente</label>
            <select id="ubicacion-cliente" v-model="formulario.id_cliente">
              <option :value="null">Punto de tercero</option>
              <option v-for="cliente in clientes" :key="cliente.id" :value="cliente.id">
                {{ cliente.nombre }}
              </option>
            </select>
          </div>
          <div class="campo">
            <label for="ubicacion-referencia">Referencia</label>
            <input id="ubicacion-referencia" v-model="formulario.referencia" maxlength="255" />
          </div>
          <div class="campo">
            <label for="ubicacion-ciudad">Ciudad *</label>
            <input id="ubicacion-ciudad" v-model="formulario.ciudad" required maxlength="255" />
          </div>
          <div class="campo">
            <label for="ubicacion-estado">Estado *</label>
            <input id="ubicacion-estado" v-model="formulario.estado" required maxlength="255" />
          </div>
          <div class="campo">
            <label for="ubicacion-codigo-postal">Código postal *</label>
            <input
              id="ubicacion-codigo-postal"
              v-model="formulario.codigo_postal"
              required
              maxlength="10"
            />
          </div>
          <div class="campo">
            <label for="ubicacion-pais">País *</label>
            <input id="ubicacion-pais" v-model="formulario.pais" required maxlength="100" />
          </div>
          <label class="campo-checkbox">
            <input v-model="formulario.activo" type="checkbox" />
            Ubicación activa
          </label>
        </template>

        <template v-if="esRuta">
          <div class="campo">
            <label for="ruta-origen">Origen *</label>
            <select id="ruta-origen" v-model="formulario.id_origen" required>
              <option :value="null" disabled>Selecciona un origen</option>
              <option
                v-for="ubicacion in ubicacionesActivas"
                :key="ubicacion.id"
                :value="ubicacion.id"
              >
                {{ ubicacion.nombre }}
              </option>
            </select>
          </div>
          <div class="campo">
            <label for="ruta-destino">Destino *</label>
            <select id="ruta-destino" v-model="formulario.id_destino" required>
              <option :value="null" disabled>Selecciona un destino</option>
              <option
                v-for="ubicacion in ubicacionesActivas"
                :key="ubicacion.id"
                :value="ubicacion.id"
              >
                {{ ubicacion.nombre }}
              </option>
            </select>
          </div>
          <label class="campo-checkbox">
            <input v-model="formulario.activo" type="checkbox" />
            Ruta activa
          </label>
        </template>
      </div>

      <div class="formulario-acciones">
        <button v-if="puedeOperar" class="btn primario" type="submit" :disabled="guardando">
          {{ guardando ? 'Guardando…' : 'Guardar' }}
        </button>
      </div>
    </form>

    <div class="tarjeta vista-tarjeta catalogo-tabla">
      <div class="tabla">
        <div v-if="esChofer" class="tabla-fila tabla-cabecera catalogo-cinco">
          <button class="tabla-orden" type="button" @click="cambiarOrden('nombre')">
            Nombre {{ indicadorOrden(orden, 'nombre') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('licencia')">
            Licencia {{ indicadorOrden(orden, 'licencia') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('telefono')">
            Teléfono {{ indicadorOrden(orden, 'telefono') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('estatus')">
            Estatus {{ indicadorOrden(orden, 'estatus') }}
          </button>
          <span>Acciones</span>
        </div>
        <div v-else-if="esVehiculo" class="tabla-fila tabla-cabecera catalogo-cinco">
          <button class="tabla-orden" type="button" @click="cambiarOrden('placa')">
            Placa {{ indicadorOrden(orden, 'placa') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('tipo')">
            Tipo {{ indicadorOrden(orden, 'tipo') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('capacidad')">
            Capacidad {{ indicadorOrden(orden, 'capacidad') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('estatus')">
            Estatus {{ indicadorOrden(orden, 'estatus') }}
          </button>
          <span>Acciones</span>
        </div>
        <div v-else-if="esUbicacion" class="tabla-fila tabla-cabecera catalogo-seis">
          <button class="tabla-orden" type="button" @click="cambiarOrden('nombre')">
            Nombre {{ indicadorOrden(orden, 'nombre') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('direccion')">
            Dirección {{ indicadorOrden(orden, 'direccion') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('cliente')">
            Cliente {{ indicadorOrden(orden, 'cliente') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('referencia')">
            Referencia {{ indicadorOrden(orden, 'referencia') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('ciudad')">
            Ciudad {{ indicadorOrden(orden, 'ciudad') }}
          </button>
          <span>Acciones</span>
        </div>
        <div v-else class="tabla-fila tabla-cabecera catalogo-cuatro">
          <button class="tabla-orden" type="button" @click="cambiarOrden('origen')">
            Origen {{ indicadorOrden(orden, 'origen') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('destino')">
            Destino {{ indicadorOrden(orden, 'destino') }}
          </button>
          <button class="tabla-orden" type="button" @click="cambiarOrden('activo')">
            Activo {{ indicadorOrden(orden, 'activo') }}
          </button>
          <span>Acciones</span>
        </div>

        <div v-if="cargando" class="tabla-vacio">Cargando…</div>
        <div v-else-if="registros.length === 0" class="tabla-vacio">Sin registros.</div>

        <template v-else-if="esChofer">
          <div
            v-for="registro in choferesOrdenados"
            :key="registro.id"
            class="tabla-fila tabla-datos catalogo-cinco"
          >
            <span>{{ registro.nombre }}</span><span class="dato-mono">{{ registro.licencia }}</span>
            <span>{{ registro.telefono }}</span><span
              :class="['pill', claseEstatus(registro.estatus)]"
              >{{ registro.estatus ?? '—' }}</span
            >
            <span class="acciones-fila"
              ><button v-if="puedeOperar" class="btn btn-pequeno" @click="abrirEdicion(registro)">
                Editar</button
              ><RouterLink
                v-if="viajeActivoDeChofer(registro.id)"
                class="btn btn-pequeno"
                :to="{
                  name: 'viaje-detalle',
                  params: { id: viajeActivoDeChofer(registro.id)?.id },
                }"
                >Ver viaje</RouterLink
              ><button
                v-if="puedeOperar"
                class="btn btn-pequeno peligro"
                @click="eliminar(registro)"
              >
                Eliminar
              </button></span
            >
          </div>
        </template>
        <template v-else-if="esVehiculo">
          <div
            v-for="registro in vehiculosOrdenados"
            :key="registro.id"
            class="tabla-fila tabla-datos catalogo-cinco"
          >
            <span class="dato-mono">{{ registro.placa }}</span><span>{{ registro.tipo }}</span>
            <span>{{ registro.capacidad }} t</span
            ><span :class="['pill', claseEstatus(registro.estatus)]">{{
              registro.estatus ?? '—'
            }}</span>
            <span class="acciones-fila"
              ><button v-if="puedeOperar" class="btn btn-pequeno" @click="abrirEdicion(registro)">
                Editar</button
              ><RouterLink
                v-if="viajeActivoDeVehiculo(registro.id)"
                class="btn btn-pequeno"
                :to="{
                  name: 'viaje-detalle',
                  params: { id: viajeActivoDeVehiculo(registro.id)?.id },
                }"
                >Ver viaje</RouterLink
              ><button
                v-if="puedeOperar"
                class="btn btn-pequeno peligro"
                @click="eliminar(registro)"
              >
                Eliminar
              </button></span
            >
          </div>
        </template>
        <template v-else-if="esUbicacion">
          <div
            v-for="registro in ubicacionesOrdenadas"
            :key="registro.id"
            class="tabla-fila tabla-datos catalogo-seis"
          >
            <span>{{ registro.nombre }}</span><span>{{ registro.direccion }}</span
            ><span>{{ nombreCliente(registro.id_cliente) }}</span>
            <span>{{ registro.referencia || '—' }}</span><span>{{ registro.ciudad }}</span>
            <span class="acciones-fila">
              <button v-if="puedeOperar" class="btn btn-pequeno" @click="abrirEdicion(registro)">
                Editar
              </button>
              <RouterLink
                v-if="cantidadViajesRuta(registro.id)"
                class="btn btn-pequeno"
                :to="{ name: 'viajes', query: { ruta: registro.id } }"
              >
                Ver viajes ({{ cantidadViajesRuta(registro.id) }})
              </RouterLink>
              <button
                v-if="puedeOperar"
                class="btn btn-pequeno peligro"
                @click="eliminar(registro)"
              >
                Eliminar
              </button>
            </span>
          </div>
        </template>
        <template v-else>
          <div
            v-for="registro in rutasOrdenadas"
            :key="registro.id"
            class="tabla-fila tabla-datos catalogo-cuatro"
          >
            <span>{{ nombreUbicacion(registro.id_origen) }}</span>
            <span>{{ nombreUbicacion(registro.id_destino) }}</span><span>{{
              registro.activo ? 'Sí' : 'No'
            }}</span>
            <span class="acciones-fila"
              ><button v-if="puedeOperar" class="btn btn-pequeno" @click="abrirEdicion(registro)">
                Editar</button
              ><button
                v-if="puedeOperar"
                class="btn btn-pequeno peligro"
                @click="eliminar(registro)"
              >
                Eliminar
              </button></span
            >
          </div>
        </template>
      </div>
    </div>
  </section>
</template>
