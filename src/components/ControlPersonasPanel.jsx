import { useState } from "react";
import { CheckCircle2, Circle, Clock, XCircle } from "lucide-react";
import {
  calcularPlanPersona,
  formatearDiasRelativos,
  formatMoney,
  formatShortDate,
} from "../utils/quincenaCalculator";

const OPCIONES_FALTANTE = [
  { id: "ajustar_quincenas", label: "Ajustar quincenas" },
  { id: "pagar_al_final", label: "Al final (agencia)" },
  { id: "sumar_ultima", label: "Sumar a última" },
];

export function ControlPersonasPanel({
  evento,
  onCambiarNombreIntegrante,
  onToggleAdelantoIntegrante,
  onMarcarEstadoQuincenaPersona,
  onCambiarModoFaltante,
  onIrAdelantoPersona,
}) {
  const integrantes = evento.integrantes || [];
  const [editandoKey, setEditandoKey] = useState(null);
  const [montoParcial, setMontoParcial] = useState("");

  const abrirEdicionParcial = (personaId, q) => {
    setEditandoKey(`${personaId}:${q.fecha}`);
    setMontoParcial(q.estado === "parcial" ? String(q.monto) : "");
  };

  const guardarParcial = (personaId, q) => {
    const num = Number(montoParcial);
    if (montoParcial === "" || Number.isNaN(num) || num < 0) return;
    onMarcarEstadoQuincenaPersona(
      personaId,
      q.fecha,
      "parcial",
      num,
      q.montoEsperado,
    );
    setEditandoKey(null);
    setMontoParcial("");
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
      {integrantes.map((persona) => {
        const planPersona = calcularPlanPersona(evento, persona);

        return (
          <div
            key={persona.id}
            className="bg-white border border-neutral-200 rounded-2xl p-5 space-y-4 shadow-xs flex flex-col"
          >
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={persona.nombre}
                onChange={(e) =>
                  onCambiarNombreIntegrante(persona.id, e.target.value)
                }
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-neutral-50 border border-neutral-200 focus:bg-white focus:border-red-600 focus:outline-none text-sm font-bold text-neutral-900"
              />
              <span className="text-xs font-bold text-red-600 shrink-0">
                Falta {formatMoney(planPersona.restante)}
              </span>
            </div>

            <div className="rounded-xl bg-neutral-50 border border-neutral-200 px-3 py-2 flex items-center justify-between text-xs gap-2">
              <div>
                <span className="text-neutral-500 block">Cuota quincenal</span>
                <span className="font-bold text-neutral-900 text-sm">
                  {formatMoney(planPersona.cuotaPorQuincena)}
                </span>
              </div>
              {planPersona.totalAdelantos > 0 ? (
                <button
                  type="button"
                  onClick={() => onIrAdelantoPersona(persona.id)}
                  className="text-emerald-700 font-semibold hover:underline cursor-pointer text-right"
                >
                  Adelantó {formatMoney(planPersona.totalAdelantos)}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onIrAdelantoPersona(persona.id)}
                  className="text-red-600 font-semibold hover:underline cursor-pointer"
                >
                  + Adelantar
                </button>
              )}
            </div>

            {(planPersona.quincenasOmitidasCount > 0 ||
              planPersona.montoOmitidoApartado > 0) &&
              (persona.faltanteConfirmado ? (
                <div className="rounded-xl bg-red-50/70 border border-red-200 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-red-900 min-w-0 truncate">
                    {planPersona.modoFaltante === "pagar_al_final" &&
                    planPersona.pagoFinalAgencia > 0
                      ? `Agencia ${formatShortDate(planPersona.fechaLimiteAgencia)}: ${formatMoney(planPersona.pagoFinalAgencia)} (${formatearDiasRelativos(planPersona.diasParaAgencia)})`
                      : planPersona.modoFaltante === "sumar_ultima" &&
                          planPersona.quincenasPendientes > 0
                        ? `Última (${formatShortDate(evento.fechaLimite)}): ${formatMoney(planPersona.cuotaUltimaQuincena)}`
                        : `Faltante ajustado a ${formatMoney(planPersona.cuotaPorQuincena)}/qna`}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onCambiarModoFaltante(
                        persona.id,
                        planPersona.modoFaltante,
                        false,
                      )
                    }
                    className="px-2 py-1 rounded-lg bg-white border border-red-200 hover:border-red-400 text-[11px] font-semibold text-red-700 shrink-0 cursor-pointer"
                  >
                    Cambiar
                  </button>
                </div>
              ) : (
                <div className="rounded-xl bg-red-50/70 border border-red-200 p-3 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-red-800">
                      Faltante acumulado ({planPersona.quincenasOmitidasCount})
                    </span>
                    <span className="font-bold text-red-700">
                      {formatMoney(planPersona.montoOmitidoApartado)}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    {OPCIONES_FALTANTE.map((op) => {
                      const activo = planPersona.modoFaltante === op.id;
                      return (
                        <button
                          key={op.id}
                          type="button"
                          onClick={() =>
                            onCambiarModoFaltante(persona.id, op.id, false)
                          }
                          className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer leading-tight ${
                            activo
                              ? "bg-red-600 border-red-600 text-white"
                              : "bg-white border-red-200 text-neutral-700 hover:bg-red-50"
                          }`}
                        >
                          {op.label}
                        </button>
                      );
                    })}
                  </div>

                  {planPersona.modoFaltante === "pagar_al_final" &&
                    planPersona.pagoFinalAgencia > 0 && (
                      <p className="text-[11px] text-red-900 font-medium">
                        Pago aparte en agencia:{" "}
                        <strong>{formatMoney(planPersona.pagoFinalAgencia)}</strong> el{" "}
                        {formatShortDate(planPersona.fechaLimiteAgencia)} (
                        {formatearDiasRelativos(planPersona.diasParaAgencia)})
                      </p>
                    )}

                  {planPersona.modoFaltante === "sumar_ultima" &&
                    planPersona.quincenasPendientes > 0 && (
                      <p className="text-[11px] text-red-900 font-medium">
                        La última quincena ({formatShortDate(evento.fechaLimite)}) será de{" "}
                        <strong>{formatMoney(planPersona.cuotaUltimaQuincena)}</strong>
                      </p>
                    )}

                  {planPersona.modoFaltante === "ajustar_quincenas" && (
                    <p className="text-[11px] text-red-900 font-medium">
                      Se repartió parejo: sube a{" "}
                      <strong>{formatMoney(planPersona.cuotaPorQuincena)}/qna</strong>
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      onCambiarModoFaltante(
                        persona.id,
                        planPersona.modoFaltante,
                        true,
                      )
                    }
                    className="w-full py-1.5 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Aplicar opción
                  </button>
                </div>
              ))}

            {evento.adelantoPorPersona > 0 && (
              <button
                type="button"
                onClick={() => onToggleAdelantoIntegrante(persona.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  persona.adelantoCubierto
                    ? "bg-red-50 border-red-200 text-red-900"
                    : "bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  {persona.adelantoCubierto ? (
                    <CheckCircle2 className="w-4 h-4 text-red-600" />
                  ) : (
                    <Circle className="w-4 h-4 text-neutral-300" />
                  )}
                  Adelanto inicial
                </span>
                <span>{formatMoney(evento.adelantoPorPersona)}</span>
              </button>
            )}

            <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
              {planPersona.detalleQuincenas.map((q) => {
                const esPagada = q.estado === "pagada";
                const esOmitida = q.estado === "omitida";
                const esParcial = q.estado === "parcial";
                const rowKey = `${persona.id}:${q.fecha}`;
                const estaEditando = editandoKey === rowKey;

                return (
                  <div
                    key={q.fecha}
                    className={`rounded-xl border text-xs transition-colors ${
                      esPagada
                        ? "bg-neutral-900 border-neutral-900 text-white"
                        : esOmitida
                          ? "bg-red-50 border-red-200 text-red-900"
                          : esParcial
                            ? "bg-amber-50 border-amber-200 text-neutral-900"
                            : "bg-white border-neutral-200 text-neutral-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          onMarcarEstadoQuincenaPersona(
                            persona.id,
                            q.fecha,
                            esPagada || esOmitida || esParcial
                              ? "pendiente"
                              : "pagada",
                            q.monto,
                            q.montoEsperado,
                          )
                        }
                        className="flex-1 min-w-0 flex items-center gap-2.5 text-left focus:outline-none cursor-pointer"
                      >
                        {esPagada ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : esOmitida ? (
                          <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                        ) : esParcial ? (
                          <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-neutral-300 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <span className="font-semibold block whitespace-nowrap">
                            {formatShortDate(q.fecha)}
                          </span>
                          <span
                            className={`text-[10px] block ${
                              esPagada
                                ? "text-neutral-400"
                                : esOmitida
                                  ? "text-red-600 font-semibold"
                                  : esParcial
                                    ? "text-amber-800 font-semibold"
                                    : q.vencida
                                      ? "text-red-600 font-semibold"
                                      : "text-neutral-400"
                            }`}
                          >
                            {esPagada
                              ? "Pagada"
                              : esOmitida
                                ? "Sin dar"
                                : esParcial
                                  ? `Dio ${formatMoney(q.monto)} · faltó ${formatMoney(q.faltante)}`
                                  : formatearDiasRelativos(q.dias)}
                          </span>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-bold mr-1">
                          {formatMoney(q.monto)}
                        </span>

                        {!esPagada && !esOmitida && !esParcial && (
                          <>
                            <button
                              type="button"
                              title="Registrar otro monto (ej. dio solo $1,000)"
                              onClick={() => abrirEdicionParcial(persona.id, q)}
                              className="px-2 py-1 rounded-md text-[11px] font-semibold bg-neutral-100 hover:bg-neutral-200 text-neutral-700 cursor-pointer"
                            >
                              Otro $
                            </button>
                            <button
                              type="button"
                              title="Marcar que no dio esta quincena"
                              onClick={() =>
                                onMarcarEstadoQuincenaPersona(
                                  persona.id,
                                  q.fecha,
                                  "omitida",
                                  q.monto,
                                  q.montoEsperado,
                                )
                              }
                              className="px-2 py-1 rounded-md text-[11px] font-semibold bg-neutral-100 hover:bg-red-50 text-neutral-500 hover:text-red-600 cursor-pointer"
                            >
                              No dio
                            </button>
                          </>
                        )}

                        {(esOmitida || esParcial) && (
                          <button
                            type="button"
                            onClick={() =>
                              onMarcarEstadoQuincenaPersona(
                                persona.id,
                                q.fecha,
                                "pendiente",
                                q.monto,
                                q.montoEsperado,
                              )
                            }
                            className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-white text-neutral-700 border border-neutral-300 hover:border-red-300 hover:text-red-600 cursor-pointer"
                          >
                            Restaurar
                          </button>
                        )}
                      </div>
                    </div>

                    {estaEditando && (
                      <div className="px-2.5 pb-2.5 pt-1 flex items-center gap-1.5 border-t border-neutral-100">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          autoFocus
                          value={montoParcial}
                          placeholder="Ej. 1000"
                          onChange={(e) => setMontoParcial(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              guardarParcial(persona.id, q);
                            } else if (e.key === "Escape") {
                              setEditandoKey(null);
                            }
                          }}
                          className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-white border border-neutral-300 focus:border-red-600 focus:outline-none text-xs font-semibold text-neutral-900"
                        />
                        <button
                          type="button"
                          onClick={() => guardarParcial(persona.id, q)}
                          className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Aplicar
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditandoKey(null)}
                          className="px-2 py-1 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-600 text-[11px] font-semibold cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
