# Bitácora '27

PWA estática para preparar la residencia profesional de ISC (enero–junio 2027): plan diario, vacantes de prácticas, ruta de aprendizaje, certificaciones y control de postulaciones. El usuario escribe en español: responde en español.

## Correr
- `py -m http.server 8765` en la raíz (configuración "residencias" de `.claude/launch.json`). Se verifica con el navegador integrado: consola sin errores y la pestaña afectada.
- No hay build. Tailwind viene del CDN. Los módulos son IIFE sobre `window`.

## Estructura
- `index.html`: el orden de los scripts importa. `js/ui.js` (helpers `window.UI`) va primero; los `data/*.js` van antes de los módulos; `js/vacantes.js` va antes de `js/extras.js`.
- `data/vacantes.js`: `window.VACANTES` = { lastUpdated, searchLog[], items[] } y `window.PORTALES_VACANTES`. Nunca borres vacantes: márcalas `verificacion: "cerrada"`. Para actualizarlas usa el skill `/actualizar-vacantes`.
- `js/vacantes.js`: vista Vacantes (Explorar, Mi seguimiento con kanban, Pagos, Habilidades, Fuentes). Clasifica por categoría y habilidad con regex, calcula la coincidencia, exporta CSV y arma los prompts de Claude (`claude.ai/new?q=`). API: `window.VAC_APP`, `window.SKILLS`, `window.ASK_CLAUDE`.
- `data/plan_diario.js`: generado. No lo edites a mano. Primero `node tools/gen_plan.mjs`, luego `node tools/sprint_vacantes.mjs` (sprint de habilidades para vacantes desde 2026-12-12). Ver el skill `/sprint-estudio`.
- `js/midia.js`: Mi día. `js/extras.js`: navegación, riel, Ruta y certificaciones. `js/crm.js`: escucha en captura los `change` de `select[data-vac]` para registrar postulaciones. Conserva ese selector.
- `sw.js`: si agregas un archivo JS o de datos, ponlo en `CORE` y sube `VERSION`.

## Estado en localStorage
Todas las claves empiezan con `dt2027_` (el respaldo en `js/respaldo.js` las exporta todas). Las de vacantes son `dt2027_vacantes_estado|notas|vistas|meta|skills|perfil|vista`.

## Reglas
- No hagas commit ni push salvo que el usuario lo pida. Trabaja en una rama si estás en `main`.
- Al buscar vacantes no evadas CAPTCHAs ni "Security Check", y no actúes con las cuentas del usuario en los portales.
