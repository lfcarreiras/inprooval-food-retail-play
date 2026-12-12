# Inprooval® Supermarket Play

Simulador operacional multi-posto em tempo real (**Next.js 15 + TypeScript + Tailwind CSS + Lucide Icons + Recharts**) com suporte para deploy na **Vercel** e persistência/tempo real em **Supabase**.

## Estrutura Principal

- `src/app/` — App Router (`layout.tsx`, `page.tsx`, estilos globais e impressão PDF).
- `src/components/` — `LoginScreen`, `HeaderBar`, `ControlTower`, `StationCockpits`, `LicenseModals`, `StationAlertsBanner`, `MockupReviewOverlay`.
- `src/hooks/useLeanLabEngine.ts` — Motor de simulação, regras de Ronda 1 vs. Ronda 2, telemetria e agentes autónomos.
- `src/data/catalog.ts` — Catálogo de 36 SKUs, 20 listas de compras, postos e questões de reflexão.
- `supabase/migrations/001_retail_play_schema.sql` — Esquema semântico multi-contexto, licenças, tempo real e políticas RLS.

## Deploy na Vercel (via GitHub)

1. Fazer push deste repositório para o GitHub.
2. Importar o repositório na Vercel com **Framework Preset: Next.js** e **Root Directory: `.`**.
3. Configurar as variáveis de ambiente definidas em `.env.example`.
4. Aplicar a migração `supabase/migrations/001_retail_play_schema.sql` no projeto Supabase.

## Desenvolvimento Local

```bash
npm install
npm run dev
```
