// Datos de las reglas para mostrar en pantalla.
// Lo que de verdad suma sellos y da premios es la función sumar_sello de supabase/esquema.sql:
// si se cambia una regla, cambiarla en los dos lados.

export const SELLOS_POR_TARJETA = 5;
export const PLAZO_MESES = { 1: 12, 2: 18, 3: 24 };

export function vencimiento(tarjeta, inicio) {
  const d = new Date(inicio);
  d.setMonth(d.getMonth() + PLAZO_MESES[tarjeta]);
  return d;
}

export function diasRestantes(tarjeta, inicio, ahora = new Date()) {
  return Math.ceil((vencimiento(tarjeta, inicio) - new Date(ahora)) / 86400000);
}
