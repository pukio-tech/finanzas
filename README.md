# Finanzas

App personal para llevar tu plata: cuánto tienes libre, qué te deben de tu sueldo, tus metas, ahorros, deudas y pagos. Está pensada para usarse como app en el celular (se puede instalar desde el navegador) y también en la web de escritorio, con el mismo diseño. Montos en soles.

## Qué puedes hacer

- **Inicio:** tu dinero libre, lo pendiente por cobrar o pagar, tu sueldo, metas y últimos pagos. Eliges qué ver y en qué orden desde Personalizar.
- **Anotar (+):** registra un pago, un cobro, un aporte a una meta, una entrada a tus ahorros o una deuda desde cualquier pestaña.
- **Pagos:** historial por mes y categoría, con foto o PDF del voucher.
- **Metas:** cuánto llevas, cuánto falta y cuánto separar al mes para llegar a la fecha.
- **Mi plata:** el total de lo que tienes y el acceso a las secciones de abajo.
  - **Ingresos:** tu sueldo mes a mes; cada cobro se descuenta del mes más antiguo que falta.
  - **Ahorros:** cuentas aparte, con entradas y salidas manuales. No se mezclan con el sueldo ni el dinero libre.
  - **Deudas:** lo que debes y lo que te deben, con abonos y aumentos.
  - **Proyección:** cuánto tendrás en los próximos meses y si te alcanza para tus metas.

Al anotar un movimiento, la app muestra cómo quedarían tus saldos antes de guardar. Sigue el tema claro u oscuro del sistema.

## Tecnología

Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, Prisma 7 con PostgreSQL, sesiones con iron-session y vouchers en S3 o compatible.

## Instalación

Necesitas Node.js y una base de datos PostgreSQL vacía.

1. Instala las dependencias (también genera el cliente de Prisma):

   ```bash
   npm install
   ```

2. Copia `.env.example` como `.env` y completa los valores. Para entrar a la app bastan `DATABASE_URL`, `SESSION_PASSWORD` y `APP_URL`; los de S3 son para los vouchers y los de SMTP para recuperar la contraseña.

3. Crea las tablas:

   ```bash
   npx prisma migrate deploy
   ```

4. Inicia la app en [http://localhost:3000](http://localhost:3000) y crea tu cuenta en `/registro`:

   ```bash
   npm run dev
   ```

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compila para producción |
| `npm start` | Sirve la versión compilada |
| `npm run lint` | Revisa el código con ESLint |
| `npm run db:migrate` | Crea y aplica una migración en desarrollo |
| `npm run db:generate` | Regenera el cliente de Prisma |
| `npm run importar-excel` | Importa datos desde un Excel (ver `scripts/importar-excel.ts`) |

## Estructura

- `app/(app)`: pantallas con sesión iniciada. Cada sección tiene su lista, detalle, formulario y acciones.
- `app/(auth)`: entrar, registrarse y recuperar la contraseña.
- `components`: piezas compartidas, como la hoja inferior (`sheet.tsx`), la barra de acciones (`action-bar.tsx`) y el formulario de movimientos (`movimiento-form.tsx`).
- `lib`: consultas (`data.ts`), cálculo de ingresos y proyección, validación y sesión.
- `prisma`: esquema y migraciones.

En escritorio, las hojas se abren como ventanas centradas y las acciones pasan junto al título. El corte entre celular y escritorio es `md` (768 px).
