import "server-only";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { getCurrentUser } from "./auth";
import { db } from "./db";
import { fechaDesdeISO, hoyISO, indiceMes, isoDesdeFecha, mesActual, sumarMeses, type MesAnio } from "./fechas";
import { calcularIngreso } from "./ingresos";
import { normalizarConfigInicio } from "./inicio";
import { calcularProyeccion } from "./proyeccion";

// Todas las funciones exportadas resuelven el usuario de la sesión;
// nunca reciben un userId desde afuera.

const num = (d: { toNumber(): number } | null | undefined) => (d ? d.toNumber() : 0);

const aMes = (d: Date): MesAnio => ({ anio: d.getUTCFullYear(), mes: d.getUTCMonth() + 1 });

// Carga los ingresos del usuario con su estado calculado hasta `vistaHasta` (o el mes actual).
async function cargarIngresos(usuarioId: string, opciones: { ingresoId?: string; vistaHasta?: MesAnio } = {}) {
  const ingresos = await db.ingreso.findMany({
    where: { usuarioId, ...(opciones.ingresoId ? { id: opciones.ingresoId } : {}) },
    orderBy: { creadoEn: "asc" },
    include: {
      ajustes: true,
      cobros: { orderBy: [{ fecha: "desc" }, { creadoEn: "desc" }] },
    },
  });

  return ingresos.map((i) => {
    const estado = calcularIngreso(
      {
        desde: aMes(i.desde),
        hasta: i.hasta ? aMes(i.hasta) : null,
        montoMensual: num(i.montoMensual),
        ajustes: i.ajustes.map((a) => ({ anio: a.anio, mes: a.mes, monto: num(a.monto) })),
        cobros: i.cobros.map((c) => num(c.monto)),
      },
      opciones.vistaHasta,
    );
    return {
      id: i.id,
      nombre: i.nombre,
      montoMensual: num(i.montoMensual),
      desde: i.desde,
      hasta: i.hasta,
      cobros: i.cobros.map((c) => ({ id: c.id, fecha: c.fecha, monto: num(c.monto), nota: c.nota })),
      ...estado,
    };
  });
}

export type IngresoDetalle = Awaited<ReturnType<typeof cargarIngresos>>[number];

export async function getIngresos() {
  const user = await getCurrentUser();
  await io();
  return cargarIngresos(user.id);
}

// El detalle muestra también los próximos 3 meses.
export async function getIngreso(id: string) {
  const user = await getCurrentUser();
  await io();
  const [[ingreso], cantidad] = await Promise.all([
    cargarIngresos(user.id, { ingresoId: id, vistaHasta: sumarMeses(mesActual(), 3) }),
    db.ingreso.count({ where: { usuarioId: user.id } }),
  ]);
  if (!ingreso) notFound();
  return { ...ingreso, esUnico: cantidad === 1 };
}

// Suma en céntimos para no arrastrar errores de coma flotante.
const sumar = (montos: { monto: { toNumber(): number } }[]) =>
  montos.reduce((s, m) => s + Math.round(num(m.monto) * 100), 0) / 100;

// ---- Metas ----

export async function getMetas() {
  const user = await getCurrentUser();
  await io();
  const metas = await db.meta.findMany({
    where: { usuarioId: user.id },
    orderBy: [{ prioridad: "asc" }, { creadoEn: "asc" }],
    include: { aportes: { select: { monto: true } } },
  });
  return metas.map((m) => {
    const objetivo = num(m.montoObjetivo);
    const aportado = sumar(m.aportes);
    return {
      id: m.id,
      nombre: m.nombre,
      icono: m.icono,
      prioridad: m.prioridad,
      estado: m.estado,
      fechaObjetivo: m.fechaObjetivo,
      objetivo,
      aportado,
      falta: Math.max(0, Math.round((objetivo - aportado) * 100) / 100),
    };
  });
}

export async function getMeta(id: string) {
  const user = await getCurrentUser();
  await io();
  const [meta, plan] = await Promise.all([
    db.meta.findFirst({
      where: { id, usuarioId: user.id },
      include: {
        aportes: {
          orderBy: [{ fecha: "desc" }, { id: "desc" }],
          include: { pago: { select: { id: true, descripcion: true } } },
        },
      },
    }),
    db.planAhorro.findUnique({ where: { usuarioId: user.id }, select: { ahorroActual: true } }),
  ]);
  if (!meta) notFound();
  const objetivo = num(meta.montoObjetivo);
  const aportado = sumar(meta.aportes);
  return {
    libre: num(plan?.ahorroActual),
    id: meta.id,
    nombre: meta.nombre,
    icono: meta.icono,
    prioridad: meta.prioridad,
    estado: meta.estado,
    fechaObjetivo: meta.fechaObjetivo,
    notas: meta.notas,
    objetivo,
    aportado,
    falta: Math.max(0, Math.round((objetivo - aportado) * 100) / 100),
    aportes: meta.aportes.map((a) => ({
      id: a.id,
      fecha: a.fecha,
      monto: num(a.monto),
      nota: a.nota,
      pago: a.pago,
    })),
  };
}

// ---- Deudas ----

type ConMonto = { monto: { toNumber(): number } };

// Saldo de una deuda: monto inicial + aumentos − abonos.
function saldoDeuda(d: ConMonto & { abonos: ConMonto[]; aumentos: ConMonto[] }) {
  const total = Math.round((num(d.monto) + sumar(d.aumentos)) * 100) / 100;
  const abonado = sumar(d.abonos);
  return { total, abonado, pendiente: Math.max(0, Math.round((total - abonado) * 100) / 100) };
}

// ---- Ahorros: cuentas que se llevan aparte (PEYA, detracciones...) ----

async function cargarCuentas(usuarioId: string, cuentaId?: string) {
  const cuentas = await db.cuenta.findMany({
    where: { usuarioId, ...(cuentaId ? { id: cuentaId } : {}) },
    orderBy: { creadoEn: "asc" },
    include: { movimientos: { orderBy: [{ fecha: "desc" }, { creadoEn: "desc" }] } },
  });
  const hoy = mesActual();

  return cuentas.map((c) => {
    let saldo = 0;
    let entroEsteMes = 0;
    for (const m of c.movimientos) {
      const cents = Math.round(num(m.monto) * 100);
      if (m.tipo === "ENTRADA") {
        saldo += cents;
        const mes = aMes(m.fecha);
        if (mes.anio === hoy.anio && mes.mes === hoy.mes) entroEsteMes += cents;
      } else {
        saldo -= cents;
      }
    }
    return {
      id: c.id,
      nombre: c.nombre,
      banco: c.banco,
      saldo: saldo / 100,
      entroEsteMes: entroEsteMes / 100,
      ultimo: c.movimientos[0]?.fecha ?? null,
      movimientos: c.movimientos.map((m) => ({
        id: m.id,
        tipo: m.tipo,
        monto: num(m.monto),
        fecha: m.fecha,
        nota: m.nota,
        aLibre: m.aLibre,
      })),
    };
  });
}

export async function getCuentas() {
  const user = await getCurrentUser();
  await io();
  return cargarCuentas(user.id);
}

export async function getCuenta(id: string) {
  const user = await getCurrentUser();
  await io();
  const [cuenta] = await cargarCuentas(user.id, id);
  if (!cuenta) notFound();
  return cuenta;
}

export async function getDeudas() {
  const user = await getCurrentUser();
  await io();
  const deudas = await db.deuda.findMany({
    where: { usuarioId: user.id },
    orderBy: [{ fechaLimite: { sort: "asc", nulls: "last" } }, { fecha: "asc" }],
    include: { abonos: { select: { monto: true } }, aumentos: { select: { monto: true } } },
  });
  return deudas.map((d) => {
    const { total, abonado, pendiente } = saldoDeuda(d);
    return {
      id: d.id,
      tipo: d.tipo,
      contraparte: d.contraparte,
      descripcion: d.descripcion,
      fecha: d.fecha,
      fechaLimite: d.fechaLimite,
      monto: total,
      abonado,
      pendiente,
    };
  });
}

export async function getDeuda(id: string) {
  const user = await getCurrentUser();
  await io();
  const [deuda, plan] = await Promise.all([
    db.deuda.findFirst({
      where: { id, usuarioId: user.id },
      include: {
        abonos: {
          orderBy: [{ fecha: "desc" }, { id: "desc" }],
          include: { pago: { select: { id: true, descripcion: true } } },
        },
        aumentos: { orderBy: [{ fecha: "desc" }, { creadoEn: "desc" }] },
      },
    }),
    db.planAhorro.findUnique({ where: { usuarioId: user.id }, select: { ahorroActual: true } }),
  ]);
  if (!deuda) notFound();
  const { total, abonado, pendiente } = saldoDeuda(deuda);
  return {
    libre: num(plan?.ahorroActual),
    id: deuda.id,
    tipo: deuda.tipo,
    contraparte: deuda.contraparte,
    descripcion: deuda.descripcion,
    fecha: deuda.fecha,
    fechaLimite: deuda.fechaLimite,
    montoInicial: num(deuda.monto),
    monto: total,
    abonado,
    pendiente,
    aumentos: deuda.aumentos.map((a) => ({
      id: a.id,
      fecha: a.fecha,
      monto: num(a.monto),
      nota: a.nota,
      movioLibre: a.movioLibre,
    })),
    abonos: deuda.abonos.map((a) => ({
      id: a.id,
      fecha: a.fecha,
      monto: num(a.monto),
      nota: a.nota,
      pago: a.pago,
    })),
  };
}

// ---- Proyección ----

export async function getPlan() {
  const user = await getCurrentUser();
  await io();
  const plan = await db.planAhorro.findUnique({ where: { usuarioId: user.id } });
  return { ahorroActual: num(plan?.ahorroActual), gastoMensual: num(plan?.gastoMensual) };
}

// Sin `hasta`, proyecta hasta la fecha objetivo más lejana de tus metas (o 5 meses, como el Excel).
export async function getProyeccion(hasta?: MesAnio) {
  const user = await getCurrentUser();
  await io();
  const [plan, metas, deudas, ingresosBase] = await Promise.all([
    db.planAhorro.findUnique({ where: { usuarioId: user.id } }),
    db.meta.findMany({
      where: { usuarioId: user.id, estado: "ACTIVA" },
      orderBy: [{ prioridad: "asc" }, { creadoEn: "asc" }],
      include: { aportes: { select: { monto: true } } },
    }),
    db.deuda.findMany({
      where: { usuarioId: user.id },
      include: { abonos: { select: { monto: true } }, aumentos: { select: { monto: true } } },
    }),
    db.ingreso.count({ where: { usuarioId: user.id } }),
  ]);

  const desde = mesActual();
  // Solo cuentan las metas que aún tienen saldo pendiente.
  const fechas = metas.flatMap((m) =>
    m.fechaObjetivo && num(m.montoObjetivo) > sumar(m.aportes) ? [{ anio: m.fechaObjetivo.getUTCFullYear(), mes: m.fechaObjetivo.getUTCMonth() + 1 }] : [],
  );
  const masLejana = fechas.sort((a, b) => indiceMes(b) - indiceMes(a))[0];
  const porDefecto = masLejana && indiceMes(masLejana) > indiceMes(desde) ? masLejana : sumarMeses(desde, 4);
  const limite = hasta && indiceMes(hasta) >= indiceMes(desde) ? hasta : porDefecto;

  // Ingreso por cobrar de cada mes del plazo, sumando todos los ingresos.
  const ingresos = ingresosBase > 0 ? await cargarIngresos(user.id, { vistaHasta: limite }) : [];
  const cantidad = indiceMes(limite) - indiceMes(desde) + 1;
  const ingresosPorMes = Array.from({ length: cantidad }, (_, i) => {
    const mes = sumarMeses(desde, i);
    const cents = ingresos.reduce(
      (t, ing) => t + Math.round((ing.meses.find((m) => m.anio === mes.anio && m.mes === mes.mes)?.falta ?? 0) * 100),
      0,
    );
    return cents / 100;
  });
  const porCobrarVencido = ingresos.reduce((t, ing) => t + Math.round(ing.porCobrarVencido * 100), 0) / 100;

  const pendiente = (tipo: "DEBO" | "ME_DEBEN") =>
    deudas
      .filter((d) => d.tipo === tipo)
      .reduce((s, d) => s + Math.round(saldoDeuda(d).pendiente * 100), 0) / 100;

  const input = {
    ahorroActual: num(plan?.ahorroActual),
    gastoMensual: num(plan?.gastoMensual),
    porCobrarVencido,
    ingresosPorMes,
    tieneIngresos: ingresos.length > 0,
    meDeben: pendiente("ME_DEBEN"),
    debo: pendiente("DEBO"),
    metas: metas
      .map((m) => ({
        id: m.id,
        nombre: m.nombre,
        separado: sumar(m.aportes),
        falta: Math.max(0, Math.round((num(m.montoObjetivo) - sumar(m.aportes)) * 100) / 100),
      }))
      .filter((m) => m.falta > 0),
    desde,
    hasta: limite,
  };
  return { ...input, porDefecto, ...calcularProyeccion(input) };
}

// ---- Pagos realizados ----

export async function getPagos(filtro: { anio: number; mes: number; categoriaId?: string }) {
  const user = await getCurrentUser();
  await io();
  const desde = new Date(Date.UTC(filtro.anio, filtro.mes - 1, 1));
  const hasta = new Date(Date.UTC(filtro.anio, filtro.mes, 1));

  const [pagos, categorias, porCategoria] = await Promise.all([
    db.pago.findMany({
      where: {
        usuarioId: user.id,
        fecha: { gte: desde, lt: hasta },
        ...(filtro.categoriaId ? { categoriaId: filtro.categoriaId } : {}),
      },
      orderBy: [{ fecha: "desc" }, { creadoEn: "desc" }],
      include: {
        categoria: { select: { nombre: true, icono: true } },
        aporte: { select: { meta: { select: { nombre: true } } } },
        abono: { select: { deuda: { select: { contraparte: true } } } },
      },
    }),
    db.categoria.findMany({ where: { usuarioId: user.id }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true, icono: true } }),
    // Todo el mes, sin el filtro: cuánto va en cada categoría.
    db.pago.groupBy({
      by: ["categoriaId"],
      where: { usuarioId: user.id, fecha: { gte: desde, lt: hasta } },
      _sum: { monto: true },
    }),
  ]);
  const gastado = new Map(porCategoria.map((g) => [g.categoriaId, num(g._sum.monto)]));

  return {
    categorias: categorias.map((c) => ({ ...c, gastado: gastado.get(c.id) ?? 0 })),
    total: pagos.reduce((s, p) => s + Math.round(num(p.monto) * 100), 0) / 100,
    pagos: pagos.map((p) => ({
      id: p.id,
      descripcion: p.descripcion,
      fecha: p.fecha,
      monto: num(p.monto),
      metodo: p.metodo,
      categoria: p.categoria,
      tieneVoucher: Boolean(p.voucherKey),
      vinculo: p.aporte ? `Meta: ${p.aporte.meta.nombre}` : p.abono ? `Deuda: ${p.abono.deuda.contraparte}` : null,
    })),
  };
}

export async function getPago(id: string) {
  const user = await getCurrentUser();
  await io();
  const pago = await db.pago.findFirst({
    where: { id, usuarioId: user.id },
    include: {
      categoria: { select: { id: true, nombre: true, icono: true } },
      aporte: { select: { meta: { select: { id: true, nombre: true } } } },
      abono: { select: { deuda: { select: { id: true, contraparte: true } } } },
    },
  });
  if (!pago) notFound();
  return {
    id: pago.id,
    descripcion: pago.descripcion,
    fecha: pago.fecha,
    monto: num(pago.monto),
    metodo: pago.metodo,
    categoria: pago.categoria,
    voucherTipo: pago.voucherKey ? pago.voucherTipo : null,
    meta: pago.aporte?.meta ?? null,
    deuda: pago.abono?.deuda ?? null,
  };
}

// Lo que el formulario de pago necesita para sus listas de opciones.
export async function getOpcionesPago() {
  const user = await getCurrentUser();
  await io();
  const [categorias, metas, deudas] = await Promise.all([
    db.categoria.findMany({ where: { usuarioId: user.id }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true, icono: true } }),
    db.meta.findMany({
      where: { usuarioId: user.id, estado: "ACTIVA" },
      orderBy: [{ prioridad: "asc" }, { creadoEn: "asc" }],
      select: { id: true, nombre: true, montoObjetivo: true, aportes: { select: { monto: true } } },
    }),
    db.deuda.findMany({
      where: { usuarioId: user.id, tipo: "DEBO" },
      orderBy: { fecha: "asc" },
      select: { id: true, contraparte: true, monto: true, abonos: { select: { monto: true } }, aumentos: { select: { monto: true } } },
    }),
  ]);

  return {
    categorias,
    metas: metas.map((m) => ({
      id: m.id,
      nombre: m.nombre,
      falta: Math.max(0, num(m.montoObjetivo) - m.aportes.reduce((s, a) => s + num(a.monto), 0)),
    })),
    deudas: deudas.map((d) => ({
      id: d.id,
      nombre: d.contraparte,
      falta: saldoDeuda(d).pendiente,
    })),
  };
}

// Lo que te deben de meses pasados y el próximo pago (el primer mes, desde el actual, que falta cobrar).
function resumenSueldo(ingresos: IngresoDetalle[]) {
  const teDeben = ingresos.reduce((t, i) => t + Math.round(i.porCobrarVencido * 100), 0) / 100;
  const pendientes = ingresos.flatMap((i) => i.meses.filter((m) => !m.vencido && m.falta > 0));
  const primero = pendientes.sort((a, b) => indiceMes(a) - indiceMes(b))[0];
  const proximo = primero
    ? {
        anio: primero.anio,
        mes: primero.mes,
        monto:
          pendientes
            .filter((m) => m.anio === primero.anio && m.mes === primero.mes)
            .reduce((t, m) => t + Math.round(m.falta * 100), 0) / 100,
      }
    : null;

  // Fila de meses del ingreso principal: los últimos 6 hasta el actual y el siguiente.
  const hoy = indiceMes(mesActual());
  const meses = (ingresos[0]?.meses ?? [])
    .filter((m) => indiceMes(m) >= hoy - 5 && indiceMes(m) <= hoy + 1)
    .map((m) => ({
      anio: m.anio,
      mes: m.mes,
      esperado: m.esperado,
      recibido: m.recibido,
      falta: m.falta,
      vencido: m.vencido,
      actual: m.actual,
    }));
  return { teDeben, proximo, meses };
}

// Qué tarjetas ver en el inicio y cómo; si nunca lo configuró, la configuración por defecto.
export async function getConfigInicio() {
  const user = await getCurrentUser();
  await io();
  const u = await db.usuario.findUnique({ where: { id: user.id }, select: { configInicio: true } });
  return normalizarConfigInicio(u?.configInicio);
}

export async function getResumen(opciones: { pagos?: number } = {}) {
  const user = await getCurrentUser();
  // Prisma y el cálculo por fecha leen valores que cambian por petición.
  await io();

  const [plan, metas, deudas, ingresos, ultimosPagos, cuentas] = await Promise.all([
    db.planAhorro.findUnique({ where: { usuarioId: user.id } }),
    db.meta.findMany({
      where: { usuarioId: user.id, estado: "ACTIVA" },
      orderBy: [{ prioridad: "asc" }, { creadoEn: "asc" }],
      include: { aportes: { select: { monto: true } } },
    }),
    db.deuda.findMany({
      where: { usuarioId: user.id },
      include: { abonos: { select: { monto: true } }, aumentos: { select: { monto: true } } },
    }),
    // Se calcula un año hacia adelante solo para encontrar el próximo pago pendiente.
    cargarIngresos(user.id, { vistaHasta: sumarMeses(mesActual(), 12) }),
    db.pago.findMany({
      where: { usuarioId: user.id },
      orderBy: [{ fecha: "desc" }, { creadoEn: "desc" }],
      take: opciones.pagos ?? 5,
      include: { categoria: { select: { nombre: true, icono: true } } },
    }),
    cargarCuentas(user.id),
  ]);

  const pendiente = (d: (typeof deudas)[number]) =>
    saldoDeuda(d).pendiente;

  // Deudas con fecha que ya venció o vence en los próximos 7 días.
  const hoy = hoyISO();
  const enUnaSemana = isoDesdeFecha(new Date(fechaDesdeISO(hoy).getTime() + 7 * 24 * 60 * 60 * 1000));
  const deudasPorAtender = deudas
    .flatMap((d) => (d.fechaLimite ? [{ d, limite: d.fechaLimite, iso: isoDesdeFecha(d.fechaLimite) }] : []))
    .filter(({ d, iso }) => iso <= enUnaSemana && pendiente(d) > 0)
    .sort((a, b) => a.iso.localeCompare(b.iso))
    .map(({ d, limite, iso }) => ({
      id: d.id,
      tipo: d.tipo,
      contraparte: d.contraparte,
      pendiente: pendiente(d),
      fechaLimite: limite,
      vencida: iso < hoy,
    }));

  return {
    user,
    ahorroActual: num(plan?.ahorroActual),
    metas: metas.map((m) => ({
      id: m.id,
      nombre: m.nombre,
      icono: m.icono,
      objetivo: num(m.montoObjetivo),
      aportado: m.aportes.reduce((s, a) => s + num(a.monto), 0),
    })),
    deudasPorAtender,
    debo: deudas.filter((d) => d.tipo === "DEBO").reduce((s, d) => s + pendiente(d), 0),
    meDeben: deudas.filter((d) => d.tipo === "ME_DEBEN").reduce((s, d) => s + pendiente(d), 0),
    ingresos: ingresos.map((i) => ({
      id: i.id,
      nombre: i.nombre,
      montoMensual: i.montoMensual,
      porCobrarVencido: i.porCobrarVencido,
      porCobrarMesActual: i.porCobrarMesActual,
      mesesVencidos: i.meses.filter((m) => m.vencido && m.falta > 0).map((m) => m.mes),
    })),
    sueldo: resumenSueldo(ingresos),
    cuentas: cuentas.map((c) => ({ id: c.id, nombre: c.nombre, banco: c.banco, saldo: c.saldo, entroEsteMes: c.entroEsteMes })),
    ultimosPagos: ultimosPagos.map((p) => ({
      id: p.id,
      descripcion: p.descripcion,
      fecha: p.fecha,
      monto: num(p.monto),
      categoria: p.categoria?.nombre ?? null,
      icono: p.categoria?.icono ?? null,
    })),
  };
}
