# IronTrack 6D – despliegue

Es una app estática (carpeta `dist/`), sin servidor. Necesita HTTPS para poder instalarse como PWA.

## Opción A – Netlify Drop (la más rápida, sin cuenta de Git)
1. `npm install && npm run build`
2. Entra en https://app.netlify.com/drop y arrastra la carpeta `dist/`.
3. Abre la URL que te da en el móvil.

## Opción B – GitHub Pages
1. Sube el proyecto a un repo de GitHub.
2. `npm run build` y publica `dist/` (p. ej. `npx gh-pages -d dist`) o usa una GitHub Action.
3. Activa Pages sobre esa rama. (`base: './'` ya está configurado, funciona en subrutas.)

## Opción C – Vercel / Cloudflare Pages
Importa el repo: build `npm run build`, directorio de salida `dist`.

## Instalar en el móvil
- **Android (Chrome):** menú ⋮ → «Instalar aplicación» / «Añadir a pantalla de inicio».
- **iPhone (Safari):** botón Compartir → «Añadir a pantalla de inicio».
Tras la primera visita funciona sin conexión. Tus datos viven en el navegador del dispositivo: exporta un respaldo JSON desde Ajustes con regularidad.

## Desarrollo
`npm run dev` (desarrollo) · `npm run build` · `npm run preview`
