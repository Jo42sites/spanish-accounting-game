# CUADRA — Juego de contabilidad española

Juego interactivo de preguntas para repasar contabilidad española (PGC 2007):
asientos, IVA, amortizaciones, cierre y análisis financiero.

## Jugar

Abre la página publicada:

**https://jo42sites.github.io/spanish-accounting-game/**

El juego es un único archivo HTML, sin backend, dependencias externas ni datos
enviados a ningún servidor. Solo guarda la puntuación récord en `localStorage`
del navegador.

## Contenido

- 40 preguntas fijas explicadas más variantes numéricas generadas en cada partida.
- Respuestas y opciones barajadas para evitar memorizar posiciones.
- 3 modos: Sprint (10), Examen (15) y Experto (20).
- Temporizador, rachas, comodines 50:50, +10 s y saltar.
- Progreso local por área, con porcentaje de acierto y preguntas pendientes.
- Repaso espaciado: los fallos vuelven a aparecer en “Repaso de hoy”.
- 10 logros desbloqueables.
- Tarjeta de resultado descargable para compartir en Slack o por mensaje.
- Resumen final con revisión de fallos.

## Desarrollo

Edita `index.html` y abre el archivo directamente en un navegador. No requiere
instalación ni build.
