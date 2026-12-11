export type DireccionOrden = 'asc' | 'desc'

export interface Orden {
  clave: string
  direccion: DireccionOrden
}

export function alternarOrden(orden: Orden, clave: string): Orden {
  return {
    clave,
    direccion: orden.clave === clave && orden.direccion === 'asc' ? 'desc' : 'asc',
  }
}

export function ordenarPor<T>(
  registros: T[],
  orden: Orden,
  obtenerValor: (registro: T, clave: string) => unknown,
): T[] {
  if (!orden.clave) {
    return registros
  }

  return [...registros].sort((a, b) => {
    const valorA = obtenerValor(a, orden.clave)
    const valorB = obtenerValor(b, orden.clave)
    const numeroA = Number(valorA)
    const numeroB = Number(valorB)
    const comparacion =
      valorA !== null &&
      valorB !== null &&
      valorA !== '' &&
      valorB !== '' &&
      Number.isFinite(numeroA) &&
      Number.isFinite(numeroB)
        ? numeroA - numeroB
        : String(valorA ?? '').localeCompare(String(valorB ?? ''), 'es', {
            numeric: true,
            sensitivity: 'base',
          })

    return orden.direccion === 'asc' ? comparacion : -comparacion
  })
}

export function indicadorOrden(orden: Orden, clave: string): string {
  return orden.clave === clave ? (orden.direccion === 'asc' ? '↑' : '↓') : '↕'
}
