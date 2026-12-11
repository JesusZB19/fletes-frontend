# frontend — Gestión de fletes

Cliente web en **Vue 3 + TypeScript + Vite**. Se comunica con la API CRUD de Laravel mediante axios.

## Requisitos

- Node.js `^22.18.0 || >=24.12.0` (según `engines` en `package.json`).

## Configuración

```sh
npm install
cp .env.example .env.local
```

Edita `.env.local` y ajusta `VITE_API_BASE_URL` con la URL de tu API. Por defecto apunta a `http://127.0.0.1:8000/api`. El archivo `.env.local` está ignorado por Git; `.env.example` sirve como plantilla.

## Comandos

| Comando              | Descripción                                       |
| -------------------- | ------------------------------------------------- |
| `npm run dev`        | Servidor de desarrollo con recarga automática     |
| `npm run build`      | Comprobación de tipos y compilación de producción |
| `npm run type-check` | Solo comprobación de tipos con `vue-tsc`          |
| `npm run preview`    | Servir localmente la compilación de producción    |
| `npm run format`     | Formatear `src/` con Prettier                     |

## Capa HTTP

| Archivo             | Contenido                                                                                                                                 |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `src/api/client.ts` | Instancia de axios con URL base, tiempo de espera, cabeceras JSON, interceptor que añade el Bearer y otro que convierte los errores en `ApiError`. |
| `src/api/token.ts`  | Lectura, guardado y borrado del token en `localStorage` (clave `fletes.token`).                                                          |
| `src/api/auth.ts`   | Funciones `iniciarSesion`, `obtenerUsuario` y `revocarToken` contra `/login`, `/me` y `/logout`.                                          |
| `src/api/crud.ts`   | Fábrica `crearCRUD<T>()` con `listar`, `obtener`, `crear`, `actualizar` y `eliminar`.                                                     |
| `src/api/index.ts`  | Exportaciones públicas de la capa.                                                                                                        |

Las rutas siguen la convención REST de Laravel (`GET /recurso`, `GET /recurso/{id}`, `POST /recurso`, `PUT /recurso/{id}`, `DELETE /recurso/{id}`). `listar` acepta parámetros para filtros y paginación.

Ejemplo de uso:

```ts
import { crearCRUD } from '@/api'

interface Cliente {
  id: number
  nombre: string
}

const clientes = crearCRUD<Cliente>('clientes')

const lista = await clientes.listar()
const uno = await clientes.obtener(1)
await clientes.crear({ nombre: 'Nuevo cliente' })
await clientes.actualizar(1, { nombre: 'Cliente editado' })
await clientes.eliminar(1)
```

## Autenticación

La interfaz consume los endpoints de autenticación descritos en `../Contrato de API.md`:

| Ruta      | Uso en el cliente                                                        |
| --------- | ------------------------------------------------------------------------ |
| `/login`  | Validar `usuario`/`password` y guardar el token devuelto.                 |
| `/me`     | Recuperar el usuario al cargar la aplicación si hay token guardado.       |
| `/logout` | Revocar el token al cerrar sesión; el token local se descarta siempre.    |

`src/api/client.ts` añade `Authorization: Bearer <token>` a **todas** las peticiones a partir del token de `localStorage`; no hay que hacerlo manualmente en cada llamada. El estado de sesión vive en `src/stores/auth.ts` (`useAuth`) y el guardián de `src/router/index.ts` protege `/` y redirige a `/login` cuando no hay sesión. Si el token fue revocado (401 al consultar `/me`), se descarta y se vuelve al login.

El inicio de sesión muestra `/login` con un formulario de usuario y contraseña; al entrar se navega a `/`. El tema es oscuro y minimalista, definido en `src/assets/base.css` y `src/assets/main.css`.

Usuarios de desarrollo del seeder: `admin` y `despacho`, contraseña `password` (o el valor de `USUARIO_PASSWORD` en el `.env` del backend). Son credenciales de prueba, no de producción.

## Esqueleto de interfaz (Incremento 1)

Después del login, `/` renderiza `src/components/AppShell.vue`: un sidebar fijo a la izquierda, una barra superior con la ruta actual y el contenido de la vista activa. En pantallas estrechas el sidebar pasa a ser un cajón que se abre con el botón de menú.

La navegación se define en un solo lugar, `src/router/pantallas.ts`, que alimenta tanto el sidebar como las rutas. Las pantallas se derivan del `Checklist de features del incremento 1.md`:

| Grupo | Pantallas del sidebar | Ruta |
| --- | --- | --- |
| General | Inicio | `/` |
| Operación | Viajes | `/viajes` |
| Operación | Nuevo viaje | `/viajes/nuevo` |
| Operación | Asignación de viaje | `/viajes/asignacion` |
| Operación | Cambio de estado | `/viajes/estado` |
| Catálogos | Clientes | `/catalogos/clientes` |
| Catálogos | Choferes | `/catalogos/choferes` |
| Catálogos | Vehículos | `/catalogos/vehiculos` |
| Catálogos | Ubicaciones | `/catalogos/ubicaciones` |
| Catálogos | Rutas | `/catalogos/rutas` |
| Catálogos | Estados de viaje | `/catalogos/estados` |

Además existe `/viajes/:id` (detalle del viaje), accesible desde la vista de viajes pero oculto en el sidebar.

Las pantallas restantes son solo el esqueleto visual: muestran tablas con filas de ejemplo, formularios con campos deshabilitados y botones inactivos. Los catálogos de clientes, choferes, vehículos, ubicaciones y rutas ya consumen sus CRUD autenticados.

### Clientes

`src/views/ClientesView.vue` implementa el listado, alta, edición y baja de clientes. La capa
`src/api/clientes.ts` desempaqueta las respuestas Laravel (`{data: ...}`) y expone:

- `listarClientes()`
- `crearCliente(datos)`
- `actualizarCliente(id, datos)`
- `eliminarCliente(id)`

La vista valida en el navegador el nombre obligatorio y los formatos básicos, muestra errores de
la API, confirma la baja y recarga el listado después de cada operación.

### Choferes, vehículos, ubicaciones y rutas

`src/views/CatalogoView.vue` implementa el listado, alta, edición y baja de estos cuatro
catálogos. `src/api/catalogos.ts` desempaqueta las respuestas Laravel y expone funciones tipadas
para cada recurso. Las ubicaciones cargan el catálogo de clientes para seleccionar `id_cliente`;
las rutas cargan ubicaciones para seleccionar origen y destino, sin texto libre, y el formulario
valida que ambos campos sean obligatorios.

Las demás pantallas se generan con `src/views/SkeletonView.vue` a partir de los metadatos de
`pantallas.ts` (`titulo`, `descripcion`, `columnas`, `campos`, `notas`), de modo que agregar o
quitar una pantalla no requiere crear componentes nuevos.
