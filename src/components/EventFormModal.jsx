import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import {
  calcularPlanEvento,
  formatMoney,
  sumarDiasIso,
  toIsoDate,
} from "../utils/quincenaCalculator";

const crearEstadoBase = (eventoInicial) => {
  if (eventoInicial) {
    return {
      nombre: eventoInicial.nombre || "",
      personas: String(eventoInicial.personas ?? 1),
      costoPorPersona: String(eventoInicial.costoPorPersona ?? 0),
      adelantoPorPersona: String(eventoInicial.adelantoPorPersona ?? 0),
      fechaInicio: eventoInicial.fechaInicio || toIsoDate(new Date()),
      fechaLimite: eventoInicial.fechaLimite || "2027-06-30",
      fechaLimiteAgencia:
        eventoInicial.fechaLimiteAgencia ||
        sumarDiasIso(eventoInicial.fechaLimite || "2027-06-30", 15),
    };
  }
  return {
    nombre: "",
    personas: "4",
    costoPorPersona: "8500",
    adelantoPorPersona: "0",
    fechaInicio: toIsoDate(new Date()),
    fechaLimite: "2027-06-30",
    fechaLimiteAgencia: "2027-07-15",
  };
};

export function EventFormModal({ open, eventoEditar, onClose, onGuardar }) {
  const [form, setForm] = useState(() => crearEstadoBase(eventoEditar));

  useEffect(() => {
    if (open) {
      setForm(crearEstadoBase(eventoEditar));
    }
  }, [open, eventoEditar]);

  const previewPlan = useMemo(
    () =>
      calcularPlanEvento({
        ...form,
        personas: Number(form.personas) || 1,
        costoPorPersona: Number(form.costoPorPersona) || 0,
        adelantoPorPersona: Number(form.adelantoPorPersona) || 0,
        pagosPorQuincena: eventoEditar?.pagosPorQuincena || {},
        abonosExtra: eventoEditar?.abonosExtra || [],
      }),
    [form, eventoEditar],
  );

  if (!open) return null;

  const esEdicion = Boolean(eventoEditar);
  const fechasInvalidas =
    Boolean(form.fechaInicio && form.fechaLimite) &&
    form.fechaInicio > form.fechaLimite;

  const update = (campo, valor) => setForm((prev) => ({ ...prev, [campo]: valor }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.nombre.trim() || fechasInvalidas) return;

    onGuardar({
      nombre: form.nombre.trim(),
      personas: Math.max(1, Math.floor(Number(form.personas) || 1)),
      costoPorPersona: Math.max(0, Number(form.costoPorPersona) || 0),
      adelantoPorPersona: Math.max(0, Number(form.adelantoPorPersona) || 0),
      fechaInicio: form.fechaInicio,
      fechaLimite: form.fechaLimite,
      fechaLimiteAgencia:
        form.fechaLimiteAgencia || sumarDiasIso(form.fechaLimite, 15),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-neutral-950/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white border border-neutral-200 rounded-2xl p-6 space-y-5 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-neutral-900">
              {esEdicion ? "Editar datos del evento" : "Nuevo evento"}
            </h2>
            <p className="text-sm text-neutral-500 mt-0.5">
              Captura los montos individuales por persona.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-neutral-700">
              Nombre del evento
            </span>
            <input
              type="text"
              required
              autoFocus
              value={form.nombre}
              onChange={(e) => update("nombre", e.target.value)}
              placeholder="Ej. Pa'l Norte 2027"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-neutral-300 focus:border-red-600 focus:ring-2 focus:ring-red-100 focus:outline-none text-sm font-medium text-neutral-900"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-neutral-700">
                Personas
              </span>
              <input
                type="number"
                min="1"
                required
                value={form.personas}
                onChange={(e) => update("personas", e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-neutral-300 focus:border-red-600 focus:ring-2 focus:ring-red-100 focus:outline-none text-sm font-medium text-neutral-900"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-neutral-700">
                Costo c/u ($)
              </span>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={form.costoPorPersona}
                onChange={(e) => update("costoPorPersona", e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-neutral-300 focus:border-red-600 focus:ring-2 focus:ring-red-100 focus:outline-none text-sm font-medium text-neutral-900"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-neutral-700">
                Adelanto c/u ($)
              </span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.adelantoPorPersona}
                onChange={(e) => update("adelantoPorPersona", e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-neutral-300 focus:border-red-600 focus:ring-2 focus:ring-red-100 focus:outline-none text-sm font-medium text-neutral-900"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-neutral-700">
                Fecha inicio
              </span>
              <input
                type="date"
                required
                value={form.fechaInicio}
                onChange={(e) => update("fechaInicio", e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-neutral-300 focus:border-red-600 focus:ring-2 focus:ring-red-100 focus:outline-none text-sm font-medium text-neutral-900"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-neutral-700">
                Fecha límite
              </span>
              <input
                type="date"
                required
                value={form.fechaLimite}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    fechaLimite: val,
                    fechaLimiteAgencia: prev.fechaLimiteAgencia < val
                      ? sumarDiasIso(val, 15)
                      : prev.fechaLimiteAgencia,
                  }));
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-neutral-300 focus:border-red-600 focus:ring-2 focus:ring-red-100 focus:outline-none text-sm font-medium text-neutral-900"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-neutral-700">
                Límite agencia (extra)
              </span>
              <input
                type="date"
                value={form.fechaLimiteAgencia}
                onChange={(e) => update("fechaLimiteAgencia", e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-neutral-300 focus:border-red-600 focus:ring-2 focus:ring-red-100 focus:outline-none text-sm font-medium text-neutral-900"
              />
            </label>
          </div>

          {fechasInvalidas ? (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
              La fecha límite debe ser igual o posterior a la fecha de inicio.
            </div>
          ) : (
            <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-4 flex items-center justify-between gap-4">
              <div>
                <span className="text-xs text-neutral-500 block">
                  {previewPlan.totalQuincenas} quincenas · Falta {formatMoney(previewPlan.faltaPorPagarPersona)} c/u
                </span>
                <span className="text-xs text-neutral-500 block mt-0.5">
                  Total grupo ({previewPlan.personas} pers.): {formatMoney(previewPlan.costoGrupo)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-semibold text-neutral-500 uppercase block">
                  Cuota sugerida
                </span>
                <span className="text-lg font-bold text-red-600">
                  {formatMoney(previewPlan.cuotaPendienteActual)}/qna
                </span>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-white border border-neutral-300 hover:bg-neutral-50 text-sm font-semibold text-neutral-700 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!form.nombre.trim() || fechasInvalidas}
              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              {esEdicion ? "Guardar cambios" : "Crear evento"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
