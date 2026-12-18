# CORPUS 3D · Atlas anatómico 6.0.0-dev.1

Atlas 3D interactivo de anatomía humana (hombre y mujer) en español para estudiantes de Medicina: ≈3.400 piezas detalladas (BodyParts3D + Z‑Anatomy), catálogo por regiones, herramientas de disección, fichas universitarias con procedencia y estado de revisión, enfermedades con referencias, exámenes, flashcards con repetición espaciada, cuaderno personal, **laboratorio** (procesos fisiológicos esquemáticos sincronizados con el modelo 3D, topografía abdominal calculada sobre el modelo y embriología por etapas) y tutor de IA **opcional**.

**Rama de evaluación.** La página pública conserva la versión 5.1. Las pruebas en iPad A16 y iPhone 16 y la aprobación visual están pendientes.

[Comparar 33 vistas](docs/COMPARATIVA_VISUAL_V6.md) · [Rendimiento](docs/PERFORMANCE_V6.md) · [Validación](docs/PRUEBAS_V6.md) · [Probar en iPad](docs/PRUEBAS_IPAD.md) · [Continuidad](docs/ESTADO_DESARROLLO.md) · [Publicación y recuperación](docs/PUBLICACION_V6.md)

La rama añade 119 recuperaciones desde las fuentes originales, niveles de detalle por proyección, perfiles con DPR adaptativo, diagnóstico exportable, controles adaptados a pantalla táctil y práctica inversa y por disección. La medición aislada en software muestra más nitidez durante el giro y menos FPS. [Ver límites y advertencias científicas](docs/LIMITACIONES_V6.md).

**Gratis, sin cuentas, sin suscripciones, sin backend y sin conexión** una vez descargado.

## Usarlo
[Versión pública 5.1](https://mateojacomeadmision2026-ai.github.io/atlas-anatomico-3d/). Usa la compilación local o la vista previa independiente para evaluar 6.0.

| Forma | Cómo |
|---|---|
| Archivo único | Abre `dist/atlas-anatomico-3d-standalone.html` con doble clic (o descárgalo desde la propia app: Acerca → *Descargar el atlas completo*) |
| PWA instalable | Prueba en un origen HTTPS independiente. El índice ocupa 2,27 MiB y los seis modelos locales, 8,86 MiB. Espera a que termine la instalación antes de desconectar. |
| GitHub Pages | Tras las pruebas y la aprobación visual, sigue el [procedimiento de publicación](docs/PUBLICACION_V6.md). |
| Local con servidor | `npx serve dist/pwa` o `python3 -m http.server -d dist/pwa 8080` |

Atajos: `⌘/Ctrl+K` o `/` buscar · `R` regiones · `F` modo concentración · `⌘/Ctrl+Z` deshacer · `⌘/Ctrl+Mayús+Z` rehacer · `Ctrl/⌘+clic` selección múltiple.

## Compilar
```bash
npm ci
npx playwright install chromium webkit
npm run build          # dist/atlas-anatomico-3d*.html y dist/pwa/
bash test/run-all.sh   # batería de pruebas (Playwright + Chromium)
```
Requiere Node 20+. Para regenerar modelos: Python 3.10+ con numpy y scipy (ver `docs/PIPELINE.md`).

## Documentación de 6.0

[Arquitectura](docs/ARQUITECTURA_V6.md) · [Motor gráfico](docs/RENDERING_V6.md) · [Materiales](docs/MATERIALES_V6.md) · [Geometría](docs/GEOMETRIA_V6.md) · [Seguridad](docs/SEGURIDAD_V6.md) · [Cambios](docs/CHANGELOG_V6.md) · [Referencia de 5.1](docs/BASELINE_V6.md)

## Documentación anterior y fuentes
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
