// Lógica del formulario de reservas, sin DOM: solo funciones puras.
// Se usa en el navegador (desde app.js) y en las pruebas (require desde node:test).
// Reglas: docs/specs/004-pagina-reservar.md. El backend sigue siendo la autoridad: aquí solo se
// revisa lo que no depende del reloj ni de las demás reservas.

const APERTURA = 8 * 60; // 08:00, en minutos
const CIERRE = 20 * 60; // 20:00
const BLOQUE = 30;
const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function aMinutos(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

function aHora(minutos) {
  return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
}

function horasEntre(desde, hasta) {
  const horas = [];
  for (let m = desde; m <= hasta; m += BLOQUE) horas.push(aHora(m));
  return horas;
}

// Horas de inicio: de 08:00 a 19:30.
function opcionesInicio() {
  return horasEntre(APERTURA, CIERRE - BLOQUE);
}

// Horas de fin: posteriores al inicio, hasta 20:00.
function opcionesFin(inicio) {
  return horasEntre(aMinutos(inicio) + BLOQUE, CIERRE);
}

// Si el fin elegido ya no es posterior al inicio, pasa a inicio + 30 minutos.
function ajustarFin(inicio, fin) {
  return opcionesFin(inicio).includes(fin) ? fin : opcionesFin(inicio)[0];
}

// Valores del formulario (texto) → cuerpo de POST /api/reservas.
function datosDelFormulario(valores) {
  return {
    salaId: Number(valores.salaId),
    fecha: valores.fecha,
    horaInicio: valores.horaInicio,
    horaFin: valores.horaFin,
    nombre: valores.nombre,
    correo: valores.correo,
    asistentes: Number(valores.asistentes),
  };
}

// Revisa los valores del formulario. Devuelve { campo: mensaje }; sin errores, {}.
// No revisa días hábiles, pasado, anticipación, duración ni cruces: eso lo decide el backend.
function validar(valores, salas) {
  const errores = {};
  const sala = salas.find((s) => String(s.id) === String(valores.salaId));
  const asistentes = valores.asistentes === '' ? NaN : Number(valores.asistentes);

  if (!valores.salaId) errores.salaId = 'Elige una sala';
  if (!valores.fecha) errores.fecha = 'Elige una fecha';
  if (!valores.horaInicio) errores.horaInicio = 'Elige la hora de inicio';
  if (!valores.horaFin) errores.horaFin = 'Elige la hora de fin';
  if (valores.nombre.trim() === '') errores.nombre = 'El nombre es obligatorio';
  if (!FORMATO_CORREO.test(valores.correo)) errores.correo = 'El correo no es válido';
  if (!Number.isInteger(asistentes) || asistentes < 1) {
    errores.asistentes = 'El número de asistentes debe ser un entero mayor que 0';
  } else if (sala && asistentes > sala.capacidad) {
    errores.asistentes = `La sala admite como máximo ${sala.capacidad} asistentes`;
  }
  return errores;
}

// Junto a qué campo se muestra un error del backend ('general' = aviso arriba del botón).
const CAMPOS_DE_ERROR = {
  'La sala debe indicarse con un número entero': 'salaId',
  'La sala no existe': 'salaId',
  'Formato inválido: la fecha debe ser AAAA-MM-DD y las horas HH:MM': 'fecha',
  'No se puede reservar en el pasado': 'fecha',
  'Solo se puede reservar con hasta 30 días de anticipación': 'fecha',
  'Fuera del horario permitido (lunes a viernes, 08:00 a 20:00)': 'horaFin',
  'Las horas deben ser en bloques de 30 minutos (:00 o :30)': 'horaFin',
  'La hora de fin debe ser posterior a la de inicio': 'horaFin',
  'La reserva debe durar entre 30 minutos y 4 horas': 'horaFin',
  'El nombre es obligatorio': 'nombre',
  'El correo no es válido': 'correo',
  'El número de asistentes debe ser un entero mayor que 0': 'asistentes',
};

function campoDelError(mensaje) {
  if (/^La sala admite como máximo \d+ asistentes$/.test(mensaje)) return 'asistentes';
  return CAMPOS_DE_ERROR[mensaje] || 'general';
}

function nombreDeSala(salaId, salas) {
  const sala = salas.find((s) => s.id === salaId);
  return sala ? sala.nombre : `Sala ${salaId}`;
}

function textoConfirmacion(reserva, salas) {
  return `Reserva #${reserva.id} confirmada: ${nombreDeSala(reserva.salaId, salas)}, ${reserva.fecha}, de ${reserva.horaInicio} a ${reserva.horaFin}.`;
}

// En node:test se carga con require; en el navegador las funciones quedan globales para app.js.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    opcionesInicio,
    opcionesFin,
    ajustarFin,
    datosDelFormulario,
    validar,
    campoDelError,
    nombreDeSala,
    textoConfirmacion,
  };
}
