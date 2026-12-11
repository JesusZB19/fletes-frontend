/** Catálogo único de pantallas del esqueleto. Genera rutas y navegación del sidebar. */
export type TipoPantalla = 'lista' | 'formulario' | 'detalle'

export interface Pantalla {
  nombre: string
  ruta: string
  titulo: string
  descripcion: string
  grupo: 'Operación' | 'Catálogos'
  icono: string
  tipo: TipoPantalla
  columnas?: string[]
  campos?: string[]
  notas?: string[]
  oculto?: boolean
  soloLectura?: boolean
}

export const pantallas: Pantalla[] = [
  {
    nombre: 'viajes',
    ruta: 'viajes',
    titulo: 'Viajes',
    descripcion: 'Listado de viajes registrados y consulta básica (CA-7).',
    grupo: 'Operación',
    icono: 'viajes',
    tipo: 'lista',
    columnas: ['Folio', 'Cliente', 'Origen', 'Destino', 'Estado', 'Fecha solicitud', 'Acciones'],
    notas: ['Sin filtros de búsqueda: pertenecen al Incremento 2.'],
  },
  {
    nombre: 'viaje-nuevo',
    ruta: 'viajes/nuevo',
    titulo: 'Nuevo viaje',
    descripcion: 'Alta con cliente, origen y destino; crea la ruta si no existe.',
    grupo: 'Operación',
    icono: 'nuevo',
    tipo: 'formulario',
    oculto: true,
    campos: [
      'Cliente solicitante',
      'Ruta',
      'Fecha de solicitud',
      'Fecha de entrega estimada',
      'Descripción de la carga',
      'Peso (kg)',
      'Volumen (m³)',
    ],
    notas: [
      'Origen y destino se seleccionan de forma independiente.',
      'Si la combinación no tiene ruta, se solicita confirmación para crearla.',
      'Descripción, peso y volumen quedan sujetos al recorte R2.',
    ],
  },
  {
    nombre: 'viaje-asignacion',
    ruta: 'viajes/asignacion',
    titulo: 'Asignación de viaje',
    descripcion: 'Chofer y vehículo elegidos juntos en ASIGNACION_VIAJE (CA-5).',
    grupo: 'Operación',
    icono: 'asignacion',
    tipo: 'formulario',
    oculto: true,
    campos: ['Viaje', 'Chofer', 'Vehículo', 'Fecha de asignación'],
    notas: [
      'Chofer y vehículo se asignan siempre juntos, en la misma fila.',
      'La reasignación cierra la fila vigente y abre otra; histórico sujeto a R3.',
    ],
  },
  {
    nombre: 'viaje-estado',
    ruta: 'viajes/estado',
    titulo: 'Cambio de estado',
    descripcion: 'Ciclo de estados del viaje (CA-6).',
    grupo: 'Operación',
    icono: 'estado',
    tipo: 'formulario',
    oculto: true,
    campos: ['Viaje', 'Estado actual', 'Nuevo estado', 'Fecha del cambio'],
    notas: ['Solicitado → Asignado → En tránsito → Entregado o Cancelado.'],
  },
  {
    nombre: 'viaje-detalle',
    ruta: 'viajes/:id',
    titulo: 'Detalle del viaje',
    descripcion: 'Estado actual, origen, destino y asignación vigente (CA-7).',
    grupo: 'Operación',
    icono: 'viajes',
    tipo: 'detalle',
    oculto: true,
  },
  {
    nombre: 'clientes',
    ruta: 'catalogos/clientes',
    titulo: 'Clientes',
    descripcion: 'Quien contrata y paga el flete, no el destinatario final (CA-2).',
    grupo: 'Catálogos',
    icono: 'clientes',
    tipo: 'lista',
    columnas: ['Nombre', 'RFC', 'Contacto', 'Teléfono', 'Correo', 'Acciones'],
    notas: ['Edición y baja sujetas al recorte R1.'],
  },
  {
    nombre: 'choferes',
    ruta: 'catalogos/choferes',
    titulo: 'Choferes',
    descripcion: 'Nombre, licencia, teléfono y estatus (CA-2).',
    grupo: 'Catálogos',
    icono: 'choferes',
    tipo: 'lista',
    columnas: ['Nombre', 'Licencia', 'Teléfono', 'Estatus', 'Acciones'],
    notas: ['Edición y baja sujetas al recorte R1.'],
  },
  {
    nombre: 'vehiculos',
    ruta: 'catalogos/vehiculos',
    titulo: 'Vehículos',
    descripcion: 'Placa, tipo, capacidad y estatus (CA-2).',
    grupo: 'Catálogos',
    icono: 'vehiculos',
    tipo: 'lista',
    columnas: ['Placa', 'Tipo', 'Capacidad', 'Estatus', 'Acciones'],
    notas: ['Edición y baja sujetas al recorte R1.'],
  },
  {
    nombre: 'ubicaciones',
    ruta: 'catalogos/ubicaciones',
    titulo: 'Ubicaciones',
    descripcion: 'Puntos concretos de carga y entrega (CA-2).',
    grupo: 'Catálogos',
    icono: 'ubicaciones',
    tipo: 'lista',
    columnas: ['Nombre', 'Dirección', 'Cliente', 'Referencia', 'Ciudad', 'Acciones'],
    notas: [
      'Dirección obligatoria en alta y edición.',
      'id_cliente opcional: nulo significa punto de un tercero.',
      'Un punto compartido se registra una sola vez.',
    ],
  },
  {
    nombre: 'rutas',
    ruta: 'catalogos/rutas',
    titulo: 'Rutas',
    descripcion: 'Origen y destino tomados del catálogo de ubicaciones (CA-3).',
    grupo: 'Catálogos',
    icono: 'rutas',
    tipo: 'lista',
    columnas: ['Nombre', 'Origen', 'Destino', 'Activo', 'Acciones'],
    notas: [
      'Origen y destino nunca se capturan como texto libre.',
      'Restricción CHECK (id_origen <> id_destino).',
    ],
  },
  {
    nombre: 'estados-viaje',
    ruta: 'catalogos/estados',
    titulo: 'Estados de viaje',
    descripcion: 'Catálogo del ciclo de estados (CA-6).',
    grupo: 'Catálogos',
    icono: 'estados',
    tipo: 'lista',
    columnas: ['Estado', 'Descripción'],
    soloLectura: true,
    notas: ['Solicitado, Asignado, En tránsito, Entregado y Cancelado.'],
  },
  {
    nombre: 'usuarios',
    ruta: 'configuracion/usuarios',
    titulo: 'Usuarios y roles',
    descripcion: 'Administra los roles básicos de acceso.',
    grupo: 'Operación',
    icono: 'usuarios',
    tipo: 'lista',
  },
]
