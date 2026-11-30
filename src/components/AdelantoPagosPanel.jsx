import { useMemo, useState } from "react";
import { Check, Trash2 } from "lucide-react";
import {
  calcularPlanPersona,
  formatearDiasRelativos,
  formatMoney,
  formatShortDate,
  round2,
  simularAdelantoPersona,
} from "../utils/quincenaCalculator";

export function AdelantoPagosPanel({
  evento,
  personaSeleccionadaId,
  onSelectPersona,
  onAplicarAdelanto,
  onEliminarAdelanto,
}) {
  const integrantes = useMemo(() => evento.integrantes || [], [evento.integrantes]);
  const [montoInput, setMontoInput] = useState("1000");
  const [notaInput, setNotaInput] = useState("");
  const [aplicarA, setAplicarA] = useState("atraso");

  const personaActiva = useMemo(
    () => integrantes.find((p) => p.id === personaSeleccionadaId) || integrantes[0],
    [integrantes, personaSeleccionadaId],
  );

  const planPersona = useMemo(
    () => (personaActiva ? calcularPlanPersona(evento, personaActiva) : null),
    [evento, personaActiva],
  );

  const tieneAtraso = Boolean(planPersona && planPersona.montoOmitidoApartado > 0);
  const destinoEfectivo = tieneAtraso ? aplicarA : "quincenas";

  const calculo = useMemo(
    () =>
      planPersona
        ? simularAdelantoPersona(
            planPersona,
            Number(montoInput) || 0,
            destinoEfectivo,
          )
        : null,
    [planPersona, montoInput, destinoEfectivo],
  );

  const historialCompleto = useMemo(() => {
    const lista = [];
    for (const p of integrantes) {
      for (const ad of p.adelantosPagos || []) {
        lista.push({
          ...ad,
          personaId: p.id,
          personaNombre: p.nombre,
        });
      }
    }
    return lista.sort((a, b) => (b.creadoEn || 0) - (a.creadoEn || 0));
  }, [integrantes]);

  if (!personaActiva || !planPersona || !calculo) {
    return null;
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    const monto = round2(Number(montoInput) || 0);
    if (monto <= 0 || planPersona.liquidado) return;
    onAplicarAdelanto({
      personaId: personaActiva.id,
      monto: Math.min(monto, planPersona.restante),
      nota: notaInput.trim(),
      aplicarA: destinoEfectivo,
    });
    setNotaInput("");
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 bg-white border border-neutral-200 rounded-2xl p-6 space-y-5 shadow-xs"
        >
          <div>
            <h2 className="text-base font-bold text-neutral-900">
              Aplicar adelanto de pago
            </h2>
            <p className="text-sm text-neutral-500 mt-0.5">
              Escoge a la persona y captura cuánto dará para recalcular su restante y quincenas.
            </p>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-neutral-700 block">
              1. Escoge la persona
            </span>
            <div className="flex flex-wrap gap-2">
              {integrantes.map((p) => {
                const activa = p.id === personaActiva.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPersona(p.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      activa
                        ? "bg-red-600 border-red-600 text-white"
                        : "bg-white border-neutral-200 text-neutral-700 hover:border-neutral-300"
                    }`}
                  >
                    {p.nombre}
                  </button>
                );
              })}
            </div>
          </div>

          {tieneAtraso && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 space-y-2">
              <span className="text-xs font-bold text-red-800 block">
                Tiene {formatMoney(planPersona.montoOmitidoApartado)} de faltante acumulado — ¿a dónde se aplica?
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAplicarA("atraso")}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                    aplicarA === "atraso"
                      ? "bg-red-600 border-red-600 text-white"
                      : "bg-white border-red-200 text-neutral-700"
                  }`}
                >
                  Cubrir lo omitido primero
                </button>
                <button
                  type="button"
                  onClick={() => setAplicarA("quincenas")}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                    aplicarA === "quincenas"
                      ? "bg-red-600 border-red-600 text-white"
                      : "bg-white border-red-200 text-neutral-700"
                  }`}
                >
                  Bajar quincenas futuras
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-neutral-700">
              2. ¿Cuánto dará de adelanto? ($)
            </label>
            <input
              type="number"
              min="1"
              step="0.01"
              disabled={planPersona.liquidado}
              value={montoInput}
              onChange={(e) => setMontoInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-neutral-300 focus:border-red-600 focus:ring-2 focus:ring-red-100 focus:outline-none text-lg font-bold text-neutral-900 disabled:bg-neutral-50"
            />
            <div className="flex flex-wrap gap-2">
              {[500, 1000, 1500, 2000].map((val) => (
                <button
                  key={val}
                  type="button"
                  disabled={planPersona.liquidado}
                  onClick={() => setMontoInput(String(val))}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-40 ${
                    Number(montoInput) === val
                      ? "bg-red-50 border-red-300 text-red-700"
                      : "bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50"
                  }`}
                >
                  {formatMoney(val)}
                </button>
              ))}
              {!planPersona.liquidado && (
                <button
                  type="button"
                  onClick={() => setMontoInput(String(planPersona.restante))}
                  className="px-3 py-1 rounded-lg text-xs font-semibold border bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50 cursor-pointer"
                >
                  Liquidar ({formatMoney(planPersona.restante)})
                </button>
              )}
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-neutral-700">
              Nota opcional
            </span>
            <input
              type="text"
              value={notaInput}
              onChange={(e) => setNotaInput(e.target.value)}
              placeholder="Ej. Transferencia quincena / aguinaldo"
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-neutral-300 focus:border-red-600 focus:outline-none text-sm text-neutral-900"
            />
          </label>

          <button
            type="submit"
            disabled={planPersona.liquidado || (Number(montoInput) || 0) <= 0}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-40 text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            <Check className="w-4 h-4" />
            {planPersona.liquidado
              ? `${personaActiva.nombre} ya liquidó su parte`
              : `Aplicar ${formatMoney(calculo.aplicado)} a ${personaActiva.nombre}`}
          </button>
        </form>

        <div className="lg:col-span-6 bg-white border border-neutral-200 rounded-2xl p-6 space-y-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
            <div>
              <span className="text-xs font-semibold text-neutral-500">
                Nuevo cálculo para
              </span>
              <h3 className="text-xl font-extrabold text-neutral-900">
                {personaActiva.nombre}
              </h3>
            </div>
            <div className="text-right">
              <span className="text-xs text-neutral-500 block">Restante actual</span>
              <span className="text-base font-bold text-neutral-900">
                {formatMoney(calculo.restanteActual)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-4 space-y-1">
              <span className="text-xs font-semibold text-neutral-500">
                Su total restante quedaría en
              </span>
              <p className="text-2xl font-extrabold text-neutral-900">
                {formatMoney(calculo.nuevoRestante)}
              </p>
              <span className="text-xs text-neutral-500 block">
                {calculo.liquidaTotal
                  ? "Queda pagado al 100%"
                  : `En ${calculo.quincenasPendientes} quincena${calculo.quincenasPendientes === 1 ? "" : "s"} pendiente${calculo.quincenasPendientes === 1 ? "" : "s"}`}
              </span>
            </div>

            <div className="rounded-xl bg-red-50 border border-red-200 p-4 space-y-1">
              <span className="text-xs font-semibold text-red-700">
                Su nuevo pago por quincena
              </span>
              <p className="text-2xl font-extrabold text-red-600">
                {formatMoney(calculo.nuevaCuotaQuincena)}
              </p>
              <span className="text-xs font-semibold text-emerald-700 block">
                {calculo.reduccionPorQuincena > 0
                  ? `Baja ${formatMoney(calculo.reduccionPorQuincena)} vs actual (${formatMoney(calculo.cuotaActual)})`
                  : "Sin cambio en cuota normal"}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 p-4 text-xs text-neutral-600 space-y-1.5">
            <div className="flex justify-between">
              <span>Ya lleva pagado hasta hoy:</span>
              <span className="font-semibold text-neutral-900">
                {formatMoney(planPersona.totalPagado)}
              </span>
            </div>
            {calculo.nuevoPagoAgencia > 0 && (
              <div className="flex justify-between text-red-700 font-semibold">
                <span>Pago final pendiente con agencia ({formatShortDate(planPersona.fechaLimiteAgencia)}):</span>
                <span>
                  {formatMoney(calculo.nuevoPagoAgencia)} (
                  {formatearDiasRelativos(planPersona.diasParaAgencia)})
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Días restantes hasta límite normal ({formatShortDate(evento.fechaLimite)}):</span>
              <span className="font-semibold text-neutral-900">
                {formatearDiasRelativos(planPersona.diasParaLimite)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-neutral-900">
            Adelantos aplicados ({historialCompleto.length})
          </h3>
          <span className="text-xs text-neutral-500">
            Cada adelanto descuenta solo a esa persona
          </span>
        </div>

        {historialCompleto.length === 0 ? (
          <div className="p-6 text-center text-sm text-neutral-500">
            Todavía no hay adelantos aplicados en este evento.
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {historialCompleto.map((item) => (
              <div
                key={item.id}
                className="px-6 py-3.5 flex items-center justify-between gap-4 text-sm"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-neutral-900">
                    {item.personaNombre}
                  </span>
                  <span className="text-neutral-400 mx-2">·</span>
                  <span className="text-neutral-600">
                    {item.nota || "Adelanto de pago"}
                  </span>
                  {item.aplicarA === "atraso" && (
                    <span className="ml-2 text-xs text-red-600 font-semibold">
                      (cubrió atraso)
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="font-bold text-emerald-700">
                    +{formatMoney(item.monto)}
                  </span>
                  <button
                    type="button"
                    title="Quitar adelanto"
                    onClick={() => onEliminarAdelanto(item.personaId, item.id)}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
