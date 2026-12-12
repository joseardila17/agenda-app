# Agenda

Agenda es una app movil hecha con Expo y React Native para gestionar eventos, categorias, plantillas, tareas, recordatorios, papelera y sincronizacion con Supabase.

## Configuración inicial (Supabase)

La app necesita un proyecto de Supabase. Sin él, la app muestra un aviso de "Falta configurar Supabase".

1. Crea un proyecto gratuito en [supabase.com](https://supabase.com).
2. En **SQL Editor**, pega y ejecuta el contenido de `supabase/agenda_events.sql` (crea tablas, políticas y funciones).
3. Copia `.env.example` a `.env.local` y rellena:
   - `EXPO_PUBLIC_SUPABASE_URL` (Project Settings > API > Project URL)
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY` (Project Settings > API > anon public key)
4. Reinicia Expo con la caché limpia: `npx expo start --clear`.

`.env.local` está en `.gitignore`; no subas nunca tus claves al repositorio.

## Desarrollo

Requisitos: Node.js 20 o superior y la app Expo Go (o un emulador).

Instalar dependencias:

```bash
npm install
```

Arrancar Expo:

```bash
npm start
```

Abrir por plataforma:

```bash
npm run android
npm run ios
npm run web
```

## Verificacion

Antes de considerar una mejora lista:

```bash
npm run preflight
```

Este comando ejecuta:

- TypeScript sin emitir archivos.
- Lint de Expo.
- Export web de comprobacion.

## Builds

La configuracion de EAS esta en `eas.json`.

Build interno de Android:

```bash
npx eas build --profile preview --platform android
```

Build interno de iOS:

```bash
npx eas build --profile preview --platform ios
```

Build de produccion:

```bash
npx eas build --profile production --platform all
```

## Uso privado sin tienda

Para usar la app sin App Store ni Google Play, se puede publicar como web/PWA:

```bash
npm run build:web
```

El resultado sale en `dist`.

Guia interna:

```bash
docs/free-private-deployment.md
```

Guia de Vercel:

```bash
docs/vercel-deployment.md
```

## Base de datos

El esquema principal de Supabase esta en:

```bash
supabase/agenda_events.sql
```

## Lanzamiento

La checklist de beta y tienda vive en:

```bash
docs/launch-readiness.md
```
