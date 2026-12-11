<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useAuth } from '@/stores/auth'

const { usuario } = useAuth()
</script>

<template>
  <section class="vista">
    <header class="vista-cabecera">
      <div>
        <p class="etiqueta">Panel general</p>
        <h1>Inicio</h1>
        <p class="texto-suave">{{ usuario?.usuario }} · Operación base del viaje</p>
      </div>
      <span class="aviso">Vista previa</span>
    </header>

    <div class="rejilla">
      <RouterLink class="tarjeta acceso" :to="{ name: 'viajes' }">
        <h2>Viajes</h2>
        <p class="texto-suave">Listado, alta, asignación, estados y detalle.</p>
        <span class="flecha">Abrir →</span>
      </RouterLink>
      <RouterLink class="tarjeta acceso" :to="{ name: 'clientes' }">
        <h2>Clientes y catálogos</h2>
        <p class="texto-suave">Choferes, vehículos, ubicaciones y rutas.</p>
        <span class="flecha">Abrir →</span>
      </RouterLink>
      <RouterLink class="tarjeta acceso" :to="{ name: 'viaje-estado' }">
        <h2>Ciclo de estados</h2>
        <p class="texto-suave">Solicitado, Asignado, En tránsito, Entregado y Cancelado.</p>
        <span class="flecha">Abrir →</span>
      </RouterLink>
    </div>

    <ul class="notas">
      <li>Acceso y cierre de sesión operativos.</li>
      <li>Las vistas operativas son solo estructura visual.</li>
    </ul>
  </section>
</template>
