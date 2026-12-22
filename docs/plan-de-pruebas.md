# Plan de pruebas: crear una reserva

- **Especificación:** [`docs/specs/001-crear-reserva.md`](specs/001-crear-reserva.md) (aprobada)
- **Pruebas automáticas:** `tests/reservas.test.js`, una prueba por criterio y una subprueba por escenario.
- **Comando:** `npm test` tiene que terminar con `fail 0`.

## Datos comunes

- **Prueba automática:** «ahora» = lunes **2027-01-11 a las 10:00** (hora local), con `crearApp({ ahora: () => new Date('2027-01-11T10:00') })`.
- **Base válida:** `{ "salaId": 1, "fecha": "2027-01-12", "horaInicio": "09:00", "horaFin": "10:00", "nombre": "Ana Pérez", "correo": "ana@ejemplo.com", "asistentes": 4 }`. Cada escenario cambia solo los campos que se indican.
- Salas: 1 = Sala Andes (capacidad 6) y 3 = Sala Caribe (capacidad 4).
- En cada rechazo, además del código y del `{ "error": ... }` exacto, la reserva **no se guarda** (`reservas.length` no cambia).

## Cómo se prueba

- **Prueba automática:** `npm test`. Es la comprobación oficial de cada criterio porque usa un «ahora» fijo.
- **Terminal:** `npm start` y un `POST http://localhost:3000/api/reservas`. El servidor usa el **reloj real**, así que las fechas de la tabla no sirven tal cual: hay que usar fechas relativas a hoy (ver «Comprobación en terminal»).
- **Navegador:** **no se puede todavía.** La página (`public/`) solo lista salas y no tiene formulario de reserva; eso es la función 4, fuera del alcance de esta especificación. Además, un `POST` no se puede hacer desde la barra de direcciones.

## Plan por criterio

| Criterio | Datos de entrada (sobre la base válida) | Cómo se prueba | Resultado exacto esperado |
|---|---|---|---|
| **CA-01** · Crear una reserva válida | a) Base válida, sin reservas. b) Base válida y después `horaInicio: "11:00"`, `horaFin: "12:00"`. | Prueba automática (`CA-01a`, `CA-01b`) y terminal | a) **201** `{ "id": 1, "salaId": 1, "fecha": "2027-01-12", "horaInicio": "09:00", "horaFin": "10:00", "nombre": "Ana Pérez", "correo": "ana@ejemplo.com", "asistentes": 4 }`, y `reservas` tiene 1 elemento. b) La segunda responde **201** con `"id": 2`. |
| **CA-02** · No se cruzan las reservas de una sala | Con la base ya creada (sala 1, 09:00–10:00): a) 09:00–10:00. b) 09:30–10:30. c) 08:00–11:00. d) 10:00–11:00. e) 08:00–09:00. f) `salaId: 3`, `asistentes: 2`, 09:00–10:00. | Prueba automática (`CA-02a`…`CA-02f`) y terminal (a, d) | a, b, c) **409** `{ "error": "La sala ya está reservada en ese horario" }`. d, e, f) **201**. |
| **CA-03** · Días hábiles, de 08:00 a 20:00, dentro de 30 días | a) `fecha: "2027-01-16"` (sábado). b) 07:30–09:00. c) 19:00–20:30. d) 08:00–09:00 y 19:00–20:00. e) `fecha: "2027-01-11"`, 09:00–09:30. f) `fecha: "2027-01-11"`, 10:30–11:00. g) `fecha: "2027-02-10"`. h) `fecha: "2027-02-11"`. | Prueba automática (`CA-03a`…`CA-03h`) | a, b, c) **400** `{ "error": "Fuera del horario permitido (lunes a viernes, 08:00 a 20:00)" }`. d) **201** en las dos. e) **400** `{ "error": "No se puede reservar en el pasado" }`. f, g) **201**. h) **400** `{ "error": "Solo se puede reservar con hasta 30 días de anticipación" }`. |
| **CA-04** · Bloques de 30 min, de 30 min a 4 h | a) 09:15–10:00. b) 10:00–09:00. c) 09:00–09:00. d) 09:00–13:30. e) 09:00–09:30 y 14:00–18:00. | Prueba automática (`CA-04a`…`CA-04e`) | a) **400** `{ "error": "Las horas deben ser en bloques de 30 minutos (:00 o :30)" }`. b, c) **400** `{ "error": "La hora de fin debe ser posterior a la de inicio" }`. d) **400** `{ "error": "La reserva debe durar entre 30 minutos y 4 horas" }`. e) **201** en las dos. |
| **CA-05** · La sala existe y caben los asistentes | a) `salaId: 99`. b) `asistentes: 7`. c) `asistentes: 6`. d) `asistentes: 0`. e) `asistentes: 2.5`. f) Sin `salaId`. g) `salaId: "1"`. h) `salaId: 99` y `correo: "ana.ejemplo.com"`. i) Con la base ya creada, la base con `asistentes: 7`. | Prueba automática (`CA-05a`…`CA-05i`) y terminal (a) | a, h) **404** `{ "error": "La sala no existe" }`. b, i) **400** `{ "error": "La sala admite como máximo 6 asistentes" }`. c) **201**. d, e) **400** `{ "error": "El número de asistentes debe ser un entero mayor que 0" }`. f, g) **400** `{ "error": "La sala debe indicarse con un número entero" }`. |
| **CA-06** · Datos inválidos | a) Cuerpo `{no es json`. b) `fecha: "12/01/2027"`. c) `fecha: "2027-02-30"`. d) `horaInicio: "9:00"`. e) `nombre: "   "`. f) `correo: "ana.ejemplo.com"`. g) Sin `correo`. | Prueba automática (`CA-06a`…`CA-06g`) | a) **400** `{ "error": "El cuerpo debe ser JSON válido" }`. b, c, d) **400** `{ "error": "Formato inválido: la fecha debe ser AAAA-MM-DD y las horas HH:MM" }`. e) **400** `{ "error": "El nombre es obligatorio" }`. f, g) **400** `{ "error": "El correo no es válido" }`. |

## Comprobación en terminal

Con el servidor levantado y `<fecha>` = el próximo día hábil después de hoy (`AAAA-MM-DD`), en PowerShell:

```powershell
$cuerpo = '{"salaId":1,"fecha":"<fecha>","horaInicio":"09:00","horaFin":"10:00","nombre":"Ana Pérez","correo":"ana@ejemplo.com","asistentes":4}'
Invoke-WebRequest http://localhost:3000/api/reservas -Method Post -ContentType 'application/json; charset=utf-8' -Body ([Text.Encoding]::UTF8.GetBytes($cuerpo)) -SkipHttpErrorCheck
```

Orden y resultado esperado:

1. La base válida → **201** con `"id": 1` (CA-01a).
2. La misma petición otra vez → **409** `La sala ya está reservada en ese horario` (CA-02a).
3. Con `"salaId":99` → **404** `La sala no existe` (CA-05a).

Resultado del 2026-12-21, con `<fecha>` = 2026-12-22: **201** con `id: 1`, **409** y **404**, con los textos esperados.

## Comparación con el código

| Criterio | Dónde está en `src/` | Prueba en `tests/reservas.test.js` | ¿Se cumple? |
|---|---|---|---|
| CA-01 | `src/app.js` (ruta `POST /api/reservas`); `src/reservas.js`: `crearReserva` guarda y asigna `id`, y `limpiarReservas` vuelve el `id` a 1 | `CA-01` (2 escenarios) | Sí |
| CA-02 | `src/reservas.js`, paso 6: el cruce compara sala, fecha e intervalo `[inicio, fin)` | `CA-02` (6 escenarios) | Sí |
| CA-03 | `src/reservas.js`, paso 3: fin de semana, 08:00–20:00, pasado, 30 días | `CA-03` (8 escenarios) | Sí |
| CA-04 | `src/reservas.js`, paso 4: bloques, fin posterior al inicio, duración | `CA-04` (5 escenarios) | Sí |
| CA-05 | `src/reservas.js`, paso 1 (sala) y paso 5 (capacidad); paso 2 (asistentes) | `CA-05` (9 escenarios) | Sí |
| CA-06 | `src/app.js` (JSON inválido); `src/reservas.js`, paso 2 (formato, nombre, correo) | `CA-06` (7 escenarios) | Sí |

Resultado de `npm test`: `tests 46`, `pass 46`, `fail 0`.

---

# Plan de pruebas: página para reservar

- **Especificación:** [`docs/specs/004-pagina-reservar.md`](specs/004-pagina-reservar.md) (aprobada)
- **Pruebas automáticas:** `tests/pagina.test.js`. Comprueban lo que sirve el servidor y la lógica pura de `public/formulario.js`, sin navegador.
- **Navegador:** a mano con `npm start` en `http://localhost:3000/`, a 1280px y a 390px de ancho. Usar como fecha el próximo día hábil desde hoy (`<hábil>`), porque el servidor usa el reloj real.

| Criterio | Pasos y datos | Cómo se prueba | Resultado exacto esperado | Resultado |
|---|---|---|---|---|
| **CA-01** · Salas | Abrir la página. Pulsar «Reservar» en Sala Caribe. | Prueba automática (`GET /` tiene `id="salas"`) y navegador | 4 tarjetas: nombre, `Capacidad: <N> personas`, `Piso <N>` y un botón «Reservar». Después de pulsar, la tarjeta de Sala Caribe queda marcada, la lista «Sala» queda en `Sala Caribe · hasta 4 personas · piso 3` y la página baja al formulario. | Automática: pasa. Navegador: **pendiente** |
| **CA-02** · Campos y horas | Revisar el formulario. Elegir inicio 09:00 y mirar la lista de fin. Elegir fin 10:00 y cambiar el inicio a 11:00. | Prueba automática y navegador | 7 campos con etiqueta. El inicio va de 08:00 a 19:30 (24 opciones). Con inicio 09:00, el fin va de 09:30 a 20:00 (22 opciones). Al pasar el inicio a 11:00, el fin pasa a 11:30. | Automática: pasa. Navegador: **pendiente** |
| **CA-03** · Validación de la página | Con DevTools > Red abierto, pulsar «Reservar» con: a) fecha vacía; b) nombre `   `; c) correo `ana.ejemplo.com`; d) asistentes `0`; e) Sala Andes con asistentes `7`; f) corregir y volver a enviar. | Prueba automática (`validar`) y navegador | No sale ningún `POST /api/reservas`. Junto al campo aparece: a) `Elige una fecha`; b) `El nombre es obligatorio`; c) `El correo no es válido`; d) `El número de asistentes debe ser un entero mayor que 0`; e) `La sala admite como máximo 6 asistentes`. El campo queda con borde de error y `aria-invalid="true"`. f) El mensaje desaparece. | Automática: pasa. Navegador: **pendiente** |
| **CA-04** · Errores del backend | a) El próximo sábado, 09:00–10:00. b) Ayer (día hábil), 09:00–10:00. c) Repetir una reserva ya creada. | Prueba automática (`campoDelError`) y navegador | a) `Fuera del horario permitido (lunes a viernes, 08:00 a 20:00)` junto a «Hora de fin». b) `No se puede reservar en el pasado` junto a «Fecha». c) `La sala ya está reservada en ese horario` arriba del botón. | Automática: pasa. Navegador: **pendiente** |
| **CA-05** · Confirmación | Sala Andes, `<hábil>`, 09:00–10:00, Ana Pérez, `ana@ejemplo.com`, 4 asistentes. Servidor recién iniciado. | Prueba automática (`textoConfirmacion`) y navegador | `Reserva #1 confirmada: Sala Andes, <hábil>, de 09:00 a 10:00.` Los campos se vacían y la sala sigue en Sala Andes. | Automática: pasa. Navegador: **pendiente** |
| **CA-06** · Mis reservas | Abrir la página. Crear dos reservas. Recargar. | Prueba automática (texto inicial; `public/` sin `localStorage`, `sessionStorage` ni `document.cookie`) y navegador | Al abrir: `Todavía no creaste reservas en esta sesión. Esta lista se vacía al recargar la página.` Con dos reservas: 2 filas, la más reciente arriba, con número, sala, fecha, horario, nombre y asistentes, sin el correo. Al recargar vuelve el texto inicial. | Automática: pasa. Navegador: **pendiente** |

**Además, en el navegador:**
- Recorrer toda la página solo con Tab: el foco tiene que verse en cada enlace, botón y campo.
- A 390px: una sola columna, controles de 44px de alto y nada que se corte ni obligue a desplazarse hacia los costados.

**Comprobado el 2026-12-21, sin navegador:**
- `node --check` de `public/app.js` y `public/formulario.js`: sin errores de sintaxis.
- Con `server.js` levantado, `/`, `/estilos.css`, `/formulario.js`, `/app.js` y `/api/salas` responden 200, con el `Content-Type` correcto.
- `npm test`: `tests 65`, `pass 65`, `fail 0`.
