<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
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
  listarRutas,
  listarUbicaciones,
  listarVehiculos,
  type Chofer,
  type Cliente,
  type DatosChofer,
  type DatosRuta,
  type DatosUbicacion,
  type DatosVehiculo,
  type Ruta,
  type Ubicacion,
  type Vehiculo,
} from '@/api'
import type { Pantalla } from '@/router/pantallas'

type TipoCatalogo = 'choferes' | 'vehiculos' | 'ubicaciones' | 'rutas'
type ValorFormulario = string | number | boolean | null
type Formulario = Record<string, ValorFormulario>

const route = useRoute()
const pantalla = computed(() => route.meta.pantalla as Pantalla)
const tipo = computed(() => pantalla.value.nombre as TipoCatalogo)

const registros = ref<Array<Chofer | Vehiculo | Ubicacion | Ruta>>([])
const clientes = ref<Cliente[]>([])
const ubicaciones = ref<Ubicacion[]>([])
const cargando = ref(false)
const guardando = ref(false)
const error = ref('')
const mensaje = ref('')
const formularioVisible = ref(false)
const registroEditando = ref<number | null>(null)
const formulario = reactive<Formulario>({})

const esChofer = computed(() => tipo.value === 'choferes')
const esVehiculo = computed(() => tipo.value === 'vehiculos')
const esUbicacion = computed(() => tipo.value === 'ubicaciones')
const esRuta = computed(() => tipo.value === 'rutas')
const choferes = computed(() => registros.value as Chofer[])
const vehiculos = computed(() => registros.value as Vehiculo[])
const ubicacionesCatalogo = computed(() => registros.value as Ubicacion[])
const rutas = computed(() => registros.value as Ruta[])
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
    return { nombre: '', licencia: '', telefono: '', estatus: '' }
  }
  if (esVehiculo.value) {
    return { placa: '', tipo: '', capacidad: 0, estatus: '' }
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
  return { nombre: '', id_origen: null, id_destino: null, activo: true }
}

function recurso(): string {
  return tipo.value
}

async function cargar(): Promise<void> {
  cargando.value = true
  error.value = ''
  try {
    if (esChofer.value) {
      registros.value = await listarChoferes()
    } else if (esVehiculo.value) {
      registros.value = await listarVehiculos()
    } else if (esUbicacion.value) {
      const [datos, clientesDisponibles] = await Promise.all([
        listarUbicaciones(),
        listarClientes(),
      ])
      registros.value = datos
      clientes.value = clientesDisponibles
    } else {
      const [datos, ubicacionesDisponibles] = await Promise.all([
        listarRutas(),
        listarUbicaciones(),
      ])
      registros.value = datos
      ubicaciones.value = ubicacionesDisponibles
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
      estatus: chofer.estatus,
    }
  }
  if (esVehiculo.value) {
    const vehiculo = registro as Vehiculo
    return {
      placa: vehiculo.placa,
      tipo: vehiculo.tipo,
      capacidad: vehiculo.capacidad,
      estatus: vehiculo.estatus,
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
    nombre: ruta.nombre,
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

function mensajeError(exception: unknown, predeterminado: string): string {
  if (exception instanceof ApiError) {
    return exception.message
  }
  return exception instanceof Error ? exception.message : predeterminado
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
      <button class="btn primario" type="button" @click="abrirNuevo">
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
          <input id="catalogo-estatus" v-model="formulario.estatus" required maxlength="30" />
        </div>

        <div v-if="esVehiculo" class="campo">
          <label for="vehiculo-placa">Placa *</label>
          <input id="vehiculo-placa" v-model="formulario.placa" required maxlength="255" />
        </div>
        <div v-if="esVehiculo" class="campo">
          <label for="vehiculo-tipo">Tipo *</label>
          <input id="vehiculo-tipo" v-model="formulario.tipo" required maxlength="255" />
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
          <input id="vehiculo-estatus" v-model="formulario.estatus" required maxlength="30" />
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
          <div class="campo campo-ancho">
            <label for="ruta-nombre">Nombre *</label>
            <input id="ruta-nombre" v-model="formulario.nombre" required maxlength="255" />
          </div>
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
        <button class="btn primario" type="submit" :disabled="guardando">
          {{ guardando ? 'Guardando…' : 'Guardar' }}
        </button>
      </div>
    </form>

    <div class="tarjeta vista-tarjeta catalogo-tabla">
      <div class="tabla">
        <div v-if="esChofer" class="tabla-fila tabla-cabecera catalogo-cinco">
          <span>Nombre</span><span>Licencia</span><span>Teléfono</span><span>Estatus</span
          ><span>Acciones</span>
        </div>
        <div v-else-if="esVehiculo" class="tabla-fila tabla-cabecera catalogo-cinco">
          <span>Placa</span><span>Tipo</span><span>Capacidad</span><span>Estatus</span
          ><span>Acciones</span>
        </div>
        <div v-else-if="esUbicacion" class="tabla-fila tabla-cabecera catalogo-seis">
          <span>Nombre</span><span>Dirección</span><span>Cliente</span><span>Referencia</span
          ><span>Ciudad</span><span>Acciones</span>
        </div>
        <div v-else class="tabla-fila tabla-cabecera catalogo-cinco">
          <span>Nombre</span><span>Origen</span><span>Destino</span><span>Activo</span
          ><span>Acciones</span>
        </div>

        <div v-if="cargando" class="tabla-vacio">Cargando…</div>
        <div v-else-if="registros.length === 0" class="tabla-vacio">Sin registros.</div>

        <template v-else-if="esChofer">
          <div
            v-for="registro in choferes"
            :key="registro.id"
            class="tabla-fila tabla-datos catalogo-cinco"
          >
            <span>{{ registro.nombre }}</span><span class="dato-mono">{{ registro.licencia }}</span>
            <span>{{ registro.telefono }}</span><span>{{ registro.estatus }}</span>
            <span class="acciones-fila"
              ><button class="btn btn-pequeno" @click="abrirEdicion(registro)">Editar</button
              ><button class="btn btn-pequeno peligro" @click="eliminar(registro)">
                Eliminar
              </button></span
            >
          </div>
        </template>
        <template v-else-if="esVehiculo">
          <div
            v-for="registro in vehiculos"
            :key="registro.id"
            class="tabla-fila tabla-datos catalogo-cinco"
          >
            <span class="dato-mono">{{ registro.placa }}</span><span>{{ registro.tipo }}</span>
            <span>{{ registro.capacidad }} t</span><span>{{ registro.estatus }}</span>
            <span class="acciones-fila"
              ><button class="btn btn-pequeno" @click="abrirEdicion(registro)">Editar</button
              ><button class="btn btn-pequeno peligro" @click="eliminar(registro)">
                Eliminar
              </button></span
            >
          </div>
        </template>
        <template v-else-if="esUbicacion">
          <div
            v-for="registro in ubicacionesCatalogo"
            :key="registro.id"
            class="tabla-fila tabla-datos catalogo-seis"
          >
            <span>{{ registro.nombre }}</span><span>{{ registro.direccion }}</span
            ><span>{{ nombreCliente(registro.id_cliente) }}</span>
            <span>{{ registro.referencia || '—' }}</span><span>{{ registro.ciudad }}</span>
            <span class="acciones-fila"
              ><button class="btn btn-pequeno" @click="abrirEdicion(registro)">Editar</button
              ><button class="btn btn-pequeno peligro" @click="eliminar(registro)">
                Eliminar
              </button></span
            >
          </div>
        </template>
        <template v-else>
          <div
            v-for="registro in rutas"
            :key="registro.id"
            class="tabla-fila tabla-datos catalogo-cinco"
          >
            <span>{{ registro.nombre }}</span><span>{{ nombreUbicacion(registro.id_origen) }}</span>
            <span>{{ nombreUbicacion(registro.id_destino) }}</span><span>{{
              registro.activo ? 'Sí' : 'No'
            }}</span>
            <span class="acciones-fila"
              ><button class="btn btn-pequeno" @click="abrirEdicion(registro)">Editar</button
              ><button class="btn btn-pequeno peligro" @click="eliminar(registro)">
                Eliminar
              </button></span
            >
          </div>
        </template>
      </div>
    </div>
  </section>
</template>
