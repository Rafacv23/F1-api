# Tests en CI

El workflow [`.github/workflows/tests.yml`](../.github/workflows/tests.yml)
ejecuta la suite de Playwright en cada pull request. También se puede lanzar a
mano desde *Actions → Tests → Run workflow*.

## Qué hace

- Arranca Node 22, instala dependencias con `npm ci` y Chromium (lo usan los
  tests de la tarea de actualización).
- Levanta la app en `localhost:3100` y ejecuta `npx playwright test`, igual que
  `npm test` en local.
- Si llega un push nuevo a la misma PR, cancela la ejecución anterior.
- Al terminar sube el informe HTML y los traces como artefacto
  `playwright-report` (7 días).

## Secrets necesarios

La suite consulta la base de datos real a través de la API, así que el workflow
necesita los mismos datos de conexión que la app en local. Configúralos en
*Settings → Secrets and variables → Actions → Secrets*:

| Nombre | Uso |
| --- | --- |
| `TURSO_DATABASE_URL` | URL de la base de datos (`libsql://…`). |
| `TURSO_AUTH_TOKEN` | Token de Turso **de solo lectura**. |

`TURSO_AUTH_TOKEN_WRITER` no hace falta: los tests de actualización usan una
base SQLite temporal y nunca escriben en Turso.

Crea el token de lectura en el panel de Turso (*Database → Tokens → Create
token*). Con `gh`:

```bash
gh secret set TURSO_DATABASE_URL -R Rafacv23/F1-api
gh secret set TURSO_AUTH_TOKEN -R Rafacv23/F1-api
```

Cada comando pide el valor por terminal, así no queda en el historial. Si falta
alguno, el workflow falla al principio con `Missing repository secret <nombre>`
en vez de intentar arrancar sin base de datos.

## Pull requests desde forks

GitHub no expone los secrets a los workflows de PRs abiertas desde un fork. Para
no dar un check en rojo por un problema de credenciales, el job se salta en esos
casos (`skipped` en la pestaña de checks). La suite se ejecuta igualmente cuando
el mantenedor la lanza a mano o cuando la PR viene de una rama del repositorio.

## Ejecutarlo en local

```bash
npm test
```

Playwright levanta la app solo con el `.env` de la raíz; no hay que arrancar
`npm run dev` a mano. Para una sola carpeta:

```bash
npx playwright test tests/api
```
