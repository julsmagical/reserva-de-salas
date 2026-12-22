// Reservas en memoria: se pierden al reiniciar el servidor (no hay base de datos).
// Reglas en docs/specs/001-crear-reserva.md.
const { buscarSala } = require('./salas');

const reservas = [];
let siguienteId = 1;

// Las pruebas llaman a esto para empezar cada caso sin reservas.
function limpiarReservas() {
  reservas.length = 0;
  siguienteId = 1;
}

const APERTURA = 8 * 60; // 08:00, en minutos
const CIERRE = 20 * 60; // 20:00
const DURACION_MINIMA = 30;
const DURACION_MAXIMA = 4 * 60;
const DIAS_ANTICIPACION = 30;

const FORMATO_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;
const FORMATO_HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;
const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Devuelve { año, mes, dia } si el texto es AAAA-MM-DD y la fecha existe; si no, null.
function leerFecha(texto) {
  const partes = typeof texto === 'string' && texto.match(FORMATO_FECHA);
  if (!partes) return null;
  const [año, mes, dia] = partes.slice(1).map(Number);
  const fecha = new Date(año, mes - 1, dia);
  if (fecha.getFullYear() !== año || fecha.getMonth() !== mes - 1 || fecha.getDate() !== dia) return null;
  return { año, mes, dia };
}

// Devuelve los minutos desde las 00:00 si el texto es HH:MM; si no, null.
function leerHora(texto) {
  const partes = typeof texto === 'string' && texto.match(FORMATO_HORA);
  return partes ? Number(partes[1]) * 60 + Number(partes[2]) : null;
}

function error(estado, mensaje) {
  return { estado, datos: { error: mensaje } };
}

// Valida los datos en el orden de la especificación y, si todo está bien, guarda la reserva.
// Devuelve { estado, datos }: 201 con la reserva, o el código de error con { error }.
function crearReserva(cuerpo, ahora) {
  const { salaId, fecha, horaInicio, horaFin, nombre, correo, asistentes } = cuerpo;

  // 1. Sala
  if (!Number.isInteger(salaId)) return error(400, 'La sala debe indicarse con un número entero');
  const sala = buscarSala(salaId);
  if (!sala) return error(404, 'La sala no existe');

  // 2. Datos y formato
  const dia = leerFecha(fecha);
  const inicio = leerHora(horaInicio);
  const fin = leerHora(horaFin);
  if (!dia || inicio === null || fin === null) {
    return error(400, 'Formato inválido: la fecha debe ser AAAA-MM-DD y las horas HH:MM');
  }
  if (typeof nombre !== 'string' || nombre.trim() === '') return error(400, 'El nombre es obligatorio');
  if (typeof correo !== 'string' || !FORMATO_CORREO.test(correo)) return error(400, 'El correo no es válido');
  if (!Number.isInteger(asistentes) || asistentes < 1) {
    return error(400, 'El número de asistentes debe ser un entero mayor que 0');
  }

  // 3. Fecha y horario
  const diaSemana = new Date(dia.año, dia.mes - 1, dia.dia).getDay();
  const esFinDeSemana = diaSemana === 0 || diaSemana === 6;
  if (esFinDeSemana || inicio < APERTURA || fin > CIERRE) {
    return error(400, 'Fuera del horario permitido (lunes a viernes, 08:00 a 20:00)');
  }
  const momentoInicio = new Date(dia.año, dia.mes - 1, dia.dia, Math.floor(inicio / 60), inicio % 60);
  if (momentoInicio <= ahora) return error(400, 'No se puede reservar en el pasado');
  const ultimoDia = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + DIAS_ANTICIPACION);
  if (new Date(dia.año, dia.mes - 1, dia.dia) > ultimoDia) {
    return error(400, 'Solo se puede reservar con hasta 30 días de anticipación');
  }

  // 4. Duración
  if (inicio % 30 !== 0 || fin % 30 !== 0) {
    return error(400, 'Las horas deben ser en bloques de 30 minutos (:00 o :30)');
  }
  if (fin <= inicio) return error(400, 'La hora de fin debe ser posterior a la de inicio');
  if (fin - inicio < DURACION_MINIMA || fin - inicio > DURACION_MAXIMA) {
    return error(400, 'La reserva debe durar entre 30 minutos y 4 horas');
  }

  // 5. Capacidad
  if (asistentes > sala.capacidad) {
    return error(400, `La sala admite como máximo ${sala.capacidad} asistentes`);
  }

  // 6. Cruce: [inicio, fin) se cruza con [inicioOtra, finOtra) si inicio < finOtra y fin > inicioOtra.
  const seCruza = reservas.some(
    (otra) =>
      otra.salaId === salaId &&
      otra.fecha === fecha &&
      inicio < leerHora(otra.horaFin) &&
      fin > leerHora(otra.horaInicio),
  );
  if (seCruza) return error(409, 'La sala ya está reservada en ese horario');

  const reserva = { id: siguienteId++, salaId, fecha, horaInicio, horaFin, nombre, correo, asistentes };
  reservas.push(reserva);
  return { estado: 201, datos: reserva };
}

module.exports = { reservas, limpiarReservas, crearReserva };
