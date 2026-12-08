# Remove Short Content: diseño v1

## Objetivo

Extensión de navegador open source que elimina el contenido corto de YouTube en
el PC para ayudar a cuidar la atención. Instagram se abordará en una segunda fase.

## Alcance

Incluido en v1:

- Extensión Manifest V3 para Brave, Chrome, Edge y otros navegadores Chromium.
- YouTube de escritorio (`www.youtube.com`).
- Popup de settings con secciones desplegables por plataforma.
- Instalación manual desde GitHub.

Fuera de v1: Instagram funcional, Firefox, `m.youtube.com`, YouTube Music,
Chrome Web Store, filtrado por duración, pausas temporales y fricción al
desactivar opciones.

## Opciones de YouTube

| Clave | Opción | Por defecto | Efecto |
|---|---|---|---|
| `youtube.shorts` | Ocultar Shorts | ON | Oculta Shorts y redirige sus enlaces |
| `youtube.thumbnails` | Ocultar miniaturas | OFF | Convierte los videos en una lista con canal, título y duración |
| `youtube.homeFeed` | Ocultar feed de inicio | OFF | Oculta los videos de la página de inicio |
| `youtube.related` | Ocultar recomendados | OFF | Oculta los recomendados junto al video |
| `youtube.comments` | Ocultar comentarios | OFF | Oculta los comentarios del video |

"Short" significa lo que YouTube marca como tal. Un video normal de corta
duración no se considera Short.

`youtube.shorts` abarca inicio, búsqueda (incluido su filtro), suscripciones,
canales (incluida su pestaña), menú lateral y recomendados.

## Comportamiento

- Con Shorts ocultos, `/shorts/ID` abre `/watch?v=ID`, tanto en una carga
  directa como en la navegación interna de YouTube.
- En algunas sesiones YouTube responde a `/watch` devolviendo el Short. La
  redirección agrega `app=desktop`, que se conserva en esa respuesta, para
  reconocerla y no entrar en un bucle. En ese caso el video se abre con la
  navegación interna de YouTube. Si esta no responde, se va al inicio.
- El botón "Atrás" omite los Shorts del historial.
- Con la opción desactivada, los Shorts funcionan como en YouTube sin extensión.
- Los cambios se aplican con un clic, sin confirmación, y llegan a las pestañas
  de YouTube abiertas sin recargarlas.
- El popup muestra cuántas opciones están ocultas. Es claro por defecto y el
  engranaje permite activar el modo oscuro, que se recuerda. El naranja indica
  siempre "oculto".
- Instagram aparece en el popup como "próximamente", sin interruptores.

## Arquitectura

JavaScript, CSS y HTML sin dependencias de ejecución ni paso de build. Todo lo
que se carga en el navegador vive en `extension/`.

| Unidad | Responsabilidad |
|---|---|
| `manifest.json` | Permisos y registro de las piezas |
| Registro de plataformas | Lista única de plataformas, opciones y valores por defecto |
| Lectura de URLs | Función pura: URL de Short a ID de video, o `null` |
| Reglas de red | Redirección de cargas directas mediante `declarativeNetRequest` |
| Service worker | Activa o desactiva las reglas según `youtube.shorts` |
| Content script | Refleja preferencias en `<html>` y gestiona la navegación interna |
| Script de página | Abre un video con la navegación interna de YouTube |
| CSS de YouTube | Oculta elementos según los atributos de `<html>` |
| Popup | Genera la interfaz desde el registro y guarda las preferencias |

### Flujo de datos

1. El popup guarda el cambio en `chrome.storage.local`.
2. El service worker recibe el cambio y actualiza las reglas de red.
3. El content script recibe el cambio y actualiza los atributos de `<html>`.
4. El CSS oculta o muestra los elementos.

El CSS de Shorts actúa salvo que un atributo lo desactive. Así no hay parpadeo
mientras se leen las preferencias. Las demás opciones requieren un atributo que
las active.

## Fallos

- Sin preferencias guardadas, o si falla su lectura, se usan los valores por
  defecto.
- Si YouTube cambia su HTML, puede reaparecer contenido en las listas. La
  redirección depende solo de la URL y sigue funcionando.
- Una URL de Short sin ID válido no se modifica.

## Privacidad y permisos

Solo almacenamiento local, reglas de red y acceso a `www.youtube.com`. Sin
analítica, servidores ni código remoto.

## Idioma

Popup en español e inglés. Empieza con el idioma del navegador, con inglés como
respaldo, y se puede cambiar en el engranaje. README en inglés y español.

## Instalación

1. Descargar el ZIP del repositorio y descomprimirlo, o clonarlo.
2. Abrir `brave://extensions` (o `chrome://extensions`, `edge://extensions`).
3. Activar "Modo de desarrollador".
4. Elegir "Cargar descomprimida" y seleccionar la carpeta `extension/`.

La carpeta debe conservarse en el equipo. La extensión persiste al reiniciar el
navegador. Para actualizarla hay que obtener los archivos nuevos y pulsar
"Recargar" en la página de extensiones; no hay actualizaciones automáticas.

## Pruebas y criterios de aceptación

- Tests con `node:test` para la lectura de URLs, las reglas de red y los valores por defecto.
- La extensión carga sin errores en un navegador Chromium.
- En YouTube real no aparecen Shorts en las zonas indicadas. Las zonas que
  exijan iniciar sesión las comprueba el usuario si no hay una sesión de prueba.
- Un Short abierto por enlace directo o navegación interna acaba en `/watch`.
- Cada interruptor aplica y revierte su efecto sin recargar, y su estado
  persiste al reiniciar el navegador.

## Publicación

Repositorio público `nulfeis/remove-short-content`, licencia MIT. Los commits
usan el correo `noreply` de GitHub.
