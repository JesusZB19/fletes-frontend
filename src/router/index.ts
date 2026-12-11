import { createRouter, createWebHistory } from 'vue-router'
import AppShell from '../components/AppShell.vue'
import HomeView from '../views/HomeView.vue'
import LoginView from '../views/LoginView.vue'
import SkeletonView from '../views/SkeletonView.vue'
import { pantallas } from './pantallas'
import { useAuth } from '../stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: LoginView,
    },
    {
      path: '/',
      component: AppShell,
      children: [
        {
          path: '',
          name: 'inicio',
          component: HomeView,
        },
        ...pantallas.map((pantalla) => ({
          path: pantalla.ruta,
          name: pantalla.nombre,
          component: SkeletonView,
          meta: { pantalla },
        })),
      ],
    },
  ],
})

router.beforeEach(async (to) => {
  const { autenticado, inicializado, restaurarSesion } = useAuth()

  if (!inicializado.value) {
    await restaurarSesion()
  }

  if (to.name === 'login' && autenticado.value) {
    return { name: 'inicio' }
  }

  if (to.name !== 'login' && !autenticado.value) {
    return { name: 'login', query: to.fullPath === '/' ? undefined : { redirect: to.fullPath } }
  }
})

export default router
