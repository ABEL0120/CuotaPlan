import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pencil, Plus, Share2, Ticket, Trash2 } from "lucide-react";
import { AdelantoPagosPanel } from "./components/AdelantoPagosPanel";
import { CompartirModal } from "./components/CompartirModal";
import { ControlPersonasPanel } from "./components/ControlPersonasPanel";
import { EventFormModal } from "./components/EventFormModal";
import { TablaQuincenas } from "./components/TablaQuincenas";
import {
  calcularDiasHasta,
  calcularPlanEvento,
  calcularPlanPersona,
  formatearDiasRelativos,
  formatMoney,
  formatShortDate,
  round2,
} from "./utils/quincenaCalculator";
import {
  cargarCodigoGuardado,
  cargarEventos,
  crearIntegrantesIniciales,
  guardarCodigoGuardado,
  guardarEventos,
} from "./utils/storage";
import { supabaseConfigurado } from "./utils/supabaseClient";
import {
  actualizarCodigoEnUrl,
  crearSalaCompartida,
  guardarCambiosSala,
  leerCodigoDesdeUrl,
  obtenerSalaCompartida,
  suscribirSalaTiempoReal,
} from "./utils/syncService";

export default function App() {
  const [eventos, setEventos] = useState(cargarEventos);
  const [eventoActivoId, setEventoActivoId] = useState(() => cargarEventos()[0]?.id || "");
  const [tab, setTab] = useState("quincenas");
  const [modalModo, setModalModo] = useState(null);
  const [personaAdelantoId, setPersonaAdelantoId] = useState("");
  const [codigoSala, setCodigoSala] = useState(
    () => leerCodigoDesdeUrl() || cargarCodigoGuardado(),
  );
  const [syncEstado, setSyncEstado] = useState("local");
  const [modalCompartirOpen, setModalCompartirOpen] = useState(false);

  const lastSyncedJsonRef = useRef("");
  const suppressNextPushRef = useRef(false);

  const aplicarEventosRemotos = useCallback((remotos) => {
    if (!Array.isArray(remotos) || remotos.length === 0) return;
    const json = JSON.stringify(remotos);
    if (json === lastSyncedJsonRef.current) return;
    lastSyncedJsonRef.current = json;
    suppressNextPushRef.current = true;
    setEventos(remotos);
    guardarEventos(remotos);
  }, []);

  const sincronizarDesdeNube = useCallback(
    async (codigoObjetivo) => {
      if (!codigoObjetivo || !supabaseConfigurado) return { ok: false };
      setSyncEstado("cargando");
      const res = await obtenerSalaCompartida(codigoObjetivo);
      if (res.ok && res.eventos.length > 0) {
        aplicarEventosRemotos(res.eventos);
        setSyncEstado("sincronizado");
      } else if (res.ok) {
        setSyncEstado("sincronizado");
      } else {
        setSyncEstado("error");
      }
      return res;
    },
    [aplicarEventosRemotos],
  );

  useEffect(() => {
    guardarCodigoGuardado(codigoSala);
    actualizarCodigoEnUrl(codigoSala);

    if (!codigoSala || !supabaseConfigurado) {
      setSyncEstado("local");
      return;
    }

    let activo = true;
    sincronizarDesdeNube(codigoSala);

    const desuscribir = suscribirSalaTiempoReal(
      codigoSala,
      (remotos) => {
        if (!activo) return;
        aplicarEventosRemotos(remotos);
        setSyncEstado("sincronizado");
      },
      (status) => {
        if (!activo) return;
        if (status === "SUBSCRIBED") {
          setSyncEstado("sincronizado");
        }
      },
    );

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        sincronizarDesdeNube(codigoSala);
      }
    };
    window.addEventListener("focus", handleVisibility);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      activo = false;
      desuscribir();
      window.removeEventListener("focus", handleVisibility);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [codigoSala, aplicarEventosRemotos, sincronizarDesdeNube]);

  useEffect(() => {
    guardarEventos(eventos);

    if (suppressNextPushRef.current) {
      suppressNextPushRef.current = false;
      return;
    }

    if (!codigoSala || !supabaseConfigurado) return;

    const jsonActual = JSON.stringify(eventos);
    if (jsonActual === lastSyncedJsonRef.current) return;

    setSyncEstado("guardando");
    const timer = setTimeout(async () => {
      const res = await guardarCambiosSala(codigoSala, eventos);
      if (res.ok) {
        lastSyncedJsonRef.current = jsonActual;
        setSyncEstado("sincronizado");
      } else {
        setSyncEstado("error");
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [eventos, codigoSala]);

  const eventoActivo = useMemo(
    () => eventos.find((e) => e.id === eventoActivoId) || eventos[0],
    [eventos, eventoActivoId],
  );

  const plan = useMemo(() => calcularPlanEvento(eventoActivo), [eventoActivo]);

  const resumenTiempo = useMemo(() => {
    const diasLimite = calcularDiasHasta(eventoActivo.fechaLimite);
    const proxima = plan.filas.find((f) => !f.pagado);
    const diasProxima = proxima ? calcularDiasHasta(proxima.fecha) : null;
    return { diasLimite, proxima, diasProxima };
  }, [eventoActivo.fechaLimite, plan.filas]);

  const resumenGrupoReal = useMemo(() => {
    const integrantes = eventoActivo.integrantes || [];
    if (integrantes.length === 0) {
      return {
        faltaGrupo: plan.faltaPorPagarGrupo,
        totalAdelantosGrupo: 0,
        pagosAgenciaGrupo: 0,
      };
    }
    const planes = integrantes.map((p) => calcularPlanPersona(eventoActivo, p));
    return {
      faltaGrupo: round2(planes.reduce((acc, item) => acc + item.restante, 0)),
      totalAdelantosGrupo: round2(
        planes.reduce((acc, item) => acc + item.totalAdelantos, 0),
      ),
      pagosAgenciaGrupo: round2(
        planes.reduce((acc, item) => acc + item.pagoFinalAgencia, 0),
      ),
    };
  }, [eventoActivo, plan.faltaPorPagarGrupo]);

  const actualizarEventoActivo = (updater) => {
    setEventos((prev) =>
      prev.map((evt) => (evt.id === eventoActivo.id ? updater(evt) : evt)),
    );
  };

  const handleGuardarModal = (datos) => {
    if (modalModo === "editar") {
      actualizarEventoActivo((evt) => ({
        ...evt,
        ...datos,
        integrantes: crearIntegrantesIniciales(datos.personas, evt.integrantes),
      }));
      return;
    }

    const nuevo = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...datos,
      pagosPorQuincena: {},
      abonosExtra: [],
      integrantes: crearIntegrantesIniciales(datos.personas).map((p) => ({
        ...p,
        adelantoCubierto: datos.adelantoPorPersona > 0,
      })),
    };
    setEventos((prev) => [nuevo, ...prev]);
    setEventoActivoId(nuevo.id);
    setTab("quincenas");
  };

  const handleEliminarEvento = (id) => {
    setEventos((prev) => {
      if (prev.length <= 1) return prev;
      const filtrados = prev.filter((e) => e.id !== id);
      if (id === eventoActivo.id && filtrados[0]) {
        setEventoActivoId(filtrados[0].id);
      }
      return filtrados;
    });
  };

  const handleCambiarPagoQuincena = (fecha, valor) => {
    actualizarEventoActivo((evt) => {
      const next = { ...(evt.pagosPorQuincena || {}) };
      if (valor === "" || valor === null || valor === undefined) {
        delete next[fecha];
      } else {
        const parsed = Math.max(0, Number(valor));
        if (!Number.isNaN(parsed)) {
          next[fecha] = parsed;
        }
      }
      return { ...evt, pagosPorQuincena: next };
    });
  };

  const handleLimpiarPagos = () => {
    actualizarEventoActivo((evt) => ({
      ...evt,
      pagosPorQuincena: {},
    }));
  };

  const handleAplicarAdelantoPersona = ({ personaId, monto, nota, aplicarA }) => {
    actualizarEventoActivo((evt) => ({
      ...evt,
      integrantes: (evt.integrantes || []).map((p) => {
        if (p.id !== personaId) return p;
        return {
          ...p,
          adelantosPagos: [
            ...(p.adelantosPagos || []),
            {
              id: `ad-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              monto,
              nota,
              aplicarA: aplicarA || "quincenas",
              creadoEn: Date.now(),
            },
          ],
        };
      }),
    }));
  };

  const handleEliminarAdelantoPersona = (personaId, adelantoId) => {
    actualizarEventoActivo((evt) => ({
      ...evt,
      integrantes: (evt.integrantes || []).map((p) => {
        if (p.id !== personaId) return p;
        return {
          ...p,
          adelantosPagos: (p.adelantosPagos || []).filter(
            (item) => item.id !== adelantoId,
          ),
        };
      }),
    }));
  };

  const handleCambiarNombreIntegrante = (personaId, nombre) => {
    actualizarEventoActivo((evt) => ({
      ...evt,
      integrantes: (evt.integrantes || []).map((p) =>
        p.id === personaId ? { ...p, nombre } : p,
      ),
    }));
  };

  const handleToggleAdelantoIntegrante = (personaId) => {
    actualizarEventoActivo((evt) => ({
      ...evt,
      integrantes: (evt.integrantes || []).map((p) =>
        p.id === personaId
          ? { ...p, adelantoCubierto: !p.adelantoCubierto }
          : p,
      ),
    }));
  };

  const handleMarcarEstadoQuincenaPersona = (
    personaId,
    fecha,
    estado,
    monto,
    montoEsperado,
  ) => {
    actualizarEventoActivo((evt) => ({
      ...evt,
      integrantes: (evt.integrantes || []).map((p) => {
        if (p.id !== personaId) return p;
        const nextMap = { ...(p.quincenasPagadas || {}) };
        let faltanteConfirmado = Boolean(p.faltanteConfirmado);

        if (estado === "pendiente") {
          delete nextMap[fecha];
        } else if (estado === "omitida" || (estado === "parcial" && Number(monto) <= 0)) {
          nextMap[fecha] = {
            estado: "omitida",
            montoEsperado: montoEsperado ?? monto,
          };
          faltanteConfirmado = false;
        } else if (estado === "parcial") {
          const pagado = round2(Math.max(0, Number(monto) || 0));
          const esperado = round2(Math.max(0, Number(montoEsperado) || pagado));
          if (pagado >= esperado) {
            nextMap[fecha] = { estado: "pagada", monto: pagado };
          } else {
            nextMap[fecha] = {
              estado: "parcial",
              monto: pagado,
              montoEsperado: esperado,
            };
            faltanteConfirmado = false;
          }
        } else if (estado === "pagada") {
          nextMap[fecha] = { estado: "pagada", monto };
        }
        return { ...p, quincenasPagadas: nextMap, faltanteConfirmado };
      }),
    }));
  };

  const handleCambiarModoFaltante = (personaId, modo, confirmar = false) => {
    actualizarEventoActivo((evt) => ({
      ...evt,
      integrantes: (evt.integrantes || []).map((p) =>
        p.id === personaId
          ? {
              ...p,
              modoFaltante: modo ?? p.modoFaltante,
              faltanteConfirmado: confirmar,
            }
          : p,
      ),
    }));
  };

  const handleCrearSala = async (codigoOpcional) => {
    const res = await crearSalaCompartida(codigoOpcional, eventos);
    if (res.ok) {
      lastSyncedJsonRef.current = JSON.stringify(eventos);
      setCodigoSala(res.codigo);
      setSyncEstado("sincronizado");
    }
    return res;
  };

  const handleUnirseSala = async (codigoInput) => {
    const res = await obtenerSalaCompartida(codigoInput);
    if (res.ok) {
      if (res.eventos.length > 0) {
        aplicarEventosRemotos(res.eventos);
        setEventoActivoId(res.eventos[0]?.id || "");
      }
      setCodigoSala(res.codigo);
      setSyncEstado("sincronizado");
    }
    return res;
  };

  const handleSalirSala = () => {
    lastSyncedJsonRef.current = "";
    setCodigoSala("");
    setSyncEstado("local");
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="bg-white border-b border-neutral-200 sticky top-0 z-30">
        <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-600 flex items-center justify-center text-white">
              <Ticket className="w-5 h-5" />
            </div>
            <span className="font-extrabold text-base tracking-tight text-neutral-900">
              CuotaPlan
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setModalCompartirOpen(true)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                codigoSala
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100"
                  : "bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-50"
              }`}
            >
              {codigoSala ? (
                <>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      syncEstado === "guardando" || syncEstado === "cargando"
                        ? "bg-amber-500"
                        : syncEstado === "error"
                          ? "bg-red-500"
                          : "bg-emerald-500"
                    }`}
                  />
                  <span>Código: {codigoSala}</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" />
                  <span>Compartir código</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setModalModo("nuevo")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nuevo evento
            </button>
          </div>
        </div>
      </header>

      <main className="w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {eventos.map((evt) => {
            const activo = evt.id === eventoActivo.id;
            return (
              <button
                key={evt.id}
                type="button"
                onClick={() => setEventoActivoId(evt.id)}
                className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                  activo
                    ? "bg-red-600 border-red-600 text-white"
                    : "bg-white border-neutral-200 text-neutral-700 hover:border-neutral-300"
                }`}
              >
                {evt.nombre}
              </button>
            );
          })}
        </div>

        <section className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900">
                {eventoActivo.nombre}
              </h1>
              <p className="text-sm text-neutral-500 mt-1">
                {plan.personas} persona{plan.personas === 1 ? "" : "s"} ·{" "}
                {formatMoney(plan.costoPersona)} c/u · Adelanto{" "}
                {formatMoney(plan.adelantoPersona)} c/u · Límite{" "}
                {formatShortDate(eventoActivo.fechaLimite)} (
                {resumenTiempo.diasLimite !== null
                  ? resumenTiempo.diasLimite >= 0
                    ? `faltan ${resumenTiempo.diasLimite} días`
                    : `venció hace ${Math.abs(resumenTiempo.diasLimite)} días`
                  : ""}
                )
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModalModo("editar")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-neutral-300 hover:bg-neutral-50 text-xs font-semibold text-neutral-700 transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Editar datos
              </button>

              {eventos.length > 1 && (
                <button
                  type="button"
                  title="Eliminar evento"
                  onClick={() => handleEliminarEvento(eventoActivo.id)}
                  className="p-2 rounded-xl bg-white border border-neutral-300 hover:border-red-300 hover:text-red-600 text-neutral-500 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-neutral-100">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-neutral-500">
                Por quincena base (c/u)
              </span>
              <p className="text-3xl font-extrabold text-red-600 tracking-tight">
                {formatMoney(plan.cuotaPendienteActual)}
              </p>
              <span className="text-xs text-neutral-500 block">
                {resumenTiempo.proxima
                  ? `Próxima: ${formatShortDate(resumenTiempo.proxima.fecha)} (${formatearDiasRelativos(resumenTiempo.diasProxima)})`
                  : "Todas las quincenas cubiertas"}
              </span>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-semibold text-neutral-500">
                Falta por pagar (grupo real)
              </span>
              <p className="text-3xl font-extrabold text-neutral-900 tracking-tight">
                {formatMoney(resumenGrupoReal.faltaGrupo)}
              </p>
              <span className="text-xs text-neutral-500 block">
                Base c/u: {formatMoney(plan.faltaPorPagarPersona)}
                {resumenGrupoReal.pagosAgenciaGrupo > 0
                  ? ` · Aparte agencia: ${formatMoney(resumenGrupoReal.pagosAgenciaGrupo)}`
                  : resumenGrupoReal.totalAdelantosGrupo > 0
                    ? ` · Adelantos: ${formatMoney(resumenGrupoReal.totalAdelantosGrupo)}`
                    : ""}
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-neutral-500">
                <span>Días para límite</span>
                <span className="text-neutral-900">{plan.progresoPorcentaje}%</span>
              </div>
              <p className="text-3xl font-extrabold text-neutral-900 tracking-tight">
                {resumenTiempo.diasLimite !== null
                  ? Math.max(0, resumenTiempo.diasLimite)
                  : 0}{" "}
                <span className="text-base font-semibold text-neutral-500">
                  días · {plan.liquidado ? 0 : plan.quincenasPendientes} qnas
                </span>
              </p>
              <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-red-600 rounded-full transition-all duration-300"
                  style={{ width: `${plan.progresoPorcentaje}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        <div className="border-b border-neutral-200 flex gap-6 overflow-x-auto">
          {[
            { id: "quincenas", label: "Quincenas" },
            { id: "adelanto", label: "Adelanto de pagos" },
            { id: "personas", label: `Personas (${plan.personas})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                tab === item.id
                  ? "border-red-600 text-red-600"
                  : "border-transparent text-neutral-500 hover:text-neutral-800"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === "quincenas" && (
          <TablaQuincenas
            plan={plan}
            pagosPorQuincena={eventoActivo.pagosPorQuincena || {}}
            onCambiarPagoQuincena={handleCambiarPagoQuincena}
            onLimpiarPagosQuincena={handleLimpiarPagos}
          />
        )}

        {tab === "adelanto" && (
          <AdelantoPagosPanel
            evento={eventoActivo}
            personaSeleccionadaId={personaAdelantoId}
            onSelectPersona={setPersonaAdelantoId}
            onAplicarAdelanto={handleAplicarAdelantoPersona}
            onEliminarAdelanto={handleEliminarAdelantoPersona}
          />
        )}

        {tab === "personas" && (
          <ControlPersonasPanel
            evento={eventoActivo}
            onCambiarNombreIntegrante={handleCambiarNombreIntegrante}
            onToggleAdelantoIntegrante={handleToggleAdelantoIntegrante}
            onMarcarEstadoQuincenaPersona={handleMarcarEstadoQuincenaPersona}
            onCambiarModoFaltante={handleCambiarModoFaltante}
            onIrAdelantoPersona={(personaId) => {
              setPersonaAdelantoId(personaId);
              setTab("adelanto");
            }}
          />
        )}
      </main>

      <EventFormModal
        open={modalModo !== null}
        eventoEditar={modalModo === "editar" ? eventoActivo : null}
        onClose={() => setModalModo(null)}
        onGuardar={handleGuardarModal}
      />

      <CompartirModal
        open={modalCompartirOpen}
        codigoSala={codigoSala}
        syncEstado={syncEstado}
        supabaseConfigurado={supabaseConfigurado}
        onClose={() => setModalCompartirOpen(false)}
        onCrearSala={handleCrearSala}
        onUnirseSala={handleUnirseSala}
        onSalirSala={handleSalirSala}
        onForzarRefresco={() => sincronizarDesdeNube(codigoSala)}
      />
    </div>
  );
}
