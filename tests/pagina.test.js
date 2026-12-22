// Pruebas de la función 4: página para reservar (docs/specs/004-pagina-reservar.md).
// Sin navegador: se comprueba lo que sirve el servidor y la lógica pura de public/formulario.js.
// Lo visual (tarjetas, clics, foco, 390px) se comprueba a mano: ver docs/plan-de-pruebas.md.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { crearApp } = require('../src/app');
const salas = require('../data/salas.json');

const CARPETA_PUBLICA = path.join(__dirname, '..', 'public');

// Se carga dentro de cada prueba: si el archivo no existe, falla esa prueba y no todo el archivo.
function formulario() {
  return require('../public/formulario.js');
}

// Levanta la app en un puerto libre para este archivo.
let servidor;
let base;
test.before(async () => {
  servidor = crearApp().listen(0, '127.0.0.1');
  await new Promise((listo) => servidor.once('listening', listo));
  base = `http://127.0.0.1:${servidor.address().port}`;
});
test.after(() => servidor.close());

async function paginaPrincipal() {
  const res = await fetch(`${base}/`);
  assert.strictEqual(res.status, 200);
  return res.text();
}

// Valores tal como salen del formulario (texto): una reserva válida en Sala Andes.
const VALORES = {
  salaId: '1',
  fecha: '2027-01-12',
  horaInicio: '09:00',
  horaFin: '10:00',
  nombre: 'Ana Pérez',
  correo: 'ana@ejemplo.com',
  asistentes: '4',
};

function horasCada30(desde, hasta) {
  const horas = [];
  for (let m = desde; m <= hasta; m += 30) {
    horas.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  }
  return horas;
}

test('CA-01 la página sirve la sección de salas', async () => {
  const html = await paginaPrincipal();
  assert.match(html, /id="salas"/);
});

test('CA-02 el formulario tiene los 7 campos y las horas en bloques de 30 minutos', async (t) => {
  await t.test('CA-02 la página tiene los 7 campos con su etiqueta', async () => {
    const html = await paginaPrincipal();
    assert.match(html, /<select[^>]*name="salaId"/);
    assert.match(html, /<input[^>]*type="date"[^>]*name="fecha"|<input[^>]*name="fecha"[^>]*type="date"/);
    assert.match(html, /<select[^>]*name="horaInicio"/);
    assert.match(html, /<select[^>]*name="horaFin"/);
    assert.match(html, /<input[^>]*name="nombre"/);
    assert.match(html, /<input[^>]*name="correo"/);
    assert.match(html, /<input(?=[^>]*name="asistentes")(?=[^>]*type="number")(?=[^>]*min="1")[^>]*>/);
    for (const campo of ['salaId', 'fecha', 'horaInicio', 'horaFin', 'nombre', 'correo', 'asistentes']) {
      assert.match(html, new RegExp(`<label[^>]*for="${campo}"`), `falta la etiqueta de ${campo}`);
      assert.match(html, new RegExp(`id="${campo}"`), `falta el id de ${campo}`);
    }
  });

  await t.test('CA-02 la hora de inicio va de 08:00 a 19:30', () => {
    const { opcionesInicio } = formulario();
    assert.deepStrictEqual(opcionesInicio(), horasCada30(8 * 60, 19 * 60 + 30));
    assert.strictEqual(opcionesInicio().length, 24);
  });

  await t.test('CA-02 la hora de fin solo ofrece horas posteriores al inicio, hasta 20:00', () => {
    const { opcionesFin } = formulario();
    assert.deepStrictEqual(opcionesFin('09:00'), horasCada30(9 * 60 + 30, 20 * 60));
    assert.strictEqual(opcionesFin('09:00').length, 22);
    assert.deepStrictEqual(opcionesFin('19:30'), ['20:00']);
  });

  await t.test('CA-02 si el fin deja de ser posterior al inicio, pasa a inicio + 30 minutos', () => {
    const { ajustarFin } = formulario();
    assert.strictEqual(ajustarFin('11:00', '10:00'), '11:30');
    assert.strictEqual(ajustarFin('11:00', '11:00'), '11:30');
    assert.strictEqual(ajustarFin('09:00', '12:00'), '12:00');
  });

  await t.test('CA-02 el cuerpo enviado tiene los 7 campos, con salaId y asistentes como números', () => {
    const { datosDelFormulario } = formulario();
    assert.deepStrictEqual(datosDelFormulario(VALORES), {
      salaId: 1,
      fecha: '2027-01-12',
      horaInicio: '09:00',
      horaFin: '10:00',
      nombre: 'Ana Pérez',
      correo: 'ana@ejemplo.com',
      asistentes: 4,
    });
  });
});

test('CA-03 la página valida antes de enviar', async (t) => {
  // validar devuelve { campo: mensaje }; sin errores, {}.
  function errores(cambios) {
    return formulario().validar({ ...VALORES, ...cambios }, salas);
  }

  await t.test('CA-03 una reserva válida no tiene errores', () => {
    assert.deepStrictEqual(errores({}), {});
  });

  await t.test('CA-03a fecha vacía', () => {
    assert.deepStrictEqual(errores({ fecha: '' }), { fecha: 'Elige una fecha' });
  });

  await t.test('CA-03b nombre solo con espacios', () => {
    assert.deepStrictEqual(errores({ nombre: '   ' }), { nombre: 'El nombre es obligatorio' });
  });

  await t.test('CA-03c correo sin arroba', () => {
    assert.deepStrictEqual(errores({ correo: 'ana.ejemplo.com' }), { correo: 'El correo no es válido' });
  });

  await t.test('CA-03d cero asistentes', () => {
    assert.deepStrictEqual(errores({ asistentes: '0' }), {
      asistentes: 'El número de asistentes debe ser un entero mayor que 0',
    });
  });

  await t.test('CA-03e más asistentes que la capacidad de Sala Andes', () => {
    assert.deepStrictEqual(errores({ asistentes: '7' }), { asistentes: 'La sala admite como máximo 6 asistentes' });
  });

  await t.test('CA-03 sala, horas o asistentes vacíos', () => {
    assert.deepStrictEqual(errores({ salaId: '' }), { salaId: 'Elige una sala' });
    assert.deepStrictEqual(errores({ horaInicio: '' }), { horaInicio: 'Elige la hora de inicio' });
    assert.deepStrictEqual(errores({ horaFin: '' }), { horaFin: 'Elige la hora de fin' });
    assert.deepStrictEqual(errores({ asistentes: '' }), {
      asistentes: 'El número de asistentes debe ser un entero mayor que 0',
    });
  });

  await t.test('CA-03 la página no decide lo que decide el backend (sábado, pasado, más de 4 horas)', () => {
    assert.deepStrictEqual(errores({ fecha: '2027-01-16' }), {});
    assert.deepStrictEqual(errores({ fecha: '2020-01-06' }), {});
    assert.deepStrictEqual(errores({ horaInicio: '08:00', horaFin: '20:00' }), {});
  });
});

test('CA-04 cada error del backend va a su campo', () => {
  const { campoDelError } = formulario();
  const esperado = [
    ['La sala debe indicarse con un número entero', 'salaId'],
    ['La sala no existe', 'salaId'],
    ['Formato inválido: la fecha debe ser AAAA-MM-DD y las horas HH:MM', 'fecha'],
    ['No se puede reservar en el pasado', 'fecha'],
    ['Solo se puede reservar con hasta 30 días de anticipación', 'fecha'],
    ['Fuera del horario permitido (lunes a viernes, 08:00 a 20:00)', 'horaFin'],
    ['Las horas deben ser en bloques de 30 minutos (:00 o :30)', 'horaFin'],
    ['La hora de fin debe ser posterior a la de inicio', 'horaFin'],
    ['La reserva debe durar entre 30 minutos y 4 horas', 'horaFin'],
    ['El nombre es obligatorio', 'nombre'],
    ['El correo no es válido', 'correo'],
    ['El número de asistentes debe ser un entero mayor que 0', 'asistentes'],
    ['La sala admite como máximo 6 asistentes', 'asistentes'],
    ['La sala admite como máximo 20 asistentes', 'asistentes'],
    ['La sala ya está reservada en ese horario', 'general'],
    ['El cuerpo debe ser JSON válido', 'general'],
    ['Error interno', 'general'],
  ];
  for (const [mensaje, campo] of esperado) {
    assert.strictEqual(campoDelError(mensaje), campo, mensaje);
  }
});

test('CA-05 el texto de confirmación', () => {
  const { textoConfirmacion } = formulario();
  const reserva = { id: 1, ...formulario().datosDelFormulario(VALORES) };
  assert.strictEqual(textoConfirmacion(reserva, salas), 'Reserva #1 confirmada: Sala Andes, 2027-01-12, de 09:00 a 10:00.');
});

test('CA-06 la página no guarda reservas en el navegador', async () => {
  const html = await paginaPrincipal();
  assert.ok(
    html.includes('Todavía no creaste reservas en esta sesión. Esta lista se vacía al recargar la página.'),
    'falta el texto de lista vacía',
  );
  for (const archivo of fs.readdirSync(CARPETA_PUBLICA)) {
    const texto = fs.readFileSync(path.join(CARPETA_PUBLICA, archivo), 'utf8');
    for (const prohibido of ['localStorage', 'sessionStorage', 'document.cookie']) {
      assert.ok(!texto.includes(prohibido), `${archivo} usa ${prohibido}`);
    }
  }
});
