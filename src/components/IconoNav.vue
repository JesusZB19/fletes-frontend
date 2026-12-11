<script setup lang="ts">
const props = defineProps<{ nombre: string }>()

const trazos: Record<string, string> = {
  menu: 'M4 6h16M4 12h16M4 18h16',
  inicio: 'M3 10.5 12 3l9 7.5M5.5 9V21h13V9M9.5 21v-7h5v7',
  viajes:
    'M3 7h11v10H3zM14 10h4l3 3v4h-7zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4M18 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  nuevo: 'M4 4h16v16H4zM12 8v8M8 12h8',
  asignacion: 'M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6M2 20v-2a6 6 0 0 1 12 0v2M16 4h5m-2.5-2.5v5',
  estado: 'M3 12h4l3-8 4 16 3-8h4',
  clientes: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21v-2a8 8 0 0 1 16 0v2',
  choferes:
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M3 20v-1.5A5.5 5.5 0 0 1 8.5 13h1A5.5 5.5 0 0 1 15 18.5V20M16 8l2 2 4-4',
  vehiculos:
    'M5 16h14M4 16v-4l2-5h12l2 5v4M4 16h16v3H4zM7 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M17 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3',
  ubicaciones:
    'M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
  rutas:
    'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4M18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4M8 17h4a6 6 0 0 0 0-12H9',
  estados: 'M4 6h16M4 12h16M4 18h16',
}
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path :d="trazos[props.nombre] ?? trazos.menu" />
  </svg>
</template>
