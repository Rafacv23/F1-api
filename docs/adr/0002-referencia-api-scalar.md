# 0002: Referencia de la API con Scalar

**Fecha:** 2026-12-02

## Contexto

`openapi.yaml` es la única fuente de la documentación. Queremos renderizarla dentro de la app, sin mantener JSON y componentes hechos a mano, y sin salir de Next 14 / React 18.

## Decisión

- La página `/docs` renderiza `@scalar/api-reference-react` con `url: "/openapi.yaml"`.
- Un route handler (`app/openapi.yaml/route.ts`) sirve el `openapi.yaml` de la raíz. Es estático: el YAML se incrusta en el build, así que no hace falta tracing de ficheros en producción.
- La referencia es solo en inglés: el middleware reescribe `/docs*` a `/en/docs*` y redirige las variantes con locale (`/es/docs/...`) a la URL canónica con un 301.
- `@scalar/nextjs-api-reference` (la integración oficial para el App Router) queda descartada porque exige Next 15 y React 19.
- `package.json` fija `pretty-ms@7.0.1` con un `override`: la versión que trae Scalar usa el flag de regex `/v` (ES2024), que el parser de webpack de Next 14 rechaza.

## Consecuencias

- Actualizar `openapi.yaml` requiere un build nuevo; la referencia no cambia en caliente en producción.
- Las URLs antiguas `/docs/<section>` y `/docs/<section>/<id>` hacen 301 a `/docs#tag/<tag>`; `/docs/sdk` se mantiene.
- El bundle de la página de docs es grande porque Scalar arrastra Vue. Solo afecta a `/docs`.
