# Web pública de Alarma Retos

Sitio estático bilingüe (es/en) publicado en GitHub Pages:

- Producción: https://eliasdelcastillo04.github.io/despertate/
- Privacidad: https://eliasdelcastillo04.github.io/despertate/privacy.html
- Soporte: https://eliasdelcastillo04.github.io/despertate/support.html
- Términos: https://eliasdelcastillo04.github.io/despertate/terms.html

## Estructura

```
site/
  index.html              Landing con storytelling y demos interactivas
  privacy.html            Política de privacidad (es/en) con índice
  support.html            Soporte + FAQ con buscador y filtros
  terms.html              Términos de uso (es/en) con índice
  404.html                Página 404 autocontenida (estilos inline)
  styles.css              Todo el CSS (tema navy/naranja + animaciones)
  app.js                  Idioma, reveal, tabs, demos, FAQ, CTA móvil
  manifest.webmanifest    Manifest de la web
  robots.txt / sitemap.xml
  favicon.ico
  assets/
    favicon.svg
    apple-touch-icon.png  180x180
    og-image.png          1200x630 (Open Graph / Twitter)
scripts/
  build-site.sh           Copia site/ -> _site/ y versiona los assets con hash
  check-site.mjs          QA estática + headless Chrome (127+ checks)
.github/workflows/pages.yml  Build + QA + deploy a GitHub Pages
```

## Editar contenido

- Los textos bilingües usan `data-es="..."` y `data-en="..."` (elementos puntuales) o bloques `data-lang="es"/"en"` (secciones completas).
- Si cambias un icono SVG, dale siempre `width`, `height`, `focusable="false"` y `aria-hidden="true"`.
- No enlaces `styles.css`/`app.js` a mano con hashes: el build los reemplaza en `_site/`.
- Email de contacto actual: `eliasdc100@gmail.com` (aparece en `privacy.html`, `support.html`, `terms.html` y el footer). Si cambia, reemplazarlo en las 4 páginas.

## Probar y publicar

```bash
# Requiere Chrome o Chromium instalado (o CHROME_PATH=/ruta/a/chrome)
node scripts/check-site.mjs   # construye _site/ y ejecuta todos los checks

# Deploy: push a main que toque site/ o el workflow
git add site scripts .github/workflows/pages.yml
git commit -m "feat(site): ..."
git push origin main
```

El workflow de GitHub Pages ejecuta `scripts/build-site.sh` y `scripts/check-site.mjs` antes de subir el artefacto: si un check falla, no se publica.

## Cuando la app salga en la App Store

1. Reemplazar en `site/` los botones/CTA “Próximamente en App Store” (`.btn-primary[aria-disabled="true"]`, `.mobile-cta`, `.cta-band`) por enlaces reales `https://apps.apple.com/app/idXXXXXXXX`.
2. Añadir la sección de capturas reales y actualizar `og-image.png` si cambia el mensaje.
3. Actualizar fechas de “Última actualización” en `privacy.html` y `terms.html`.

## Identidad visual

El sitio sigue el lenguaje editorial de `eliasdelcastillo.com`:

- **Modo claro:** marfil cálido `#f7f4ee`, superficies `#fdfcf9`, azul Oxford `#182b49` y bronce `#8f7045`.
- **Modo oscuro:** obsidiana `#0b0c0e`, marfil `#f4f1ea` y champagne `#c5a572`.
- **Tipografía:** Archivo variable (400–800) autoalojada en `site/assets/fonts/archivo-latin.woff2` (sin peticiones externas).
- **Componentes:** botones pill en mayúsculas con tracking, tarjetas bento con borde fino y sombra suave, etiquetas eyebrow con hairline, wordmark gigante en el footer.
- **Tema claro/oscuro:** botón sol/luna en el header; se guarda en `localStorage['alarma-theme']` y se aplica antes del primer pintado con el script inline del `<head>`.
- **Iconos y OG:** `favicon.svg`, `apple-touch-icon.png`, `favicon.ico` y `og-image.png` usan la misma paleta navy/bronce.

## Detalles técnicos

- Los assets se versionan por contenido (sha256 corto) para evitar que un HTML nuevo use CSS/JS en caché de GitHub Pages (`max-age=600`).
- Sin cookies, sin analítica, sin fuentes ni scripts externos. El idioma se guarda en `localStorage` y se refleja en `?lang=en` con `history.replaceState`; el tema se guarda en `localStorage['alarma-theme']`.
- Las demos interactivas (cálculo, agitar, memoria, toques, mantener) no guardan datos ni programan alarmas; en iPhone el reto “Agitar” puede pedir permiso de movimiento para usar el sensor real.
- Accesibilidad: `prefers-reduced-motion` desactiva autoplay y animaciones; las demos usan botones nativos y `aria-live` para resultados.
