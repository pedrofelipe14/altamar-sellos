// Página que ve el cliente: tarjeta.html?t=<token>
import QRCode from 'https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm';
import { supa, configurado, ok } from './supa.js';
import { SELLOS_POR_TARJETA, PLAZO_MESES, diasRestantes } from './reglas.js';
import { esc, fechaCorta, linkSellar } from './util.js';

const raiz = document.getElementById('app');

// Dónde caen los timones en img/mapa.jpg (en % del ancho y alto).
const TIMONES = [[20.3, 57.5], [35.3, 52.5], [55.6, 57.5], [70.0, 48.8]];
const GIROS = [-12, 8, -5, 14];
const TEXTO_CINTA = { 2: '50% de descuento', 3: '¡tatuaje gratis!' };

function mapa(t) {
  const marcas = TIMONES.map(([x, y], i) => {
    const f = t.fechas[i];
    if (!f) return `<span class="numero" style="left:${x}%;top:${y}%">${i + 1}</span>`;
    return `<span class="sello" style="left:${x}%;top:${y}%;--giro:${GIROS[i]}deg">
      <b>⚓</b><small>${esc(fechaCorta(f))}</small></span>`;
  }).join('');
  const cinta = TEXTO_CINTA[t.tarjeta] ? `<span class="cinta">${esc(TEXTO_CINTA[t.tarjeta])}</span>` : '';
  return `<div class="mapa" role="img" aria-label="Mapa con ${t.sellos} de ${SELLOS_POR_TARJETA} sellos">
    <img src="img/mapa.jpg" alt="">${marcas}<span class="cofre"></span>${cinta}</div>`;
}

function dibujar(t, token, qr) {
  const faltan = SELLOS_POR_TARJETA - t.sellos;
  const dias = diasRestantes(t.tarjeta, t.inicio);
  const premios = t.premios.map((p) => `
    <div class="premio">
      <strong>¡Ganaste ${esc(p)}!</strong>
      <span>Lo usás en tu próxima sesión. Mostrá esta pantalla en el local.</span>
    </div>`).join('');
  const plazo = dias > 0
    ? `Te quedan <b>${dias} días</b> para completarla y pasar a la tarjeta ${t.tarjeta < 3 ? t.tarjeta + 1 : 'final'}.`
    : 'Se venció el plazo de esta tarjeta: el premio lo ganás igual, pero volvés a la tarjeta 1.';

  document.title = `Bitácora Altamar · ${t.nombre}`;
  document.getElementById('nombre').textContent = t.nombre;
  raiz.innerHTML = `
    ${premios}
    <section class="estado">
      <p class="etapa">Tarjeta ${t.tarjeta} de 3</p>
      <p class="cuenta"><b>${t.sellos}</b> de ${SELLOS_POR_TARJETA} sellos · ${faltan === 1 ? 'te falta 1' : `te faltan ${faltan}`} para el cofre</p>
    </section>
    ${mapa(t)}
    <p class="plazo">${plazo}</p>
    <section class="qr">
      <img src="${qr}" alt="Código para sumar sellos" width="220" height="220">
      <p>Mostrale este código al tatuador para sumar tu sello.</p>
    </section>
    <details class="como">
      <summary>¿Cómo funciona?</summary>
      <ol>
        <li>Cada tatuaje suma un sello. Con 5 completás la tarjeta.</li>
        <li><b>Tarjeta 1:</b> 30% de descuento. Si la completás en ${PLAZO_MESES[1]} meses, pasás a la 2.</li>
        <li><b>Tarjeta 2:</b> 50% de descuento. Si la completás en ${PLAZO_MESES[2]} meses, pasás a la 3.</li>
        <li><b>Tarjeta 3:</b> un tatuaje chico o mediano gratis (para vos o para regalar), si la completás en ${PLAZO_MESES[3]} meses.</li>
        <li>El premio se usa en la sesión siguiente.</li>
      </ol>
    </details>`;
}

async function arrancar() {
  const token = new URLSearchParams(location.search).get('t');
  if (!configurado) return (raiz.innerHTML = '<p class="plazo">Falta configurar Supabase (js/config.js).</p>');
  if (!token) return (raiz.innerHTML = '<p class="plazo">Este link está incompleto. Pedile el tuyo al local.</p>');
  try {
    const t = ok(await supa.rpc('ver_tarjeta', { p_token: token }));
    if (!t) return (raiz.innerHTML = '<p class="plazo">Esa tarjeta no existe. Pedile el link al local.</p>');
    const qr = await QRCode.toDataURL(linkSellar(token), {
      margin: 1, width: 440, color: { dark: '#1d2b3a', light: '#fdf3dc' },
    });
    dibujar(t, token, qr);
  } catch (e) {
    raiz.innerHTML = `<p class="plazo">No se pudo cargar la tarjeta. Probá de nuevo en un rato.</p>`;
    console.error(e);
  }
}

arrancar();
