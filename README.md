# CUADRA — Juego de contabilidad española

Juego interactivo para repasar contabilidad española (PGC 2007): asientos, IVA,
amortizaciones, cierre y análisis financiero.

## Jugar

**https://jo42sites.github.io/spanish-accounting-game/**

El juego funciona sin backend. Si la API no está configurada, todas las
funciones sociales quedan ocultas y la partida sigue siendo local.

La versión modular está en `index.html`, `styles.css` y `app.js`.

## Contenido

- 60 preguntas fijas explicadas, incluidas 20 situaciones prácticas de ecuación contable.
- Interfaz y preguntas en español o inglés con el selector ES/EN.
- Respuestas y opciones barajadas para evitar memorizar posiciones.
- 3 modos: Sprint (10), Examen (15) y Experto (20).
- Pregunta final tipo jefe con puntos dobles.
- Reto diario con intentos ilimitados y acceso al banco completo de 60 preguntas.
- Edición y borrado del nombre desde el panel de progreso.
- XP, niveles de jugador y progreso persistente.
- Temporizador, rachas, comodines 50:50, +10 s y saltar.
- Progreso local por área y porcentaje de acierto.
- 10 logros desbloqueables.
- Tarjeta de resultado descargable para compartir en Slack o por mensaje.
- Pantalla de resultado compacta en una sola vista.

Con la API configurada se añaden:

- Liga semanal e histórica por modo.
- Reto diario con intentos ilimitados y clasificación diaria.
- Enlaces de retos asíncronos entre compañeros.
- Publicación de resultados en la liga.
- Aviso diario del reto en Slack.

## Arranque local

Frontend:

```bash
python3 -m http.server 5500
```

Abre `http://127.0.0.1:5500/`.

Backend:

```bash
cd server
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
DATABASE_PATH=./data/cuadra.db .venv/bin/uvicorn app:app --reload
```

Comprueba `http://127.0.0.1:8000/api/health`.

Para probar las funciones sociales en local, edita el meta del frontend:

```html
<meta name="cuadra-api" content="http://127.0.0.1:8000">
```

El backend permite por defecto los orígenes `localhost:5500` y
`127.0.0.1:5500`.

## Despliegue del backend

El repositorio incluye un Blueprint de Render en `render.yaml`. Usa un plan
gratuito de Render y una base Postgres gratuita de Neon, sin disco persistente.

1. Crea una base **Neon Postgres** gratuita y copia su `DATABASE_URL` con
   `sslmode=require`.
2. Crea un **Blueprint** en Render desde este repositorio.
3. Define:
   - `DATABASE_URL`: cadena de conexión de Neon.
   - `SLACK_WEBHOOK_URL`: webhook de Slack. No la pongas en el frontend.
   - `SLACK_ADMIN_TOKEN`: se genera automáticamente en el Blueprint.
   - `FRONTEND_ORIGINS`: `https://jo42sites.github.io`.
4. Copia la URL HTTPS del servicio, por ejemplo
   `https://cuadra-api-108s.onrender.com`.
5. En `index.html`, cambia:

```html
<meta name="cuadra-api" content="https://cuadra-api-108s.onrender.com">
```

6. Publica el cambio en GitHub Pages.

Si usas otro proveedor, sirve `server/` con Python 3.9+ y define al menos:

```text
DATABASE_URL
FRONTEND_ORIGINS
PUBLIC_GAME_URL
APP_TIMEZONE=Europe/Madrid
SLACK_WEBHOOK_URL
SLACK_ADMIN_TOKEN
```

La API usa HTTPS, CORS restringido, tokens anónimos y Postgres gestionado. En
local, si no defines `DATABASE_URL`, usa SQLite con WAL.

## Reto diario y Slack

El reto diario se genera en el servidor y cambia de preguntas en cada intento.
Se puede repetir tantas veces como se quiera; la clasificación diaria conserva
la mejor puntuación de cada jugador.

El repositorio incluye el workflow `.github/workflows/slack-daily.yml`, que
publica el reto de lunes a viernes a las 07:00 UTC. Solo necesita el secreto de
repositorio `SLACK_WEBHOOK_URL` en **Settings → Secrets and variables →
Actions**. También se puede ejecutar manualmente desde **Actions → Slack daily
challenge → Run workflow**.

Alternativas manuales:

```bash
cd server
python slack_daily.py
```

O llamar al endpoint administrativo:

```bash
curl -X POST https://cuadra-api-108s.onrender.com/api/slack/daily \
  -H "X-Admin-Token: $SLACK_ADMIN_TOKEN"
```

El mensaje enlaza a `PUBLIC_GAME_URL/?daily=1`, que arranca el reto diario
después de elegir nombre.

## Tests

```bash
cd server
.venv/bin/pip install -r requirements-dev.txt
.venv/bin/pytest -q tests/test_api.py
```

## API principal

| Método | Ruta | Uso |
| --- | --- | --- |
| `POST` | `/api/players` | Crear jugador anónimo |
| `PATCH` | `/api/players/me` | Editar el nombre |
| `DELETE` | `/api/players/me` | Borrar el jugador y sus resultados |
| `POST` | `/api/scores` | Publicar resultado local |
| `GET` | `/api/leaderboard` | Liga semanal/histórica por modo |
| `GET` | `/api/daily/status` | Estado del reto diario |
| `POST` | `/api/daily/start` | Iniciar reto diario (`lang`: `es`/`en`) |
| `POST` | `/api/daily/submit` | Corregir reto diario en servidor |
| `POST` | `/api/challenges` | Crear enlace de reto (`lang`: `es`/`en`) |
| `GET` | `/api/challenges/{code}` | Ver reto y ranking |
| `POST` | `/api/challenges/{code}/start` | Empezar reto |
| `POST` | `/api/challenges/{code}/submit` | Corregir reto |
| `POST` | `/api/slack/daily` | Publicar reto en Slack |
| `GET` | `/api/health` | Salud del servicio |

## Seguridad y límites

- No hay datos sensibles ni información médica: solo apodo, puntuaciones y
  resultados de preguntas.
- Los retos diarios y los retos entre compañeros se corrigen en el servidor.
- Las puntuaciones de las partidas locales se publican desde el cliente y
  podrían manipularse. Para una competición con premios, añade validación
  server-side de esas partidas o limita la liga a los retos diarios.
- El token de jugador se guarda en `localStorage`; no es una cuenta segura.
- Añade rate limiting y moderación de apodos antes de abrir la liga a un
  público grande.
- No expongas `SLACK_WEBHOOK_URL` ni `SLACK_ADMIN_TOKEN` en el frontend.
