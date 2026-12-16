import { SELLOS_POR_TARJETA } from './reglas.js';

export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const fecha = (iso) =>
  new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });

export const fechaCorta = (iso) =>
  new Date(iso).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });

export const puntos = (n) => '●'.repeat(n) + '○'.repeat(SELLOS_POR_TARJETA - n);

// Teléfono argentino a formato wa.me (549 + característica + número).
export function telefonoWa(tel) {
  let d = String(tel || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('0')) d = d.slice(1);
  if (d.startsWith('54')) return d;
  return d.length === 10 ? `549${d}` : d;
}

export const linkWa = (tel, texto) => `https://wa.me/${telefonoWa(tel)}?text=${encodeURIComponent(texto)}`;

// Links absolutos, sirven igual en GitHub Pages que en la compu.
export const linkTarjeta = (token) => new URL(`tarjeta.html?t=${encodeURIComponent(token)}`, location.href).href;
export const linkSellar = (token) => new URL(`index.html#/sellar/${encodeURIComponent(token)}`, location.href).href;
