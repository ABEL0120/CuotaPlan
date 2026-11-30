import { Check, Eraser } from "lucide-react";
import {
  calcularDiasHasta,
  formatearDiasRelativos,
  formatMoney,
  formatShortDate,
} from "../utils/quincenaCalculator";

const ESTILOS_ESTADO = {
  pendiente: "bg-neutral-100 text-neutral-600",
  cubierta: "bg-neutral-900 text-white",
  extra: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  parcial: "bg-amber-50 text-amber-700 border border-amber-200",
  omitida: "bg-red-50 text-red-700 border border-red-200",
  liquida_total: "bg-emerald-600 text-white",
  liquidado: "bg-neutral-100 text-neutral-400",
};

const TEXTOS_ESTADO = {
  pendiente: "Pendiente",
  cubierta: "Exacta",
  extra: "Abono extra",
  parcial: "Pago menor",
  omitida: "Sin pago",
  liquida_total: "Liquidado",
  liquidado: "Cubierto",
};

export function TablaQuincenas({
  plan,
  pagosPorQuincena,
  onCambiarPagoQuincena,
  onLimpiarPagosQuincena,
}) {
  return (
    <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden shadow-xs">
      <div className="px-6 py-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-neutral-900">
            Calendario de pagos quincenales
          </h2>
          <p className="text-sm text-neutral-500">
            Cuota inicial base: {formatMoney(plan.cuotaBaseOriginal)} c/u · Si pagas más o menos, las demás se ajustan solas.
          </p>
        </div>

        {plan.quincenasConPago > 0 && (
          <button
            type="button"
            onClick={onLimpiarPagosQuincena}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-neutral-300 hover:bg-neutral-50 text-xs font-semibold text-neutral-700 transition-colors cursor-pointer"
          >
            <Eraser className="w-3.5 h-3.5" />
            Reiniciar pagos
          </button>
        )}
      </div>

      {plan.filas.length === 0 ? (
        <div className="p-8 text-center text-sm text-neutral-500">
          Ajusta las fechas del evento para generar tus quincenas.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-xs font-semibold text-neutral-500">
                <th className="py-3 pl-6 pr-3">Quincena</th>
                <th className="py-3 px-3">Días</th>
                <th className="py-3 px-4">Toca dar (c/u)</th>
                <th className="py-3 px-4">Pago realizado (c/u)</th>
                <th className="py-3 px-4">Ajuste en las siguientes</th>
                <th className="py-3 px-4">Saldo restante</th>
                <th className="py-3 pl-4 pr-6 text-right">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-sm">
              {plan.filas.map((fila) => {
                const rawValor =
                  pagosPorQuincena[fila.fecha] !== undefined &&
                  pagosPorQuincena[fila.fecha] !== null
                    ? pagosPorQuincena[fila.fecha]
                    : "";
                const dias = calcularDiasHasta(fila.fecha);
                const atrasada = !fila.pagado && dias !== null && dias < 0;

                return (
                  <tr
                    key={fila.fecha}
                    className={
                      fila.pagado ? "bg-neutral-50/60" : "hover:bg-neutral-50/60"
                    }
                  >
                    <td className="py-4 pl-6 pr-3 whitespace-nowrap">
                      <span className="font-semibold text-neutral-900">
                        {formatShortDate(fila.fecha)}
                      </span>
                      <span className="text-xs text-neutral-400 ml-2">
                        #{fila.numero}
                      </span>
                    </td>

                    <td className="py-4 px-3 whitespace-nowrap text-xs">
                      <span
                        className={
                          atrasada
                            ? "font-semibold text-red-600"
                            : dias === 0
                              ? "font-semibold text-red-600"
                              : "text-neutral-500"
                        }
                      >
                        {formatearDiasRelativos(dias)}
                      </span>
                    </td>

                    <td className="py-4 px-4 font-semibold text-neutral-900 whitespace-nowrap">
                      {formatMoney(fila.cuotaMostrada)}
                    </td>

                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={rawValor}
                          placeholder={
                            fila.cuotaMostrada > 0
                              ? String(fila.cuotaMostrada)
                              : "0"
                          }
                          onChange={(e) =>
                            onCambiarPagoQuincena(fila.fecha, e.target.value)
                          }
                          className="w-28 px-3 py-1.5 rounded-lg bg-white border border-neutral-300 focus:border-red-600 focus:ring-2 focus:ring-red-100 focus:outline-none text-sm font-semibold text-neutral-900"
                        />

                        {!fila.pagado && fila.cuotaMostrada > 0 && (
                          <button
                            type="button"
                            title="Pagar cuota exacta"
                            onClick={() =>
                              onCambiarPagoQuincena(
                                fila.fecha,
                                String(fila.cuotaMostrada),
                              )
                            }
                            className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition-colors cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}

                        {fila.pagado && (
                          <button
                            type="button"
                            onClick={() => onCambiarPagoQuincena(fila.fecha, "")}
                            className="text-xs font-medium text-neutral-500 hover:text-red-600 cursor-pointer"
                          >
                            Borrar
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap text-xs">
                      {!fila.pagado ? (
                        <span className="text-neutral-400">—</span>
                      ) : fila.estado === "liquida_total" ||
                        fila.estado === "liquidado" ? (
                        <span className="font-semibold text-emerald-700">
                          Liquidado en su totalidad
                        </span>
                      ) : fila.diferencia >= 0.01 ? (
                        <span className="font-semibold text-emerald-700">
                          Bajó {formatMoney(fila.reduccionCuota)}/qna (quedan en{" "}
                          {formatMoney(fila.nuevaCuotaDespues)})
                        </span>
                      ) : fila.diferencia <= -0.01 ? (
                        <span className="font-semibold text-red-600">
                          Subió +{formatMoney(Math.abs(fila.reduccionCuota))}/qna
                          (quedan en {formatMoney(fila.nuevaCuotaDespues)})
                        </span>
                      ) : (
                        <span className="text-neutral-500">Al corriente</span>
                      )}
                    </td>

                    <td className="py-4 px-4 font-semibold text-neutral-700 whitespace-nowrap">
                      {formatMoney(fila.saldoDespues)}
                    </td>

                    <td className="py-4 pl-4 pr-6 text-right whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${ESTILOS_ESTADO[fila.estado]}`}
                      >
                        {TEXTOS_ESTADO[fila.estado]}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
