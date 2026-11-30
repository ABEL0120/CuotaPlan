export const round2 = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

export const formatMoney = (value) =>
  new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(round2(value));

export const parseIsoDate = (iso) => {
  if (!iso || typeof iso !== "string") return null;
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
};

export const toIsoDate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const formatShortDate = (iso) => {
  const date = parseIsoDate(iso);
  if (!date) return iso || "";
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

export const sumarDiasIso = (iso, dias) => {
  const date = parseIsoDate(iso);
  if (!date) return iso || "";
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate() + dias);
  return toIsoDate(copy);
};

export const calcularDiasHasta = (fechaDestinoIso, fechaReferencia = new Date()) => {
  const destino = parseIsoDate(fechaDestinoIso);
  if (!destino) return null;
  const ref = new Date(
    fechaReferencia.getFullYear(),
    fechaReferencia.getMonth(),
    fechaReferencia.getDate(),
  );
  const diffMs = destino.getTime() - ref.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
};

export const formatearDiasRelativos = (dias) => {
  if (dias === null || dias === undefined) return "";
  if (dias === 0) return "Hoy";
  if (dias === 1) return "Mañana";
  if (dias === -1) return "Ayer";
  if (dias > 1) return `En ${dias} días`;
  return `Hace ${Math.abs(dias)} días`;
};

export const generarFechasQuincena = (fechaInicioIso, fechaLimiteIso) => {
  const inicio = parseIsoDate(fechaInicioIso);
  const limite = parseIsoDate(fechaLimiteIso);
  if (!inicio || !limite || inicio > limite) return [];

  const fechas = [];
  let year = inicio.getFullYear();
  let month = inicio.getMonth();
  const endYear = limite.getFullYear();
  const endMonth = limite.getMonth();

  while (year < endYear || (year === endYear && month <= endMonth)) {
    const q15 = new Date(year, month, 15);
    if (q15 >= inicio && q15 <= limite) {
      fechas.push(toIsoDate(q15));
    }

    const lastDay = new Date(year, month + 1, 0);
    if (lastDay >= inicio && lastDay <= limite) {
      fechas.push(toIsoDate(lastDay));
    }

    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
  }

  if (fechas.length === 0) {
    fechas.push(toIsoDate(limite));
  }

  return fechas;
};

export const calcularPlanEvento = (evento) => {
  const personas = Math.max(1, Math.floor(Number(evento.personas) || 1));
  const costoPersona = round2(Math.max(0, Number(evento.costoPorPersona) || 0));
  const adelantoRaw = Math.max(0, Number(evento.adelantoPorPersona) || 0);
  const adelantoPersona = round2(Math.min(costoPersona, adelantoRaw));

  const abonosExtra = Array.isArray(evento.abonosExtra) ? evento.abonosExtra : [];
  const totalAbonosExtra = round2(
    abonosExtra.reduce(
      (acc, item) => acc + Math.max(0, Number(item.montoPorPersona) || 0),
      0,
    ),
  );

  const fechas = generarFechasQuincena(evento.fechaInicio, evento.fechaLimite);
  const totalQuincenas = fechas.length;
  const pagosMap = evento.pagosPorQuincena || {};

  const saldoDespuesAdelanto = round2(Math.max(0, costoPersona - adelantoPersona));
  const saldoTrasAdelantoYExtras = round2(
    Math.max(0, saldoDespuesAdelanto - totalAbonosExtra),
  );
  const cuotaBaseOriginal =
    totalQuincenas > 0
      ? round2(saldoDespuesAdelanto / totalQuincenas)
      : saldoDespuesAdelanto;

  const tienePago = (fechaIso) => {
    const raw = pagosMap[fechaIso];
    return raw !== undefined && raw !== null && raw !== "" && !Number.isNaN(Number(raw));
  };

  let totalPagadoQuincenas = 0;
  let quincenasConPago = 0;
  for (const f of fechas) {
    if (tienePago(f)) {
      totalPagadoQuincenas = round2(
        totalPagadoQuincenas + Math.max(0, Number(pagosMap[f])),
      );
      quincenasConPago += 1;
    }
  }

  const totalPagadoPersona = round2(
    adelantoPersona + totalAbonosExtra + totalPagadoQuincenas,
  );
  const faltaPorPagarPersona = round2(Math.max(0, costoPersona - totalPagadoPersona));
  const quincenasPendientesRaw = fechas.filter((f) => !tienePago(f)).length;
  const cuotaPendienteActual =
    faltaPorPagarPersona <= 0
      ? 0
      : quincenasPendientesRaw > 0
        ? round2(faltaPorPagarPersona / quincenasPendientesRaw)
        : faltaPorPagarPersona;

  let saldoCronologico = saldoTrasAdelantoYExtras;
  const filas = [];
  let quincenasPorPagar = 0;

  for (let i = 0; i < totalQuincenas; i++) {
    const fecha = fechas[i];
    const pagado = tienePago(fecha);
    const quincenasDesdeAqui = totalQuincenas - i;
    const quincenasDespues = totalQuincenas - i - 1;

    if (pagado) {
      const montoPagado = round2(Math.max(0, Number(pagosMap[fecha])));
      const cuotaEsperada =
        saldoCronologico <= 0
          ? 0
          : round2(saldoCronologico / quincenasDesdeAqui);
      const diferencia = round2(montoPagado - cuotaEsperada);
      const saldoDespues = round2(Math.max(0, saldoCronologico - montoPagado));
      const nuevaCuotaDespues =
        quincenasDespues > 0 && saldoDespues > 0
          ? round2(saldoDespues / quincenasDespues)
          : 0;
      const reduccionCuota = round2(cuotaEsperada - nuevaCuotaDespues);

      let estado = "cubierta";
      if (saldoCronologico <= 0) {
        estado = "liquidado";
      } else if (saldoDespues <= 0) {
        estado = "liquida_total";
      } else if (montoPagado === 0) {
        estado = "omitida";
      } else if (diferencia >= 0.01) {
        estado = "extra";
      } else if (diferencia <= -0.01) {
        estado = "parcial";
      }

      filas.push({
        numero: i + 1,
        fecha,
        pagado: true,
        montoPagado,
        cuotaEsperada,
        cuotaMostrada: cuotaEsperada,
        diferencia,
        reduccionCuota,
        nuevaCuotaDespues,
        saldoDespues,
        estado,
      });

      saldoCronologico = saldoDespues;
    } else {
      const pendienteDespues = Math.max(
        0,
        fechas.slice(i).filter((f) => !tienePago(f)).length,
      );
      const cuotaFila =
        saldoCronologico <= 0 || pendienteDespues === 0
          ? 0
          : round2(saldoCronologico / pendienteDespues);
      const montoAplicado = Math.min(saldoCronologico, cuotaFila);
      const saldoDespues = round2(Math.max(0, saldoCronologico - montoAplicado));
      if (cuotaFila > 0) {
        quincenasPorPagar += 1;
      }

      filas.push({
        numero: i + 1,
        fecha,
        pagado: false,
        montoPagado: null,
        cuotaEsperada: cuotaFila,
        cuotaMostrada: cuotaFila,
        diferencia: 0,
        reduccionCuota: 0,
        nuevaCuotaDespues: cuotaFila,
        saldoDespues,
        estado: saldoCronologico <= 0 ? "liquidado" : "pendiente",
      });

      saldoCronologico = saldoDespues;
    }
  }

  const progresoPorcentaje =
    costoPersona > 0
      ? Math.min(100, Math.round((totalPagadoPersona / costoPersona) * 1000) / 10)
      : 100;

  const diferenciaVsCuotaBase = round2(cuotaPendienteActual - cuotaBaseOriginal);

  return {
    personas,
    costoPersona,
    costoGrupo: round2(costoPersona * personas),
    adelantoPersona,
    adelantoGrupo: round2(adelantoPersona * personas),
    totalAbonosExtra,
    totalAbonosExtraGrupo: round2(totalAbonosExtra * personas),
    totalPagadoQuincenas,
    totalPagadoQuincenasGrupo: round2(totalPagadoQuincenas * personas),
    totalPagadoPersona,
    totalPagadoGrupo: round2(totalPagadoPersona * personas),
    faltaPorPagarPersona,
    faltaPorPagarGrupo: round2(faltaPorPagarPersona * personas),
    saldoDespuesAdelanto,
    totalQuincenas,
    quincenasConPago,
    quincenasPendientes: quincenasPendientesRaw,
    quincenasPorPagar,
    cuotaBaseOriginal,
    cuotaPendienteActual,
    cuotaPendienteGrupo: round2(cuotaPendienteActual * personas),
    diferenciaVsCuotaBase,
    progresoPorcentaje,
    liquidado: faltaPorPagarPersona <= 0,
    filas,
    fechas,
  };
};

export const simularPagoExtra = (plan, montoSimuladoPorPersona) => {
  const monto = round2(Math.max(0, Number(montoSimuladoPorPersona) || 0));
  const falta = plan.faltaPorPagarPersona;
  const pendientes = plan.quincenasPendientes;
  const cuotaActual = plan.cuotaPendienteActual;

  if (falta <= 0 || pendientes <= 0) {
    return {
      monto,
      extraVsCuota: 0,
      nuevoSaldoPersona: 0,
      nuevoSaldoGrupo: 0,
      quincenasRestantesTrasPago: 0,
      nuevaCuotaPersona: 0,
      nuevaCuotaGrupo: 0,
      reduccionPorQuincena: 0,
      quincenasConCuotaActual: 0,
      quincenasAhorradas: 0,
      liquidaConEstePago: true,
    };
  }

  const pagoEfectivo = Math.min(falta, monto);
  const extraVsCuota = round2(monto - cuotaActual);
  const nuevoSaldoPersona = round2(Math.max(0, falta - pagoEfectivo));
  const quincenasRestantesTrasPago = Math.max(0, pendientes - 1);
  const nuevaCuotaPersona =
    nuevoSaldoPersona <= 0
      ? 0
      : quincenasRestantesTrasPago > 0
        ? round2(nuevoSaldoPersona / quincenasRestantesTrasPago)
        : nuevoSaldoPersona;
  const reduccionPorQuincena =
    nuevoSaldoPersona <= 0
      ? cuotaActual
      : round2(cuotaActual - nuevaCuotaPersona);

  const quincenasConCuotaActual =
    nuevoSaldoPersona <= 0
      ? 0
      : cuotaActual > 0
        ? Math.ceil(nuevoSaldoPersona / cuotaActual)
        : quincenasRestantesTrasPago;
  const quincenasAhorradas = Math.max(
    0,
    quincenasRestantesTrasPago - quincenasConCuotaActual,
  );

  return {
    monto,
    extraVsCuota,
    nuevoSaldoPersona,
    nuevoSaldoGrupo: round2(nuevoSaldoPersona * plan.personas),
    quincenasRestantesTrasPago,
    nuevaCuotaPersona,
    nuevaCuotaGrupo: round2(nuevaCuotaPersona * plan.personas),
    reduccionPorQuincena,
    quincenasConCuotaActual,
    quincenasAhorradas,
    liquidaConEstePago: nuevoSaldoPersona <= 0,
  };
};

export const simularCuotaFija = (plan, cuotaFijaObjetivo) => {
  const cuotaFija = round2(Math.max(0, Number(cuotaFijaObjetivo) || 0));
  const falta = plan.faltaPorPagarPersona;
  const pendientes = plan.quincenasPendientes;

  if (falta <= 0) {
    return {
      cuotaFija,
      quincenasNecesarias: 0,
      quincenasAhorradas: pendientes,
      cumpleFechaLimite: true,
      ultimoPagoEstimado: 0,
      fechaTerminoEstimada: null,
    };
  }

  if (cuotaFija <= 0) {
    return {
      cuotaFija: 0,
      quincenasNecesarias: 0,
      quincenasAhorradas: 0,
      cumpleFechaLimite: false,
      ultimoPagoEstimado: 0,
      fechaTerminoEstimada: null,
    };
  }

  const quincenasNecesarias = Math.ceil(falta / cuotaFija);
  const ultimoPagoEstimado = round2(
    falta - cuotaFija * Math.max(0, quincenasNecesarias - 1),
  );
  const pendientesFechas = plan.filas
    .filter((f) => !f.pagado)
    .map((f) => f.fecha);
  const fechaTerminoEstimada =
    quincenasNecesarias <= pendientesFechas.length
      ? pendientesFechas[quincenasNecesarias - 1]
      : null;
  const cumpleFechaLimite = quincenasNecesarias <= pendientesFechas.length;
  const quincenasAhorradas = cumpleFechaLimite
    ? Math.max(0, pendientesFechas.length - quincenasNecesarias)
    : 0;

  return {
    cuotaFija,
    quincenasNecesarias,
    quincenasAhorradas,
    cumpleFechaLimite,
    ultimoPagoEstimado,
    fechaTerminoEstimada,
  };
};

export const calcularPlanPersona = (evento, persona, fechaReferencia = new Date()) => {
  const costoPersona = round2(Math.max(0, Number(evento.costoPorPersona) || 0));
  const adelantoBase = round2(
    Math.min(costoPersona, Math.max(0, Number(evento.adelantoPorPersona) || 0)),
  );
  const adelantoInicial = persona?.adelantoCubierto ? adelantoBase : 0;

  const adelantosPagos = Array.isArray(persona?.adelantosPagos)
    ? persona.adelantosPagos
    : [];
  const totalAdelantos = round2(
    adelantosPagos.reduce(
      (acc, item) => acc + Math.max(0, Number(item.monto) || 0),
      0,
    ),
  );
  const adelantosAAtraso = round2(
    adelantosPagos.reduce(
      (acc, item) =>
        item.aplicarA === "atraso"
          ? acc + Math.max(0, Number(item.monto) || 0)
          : acc,
      0,
    ),
  );

  const fechas = generarFechasQuincena(evento.fechaInicio, evento.fechaLimite);
  const totalQuincenas = fechas.length;
  const quincenasMap = persona?.quincenasPagadas || {};
  const cuotaBaseOriginal =
    totalQuincenas > 0
      ? round2(Math.max(0, costoPersona - adelantoBase) / totalQuincenas)
      : Math.max(0, costoPersona - adelantoBase);

  let totalQuincenasPagadas = 0;
  let quincenasCerradasCount = 0;
  let quincenasOmitidasCount = 0;
  let montoOmitidoBruto = 0;

  for (const f of fechas) {
    const val = quincenasMap[f];
    if (val && typeof val === "object") {
      if (val.estado === "pagada") {
        totalQuincenasPagadas = round2(
          totalQuincenasPagadas + Math.max(0, Number(val.monto) || 0),
        );
        quincenasCerradasCount += 1;
      } else if (val.estado === "parcial") {
        const pagado = round2(Math.max(0, Number(val.monto) || 0));
        const esperado = round2(
          Math.max(0, Number(val.montoEsperado) || cuotaBaseOriginal),
        );
        const faltante = round2(Math.max(0, esperado - pagado));
        totalQuincenasPagadas = round2(totalQuincenasPagadas + pagado);
        quincenasCerradasCount += 1;
        if (faltante > 0) {
          quincenasOmitidasCount += 1;
          montoOmitidoBruto = round2(montoOmitidoBruto + faltante);
        }
      } else if (val.estado === "omitida") {
        quincenasCerradasCount += 1;
        quincenasOmitidasCount += 1;
        montoOmitidoBruto = round2(
          montoOmitidoBruto + Math.max(0, Number(val.montoEsperado) || cuotaBaseOriginal),
        );
      }
    } else if (typeof val === "number" && !Number.isNaN(val)) {
      totalQuincenasPagadas = round2(totalQuincenasPagadas + Math.max(0, val));
      quincenasCerradasCount += 1;
    } else if (val === true) {
      totalQuincenasPagadas = round2(totalQuincenasPagadas + cuotaBaseOriginal);
      quincenasCerradasCount += 1;
    }
  }

  const totalPagado = round2(
    adelantoInicial + totalAdelantos + totalQuincenasPagadas,
  );
  const restante = round2(Math.max(0, costoPersona - totalPagado));
  const quincenasPendientes = Math.max(0, totalQuincenas - quincenasCerradasCount);

  const modoFaltante = persona?.modoFaltante || "ajustar_quincenas";
  const montoOmitidoApartado = round2(
    Math.min(restante, Math.max(0, montoOmitidoBruto - adelantosAAtraso)),
  );

  let cuotaPorQuincena = 0;
  let cuotaUltimaQuincena = 0;
  let pagoFinalAgencia = 0;

  if (restante > 0) {
    if (quincenasPendientes === 0) {
      cuotaPorQuincena = 0;
      cuotaUltimaQuincena = 0;
      pagoFinalAgencia = restante;
    } else if (modoFaltante === "pagar_al_final" && montoOmitidoApartado > 0) {
      const saldoNormal = round2(Math.max(0, restante - montoOmitidoApartado));
      cuotaPorQuincena = round2(saldoNormal / quincenasPendientes);
      cuotaUltimaQuincena = cuotaPorQuincena;
      pagoFinalAgencia = montoOmitidoApartado;
    } else if (modoFaltante === "sumar_ultima" && montoOmitidoApartado > 0) {
      const saldoNormal = round2(Math.max(0, restante - montoOmitidoApartado));
      cuotaPorQuincena = round2(saldoNormal / quincenasPendientes);
      cuotaUltimaQuincena = round2(cuotaPorQuincena + montoOmitidoApartado);
      pagoFinalAgencia = 0;
    } else {
      cuotaPorQuincena = round2(restante / quincenasPendientes);
      cuotaUltimaQuincena = cuotaPorQuincena;
      pagoFinalAgencia = 0;
    }
  }

  const fechaLimiteAgencia =
    evento.fechaLimiteAgencia || sumarDiasIso(evento.fechaLimite, 15);
  const diasParaLimite = calcularDiasHasta(evento.fechaLimite, fechaReferencia);
  const diasParaAgencia = calcularDiasHasta(fechaLimiteAgencia, fechaReferencia);

  const pendingIndexes = [];
  for (let idx = 0; idx < fechas.length; idx++) {
    const f = fechas[idx];
    const val = quincenasMap[f];
    const esCerrada =
      (val &&
        typeof val === "object" &&
        (val.estado === "pagada" ||
          val.estado === "parcial" ||
          val.estado === "omitida")) ||
      (typeof val === "number" && !Number.isNaN(val)) ||
      val === true;
    if (!esCerrada) {
      pendingIndexes.push(idx);
    }
  }
  const ultimoIndexPendiente =
    pendingIndexes.length > 0 ? pendingIndexes[pendingIndexes.length - 1] : -1;

  const detalleQuincenas = fechas.map((f, idx) => {
    const val = quincenasMap[f];
    const dias = calcularDiasHasta(f, fechaReferencia);
    if (
      (val && typeof val === "object" && val.estado === "pagada") ||
      (typeof val === "number" && !Number.isNaN(val)) ||
      val === true
    ) {
      const montoPagado =
        val && typeof val === "object"
          ? round2(Number(val.monto) || 0)
          : typeof val === "number"
            ? round2(val)
            : cuotaBaseOriginal;
      return {
        numero: idx + 1,
        fecha: f,
        estado: "pagada",
        monto: montoPagado,
        montoEsperado: montoPagado,
        faltante: 0,
        dias,
        vencida: false,
      };
    }

    if (val && typeof val === "object" && val.estado === "parcial") {
      const pagado = round2(Math.max(0, Number(val.monto) || 0));
      const esperado = round2(
        Math.max(0, Number(val.montoEsperado) || cuotaBaseOriginal),
      );
      return {
        numero: idx + 1,
        fecha: f,
        estado: "parcial",
        monto: pagado,
        montoEsperado: esperado,
        faltante: round2(Math.max(0, esperado - pagado)),
        dias,
        vencida: false,
      };
    }

    if (val && typeof val === "object" && val.estado === "omitida") {
      const esperado = round2(Number(val.montoEsperado) || cuotaBaseOriginal);
      return {
        numero: idx + 1,
        fecha: f,
        estado: "omitida",
        monto: esperado,
        montoEsperado: esperado,
        faltante: esperado,
        dias,
        vencida: true,
      };
    }

    const esUltimaPendiente = idx === ultimoIndexPendiente;
    const montoCuota = esUltimaPendiente ? cuotaUltimaQuincena : cuotaPorQuincena;
    return {
      numero: idx + 1,
      fecha: f,
      estado: "pendiente",
      monto: montoCuota,
      montoEsperado: montoCuota,
      faltante: 0,
      esUltimaPendiente,
      dias,
      vencida: dias !== null && dias < 0,
    };
  });

  const cuotaSinAdelantos =
    totalQuincenas > 0
      ? round2(Math.max(0, costoPersona - adelantoInicial) / totalQuincenas)
      : Math.max(0, costoPersona - adelantoInicial);
  const reduccionVsBase = round2(cuotaSinAdelantos - cuotaPorQuincena);
  const progresoPorcentaje =
    costoPersona > 0
      ? Math.min(100, Math.round((totalPagado / costoPersona) * 1000) / 10)
      : 100;

  return {
    costoPersona,
    adelantoInicial,
    totalAdelantos,
    totalQuincenasPagadas,
    totalPagado,
    restante,
    totalQuincenas,
    quincenasPendientes,
    quincenasCerradasCount,
    quincenasOmitidasCount,
    montoOmitidoApartado,
    modoFaltante,
    cuotaPorQuincena,
    cuotaUltimaQuincena,
    pagoFinalAgencia,
    fechaLimiteAgencia,
    diasParaLimite,
    diasParaAgencia,
    cuotaBaseOriginal,
    reduccionVsBase,
    progresoPorcentaje,
    liquidado: restante <= 0,
    adelantosPagos,
    detalleQuincenas,
    fechas,
  };
};

export const simularAdelantoPersona = (
  planPersona,
  montoAdelanto,
  aplicarA = "quincenas",
) => {
  const monto = round2(Math.max(0, Number(montoAdelanto) || 0));
  const restanteActual = planPersona.restante;
  const aplicado = Math.min(restanteActual, monto);
  const nuevoRestante = round2(Math.max(0, restanteActual - aplicado));
  const pendientes = planPersona.quincenasPendientes;

  let nuevoOmitidoApartado = planPersona.montoOmitidoApartado;
  if (aplicarA === "atraso" && planPersona.montoOmitidoApartado > 0) {
    nuevoOmitidoApartado = round2(
      Math.max(0, planPersona.montoOmitidoApartado - aplicado),
    );
  } else {
    nuevoOmitidoApartado = Math.min(nuevoRestante, planPersona.montoOmitidoApartado);
  }

  let nuevaCuotaQuincena = 0;
  let nuevaUltimaQuincena = 0;
  let nuevoPagoAgencia = 0;

  if (nuevoRestante > 0) {
    if (pendientes === 0) {
      nuevoPagoAgencia = nuevoRestante;
    } else if (
      planPersona.modoFaltante === "pagar_al_final" &&
      nuevoOmitidoApartado > 0
    ) {
      const saldoNormal = round2(Math.max(0, nuevoRestante - nuevoOmitidoApartado));
      nuevaCuotaQuincena = round2(saldoNormal / pendientes);
      nuevaUltimaQuincena = nuevaCuotaQuincena;
      nuevoPagoAgencia = nuevoOmitidoApartado;
    } else if (
      planPersona.modoFaltante === "sumar_ultima" &&
      nuevoOmitidoApartado > 0
    ) {
      const saldoNormal = round2(Math.max(0, nuevoRestante - nuevoOmitidoApartado));
      nuevaCuotaQuincena = round2(saldoNormal / pendientes);
      nuevaUltimaQuincena = round2(nuevaCuotaQuincena + nuevoOmitidoApartado);
    } else {
      nuevaCuotaQuincena = round2(nuevoRestante / pendientes);
      nuevaUltimaQuincena = nuevaCuotaQuincena;
    }
  }

  const reduccionPorQuincena = round2(
    planPersona.cuotaPorQuincena - nuevaCuotaQuincena,
  );

  return {
    monto,
    aplicado,
    restanteActual,
    nuevoRestante,
    quincenasPendientes: pendientes,
    cuotaActual: planPersona.cuotaPorQuincena,
    nuevaCuotaQuincena,
    nuevaUltimaQuincena,
    nuevoPagoAgencia,
    nuevoOmitidoApartado,
    reduccionPorQuincena,
    liquidaTotal: nuevoRestante <= 0,
  };
};

