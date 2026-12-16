import test from 'node:test';
import assert from 'node:assert/strict';
import { diasRestantes } from '../js/reglas.js';
import { telefonoWa, esc, puntos } from '../js/util.js';

const inicio = '2026-01-10T12:00:00.000Z';

test('tarjeta 1 tiene 12 meses de plazo', () => {
  assert.equal(diasRestantes(1, inicio, '2026-12-31T12:00:00.000Z'), 10);
});

test('tarjeta 2 tiene 18 meses de plazo', () => {
  assert.equal(diasRestantes(2, inicio, '2027-07-01T12:00:00.000Z'), 9);
});

test('pasa los teléfonos de Mar del Plata a formato WhatsApp', () => {
  assert.equal(telefonoWa('223 512-3456'), '5492235123456');
  assert.equal(telefonoWa('0223 5123456'), '5492235123456');
  assert.equal(telefonoWa('+54 9 223 5123456'), '5492235123456');
  assert.equal(telefonoWa(''), '');
});

test('escapa los nombres y dibuja los puntos', () => {
  assert.equal(esc('<b>"Juan"</b>'), '&lt;b&gt;&quot;Juan&quot;&lt;/b&gt;');
  assert.equal(puntos(2), '●●○○○');
});
