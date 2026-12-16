// Panel del local (index.html). Rutas: #/  ·  #/cliente/<id>  ·  #/sellar/<token>
import { supa, configurado, ok } from './supa.js';
import { SELLOS_POR_TARJETA } from './reglas.js';
import { esc, fecha, puntos, linkWa, linkTarjeta } from './util.js';

const raiz = document.getElementById('app');
const barra = document.getElementById('barra');
let aviso = ''; // mensaje que se muestra una vez arriba de la próxima pantalla

function mostrarAviso() {
  const html = aviso;
  aviso = '';
  return html;
}

// ---------- Pantallas ----------

function pantallaLogin(error = '') {
  barra.hidden = true;
  raiz.className = 'login';
  raiz.innerHTML = `
    <h1>⚓ Altamar</h1>
    <form data-accion="entrar">
      <label>Mail <input type="email" name="email" required autocomplete="username"></label>
      <label>Contraseña <input type="password" name="clave" required autocomplete="current-password"></label>
      ${error ? `<p class="error">${esc(error)}</p>` : ''}
      <button>Entrar</button>
    </form>`;
}

function cumpleanieros(clientes, ahora = new Date()) {
  const md = (d) => `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const manana = new Date(ahora);
  manana.setDate(manana.getDate() + 1);
  const hoy = md(ahora);
  const man = md(manana);
  return clientes
    .filter((c) => c.cumple && [hoy, man].includes(c.cumple.slice(5)))
    .map((c) => ({ ...c, cuando: c.cumple.slice(5) === hoy ? 'hoy' : 'mañana' }));
}

async function pantallaInicio() {
  const [clientes, pendientes] = await Promise.all([
    supa.from('clientes').select('*').order('nombre').then(ok),
    supa.from('premios').select('*, clientes(nombre)').is('usado', null).order('ganado').then(ok),
  ]);

  const avisosCumple = cumpleanieros(clientes).map((c) => `
    <li>🎂 <b>${esc(c.nombre)}</b> cumple ${c.cuando}
      ${c.telefono ? `<a class="boton wa" target="_blank" rel="noopener" href="${esc(linkWa(c.telefono, `¡Feliz cumple ${c.nombre}! 🎉 Te saluda todo el equipo de Tatuajes Altamar ⚓`))}">Saludar</a>` : ''}
    </li>`).join('');
  const avisosPremio = pendientes.map((p) => `
    <li>🏴‍☠️ <a href="#/cliente/${p.cliente_id}"><b>${esc(p.clientes?.nombre)}</b></a> tiene <b>${esc(p.premio)}</b>
      <button class="chico" data-accion="usado" data-id="${p.id}">Ya lo usó</button>
    </li>`).join('');

  raiz.innerHTML = `
    ${mostrarAviso()}
    ${avisosCumple || avisosPremio ? `<section class="avisos"><ul>${avisosCumple}${avisosPremio}</ul></section>` : ''}
    <section>
      <h2>Clientes</h2>
      <input type="search" id="buscar" placeholder="Buscar por nombre o teléfono" class="buscar">
      <ul class="lista" id="lista"></ul>
    </section>
    <section>
      <h2>Cliente nuevo</h2>
      <form data-accion="crear" class="formulario">
        <label>Nombre <input name="nombre" required maxlength="80"></label>
        <label>WhatsApp <input name="telefono" inputmode="tel" placeholder="223 5123456 (sin 0 ni 15)" maxlength="30"></label>
        <label>Cumpleaños <input type="date" name="cumple"></label>
        <button>Crear tarjeta</button>
      </form>
    </section>`;

  const lista = document.getElementById('lista');
  const filtrar = (q) => {
    const t = q.trim().toLowerCase();
    const vistos = clientes.filter((c) => !t || c.nombre.toLowerCase().includes(t) || c.telefono.includes(t));
    lista.innerHTML = vistos.map((c) => `
      <li><a href="#/cliente/${c.id}">
        <span>${esc(c.nombre)}</span>
        <small>Tarjeta ${c.tarjeta} · ${puntos(c.sellos)}</small>
      </a></li>`).join('') || '<li class="vacio">No hay clientes con ese nombre.</li>';
  };
  document.getElementById('buscar').addEventListener('input', (e) => filtrar(e.target.value));
  filtrar('');
}

async function pantallaCliente(id) {
  const c = ok(await supa.from('clientes').select('*').eq('id', id).maybeSingle());
  if (!c) return (location.hash = '#/');
  const [sellos, premios] = await Promise.all([
    supa.from('sellos').select('*').eq('cliente_id', id).order('fecha', { ascending: false }).then(ok),
    supa.from('premios').select('*').eq('cliente_id', id).order('ganado', { ascending: false }).then(ok),
  ]);
  const link = linkTarjeta(c.token);
  const textoWa = `¡Hola ${c.nombre}! Esta es tu Bitácora Altamar 🧭 Cada tatuaje suma un sello y al completar la tarjeta hay premio: ${link}`;

  raiz.innerHTML = `
    ${mostrarAviso()}
    <section class="ficha">
      <h2>${esc(c.nombre)}</h2>
      <p>Tarjeta <b>${c.tarjeta}</b> · <b>${c.sellos}</b> de ${SELLOS_POR_TARJETA} sellos</p>
      <p class="puntos">${puntos(c.sellos)}</p>
      ${c.telefono ? `<p>📱 ${esc(c.telefono)}</p>` : ''}
      ${c.cumple ? `<p>🎂 ${esc(fecha(c.cumple + 'T12:00:00'))}</p>` : ''}
      <button class="grande" data-accion="sellar" data-id="${c.id}">+ Sumar sello</button>
      <div class="acciones">
        ${c.telefono ? `<a class="boton wa" target="_blank" rel="noopener" href="${esc(linkWa(c.telefono, textoWa))}">Mandar tarjeta por WhatsApp</a>` : ''}
        <a class="boton" href="${esc(link)}" target="_blank" rel="noopener">Ver su tarjeta</a>
      </div>
    </section>
    ${premios.length ? `<section><h2>Premios</h2><ul class="simple">${premios.map((p) => `
      <li>${esc(p.premio)} <small>(${esc(fecha(p.ganado))})</small>
        ${p.usado ? `<small>· usado el ${esc(fecha(p.usado))}</small>` : `<button class="chico" data-accion="usado" data-id="${p.id}">Ya lo usó</button>`}
      </li>`).join('')}</ul></section>` : ''}
    <section>
      <h2>Sellos</h2>
      <ul class="simple">${sellos.map((s) => `<li>${esc(fecha(s.fecha))} <small>· tarjeta ${s.tarjeta}</small></li>`).join('') || '<li class="vacio">Todavía ninguno.</li>'}</ul>
    </section>
    <details class="peligro">
      <summary>Borrar cliente</summary>
      <button class="rojo" data-accion="borrar" data-id="${c.id}">Borrar para siempre</button>
    </details>`;
}

// Pantalla que abre el tatuador al escanear el QR del cliente.
async function pantallaSellar(token) {
  const c = ok(await supa.from('clientes').select('*').eq('token', token).maybeSingle());
  if (!c) {
    aviso = '<p class="error">Ese código no es de ningún cliente.</p>';
    return (location.hash = '#/');
  }
  const ultimo = ok(await supa.from('sellos').select('fecha').eq('cliente_id', c.id)
    .order('fecha', { ascending: false }).limit(1).maybeSingle());
  const reciente = ultimo && Date.now() - new Date(ultimo.fecha) < 3600 * 1000;
  raiz.innerHTML = `
    <section class="ficha centrada">
      <h2>${esc(c.nombre)}</h2>
      <p>Tarjeta <b>${c.tarjeta}</b> · <b>${c.sellos}</b> de ${SELLOS_POR_TARJETA} sellos</p>
      <p class="puntos">${puntos(c.sellos)}</p>
      ${reciente ? '<p class="error">Ojo: ya se le sumó un sello hace menos de una hora.</p>' : ''}
      <button class="grande" data-accion="sellar" data-id="${c.id}">+ Sumar sello</button>
      <a href="#/cliente/${c.id}">Ver ficha</a>
    </section>`;
}

// ---------- Navegación ----------

async function mostrar() {
  if (!configurado) {
    raiz.innerHTML = '<p class="error">Falta configurar Supabase en js/config.js.</p>';
    return;
  }
  const { data } = await supa.auth.getSession();
  if (!data.session) return pantallaLogin();
  barra.hidden = false;
  raiz.className = 'panel';
  const [, ruta, param] = location.hash.match(/^#\/(cliente|sellar)\/(.+)$/) || [];
  try {
    if (ruta === 'cliente') await pantallaCliente(Number(param));
    else if (ruta === 'sellar') await pantallaSellar(decodeURIComponent(param));
    else await pantallaInicio();
  } catch (e) {
    console.error(e);
    raiz.innerHTML = `<p class="error">Algo falló: ${esc(e.message)}</p>
      <p>Si dice "permission" o no aparece nada, revisá que tu mail esté en la tabla staff (ver README).</p>`;
  }
  window.scrollTo(0, 0);
}

// ---------- Acciones ----------

const acciones = {
  async entrar(form) {
    const { error } = await supa.auth.signInWithPassword({ email: form.email.value.trim(), password: form.clave.value });
    if (error) return pantallaLogin('Mail o contraseña incorrectos.');
    mostrar();
  },
  async crear(form) {
    const cumple = form.cumple.value || null;
    const c = ok(await supa.from('clientes').insert({
      nombre: form.nombre.value.trim(),
      telefono: form.telefono.value.trim(),
      cumple,
    }).select().single());
    aviso = '<p class="ok">Tarjeta creada. Mandásela por WhatsApp.</p>';
    location.hash = `#/cliente/${c.id}`;
  },
  async sellar(boton) {
    const id = Number(boton.dataset.id);
    const r = ok(await supa.rpc('sumar_sello', { p_cliente: id }));
    aviso = r?.premio
      ? `<p class="aviso-grande">🏴‍☠️ ¡Completó la tarjeta! Ganó <b>${esc(r.premio)}</b></p>`
      : '<p class="ok">Sello sumado ✔</p>';
    if (location.hash === `#/cliente/${id}`) mostrar();
    else location.hash = `#/cliente/${id}`;
  },
  async usado(boton) {
    ok(await supa.from('premios').update({ usado: new Date().toISOString() }).eq('id', Number(boton.dataset.id)));
    aviso = '<p class="ok">Premio marcado como usado.</p>';
    mostrar();
  },
  async borrar(boton) {
    if (!confirm('¿Borrar este cliente y todos sus sellos?')) return;
    ok(await supa.from('clientes').delete().eq('id', Number(boton.dataset.id)));
    location.hash = '#/';
  },
  async salir() {
    await supa.auth.signOut();
    location.hash = '#/';
    mostrar();
  },
};

async function correr(nombre, el) {
  if (el.disabled) return;
  el.disabled = true; // evita sumar dos sellos por un doble toque
  try {
    await acciones[nombre](el);
  } catch (e) {
    console.error(e);
    alert(`No se pudo: ${e.message}`);
  } finally {
    el.disabled = false;
  }
}

document.addEventListener('submit', (e) => {
  const form = e.target.closest('form[data-accion]');
  if (!form) return;
  e.preventDefault();
  const boton = form.querySelector('button');
  if (boton?.disabled) return;
  if (boton) boton.disabled = true;
  acciones[form.dataset.accion](form)
    .catch((err) => alert(`No se pudo: ${err.message}`))
    .finally(() => { if (boton) boton.disabled = false; });
});

document.addEventListener('click', (e) => {
  const el = e.target.closest('button[data-accion]');
  if (el && !el.closest('form')) correr(el.dataset.accion, el);
});

window.addEventListener('hashchange', mostrar);
mostrar();
