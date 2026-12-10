# Atlas Anatómico 3D — v5.1.0 «CORPUS 3D» (edición universitaria, en desarrollo por fases)

Atlas 3D interactivo de anatomía humana (hombre y mujer) en español para estudiantes de Medicina: ≈3.400 piezas detalladas (BodyParts3D + Z‑Anatomy), catálogo por regiones, herramientas de disección, fichas universitarias con procedencia y estado de revisión, enfermedades con referencias, exámenes, flashcards con repetición espaciada, cuaderno personal, **laboratorio** (procesos fisiológicos esquemáticos sincronizados con el modelo 3D, topografía abdominal calculada sobre el modelo y embriología por etapas) y tutor de IA **opcional**.

v5.1: optimización de fluidez (perfil automático Ligero en móviles y tabletas, menor resolución solo mientras se gira, etiquetas sin rayos durante el movimiento, carga sin bloqueos largos, oclusión ambiental solo en Alto) y versión web con modelos aparte para GitHub Pages.

v5.0 (CORPUS 3D): 1,63 M triángulos recuperados de las mismas fuentes abiertas (sin subdivisión artificial), materiales por tejido (músculo, hueso, vasos, nervios, órganos y ojo con córnea transparente e iris), oclusión ambiental adaptativa, selección táctil precisa, transparencia inteligente y transiciones suaves. Copia íntegra de v4.1 en `backup/`.

**Gratis, sin cuentas, sin suscripciones, sin backend y sin conexión** una vez descargado.

## Usarlo
**En línea:** https://mateojacomeadmision2026-ai.github.io/atlas-anatomico-3d/ (tras la primera visita funciona sin conexión y se puede «Añadir a pantalla de inicio»).

| Forma | Cómo |
|---|---|
| Archivo único | Abre `dist/atlas-anatomico-3d-standalone.html` con doble clic (o descárgalo desde la propia app: Acerca → *Descargar el atlas completo*) |
| PWA instalable | Sube la carpeta `dist/pwa/` a cualquier hosting estático **https** (GitHub Pages, Netlify, un servidor propio). El HTML pesa 2,1 MB y los modelos (8,4 MB) se descargan aparte en paralelo y quedan en caché. Tras la primera visita se reabre sin conexión |
| Publicar en GitHub Pages | `npm run build` y sube el contenido de `dist/pwa/` a la rama `gh-pages` (Settings → Pages → «Deploy from a branch», `gh-pages`, `/`) |
| Local con servidor | `npx serve dist/pwa` o `python3 -m http.server -d dist/pwa 8080` |

Atajos: `⌘/Ctrl+K` o `/` buscar · `R` regiones · `F` modo concentración · `⌘/Ctrl+Z` deshacer · `⌘/Ctrl+Mayús+Z` rehacer · `Ctrl/⌘+clic` selección múltiple.

## Compilar
```bash
npm install
npm run build          # dist/atlas-anatomico-3d*.html y dist/pwa/
bash test/run-all.sh   # batería de pruebas (Playwright + Chromium)
```
Requiere Node 20+. Para regenerar modelos: Python 3.10+ con numpy y scipy (ver `docs/PIPELINE.md`).

## Documentación
- `docs/ARQUITECTURA.md` — módulos, datos, formato de mallas, rendimiento
- `docs/MODELOS_Y_LICENCIAS.md` — inventario de recursos, licencias y modificaciones
- `docs/CAMBIOS.md` — informe de cambios de esta versión
- `docs/PRUEBAS.md` — resultados reales de las pruebas
- `docs/LIMITACIONES.md` — lo que falta y por qué
- `docs/PIPELINE.md` — cómo regenerar los modelos
- `docs/AUDITORIA_GEOMETRIA.md` / `docs/AUDITORIA_GEOMETRIA_v5.md` — resolución de cada pieza frente a su fuente, antes y después
- `AGENTS.md` — guía para continuar el desarrollo

## Licencias
Modelos: BodyParts3D (CC BY 4.0), open-anatomy-3d (CC BY 4.0), HRA (CC BY 4.0), MakeHuman (CC0), **Z‑Anatomy (CC BY‑SA 4.0, CompartirIgual)**. Bibliotecas: Three.js, meshoptimizer, fflate (MIT). La licencia del código propio del atlas la decide su autor; las piezas derivadas de Z‑Anatomy deben redistribuirse bajo CC BY‑SA 4.0.

**Uso educativo. No es una herramienta de diagnóstico ni está certificada o validada por profesionales.**
