# 0001: Purgado de caché con cache tags del CDN de Vercel

**Fecha:** 2026-12-02

## Contexto

Las respuestas de la API se cachean en el CDN de Vercel mediante `Cache-Control: s-maxage` (ver `apiResponse` en `lib/utils.ts`). Las rutas *live* (`current/*` y la temporada en curso) deben refrescarse justo después de cada inserción de datos. Estamos en el plan Hobby.

## Decisión

- Las respuestas *live* llevan la cabecera `Vercel-Cache-Tag: live`.
- `POST /api/purge` con `Authorization: Bearer $PURGE_SECRET` llama a `invalidateByTag("live")` de `@vercel/functions`. Sin secreto válido (o sin `PURGE_SECRET` configurado) responde 401 y no purga.
- Usamos `invalidateByTag` (marca *stale*; la siguiente petición recibe la versión antigua mientras se revalida en segundo plano) en lugar de `dangerouslyDeleteByTag`, para evitar una avalancha de peticiones a Turso.

## Por qué no revalidación de Next

Las rutas son route handlers dinámicos con `Cache-Control` propio, no ISR. `revalidatePath`/`revalidateTag` de Next 14 actúan sobre el Data Cache/ISR, no sobre respuestas cacheadas por cabeceras.

## Consecuencias

- El purgado por tag está disponible en todos los planes, Hobby incluido (límite: 50 llamadas/s por equipo).
- Los tags van por proyecto y entorno: purgar en producción no afecta a las previews.
- Fuera de Vercel (`next dev`, tests) `invalidateByTag` no hace nada, así que los tests solo cubren la autorización y la cabecera.
- La documentación de Vercel muestra `Vercel-Cache-Tag` junto a `Vercel-CDN-Cache-Control`; hay que comprobar en producción que funciona con `Cache-Control: s-maxage` (la cabecera `x-vercel-cache` debe pasar a `STALE` tras purgar).
