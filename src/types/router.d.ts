import 'vue-router'
import type { Pantalla } from '../router/pantallas'

declare module 'vue-router' {
  interface RouteMeta {
    pantalla?: Pantalla
  }
}
