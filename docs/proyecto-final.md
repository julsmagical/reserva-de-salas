# Proyecto final

Completa este archivo en tu repositorio, en `main` (sin ramas), y guárdalo con un commit (o edítalo en la web de GitHub). Es tu entrega: si no te toca mostrar en vivo, el instructor lo revisa por escrito.

## Función elegida

Número y título en `docs/requerimiento.md`: **1. Crear una reserva** (`POST /api/reservas`).

## Especificación

- Enlace a la especificación (`docs/specs/NNN-nombre.md`): [`docs/specs/001-crear-reserva.md`](specs/001-crear-reserva.md) (estado: aprobada)
- Criterios de aceptación medibles (uno por línea, como máximo 6). Cada criterio tiene escenarios con la entrada y el resultado exactos en la especificación:
  - **CA-01** · Una reserva válida responde 201 con la reserva y un `id` que sube de a 1 (1, 2, …).
  - **CA-02** · Una reserva que se cruza con otra de la misma sala responde 409 «La sala ya está reservada en ese horario». Empezar cuando otra termina, terminar cuando otra empieza o usar otra sala responde 201.
  - **CA-03** · Fin de semana, empezar antes de las 08:00 o terminar después de las 20:00 responde 400. Lo mismo para una reserva en el pasado o a más de 30 días. Los bordes (08:00, 20:00, día 30, hoy en una hora que no pasó) responden 201.
  - **CA-04** · Horas que no terminan en :00 o :30, fin igual o anterior al inicio, o más de 4 horas: responde 400. 30 minutos y 4 horas: 201.
  - **CA-05** · Un `salaId` ausente o que no es un entero responde 400. Un entero sin sala responde 404 «La sala no existe». Más asistentes que la capacidad, 0 asistentes o asistentes no entero: 400. Asistentes igual a la capacidad: 201. La sala se revisa antes que los demás datos, y la capacidad antes que el cruce.
  - **CA-06** · JSON inválido, fecha u hora con formato inválido, fecha inexistente, nombre vacío o correo inválido o ausente: 400, con un mensaje específico.
- Preguntas abiertas que resolviste y cómo (o supuestos que tomaste):
  - Reservas contiguas: se permiten. Los intervalos son `[inicio, fin)` y solo un solape real da 409.
  - Horario: de lunes a viernes, de 08:00 a 20:00.
  - Duración: bloques de 30 minutos, de 30 minutos a 4 horas.
  - Capacidad: si se supera, se rechaza con 400.
  - Fechas: no se puede en el pasado; como máximo con 30 días de anticipación.
  - Formato: `AAAA-MM-DD` y `HH:MM` (24 h), en la hora local de la oficina.
  - Mensajes: uno específico por motivo, como `{ "error": "..." }`.
  - Nombre obligatorio y correo con formato `algo@algo.algo`.
  - El «ahora» se inyecta con `crearApp({ ahora })` para que las pruebas no dependan de la fecha real.
  - Mensajes de error: textos exactos en la especificación, incluido «La hora de fin debe ser posterior a la de inicio» cuando fin ≤ inicio.
  - Orden de validación: sala → datos y formato → fecha y horario → duración → capacidad → cruces.
  - `salaId` ausente o que no es un entero: 400. Entero sin sala: 404 «La sala no existe». Esto lo corregí yo: Claude había propuesto 404 en los dos casos.
  - El JSON inválido se revisa antes que la sala (400 «El cuerpo debe ser JSON válido»). El 400 de `salaId` dice «La sala debe indicarse con un número entero».
  - Todas las decisiones de la especificación quedaron confirmadas por mí (ninguna fila «Claude (confirmar)»).
- Qué queda fuera de alcance: ver reservas (función 2), cancelar (función 3), la página (función 4), editar reservas, guardar las reservas entre reinicios, autenticación, feriados, reservas recurrentes, otras zonas horarias y notificaciones.

## Evidencia

- Pruebas nuevas (archivo y nombre de cada una):
- Salida de `npm test` (pega las últimas líneas):
- Si una parte no es código (plan de pruebas, documentación): enlace al archivo y cómo lo comprobaste contra el código.

## Revisión

- Algo que Claude propuso y rechazaste o corregiste, y por qué:
- Revisión de seguridad: ¿tu cambio expone datos de personas o secretos? ¿Cómo lo comprobaste?

## Qué aprendí

Una o dos frases.
