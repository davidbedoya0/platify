# Platify — Finanzas Personales PWA

App de finanzas personales mobile-first. PWA instalable en Android/iOS y navegador de escritorio.

## Stack

- **Frontend**: React 18 + Vite + React Router v6
- **Estilos**: Tailwind CSS 4 (dark mode nativo)
- **Gráficos**: Recharts
- **Íconos**: lucide-react
- **Backend/DB**: Supabase (PostgreSQL + API REST + Auth)
- **PWA**: vite-plugin-pwa
- **Moneda**: Pesos colombianos (COP)

## Setup

### 1. Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com)
2. Ve al **SQL Editor** y ejecuta el contenido de `supabase-schema.sql`
3. Copia tu **Project URL** y **anon public key** desde Settings > API

### 2. Variables de entorno

```bash
cp .env.example .env
```

Edita `.env` con tus credenciales de Supabase:

```
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=eyJtu-key...
```

### 3. Instalar dependencias

```bash
npm install
```

### 4. Desarrollo

```bash
npm run dev
```

Abre http://localhost:5173

### 5. Build para producción

```bash
npm run build
```

Los archivos quedan en `dist/`.

## Deploy en Vercel

1. Conecta tu repo en [vercel.com](https://vercel.com)
2. Framework Preset: **Vite**
3. Agrega las variables de entorno (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`)
4. Deploy

## Instalar como PWA en celular

### Android (Chrome)
1. Abre la URL de la app en Chrome
2. Toca el menú (tres puntos) > "Instalar app" o "Agregar a pantalla de inicio"

### iOS (Safari)
1. Abre la URL en Safari
2. Toca el botón compartir > "Agregar a pantalla de inicio"

## Módulos

| Módulo | Ruta | Descripción |
|--------|------|-------------|
| Dashboard | `/` | Balance, stats del mes, gráficos |
| Registro | `/add/:type` | Gasto, ingreso, transferencia |
| Historial | `/history` | Transacciones con filtros |
| Cuentas | `/accounts` | Cuentas y balances |
| Ingresos | `/incomes` | Fuentes de ingreso |
| Gastos fijos | `/fixed-expenses` | Gastos recurrentes |
| Deudas | `/debts` | Deudas y planes de pago |
| Metas de ahorro | `/savings` | Objetivos de ahorro |
| Inversiones | `/investments` | Portafolio de inversiones |
| Presupuestos | `/budgets` | Planificación mensual |
| Configuración | `/settings` | Categorías, exportar CSV |
