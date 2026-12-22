# Especificación: crear una reserva

- **Función:** 1. Crear una reserva (`docs/requerimiento.md`)
- **Estado:** aprobada

## Qué problema resuelve

Hoy dos equipos llegan a la misma sala a la misma hora porque se reserva en una planilla. Con esta función, una persona reserva una sala para una fecha y un horario, y el sistema rechaza la reserva si se cruza con otra o si no cumple las reglas de la oficina.

## Decisiones (preguntas abiertas resueltas)

| Pregunta | Decisión | Quién decidió |
|---|---|---|
| Si una reserva termina a las 10:00, ¿otra puede empezar a las 10:00 en la misma sala? | Sí. Los intervalos son `[inicio, fin)`. Dos reservas de la misma sala y fecha se cruzan solo si `inicioNueva < finExistente` y `finNueva > inicioExistente`. Si se cruzan: **409**. Las salas distintas nunca se cruzan entre sí. | Usuario |
| ¿Hay horario laboral? | Solo de lunes a viernes. La reserva empieza a las 08:00 o después y termina a las 20:00 como máximo. Fuera de eso: **400**. | Usuario |
| Duración mínima y máxima, bloques | `horaInicio` y `horaFin` terminan en `:00` o `:30`. La duración va de 30 minutos a 4 horas, ambos incluidos. Fuera de eso: **400**. | Usuario |
| ¿Qué pasa si los asistentes superan la capacidad? | Se rechaza con **400**. `asistentes` es un entero de 1 a la capacidad de la sala, ambos incluidos. | Usuario |
| ¿Se puede reservar en el pasado? ¿Con cuánta anticipación? | No se puede reservar en el pasado: el inicio (fecha + `horaInicio`) tiene que ser posterior al «ahora». Hoy sí se puede, si la hora no pasó. La fecha puede estar a 30 días de hoy como máximo (con «ahora» = 2027-01-11, el último día válido es 2027-02-10). Fuera de eso: **400**. | Usuario |
| Zona horaria y formato | `fecha` = `AAAA-MM-DD` (una fecha que exista en el calendario), `horaInicio` y `horaFin` = `HH:MM` en 24 h. Todo está en la hora local de la oficina, sin zona en el dato. El «ahora» es la hora local del servidor. Si el formato no es válido: **400**. | Usuario |
| ¿Qué mensaje ve la persona? | Un mensaje específico por motivo, como `{ "error": "<mensaje>" }`, con 400, 404 o 409. | Usuario |
| Validación de nombre y correo | Los dos son obligatorios. El nombre no puede quedar vacío sin contar los espacios. El correo tiene la forma `algo@algo.algo` y no lleva espacios. Si no se cumple: **400**. | Usuario |
| Ruta y respuesta | `POST /api/reservas`. Si sale bien, responde **201** con la reserva guardada más un `id` numérico que empieza en 1 y sube de a 1. Si la sala no existe: **404**. | Usuario |
| ¿Cómo se prueba la regla del «ahora»? | `crearApp({ ahora })` recibe una función que devuelve la fecha y la hora actuales. Si no se pasa, usa `() => new Date()`. Las pruebas fijan el «ahora». | Usuario |
| Texto exacto de cada mensaje de error | El de la tabla «Mensajes de error», más abajo. | Usuario |
| Si los datos rompen varias reglas a la vez, ¿qué error se responde? | Se revisa por grupos, en este orden, y se responde el primer error que aparezca: **1. Sala** (`salaId` válido y la sala existe) → **2. Datos y formato** (formato de fecha y horas, nombre, correo, asistentes entero ≥ 1) → **3. Fecha y horario** (día hábil y de 08:00 a 20:00, no en el pasado, hasta 30 días) → **4. Duración** (bloques de 30 min, fin posterior al inicio, de 30 min a 4 h) → **5. Capacidad** → **6. Cruce con otras reservas**. | Usuario |
| ¿Qué se revisa antes que la sala? | Que el cuerpo sea JSON válido. Sin eso no se puede leer `salaId`. | Usuario |
| ¿Qué pasa si `salaId` falta o no es un número válido? | **400**. «Número válido» quiere decir un entero (`Number.isInteger`): faltar, `"1"` (texto), `1.5` o `null` dan 400. Si es un entero pero ninguna sala tiene ese `id` (por ejemplo `99` o `0`): **404** «La sala no existe». | Usuario |
| Texto del 400 cuando `salaId` falta o no es válido | `La sala debe indicarse con un número entero`. El 404 de una sala inexistente sigue siendo `La sala no existe`. | Usuario |
| ¿Qué pasa si `horaFin` es igual o anterior a `horaInicio`? | **400** con un mensaje propio: «La hora de fin debe ser posterior a la de inicio». | Usuario |

### Contrato

Petición `POST /api/reservas`, cuerpo JSON:

```json
{ "salaId": 1, "fecha": "2027-01-12", "horaInicio": "09:00", "horaFin": "10:00",
  "nombre": "Ana Pérez", "correo": "ana@ejemplo.com", "asistentes": 4 }
```

Respuesta 201:

```json
{ "id": 1, "salaId": 1, "fecha": "2027-01-12", "horaInicio": "09:00", "horaFin": "10:00",
  "nombre": "Ana Pérez", "correo": "ana@ejemplo.com", "asistentes": 4 }
```

Cuando hay un error, la reserva **no se guarda**: la lista `reservas` de `src/reservas.js` queda igual.

### Mensajes de error

| Motivo | Código | `error` |
|---|---|---|
| El cuerpo no es JSON válido | 400 | `El cuerpo debe ser JSON válido` |
| `salaId` falta o no es un entero | 400 | `La sala debe indicarse con un número entero` |
| `salaId` es un entero, pero la sala no existe | 404 | `La sala no existe` |
| `fecha`, `horaInicio` u `horaFin` falta, tiene un formato inválido o la fecha no existe | 400 | `Formato inválido: la fecha debe ser AAAA-MM-DD y las horas HH:MM` |
| `nombre` falta o está vacío | 400 | `El nombre es obligatorio` |
| `correo` falta o no tiene la forma `algo@algo.algo` | 400 | `El correo no es válido` |
| `asistentes` falta, no es entero o es menor que 1 | 400 | `El número de asistentes debe ser un entero mayor que 0` |
| Las horas no terminan en `:00` o `:30` | 400 | `Las horas deben ser en bloques de 30 minutos (:00 o :30)` |
| `horaFin` ≤ `horaInicio` | 400 | `La hora de fin debe ser posterior a la de inicio` |
| La duración es menor que 30 minutos o mayor que 4 horas | 400 | `La reserva debe durar entre 30 minutos y 4 horas` |
| Fin de semana, empieza antes de las 08:00 o termina después de las 20:00 | 400 | `Fuera del horario permitido (lunes a viernes, 08:00 a 20:00)` |
| El inicio no es posterior al «ahora» | 400 | `No se puede reservar en el pasado` |
| La fecha está a más de 30 días de hoy | 400 | `Solo se puede reservar con hasta 30 días de anticipación` |
| Hay más asistentes que la capacidad de la sala | 400 | `La sala admite como máximo <capacidad> asistentes` |
| Se cruza con otra reserva de la misma sala | 409 | `La sala ya está reservada en ese horario` |

## Criterios de aceptación

Datos comunes de todos los criterios:

- «Ahora» = **lunes 2027-01-11 a las 10:00** (hora local), con `crearApp({ ahora: () => new Date('2027-01-11T10:00') })`.
- Salas, de `data/salas.json`: 1 = Sala Andes (capacidad 6) y 3 = Sala Caribe (capacidad 4).
- **Base válida:** `{ "salaId": 1, "fecha": "2027-01-12", "horaInicio": "09:00", "horaFin": "10:00", "nombre": "Ana Pérez", "correo": "ana@ejemplo.com", "asistentes": 4 }` (2027-01-12 es martes).
- Cada escenario parte sin reservas (`limpiarReservas()`) y cambia solo los campos que se indican en la base válida.
- «Rechazo» significa: el código y el `{ "error": ... }` exactos que se indican, y `reservas` no cambia.

### CA-01 · Crear una reserva válida

Dado que no hay reservas, cuando se envía la base válida, entonces responde **201** con el cuerpo de la base más `"id": 1`, y `reservas` tiene 1 elemento.

| Escenario | Entrada | Resultado esperado |
|---|---|---|
| CA-01a | Base válida | 201, `{ "id": 1, ...base }` |
| CA-01b | Base válida y después la base con `horaInicio: "11:00"`, `horaFin: "12:00"` | La segunda responde 201 con `"id": 2` |

### CA-02 · No se cruzan las reservas de una sala

Dado que existe la reserva de la base válida (sala 1, 2027-01-12, 09:00–10:00), cuando se pide otra reserva:

| Escenario | Entrada (sobre la base) | Resultado esperado |
|---|---|---|
| CA-02a | Mismo horario 09:00–10:00 | 409 `La sala ya está reservada en ese horario` |
| CA-02b | `09:30`–`10:30` (se cruza en parte) | 409 `La sala ya está reservada en ese horario` |
| CA-02c | `08:00`–`11:00` (contiene la existente) | 409 `La sala ya está reservada en ese horario` |
| CA-02d | `10:00`–`11:00` (empieza cuando la otra termina) | 201 |
| CA-02e | `08:00`–`09:00` (termina cuando la otra empieza) | 201 |
| CA-02f | `salaId: 3`, `asistentes: 2`, 09:00–10:00 (otra sala) | 201 |

### CA-03 · Solo días hábiles, en horario y dentro de los próximos 30 días

| Escenario | Entrada (sobre la base) | Resultado esperado |
|---|---|---|
| CA-03a | `fecha: "2027-01-16"` (sábado) | 400 `Fuera del horario permitido (lunes a viernes, 08:00 a 20:00)` |
| CA-03b | `horaInicio: "07:30"`, `horaFin: "09:00"` | 400 `Fuera del horario permitido (lunes a viernes, 08:00 a 20:00)` |
| CA-03c | `horaInicio: "19:00"`, `horaFin: "20:30"` | 400 `Fuera del horario permitido (lunes a viernes, 08:00 a 20:00)` |
| CA-03d | `horaInicio: "08:00"`, `horaFin: "09:00"` y, en otra petición, `horaInicio: "19:00"`, `horaFin: "20:00"` | 201 en las dos |
| CA-03e | `fecha: "2027-01-11"`, `horaInicio: "09:00"`, `horaFin: "09:30"` (hoy, ya pasó) | 400 `No se puede reservar en el pasado` |
| CA-03f | `fecha: "2027-01-11"`, `horaInicio: "10:30"`, `horaFin: "11:00"` (hoy, todavía no pasó) | 201 |
| CA-03g | `fecha: "2027-02-10"` (día 30) | 201 |
| CA-03h | `fecha: "2027-02-11"` (día 31) | 400 `Solo se puede reservar con hasta 30 días de anticipación` |

### CA-04 · Bloques de 30 minutos, de 30 minutos a 4 horas

| Escenario | Entrada (sobre la base) | Resultado esperado |
|---|---|---|
| CA-04a | `horaInicio: "09:15"`, `horaFin: "10:00"` | 400 `Las horas deben ser en bloques de 30 minutos (:00 o :30)` |
| CA-04b | `horaInicio: "10:00"`, `horaFin: "09:00"` | 400 `La hora de fin debe ser posterior a la de inicio` |
| CA-04c | `horaInicio: "09:00"`, `horaFin: "09:00"` | 400 `La hora de fin debe ser posterior a la de inicio` |
| CA-04d | `horaInicio: "09:00"`, `horaFin: "13:30"` (4 h 30 min) | 400 `La reserva debe durar entre 30 minutos y 4 horas` |
| CA-04e | `horaInicio: "09:00"`, `horaFin: "09:30"` (30 min) y, en otra petición, `horaInicio: "14:00"`, `horaFin: "18:00"` (4 h) | 201 en las dos |

### CA-05 · La sala existe y caben los asistentes

| Escenario | Entrada (sobre la base) | Resultado esperado |
|---|---|---|
| CA-05a | `salaId: 99` | 404 `La sala no existe` |
| CA-05b | `asistentes: 7` (Sala Andes, capacidad 6) | 400 `La sala admite como máximo 6 asistentes` |
| CA-05c | `asistentes: 6` | 201 |
| CA-05d | `asistentes: 0` | 400 `El número de asistentes debe ser un entero mayor que 0` |
| CA-05e | `asistentes: 2.5` | 400 `El número de asistentes debe ser un entero mayor que 0` |
| CA-05f | Base sin el campo `salaId` | 400 `La sala debe indicarse con un número entero` |
| CA-05g | `salaId: "1"` (texto) | 400 `La sala debe indicarse con un número entero` |
| CA-05h | `salaId: 99` y `correo: "ana.ejemplo.com"` (sala inexistente y correo inválido: la sala se revisa primero) | 404 `La sala no existe` |
| CA-05i | Con la reserva de la base ya creada, la base con `asistentes: 7` (supera la capacidad y se cruza: la capacidad se revisa antes) | 400 `La sala admite como máximo 6 asistentes` |

### CA-06 · Datos inválidos

| Escenario | Entrada | Resultado esperado |
|---|---|---|
| CA-06a | Cuerpo `{no es json` | 400 `El cuerpo debe ser JSON válido` |
| CA-06b | Base con `fecha: "12/01/2027"` | 400 `Formato inválido: la fecha debe ser AAAA-MM-DD y las horas HH:MM` |
| CA-06c | Base con `fecha: "2027-02-30"` (no existe) | 400 `Formato inválido: la fecha debe ser AAAA-MM-DD y las horas HH:MM` |
| CA-06d | Base con `horaInicio: "9:00"` | 400 `Formato inválido: la fecha debe ser AAAA-MM-DD y las horas HH:MM` |
| CA-06e | Base con `nombre: "   "` | 400 `El nombre es obligatorio` |
| CA-06f | Base con `correo: "ana.ejemplo.com"` | 400 `El correo no es válido` |
| CA-06g | Base sin el campo `correo` | 400 `El correo no es válido` |

## Fuera de alcance

- Ver las reservas de una sala (función 2), cancelar (función 3) y la página (función 4).
- Editar o mover una reserva que ya existe.
- Guardar las reservas entre reinicios: siguen en memoria.
- Autenticación: no se comprueba que el correo sea de quien reserva.
- Feriados, reservas recurrentes, zonas horarias distintas a la de la oficina.
- Enviar correos o notificaciones.

## Cómo se comprueba

- Pruebas en `tests/reservas.test.js`: una prueba por criterio (`CA-01` … `CA-06`), y dentro de cada una, una subprueba por escenario:
  - `CA-01a crea una reserva válida y responde 201 con id 1`
  - `CA-01b la segunda reserva recibe id 2`
  - `CA-02a mismo horario en la misma sala responde 409`
  - `CA-02b cruce parcial responde 409`
  - `CA-02c reserva que contiene a otra responde 409`
  - `CA-02d empezar cuando otra termina responde 201`
  - `CA-02e terminar cuando otra empieza responde 201`
  - `CA-02f mismo horario en otra sala responde 201`
  - `CA-03a sábado responde 400`
  - `CA-03b empezar antes de las 08:00 responde 400`
  - `CA-03c terminar después de las 20:00 responde 400`
  - `CA-03d los bordes 08:00 y 20:00 se aceptan`
  - `CA-03e hoy en una hora que ya pasó responde 400`
  - `CA-03f hoy en una hora que no pasó responde 201`
  - `CA-03g a 30 días responde 201`
  - `CA-03h a 31 días responde 400`
  - `CA-04a hora fuera de bloque de 30 minutos responde 400`
  - `CA-04b fin antes del inicio responde 400`
  - `CA-04c fin igual al inicio responde 400`
  - `CA-04d más de 4 horas responde 400`
  - `CA-04e 30 minutos y 4 horas se aceptan`
  - `CA-05a sala inexistente responde 404`
  - `CA-05b más asistentes que la capacidad responde 400`
  - `CA-05c asistentes igual a la capacidad responde 201`
  - `CA-05d cero asistentes responde 400`
  - `CA-05e asistentes no entero responde 400`
  - `CA-05f sin salaId responde 400`
  - `CA-05g salaId como texto responde 400`
  - `CA-05h la sala se revisa antes que los datos`
  - `CA-05i la capacidad se revisa antes que el cruce`
  - `CA-06a cuerpo que no es JSON responde 400`
  - `CA-06b fecha con formato DD/MM/AAAA responde 400`
  - `CA-06c fecha inexistente responde 400`
  - `CA-06d hora sin dos dígitos responde 400`
  - `CA-06e nombre vacío responde 400`
  - `CA-06f correo sin arroba responde 400`
  - `CA-06g sin correo responde 400`
- En cada rechazo, la prueba también comprueba que `reservas.length` no cambió.
- Comando: `npm test` termina con `fail 0`.
