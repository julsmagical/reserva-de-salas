# Especificación: página para reservar

- **Función:** 4. Una página para reservar (`docs/requerimiento.md`)
- **Estado:** aprobada

## Qué problema resuelve

Hoy la página solo muestra una tabla de salas. La gente necesita ver las salas, reservar una desde la misma página, entender enseguida por qué una reserva no se puede hacer y ver las reservas que acaba de crear.

## Decisiones (preguntas abiertas resueltas)

| Pregunta | Decisión | Quién decidió |
|---|---|---|
| ¿Qué muestra la sección de reservas realizadas, si el backend no tiene una ruta para listarlas? | Las reservas creadas **desde esta página en esta sesión**, tal como las devolvió el backend (respuesta 201 de `POST /api/reservas`). No se guardan en el navegador (ni `localStorage` ni cookies) y se pierden al recargar. La página lo dice. Las reservas de otras personas se verán cuando exista la función 2. | Usuario |
| ¿Hace falta especificación antes de construir la página? | Sí: este documento. | Usuario |
| ¿Se pueden cambiar las reglas de negocio? | No. Las reglas y los mensajes son los de `docs/specs/001-crear-reserva.md`. El backend decide siempre; la página no acepta nada que el backend rechace. | Usuario |
| ¿Qué estilo visual tiene? | El de la skill `docs/skills/interfaces-azul-suave.skill`: azul `#B3CCDF`, marino `#313B4F`, bordes finos, sin sombras ni degradados y títulos en mayúsculas, en versión **compacta**: radios de 14px en tarjetas y 6px en controles, controles de 36px de alto (44px en móvil) y espacios de 4 a 16px. Se arma con componentes CSS reutilizables: barra, tarjeta (cabecera + cuerpo), campo, botón, chip, alerta y lista. Arriba va una barra con el título y las reglas en una línea; debajo, la tarjeta de salas; y abajo, dos columnas: Reservar (60 %) y Mis reservas (40 %). En móvil, una sola columna. La tarjeta de la sala elegida queda marcada. | Usuario |
| ¿Qué partes de la skill **no** se usan? | La campana, el avatar, el nombre y rol del usuario y «cerrar sesión». No hay usuarios ni sesiones en el backend, así que serían funciones inventadas. Tampoco se usa la **barra lateral**: con tres secciones en una sola página no hacía falta y ocupaba espacio. | Usuario |
| ¿Se usa la fuente Figtree? | No se descarga ninguna fuente externa: se usa `system-ui`. Así la página no depende de internet ni hace pedidos a terceros. | Usuario |
| ¿Cómo se eligen la sala, la fecha y las horas? | La **sala**, con una lista desplegable que se carga de `GET /api/salas` (muestra «Sala Andes · hasta 6 personas · piso 2»). El botón «Reservar» de cada tarjeta de sala la deja elegida y lleva al formulario. La **fecha**, con `<input type="date">`, que envía `AAAA-MM-DD`. **Hora de inicio y de fin**: listas desplegables con bloques de 30 minutos, dentro de 08:00 a 20:00. El inicio va de 08:00 a 19:30. El fin solo ofrece horas **posteriores al inicio elegido**: desde inicio + 30 min hasta 20:00 (con inicio 09:00, de 09:30 a 20:00; con inicio 19:30, solo 20:00). Si se cambia el inicio y el fin elegido deja de ser posterior, el fin pasa a inicio + 30 min. Así no se pueden elegir horas fuera de bloque, fuera de horario ni un fin igual o anterior al inicio. La duración máxima de 4 horas **no** se limita en la lista: la decide el backend. | Usuario |
| ¿Qué valida la página antes de enviar? | Solo lo que puede comprobar sin el reloj ni las demás reservas: los campos obligatorios, el formato del correo, que los asistentes sean un entero ≥ 1 y que no superen la capacidad de la sala elegida (dato de `GET /api/salas`). Usa los **mismos textos** que la especificación 001. El día hábil, el pasado, los 30 días, la duración y los cruces los decide el backend, porque dependen de su reloj y de sus datos. | Usuario |
| ¿Cómo se muestran los errores del backend? | El texto exacto del campo `error` se muestra junto al campo al que se refiere, o arriba del botón si se refiere a varios (ver «Errores por campo»). El campo queda marcado con `aria-invalid="true"` y borde de error. | Usuario |
| ¿Qué pasa después de una reserva exitosa? | Aparece una confirmación con los datos que devolvió el backend, la reserva se agrega arriba de la lista de la sesión y se vacían los campos. La sala elegida se mantiene. | Usuario |
| ¿Qué se muestra en la lista de reservas de la sesión? | Número de reserva, sala, fecha, horario, nombre y asistentes. El correo no se muestra: no hace falta para reconocer la reserva. | Usuario |
| ¿Cómo se prueba la lógica de la página sin agregar dependencias? | La lógica va separada del DOM. `public/formulario.js` tiene solo funciones puras (opciones de hora, validar, convertir los datos, elegir el campo de cada error, armar los textos): no usa `document` ni `window` ni `fetch`. Funciona en el navegador y también con `require` en `node:test`. `public/app.js` maneja el DOM y las llamadas a la API, y usa esas funciones. Lo visual se comprueba a mano en el navegador. | Usuario |

### Errores por campo

| Mensaje del backend (spec 001) | Se muestra junto a |
|---|---|
| `La sala debe indicarse con un número entero`, `La sala no existe` | Sala |
| `Formato inválido: la fecha debe ser AAAA-MM-DD y las horas HH:MM`, `No se puede reservar en el pasado`, `Solo se puede reservar con hasta 30 días de anticipación` | Fecha |
| `Fuera del horario permitido (lunes a viernes, 08:00 a 20:00)`, `Las horas deben ser en bloques de 30 minutos (:00 o :30)`, `La hora de fin debe ser posterior a la de inicio`, `La reserva debe durar entre 30 minutos y 4 horas` | Hora de fin |
| `El nombre es obligatorio` | Nombre |
| `El correo no es válido` | Correo |
| `El número de asistentes debe ser un entero mayor que 0`, `La sala admite como máximo <N> asistentes` | Asistentes |
| `La sala ya está reservada en ese horario`, `El cuerpo debe ser JSON válido`, cualquier otro mensaje | Aviso general, arriba del botón |

### Textos de la página

| Situación | Texto |
|---|---|
| Fecha vacía (validación de la página) | `Elige una fecha` |
| Hora de inicio u hora de fin vacía | `Elige la hora de inicio` / `Elige la hora de fin` |
| Sala sin elegir | `Elige una sala` |
| Confirmación | `Reserva #<id> confirmada: <nombre de la sala>, <fecha>, de <horaInicio> a <horaFin>.` |
| Lista de la sesión vacía | `Todavía no creaste reservas en esta sesión. Esta lista se vacía al recargar la página.` |
| No se pudieron cargar las salas | `No se pudieron cargar las salas.` (el texto actual) |
| No se pudo conectar al enviar | `No se pudo conectar con el servidor. Intenta de nuevo.` |

## Criterios de aceptación

Datos comunes: servidor con `npm start`, salas de `data/salas.json`. Las fechas válidas para probar a mano son los próximos días hábiles respecto de hoy.

- **CA-01** · Dado `GET /api/salas` con las 4 salas, cuando se abre `http://localhost:3000/`, entonces la sección «Salas» muestra 4 tarjetas, cada una con el nombre, `Capacidad: <N> personas`, `Piso <N>` y un botón «Reservar». Al pulsar «Reservar» en Sala Caribe, la lista «Sala» del formulario queda en Sala Caribe.
- **CA-02** · Dado el formulario, entonces tiene 7 campos con etiqueta visible: sala (lista con las 4 salas), fecha (`type="date"`), hora de inicio (24 opciones, de 08:00 a 19:30, cada 30 minutos), hora de fin (solo horas posteriores al inicio, cada 30 minutos, hasta 20:00: con inicio 09:00 hay 22 opciones, de 09:30 a 20:00; con inicio 19:30, 1 opción, 20:00; si el inicio pasa a 11:00 con el fin en 10:00, el fin pasa a 11:30), nombre, correo y asistentes (`type="number"`, mínimo 1). Al enviar, el cuerpo de `POST /api/reservas` tiene exactamente `salaId` (número), `fecha`, `horaInicio`, `horaFin`, `nombre`, `correo` y `asistentes` (número).
- **CA-03** · Validación de la página: dado el formulario con un campo inválido, cuando se pulsa «Reservar», entonces **no** se envía ninguna petición y el campo muestra el texto exacto, con `aria-invalid="true"`:
  - a) fecha vacía → `Elige una fecha`
  - b) nombre `"   "` → `El nombre es obligatorio`
  - c) correo `ana.ejemplo.com` → `El correo no es válido`
  - d) asistentes `0` → `El número de asistentes debe ser un entero mayor que 0`
  - e) Sala Andes con asistentes `7` → `La sala admite como máximo 6 asistentes`
  - f) Al corregir el campo y volver a enviar, el mensaje desaparece.
- **CA-04** · Errores del backend: dado un dato que solo el backend puede rechazar, cuando se envía, entonces se muestra el `error` exacto del backend donde indica «Errores por campo»:
  - a) Un sábado → `Fuera del horario permitido (lunes a viernes, 08:00 a 20:00)` junto a «Hora de fin».
  - b) Una fecha pasada → `No se puede reservar en el pasado` junto a «Fecha».
  - c) La misma sala, fecha y horario de una reserva ya creada → `La sala ya está reservada en ese horario` en el aviso general.
- **CA-05** · Confirmación: dada una reserva válida (Sala Andes, próximo día hábil, 09:00–10:00, Ana Pérez, `ana@ejemplo.com`, 4 asistentes), cuando se envía y el backend responde 201 con `id: 1`, entonces se muestra `Reserva #1 confirmada: Sala Andes, <fecha>, de 09:00 a 10:00.`, se vacían los campos y la sala sigue en Sala Andes.
- **CA-06** · Reservas de la sesión: al abrir la página, la sección muestra `Todavía no creaste reservas en esta sesión. Esta lista se vacía al recargar la página.`. Después de dos reservas creadas, muestra 2 filas, la más reciente arriba, con número, sala, fecha, horario, nombre y asistentes, sin el correo. Al recargar, vuelve el texto de lista vacía. `public/` no usa `localStorage`, `sessionStorage` ni cookies.

## Fuera de alcance

- Ver las reservas de otras personas o de días anteriores, y la disponibilidad real por horario (función 2).
- Cancelar reservas (función 3).
- Usuarios, sesiones, notificaciones (aunque la skill las dibuje).
- Cambiar las reglas, los mensajes o el backend de la función 1.
- Frameworks, empaquetadores, fuentes externas o cualquier dependencia nueva.

## Cómo se comprueba

- **Pruebas automáticas** en `tests/pagina.test.js` (sin navegador):
  - `CA-01 la página sirve la sección de salas` (`GET /` responde 200 con `id="salas"`).
  - `CA-02 el formulario tiene los 7 campos y las horas en bloques de 30 minutos`: `GET /` contiene los 7 campos. `opcionesInicio()` de `public/formulario.js` da 24 horas (08:00…19:30). `opcionesFin("09:00")` da 22 (09:30…20:00) y `opcionesFin("19:30")` da `["20:00"]`. `ajustarFin("11:00", "10:00")` da `"11:30"` y `ajustarFin("09:00", "12:00")` da `"12:00"`. `datosDelFormulario` convierte `salaId` y `asistentes` a número.
  - `CA-03 la página valida antes de enviar` (`validar` de `public/formulario.js`, escenarios a–e).
  - `CA-04 cada error del backend va a su campo` (`campoDelError`, una fila por mensaje de la tabla «Errores por campo»).
  - `CA-05 el texto de confirmación` (`textoConfirmacion`).
  - `CA-06 la página no guarda reservas en el navegador`: los archivos de `public/` no contienen `localStorage`, `sessionStorage` ni `document.cookie`.
- **En el navegador**, a mano, a 1280px y a 390px: los pasos de CA-01 a CA-06, el foco visible con el teclado y el contraste. Se anota el resultado en `docs/plan-de-pruebas.md`.
- Comando: `npm test` termina con `fail 0`.
