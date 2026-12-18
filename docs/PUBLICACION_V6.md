# Preparar, publicar y recuperar

El árbol de revisión es feature/corpus-3d-v6. La edición pública permanece en gh-pages, raíz del sitio. La referencia inicial de publicación es d59f7693180efdc19a75b08ce39faa205cf68edf. No se ha creado un despliegue ni se ha solicitado la fusión de main.

## Verificación local

Desde un clon completo y limpio con Node compatible con Playwright, npm, Python 3 y los navegadores instalados.

```sh
git fetch origin
git switch feature/corpus-3d-v6
npm ci
npm run build
node tools/prepare-pages.mjs > dist/SHA256SUMS
npx playwright install chromium webkit
bash test/run-all.sh
python3 -m http.server 8080 --directory dist/pwa
```

Comprobar http://localhost:8080/ y las rutas relativas. El HTML independiente es dist/atlas-anatomico-3d-standalone.html. El fragmento dist/atlas-anatomico-3d.html se conserva para el uso integrado. Solo dist/pwa va a Pages. El ZIP de revisión contiene el contenido de ese directorio. Guardar las copias de usuario en un lugar privado y comprobar su lectura antes de cambiar de versión.

## Publicar exclusivamente tras superar la aceptación y recibir aprobación visual

Usar la compilación verificada. Ejecutar desde la raíz, en una terminal nueva. Si el SHA público cambió, detener el procedimiento y revisar qué cambió. No usar push forzado.

```sh
set -eu
git fetch origin
test "$(git rev-parse origin/gh-pages)" = d59f7693180efdc19a75b08ce39faa205cf68edf
node tools/prepare-pages.mjs > dist/SHA256SUMS
(cd dist/pwa && sha256sum -c ../SHA256SUMS)
git worktree add --detach ../corpus-pages origin/gh-pages
cp -a dist/pwa/. ../corpus-pages/
git -C ../corpus-pages add .nojekyll icon.svg index.html manifest.webmanifest packs sw.js atlas-anatomico-3d-standalone.html
git -C ../corpus-pages diff --cached --stat
git -C ../corpus-pages commit -m "Publicar CORPUS 3D 6.0 revisado"
git -C ../corpus-pages push origin HEAD:gh-pages
git -C ../corpus-pages rev-parse HEAD
```

Registrar el SHA final. Tras la actualización de Pages comprobar la raíz y /index.html, acceso directo al archivo independiente, instalación y apertura sin red con una pestaña nueva y otra previamente instalada. Una versión en espera puede requerir cerrar todas las pestañas del atlas. El worker de 5.1 puede haber almacenado solicitudes antiguas. No limpiar el almacenamiento de todo el origen.

## Revertir después de un despliegue

La recuperación preparada conserva el HTML y los modelos públicos 5.1 y vuelve a calcular un worker limitado al ámbito del atlas. Evita reintroducir la activación de 5.1 que podía borrar otras cachés. No modifica el historial ni toca localStorage o IndexedDB. La aplicación antigua desconoce opciones nuevas. Conservar una copia exportada de ambas versiones.

```sh
set -eu
git fetch origin
git worktree add --detach ../corpus-retorno origin/gh-pages
node tools/prepare-pages.mjs --rollback > dist/RECUPERACION
(cd dist/recuperacion-5.1 && sha256sum -c ../RECUPERACION)
cp -a dist/recuperacion-5.1/. ../corpus-retorno/
git -C ../corpus-retorno add .nojekyll icon.svg index.html manifest.webmanifest packs sw.js atlas-anatomico-3d-standalone.html
git -C ../corpus-retorno diff --cached --stat
git -C ../corpus-retorno commit -m "Recuperar 5.1 con caché aislada"
git -C ../corpus-retorno push origin HEAD:gh-pages
```

Revisar los cambios antes del commit y verificar en la vista previa de recuperación con un origen independiente. El generador rechaza un directorio de recuperación preexistente. En una repetición mover primero la copia anterior a un directorio de respaldo. Los comandos con push son instrucciones para el propietario después de autorizar el despliegue. No se ejecutaron en esta revisión.

## Paquete comprobado

La compilación limpia de c3da5da reprodujo los 12 archivos de distribución y el fragmento integrado. Se cotejó cada archivo servido en la vista previa y cada archivo extraído del ZIP con las [huellas SHA-256](evidencia/SHA256SUMS). Para comprobar una copia descomprimida en dist/pwa ejecutar desde el repositorio lo siguiente.

```sh
(cd dist/pwa && sha256sum -c ../../docs/evidencia/SHA256SUMS)
```

El archivo corpus-3d-6.0-dev.1.zip entregado tiene SHA-256 `262be2f00547e792812e7ec8eac407611938620427054be58daab60763e07417`. Al volver a comprimir pueden cambiar las fechas internas del ZIP. Comparar también las huellas individuales.
