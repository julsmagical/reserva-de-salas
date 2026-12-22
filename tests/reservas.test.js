// Pruebas de la función 1: crear una reserva (docs/specs/001-crear-reserva.md).
// Una prueba por criterio de aceptación; cada escenario de la especificación es una subprueba.
const test = require('node:test');
const assert = require('node:assert');
const { crearApp } = require('../src/app');
const { reservas, limpiarReservas } = require('../src/reservas');

// «Ahora» fijo: lunes 2027-01-11 a las 10:00, hora local.
const AHORA = () => new Date('2027-01-11T10:00');

// Base válida: Sala Andes (id 1, capacidad 6), martes 2027-01-12, 09:00–10:00.
const BASE = {
  salaId: 1,
  fecha: '2027-01-12',
  horaInicio: '09:00',
  horaFin: '10:00',
  nombre: 'Ana Pérez',
  correo: 'ana@ejemplo.com',
  asistentes: 4,
};

// Levanta la app en un puerto libre para este archivo, con el «ahora» fijo.
let servidor;
let base;
test.before(async () => {
  servidor = crearApp({ ahora: AHORA }).listen(0, '127.0.0.1');
  await new Promise((listo) => servidor.once('listening', listo));
  base = `http://127.0.0.1:${servidor.address().port}`;
});
test.after(() => servidor.close());

// Envía un POST /api/reservas. `cuerpo` puede ser un objeto (se convierte a JSON) o un texto tal cual.
async function crear(cuerpo) {
  const res = await fetch(`${base}/api/reservas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo),
  });
  return { estado: res.status, datos: await res.json() };
}

// La base válida con algunos campos cambiados.
function con(cambios) {
  return { ...BASE, ...cambios };
}

// Comprueba un rechazo: código y mensaje exactos, y que la reserva no se guardó.
async function rechaza(cuerpo, estado, error) {
  const antes = reservas.length;
  const res = await crear(cuerpo);
  assert.strictEqual(res.estado, estado);
  assert.deepStrictEqual(res.datos, { error });
  assert.strictEqual(reservas.length, antes);
}

// Comprueba que la reserva se crea (201).
async function acepta(cuerpo) {
  const res = await crear(cuerpo);
  assert.strictEqual(res.estado, 201, `esperaba 201, llegó ${res.estado}: ${JSON.stringify(res.datos)}`);
  return res.datos;
}

const CRUCE = 'La sala ya está reservada en ese horario';
const FUERA_DE_HORARIO = 'Fuera del horario permitido (lunes a viernes, 08:00 a 20:00)';
const FORMATO = 'Formato inválido: la fecha debe ser AAAA-MM-DD y las horas HH:MM';
const ASISTENTES = 'El número de asistentes debe ser un entero mayor que 0';

test('CA-01 crear una reserva válida responde 201 con la reserva y un id que sube de a 1', async (t) => {
  await t.test('CA-01a crea una reserva válida y responde 201 con id 1', async () => {
    limpiarReservas();
    const res = await crear(BASE);
    assert.strictEqual(res.estado, 201);
    assert.deepStrictEqual(res.datos, { id: 1, ...BASE });
    assert.strictEqual(reservas.length, 1);
  });

  await t.test('CA-01b la segunda reserva recibe id 2', async () => {
    limpiarReservas();
    await acepta(BASE);
    const segunda = await acepta(con({ horaInicio: '11:00', horaFin: '12:00' }));
    assert.strictEqual(segunda.id, 2);
    assert.strictEqual(reservas.length, 2);
  });
});

test('CA-02 no se cruzan las reservas de una sala', async (t) => {
  // Cada escenario parte con la reserva de la base ya creada (sala 1, 2027-01-12, 09:00–10:00).
  async function conReservaBase() {
    limpiarReservas();
    await acepta(BASE);
  }

  await t.test('CA-02a mismo horario en la misma sala responde 409', async () => {
    await conReservaBase();
    await rechaza(BASE, 409, CRUCE);
  });

  await t.test('CA-02b cruce parcial responde 409', async () => {
    await conReservaBase();
    await rechaza(con({ horaInicio: '09:30', horaFin: '10:30' }), 409, CRUCE);
  });

  await t.test('CA-02c reserva que contiene a otra responde 409', async () => {
    await conReservaBase();
    await rechaza(con({ horaInicio: '08:00', horaFin: '11:00' }), 409, CRUCE);
  });

  await t.test('CA-02d empezar cuando otra termina responde 201', async () => {
    await conReservaBase();
    await acepta(con({ horaInicio: '10:00', horaFin: '11:00' }));
  });

  await t.test('CA-02e terminar cuando otra empieza responde 201', async () => {
    await conReservaBase();
    await acepta(con({ horaInicio: '08:00', horaFin: '09:00' }));
  });

  await t.test('CA-02f mismo horario en otra sala responde 201', async () => {
    await conReservaBase();
    await acepta(con({ salaId: 3, asistentes: 2 }));
  });
});

test('CA-03 solo días hábiles, de 08:00 a 20:00 y dentro de los próximos 30 días', async (t) => {
  await t.test('CA-03a sábado responde 400', async () => {
    limpiarReservas();
    await rechaza(con({ fecha: '2027-01-16' }), 400, FUERA_DE_HORARIO);
  });

  await t.test('CA-03b empezar antes de las 08:00 responde 400', async () => {
    limpiarReservas();
    await rechaza(con({ horaInicio: '07:30', horaFin: '09:00' }), 400, FUERA_DE_HORARIO);
  });

  await t.test('CA-03c terminar después de las 20:00 responde 400', async () => {
    limpiarReservas();
    await rechaza(con({ horaInicio: '19:00', horaFin: '20:30' }), 400, FUERA_DE_HORARIO);
  });

  await t.test('CA-03d los bordes 08:00 y 20:00 se aceptan', async () => {
    limpiarReservas();
    await acepta(con({ horaInicio: '08:00', horaFin: '09:00' }));
    await acepta(con({ horaInicio: '19:00', horaFin: '20:00' }));
  });

  await t.test('CA-03e hoy en una hora que ya pasó responde 400', async () => {
    limpiarReservas();
    await rechaza(con({ fecha: '2027-01-11', horaInicio: '09:00', horaFin: '09:30' }), 400, 'No se puede reservar en el pasado');
  });

  await t.test('CA-03f hoy en una hora que no pasó responde 201', async () => {
    limpiarReservas();
    await acepta(con({ fecha: '2027-01-11', horaInicio: '10:30', horaFin: '11:00' }));
  });

  await t.test('CA-03g a 30 días responde 201', async () => {
    limpiarReservas();
    await acepta(con({ fecha: '2027-02-10' }));
  });

  await t.test('CA-03h a 31 días responde 400', async () => {
    limpiarReservas();
    await rechaza(con({ fecha: '2027-02-11' }), 400, 'Solo se puede reservar con hasta 30 días de anticipación');
  });
});

test('CA-04 bloques de 30 minutos, de 30 minutos a 4 horas', async (t) => {
  await t.test('CA-04a hora fuera de bloque de 30 minutos responde 400', async () => {
    limpiarReservas();
    await rechaza(con({ horaInicio: '09:15', horaFin: '10:00' }), 400, 'Las horas deben ser en bloques de 30 minutos (:00 o :30)');
  });

  await t.test('CA-04b fin antes del inicio responde 400', async () => {
    limpiarReservas();
    await rechaza(con({ horaInicio: '10:00', horaFin: '09:00' }), 400, 'La hora de fin debe ser posterior a la de inicio');
  });

  await t.test('CA-04c fin igual al inicio responde 400', async () => {
    limpiarReservas();
    await rechaza(con({ horaInicio: '09:00', horaFin: '09:00' }), 400, 'La hora de fin debe ser posterior a la de inicio');
  });

  await t.test('CA-04d más de 4 horas responde 400', async () => {
    limpiarReservas();
    await rechaza(con({ horaInicio: '09:00', horaFin: '13:30' }), 400, 'La reserva debe durar entre 30 minutos y 4 horas');
  });

  await t.test('CA-04e 30 minutos y 4 horas se aceptan', async () => {
    limpiarReservas();
    await acepta(con({ horaInicio: '09:00', horaFin: '09:30' }));
    await acepta(con({ horaInicio: '14:00', horaFin: '18:00' }));
  });
});

test('CA-05 la sala existe y caben los asistentes', async (t) => {
  await t.test('CA-05a sala inexistente responde 404', async () => {
    limpiarReservas();
    await rechaza(con({ salaId: 99 }), 404, 'La sala no existe');
  });

  await t.test('CA-05b más asistentes que la capacidad responde 400', async () => {
    limpiarReservas();
    await rechaza(con({ asistentes: 7 }), 400, 'La sala admite como máximo 6 asistentes');
  });

  await t.test('CA-05c asistentes igual a la capacidad responde 201', async () => {
    limpiarReservas();
    await acepta(con({ asistentes: 6 }));
  });

  await t.test('CA-05d cero asistentes responde 400', async () => {
    limpiarReservas();
    await rechaza(con({ asistentes: 0 }), 400, ASISTENTES);
  });

  await t.test('CA-05e asistentes no entero responde 400', async () => {
    limpiarReservas();
    await rechaza(con({ asistentes: 2.5 }), 400, ASISTENTES);
  });

  await t.test('CA-05f sin salaId responde 400', async () => {
    limpiarReservas();
    const { salaId, ...sinSala } = BASE;
    await rechaza(sinSala, 400, 'La sala debe indicarse con un número entero');
  });

  await t.test('CA-05g salaId como texto responde 400', async () => {
    limpiarReservas();
    await rechaza(con({ salaId: '1' }), 400, 'La sala debe indicarse con un número entero');
  });

  await t.test('CA-05h la sala se revisa antes que los datos', async () => {
    limpiarReservas();
    await rechaza(con({ salaId: 99, correo: 'ana.ejemplo.com' }), 404, 'La sala no existe');
  });

  await t.test('CA-05i la capacidad se revisa antes que el cruce', async () => {
    limpiarReservas();
    await acepta(BASE);
    await rechaza(con({ asistentes: 7 }), 400, 'La sala admite como máximo 6 asistentes');
  });
});

test('CA-06 datos inválidos responden 400 con un mensaje específico', async (t) => {
  await t.test('CA-06a cuerpo que no es JSON responde 400', async () => {
    limpiarReservas();
    await rechaza('{no es json', 400, 'El cuerpo debe ser JSON válido');
  });

  await t.test('CA-06b fecha con formato DD/MM/AAAA responde 400', async () => {
    limpiarReservas();
    await rechaza(con({ fecha: '12/01/2027' }), 400, FORMATO);
  });

  await t.test('CA-06c fecha inexistente responde 400', async () => {
    limpiarReservas();
    await rechaza(con({ fecha: '2027-02-30' }), 400, FORMATO);
  });

  await t.test('CA-06d hora sin dos dígitos responde 400', async () => {
    limpiarReservas();
    await rechaza(con({ horaInicio: '9:00' }), 400, FORMATO);
  });

  await t.test('CA-06e nombre vacío responde 400', async () => {
    limpiarReservas();
    await rechaza(con({ nombre: '   ' }), 400, 'El nombre es obligatorio');
  });

  await t.test('CA-06f correo sin arroba responde 400', async () => {
    limpiarReservas();
    await rechaza(con({ correo: 'ana.ejemplo.com' }), 400, 'El correo no es válido');
  });

  await t.test('CA-06g sin correo responde 400', async () => {
    limpiarReservas();
    const { correo, ...sinCorreo } = BASE;
    await rechaza(sinCorreo, 400, 'El correo no es válido');
  });
});
