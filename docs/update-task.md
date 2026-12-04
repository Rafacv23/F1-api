# Tarea de actualización de datos

`lib/scrap/index.js` es la tarea que scrapea, valida e inserta una sesión. El
workflow [`.github/workflows/update.yml`](../.github/workflows/update.yml) la
ejecuta cada hora con el cron de GitHub Actions y también a mano.

## Qué hace el cron

- Lee el calendario de la tabla `Races` y las tablas que ya tienen resultados.
- Extrae una sesión cuando han pasado al menos 3 h desde su inicio y todavía no
  hay resultados.
- El lunes posterior a un GP vuelve a extraer la carrera, la sprint (si la hubo)
  y los dos campeonatos para recoger sanciones. El re-scrape se repite en cada
  pase horario del lunes: es idempotente y así un fallo puntual se reintenta solo.
- Fuera de un fin de semana de carrera termina sin lanzar el navegador.
- Después de cada inserción correcta llama a `POST /api/purge` para invalidar la
  caché *live* del CDN. Si no hubo inserción, no purga.
- Si el scraping o la validación fallan, no se inserta nada de esa sesión y el
  proceso termina en rojo. Si falla el purgado, se registra y el pase sigue con
  las demás sesiones; al final el proceso también termina en rojo. En ambos
  casos GitHub envía el aviso por email al mantenedor.

## Secrets y variables del repositorio

Configura estos secrets en *Settings → Secrets and variables → Actions*:

| Nombre | Tipo | Uso |
| --- | --- | --- |
| `TURSO_DATABASE_URL` | secret | URL de la base de datos (`libsql://…`). |
| `TURSO_AUTH_TOKEN_WRITER` | secret | Token de escritura de Turso. |
| `PURGE_SECRET` | secret | Secreto que espera `POST /api/purge`. |

Opcionalmente, define la variable `PURGE_URL` para cambiar el endpoint de
purgado. Si no existe, el workflow usa `https://f1api.dev/api/purge`.

El workflow comprueba que los tres secrets existen antes de ejecutar la tarea.
Si falta alguno, falla con un mensaje claro en vez de intentar escribir sin
credenciales.

## Lanzarlo a mano desde GitHub

*Actions → Update race data → Run workflow*.

| Entrada | Obligatoria | Ejemplo | Notas |
| --- | --- | --- | --- |
| `year` | No | `2026` | Vacía = modo automático. Con `round` lanza una sesión; con `session` de campeonato no necesita ronda. |
| `round` | Para resultados | `22` | Obligatoria si hay `year` y la sesión no es un campeonato. |
| `session` | No | `race` | Por defecto `race`. También `fp1`, `fp2`, `fp3`, `qualy`, `sprint_qualy`, `sprint_race`, `drivers_championship` y `constructors_championship`. |
| `slug` | No | `sao-paulo` | Solo si el slug de BBC no coincide con el `Race_ID`. |

Deja todas las entradas vacías para que la tarea decida sola qué sesiones tocan
(por ejemplo, para reintentar el pase que ha fallado). Para una sesión concreta,
indica temporada, ronda y sesión.

También se puede lanzar con `gh`:

```bash
# Modo automático
gh workflow run update.yml

# Una sesión concreta
gh workflow run update.yml -f year=2026 -f round=22 -f session=race

# Un campeonato
gh workflow run update.yml -f year=2026 -f session=drivers_championship
```

GitHub solo ejecuta los workflows programados y muestra el botón de ejecución
manual cuando el fichero existe en la rama por defecto (`main`). Mientras el
trabajo del plan 2027 viva solo en la rama `2027`, el cron no se ejecutará. El
`PURGE_URL` por defecto apunta a producción: una ejecución manual purga la caché
de `f1api.dev`.

## Lanzarlo en local

La tarea lee `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN_WRITER` de `.env` (ver
`lib/turso.js`). Para que además purgue la caché, define `PURGE_URL` y
`PURGE_SECRET`; si `PURGE_URL` no está definida, el purgado se omite y la tarea
funciona igual.

```bash
# Automático: solo lo que toque según el calendario
node lib/scrap/index.js

# Una sesión concreta
node lib/scrap/index.js --year 2026 --round 22 --session race

# Con purgado explícito
PURGE_URL=https://f1api.dev/api/purge PURGE_SECRET=… \
  node lib/scrap/index.js --year 2026 --round 22 --session race
```

`SCRAPE_NOW` (ISO) permite simular la hora actual y `SCRAPE_BASE_URL` apunta a
otro host de BBC; los usan los tests.
