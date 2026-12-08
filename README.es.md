<img src="extension/icons/128.png" alt="" width="64">

# Remove Short Content

**Recupera tu atención.** Una extensión de navegador que elimina los Shorts de YouTube y los Reels de Instagram en tu computador y te permite apagar otras distracciones.

[Read in English](README.md)

**YouTube, antes**

<img src="docs/youtube-before.jpg" alt="Inicio de YouTube con miniaturas grandes y una fila de Shorts">

**YouTube, después**

<img src="docs/youtube-after.jpg" alt="La misma página con la extensión: sin Shorts y con los videos en una lista con canal, título y duración">

*Capturas reales de la misma página de YouTube, sin iniciar sesión. La segunda tiene activadas "Ocultar Shorts" y "Ocultar miniaturas".*

| Instagram, antes | Instagram, después |
|---|---|
| <img src="docs/instagram-before-es.jpg" alt="Un perfil público de Instagram con fotos y reels mezclados en la grilla"> | <img src="docs/instagram-after-es.jpg" alt="El mismo perfil con la extensión: solo quedan las fotos y los carruseles"> |

*Capturas reales del mismo perfil público, sin iniciar sesión. La segunda tiene activada "Ocultar Reels".*

## Qué hace

Los Shorts desaparecen del inicio, la búsqueda, los canales, el menú lateral y las recomendaciones. Si alguien te envía un enlace a un Short, se abre en el reproductor normal: puedes ver ese video, sin el scroll infinito.

En Instagram, los Reels desaparecen del inicio, Explorar, los perfiles y el menú. El feed de Reels te lleva al inicio, y un enlace a un reel abre solo ese video.

Haz clic en el ícono de la extensión para elegir qué ocultar. Los cambios se aplican al instante. En el engranaje puedes activar el modo oscuro y elegir el idioma, español o inglés.

<img src="docs/popup-youtube-es.png" alt="Popup de la extensión con las opciones de YouTube: 2 de 9 ocultos, con un interruptor para cada una" width="300" align="top"> <img src="docs/popup-instagram-es.png" alt="El mismo popup con las opciones de Instagram" width="300" align="top">

**YouTube**

| Opción | Por defecto | Efecto |
|---|---|---|
| Ocultar Shorts | Activada | Oculta los Shorts y abre sus enlaces en el reproductor normal |
| Ocultar miniaturas | Desactivada | Convierte los videos en una lista con canal, título y duración |
| Ocultar feed de inicio | Desactivada | Oculta los videos de la página de inicio |
| Ocultar recomendados | Desactivada | Oculta las recomendaciones junto a un video |
| Ocultar comentarios | Desactivada | Oculta los comentarios de un video |

**Instagram**

| Opción | Por defecto | Efecto |
|---|---|---|
| Ocultar Reels | Activada | Oculta los Reels y abre sus enlaces sin el feed |
| Ocultar historias | Desactivada | Oculta la barra de historias del inicio |
| Ocultar feed de inicio | Desactivada | Oculta las publicaciones y las cuentas sugeridas del inicio |
| Ocultar Explorar | Desactivada | Deja solo el buscador en Explorar |

## Instalación

Funciona en Brave, Chrome, Edge y otros navegadores Chromium, desde la versión 120. No está en la Chrome Web Store, así que se carga a mano:

1. Descarga este repositorio con **Code → Download ZIP** y descomprímelo, o clónalo.
2. Abre `brave://extensions`, `chrome://extensions` o `edge://extensions`.
3. Activa el **Modo de desarrollador**.
4. Haz clic en **Cargar descomprimida** y selecciona la carpeta `extension`.

No muevas ni borres la carpeta, porque el navegador carga la extensión desde ahí.

**Para actualizar:** reemplaza los archivos por los de la nueva versión o ejecuta `git pull`. Luego pulsa el botón de recargar en la tarjeta de la extensión y actualiza tus pestañas de YouTube e Instagram.

## Privacidad

La extensión no recopila nada ni tiene servidores. Solo tiene acceso a `www.youtube.com` y `www.instagram.com`, y tus ajustes se quedan en tu navegador.

## Limitaciones

- Un Short es lo que YouTube marca como tal. Los videos normales de corta duración siguen apareciendo.
- En Instagram siguen apareciendo otros videos, como los que van dentro de un carrusel, y la flecha "siguiente" de una publicación abierta puede llevar a un reel.
- En ventanas angostas, el propio Instagram no muestra las cuentas que encuentra mientras escribes en Explorar. Agranda la ventana para buscar.
- Ambos sitios cambian sus páginas a menudo, así que algo podría reaparecer en una lista. Si te pasa, [abre un issue](https://github.com/nulfeis/remove-short-content/issues).
- Solo cubre los sitios de escritorio, no los sitios móviles ni las apps.

## Desarrollo

No hay dependencias ni paso de build. Las opciones se definen en `extension/src/platforms.js`, y el popup se genera a partir de esa lista.

```bash
npm test                    # Tests unitarios
npm run test:e2e            # Comprueba YouTube real en un perfil temporal del navegador
npm run test:e2e:instagram  # Lo mismo con lo que Instagram muestra sin cuenta
```

El inicio y Explorar de Instagram piden iniciar sesión, así que revísalos a mano. Las comprobaciones reales usan `brave` por defecto. Define `BROWSER_BIN` para usar otro navegador Chromium y `HEADED=1` para ver la ventana. Dependen de lo que sirva cada sitio, así que un fallo ocasional puede no ser un bug.

## Licencia

[MIT](LICENSE). El popup incluye la tipografía [Figtree](https://github.com/erikdkennedy/figtree), bajo la [SIL Open Font License](extension/fonts/OFL.txt).
