// La página: maneja el DOM y habla con la API. La lógica pura está en formulario.js
// (opcionesInicio, opcionesFin, ajustarFin, validar, datosDelFormulario, campoDelError,
// nombreDeSala, textoConfirmacion).

const CAMPOS_FORMULARIO = ['salaId', 'fecha', 'horaInicio', 'horaFin', 'nombre', 'correo', 'asistentes'];

let catalogoSalas = [];
// Reservas creadas en esta sesión, tal como las devolvió el backend. Solo en memoria.
const reservasSesion = [];

const elementos = {
  salas: document.getElementById('salas'),
  mensajeSalas: document.getElementById('mensaje'),
  formulario: document.getElementById('formulario-reserva'),
  aviso: document.getElementById('aviso'),
  confirmacion: document.getElementById('confirmacion'),
  boton: document.getElementById('boton-reservar'),
  sinReservas: document.getElementById('sin-reservas'),
  misReservas: document.getElementById('mis-reservas'),
};

function campo(nombre) {
  return document.getElementById(nombre);
}

function crear(etiqueta, texto, clase) {
  const elemento = document.createElement(etiqueta);
  if (texto !== undefined) elemento.textContent = texto;
  if (clase) elemento.className = clase;
  return elemento;
}

// Reemplaza las opciones de un <select>, dejando primero la opción vacía.
function llenarOpciones(select, opciones, textoVacio) {
  select.replaceChildren(crear('option', textoVacio));
  select.firstChild.value = '';
  for (const { valor, texto } of opciones) {
    const opcion = crear('option', texto);
    opcion.value = valor;
    select.appendChild(opcion);
  }
}

// ---- Salas ----

function dibujarSalas() {
  elementos.salas.replaceChildren();
  for (const sala of catalogoSalas) {
    const tarjeta = crear('li', undefined, 'sala');
    tarjeta.dataset.salaId = String(sala.id);
    tarjeta.appendChild(crear('h3', sala.nombre, 'sala__nombre'));
    const datos = crear('p', undefined, 'sala__datos');
    datos.appendChild(crear('span', `Capacidad: ${sala.capacidad} personas`, 'chip'));
    datos.appendChild(crear('span', `Piso ${sala.piso}`, 'chip'));
    tarjeta.appendChild(datos);
    const boton = crear('button', 'Reservar', 'boton boton--chico');
    boton.type = 'button';
    boton.setAttribute('aria-label', `Reservar ${sala.nombre}`);
    boton.addEventListener('click', () => elegirSala(sala.id));
    tarjeta.appendChild(boton);
    elementos.salas.appendChild(tarjeta);
  }
  llenarOpciones(
    campo('salaId'),
    catalogoSalas.map((s) => ({ valor: String(s.id), texto: `${s.nombre} · hasta ${s.capacidad} personas · piso ${s.piso}` })),
    'Elige una sala',
  );
}

// Marca la tarjeta de la sala elegida en la lista del formulario.
function marcarSalaElegida() {
  const elegida = campo('salaId').value;
  for (const tarjeta of elementos.salas.children) {
    tarjeta.classList.toggle('sala--elegida', tarjeta.dataset.salaId === elegida);
  }
}

function elegirSala(id) {
  campo('salaId').value = String(id);
  marcarSalaElegida();
  limpiarError('salaId');
  document.getElementById('seccion-reservar').scrollIntoView({ behavior: 'smooth', block: 'start' });
  campo('salaId').focus({ preventScroll: true });
}

async function cargarSalas() {
  try {
    const respuesta = await fetch('/api/salas');
    if (!respuesta.ok) throw new Error(String(respuesta.status));
    catalogoSalas = await respuesta.json();
    dibujarSalas();
  } catch {
    elementos.mensajeSalas.textContent = 'No se pudieron cargar las salas.';
  }
}

// ---- Horas ----

function llenarHorasFin() {
  const inicio = campo('horaInicio').value;
  const finAnterior = campo('horaFin').value;
  const horas = inicio ? opcionesFin(inicio) : [];
  llenarOpciones(campo('horaFin'), horas.map((h) => ({ valor: h, texto: h })), '--:--');
  if (inicio && finAnterior) campo('horaFin').value = ajustarFin(inicio, finAnterior);
}

// ---- Errores ----

function mostrarError(nombre, mensaje) {
  if (nombre === 'general') {
    elementos.aviso.textContent = mensaje;
    return;
  }
  campo(nombre).setAttribute('aria-invalid', 'true');
  document.getElementById(`error-${nombre}`).textContent = mensaje;
}

function limpiarError(nombre) {
  campo(nombre).removeAttribute('aria-invalid');
  document.getElementById(`error-${nombre}`).textContent = '';
}

function limpiarErrores() {
  CAMPOS_FORMULARIO.forEach(limpiarError);
  elementos.aviso.textContent = '';
}

// ---- Mis reservas ----

function dibujarReservasSesion() {
  elementos.sinReservas.hidden = reservasSesion.length > 0;
  elementos.misReservas.replaceChildren();
  for (const reserva of reservasSesion) {
    const fila = crear('li', undefined, 'lista__item');
    fila.appendChild(crear('span', `#${reserva.id}`, 'lista__numero'));
    fila.appendChild(crear('p', `${nombreDeSala(reserva.salaId, catalogoSalas)} · ${reserva.fecha} · ${reserva.horaInicio}–${reserva.horaFin}`, 'lista__titulo'));
    fila.appendChild(crear('p', `${reserva.nombre} · ${reserva.asistentes} asistentes`, 'lista__detalle'));
    elementos.misReservas.appendChild(fila);
  }
}

// ---- Enviar ----

function leerValores() {
  const valores = {};
  for (const nombre of CAMPOS_FORMULARIO) valores[nombre] = campo(nombre).value;
  return valores;
}

function vaciarCampos() {
  for (const nombre of ['fecha', 'nombre', 'correo', 'asistentes']) campo(nombre).value = '';
  campo('horaInicio').value = '';
  llenarHorasFin();
}

async function enviar(evento) {
  evento.preventDefault();
  limpiarErrores();
  elementos.confirmacion.textContent = '';

  const valores = leerValores();
  const errores = validar(valores, catalogoSalas);
  const camposConError = CAMPOS_FORMULARIO.filter((nombre) => errores[nombre]);
  if (camposConError.length > 0) {
    camposConError.forEach((nombre) => mostrarError(nombre, errores[nombre]));
    campo(camposConError[0]).focus();
    return;
  }

  elementos.boton.disabled = true;
  try {
    const respuesta = await fetch('/api/reservas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datosDelFormulario(valores)),
    });
    const datos = await respuesta.json();
    if (respuesta.status === 201) {
      reservasSesion.unshift(datos);
      dibujarReservasSesion();
      elementos.confirmacion.textContent = textoConfirmacion(datos, catalogoSalas);
      vaciarCampos();
    } else {
      const nombre = campoDelError(datos.error);
      mostrarError(nombre, datos.error);
      if (nombre !== 'general') campo(nombre).focus();
    }
  } catch {
    mostrarError('general', 'No se pudo conectar con el servidor. Intenta de nuevo.');
  } finally {
    elementos.boton.disabled = false;
  }
}

// ---- Inicio ----

llenarOpciones(campo('horaInicio'), opcionesInicio().map((h) => ({ valor: h, texto: h })), '--:--');
llenarHorasFin();
campo('horaInicio').addEventListener('change', llenarHorasFin);
campo('salaId').addEventListener('change', marcarSalaElegida);
for (const nombre of CAMPOS_FORMULARIO) {
  campo(nombre).addEventListener('input', () => limpiarError(nombre));
}
elementos.formulario.addEventListener('submit', enviar);
dibujarReservasSesion();
cargarSalas();
