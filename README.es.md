<img src="extension/icons/128.png" alt="" width="64">

# Remove Short Content

**Recupera tu atención.** Una extensión de navegador que elimina los Shorts de YouTube en tu computador y te permite apagar otras distracciones.

[Read in English](README.md)

**Antes**

<img src="docs/youtube-before-es.jpg" alt="Inicio de YouTube con miniaturas grandes y una fila de Shorts">

**Después**

<img src="docs/youtube-after-es.jpg" alt="La misma página con la extensión: sin Shorts y con los videos en una lista con canal, título y duración">

*Capturas reales de la misma página de YouTube, sin iniciar sesión. La segunda tiene activadas "Ocultar Shorts" y "Ocultar miniaturas".*

## Qué hace

Los Shorts desaparecen del inicio, la búsqueda, los canales, el menú lateral y las recomendaciones. Si alguien te envía un enlace a un Short, se abre en el reproductor normal: puedes ver ese video, sin el scroll infinito.

Haz clic en el ícono de la extensión para elegir qué ocultar. Los cambios se aplican al instante. En el engranaje puedes activar el modo oscuro y elegir el idioma, español o inglés.

<img src="docs/popup-light-es.png" alt="Popup de la extensión en modo claro: 1 de 5 ocultos, con un interruptor para cada opción de YouTube" width="300"> <img src="docs/popup-dark-es.png" alt="El mismo popup en modo oscuro" width="300">

| Opción | Por defecto | Efecto |
|---|---|---|
| Ocultar Shorts | Activada | Oculta los Shorts y abre sus enlaces en el reproductor normal |
| Ocultar miniaturas | Desactivada | Convierte los videos en una lista con canal, título y duración |
| Ocultar feed de inicio | Desactivada | Oculta los videos de la página de inicio |
| Ocultar recomendados | Desactivada | Oculta las recomendaciones junto a un video |
| Ocultar comentarios | Desactivada | Oculta los comentarios de un video |

## Instalación

Funciona en Brave, Chrome, Edge y otros navegadores Chromium, desde la versión 120. No está en la Chrome Web Store, así que se carga a mano:

1. Descarga este repositorio con **Code → Download ZIP** y descomprímelo, o clónalo.
2. Abre `brave://extensions`, `chrome://extensions` o `edge://extensions`.
3. Activa el **Modo de desarrollador**.
4. Haz clic en **Cargar descomprimida** y selecciona la carpeta `extension`.

No muevas ni borres la carpeta, porque el navegador carga la extensión desde ahí.

**Para actualizar:** reemplaza los archivos por los de la nueva versión o ejecuta `git pull`. Luego pulsa el botón de recargar en la tarjeta de la extensión y actualiza tus pestañas de YouTube.

## Privacidad

La extensión no recopila nada ni tiene servidores. Solo tiene acceso a `www.youtube.com`, y tus ajustes se quedan en tu navegador.

## Limitaciones

- Un Short es lo que YouTube marca como tal. Los videos normales de corta duración siguen apareciendo.
- YouTube cambia sus páginas a menudo, así que algo podría reaparecer en una lista. Si te pasa, [abre un issue](https://github.com/nulfeis/remove-short-content/issues).
- Solo cubre el sitio de escritorio, no el sitio móvil ni las apps.

## Próximos pasos

- Instagram: ocultar Reels e historias.

## Desarrollo

No hay dependencias ni paso de build. Las opciones se definen en `extension/src/platforms.js`, y el popup se genera a partir de esa lista.

```bash
npm test          # Tests unitarios
npm run test:e2e  # Comprueba YouTube real en un perfil temporal del navegador
```

La comprobación real usa `brave` por defecto. Define `BROWSER_BIN` para usar otro navegador Chromium y `HEADED=1` para ver la ventana. Depende de lo que sirva YouTube, así que un fallo ocasional puede no ser un bug.

## Licencia

[MIT](LICENSE). El popup incluye la tipografía [Figtree](https://github.com/erikdkennedy/figtree), bajo la [SIL Open Font License](extension/fonts/OFL.txt).
