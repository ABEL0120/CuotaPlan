import { useState } from "react";
import { Check, Cloud, CloudOff, Copy, Link2, LogOut, RefreshCw, X } from "lucide-react";
import {
  construirLinkCompartido,
  normalizarCodigoSala,
} from "../utils/syncService";

export function CompartirModal({
  open,
  codigoSala,
  syncEstado,
  supabaseConfigurado,
  onClose,
  onCrearSala,
  onUnirseSala,
  onSalirSala,
  onForzarRefresco,
}) {
  const [codigoNuevo, setCodigoNuevo] = useState("");
  const [codigoUnirse, setCodigoUnirse] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [copiado, setCopiado] = useState("");

  if (!open) return null;

  const copiarTexto = async (texto, tipo) => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(tipo);
      setTimeout(() => setCopiado(""), 1800);
    } catch {
      return;
    }
  };

  const handleCrear = async (e) => {
    e.preventDefault();
    setError("");
    setCargando(true);
    const res = await onCrearSala(codigoNuevo);
    setCargando(false);
    if (!res.ok) {
      setError(res.error || "No se pudo crear el código.");
      return;
    }
    setCodigoNuevo("");
  };

  const handleUnirse = async (e) => {
    e.preventDefault();
    setError("");
    setCargando(true);
    const res = await onUnirseSala(codigoUnirse);
    setCargando(false);
    if (!res.ok) {
      setError(res.error || "No se pudo conectar con ese código.");
      return;
    }
    setCodigoUnirse("");
  };

  const linkCompartido = codigoSala ? construirLinkCompartido(codigoSala) : "";

  return (
    <div className="fixed inset-0 z-50 bg-neutral-950/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white border border-neutral-200 rounded-2xl p-6 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-neutral-900">
              Código compartido en vivo
            </h2>
            <p className="text-sm text-neutral-500 mt-0.5">
              Sincroniza tus eventos y quincenas entre tu laptop, celular o amigos.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!supabaseConfigurado && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 space-y-1">
            <span className="font-bold flex items-center gap-1.5">
              <CloudOff className="w-4 h-4" />
              Modo local (sin conexión en la nube configurada aún)
            </span>
            <p>
              Para sincronizar entre dispositivos agrega{" "}
              <code className="font-mono font-semibold">VITE_SUPABASE_URL</code> y{" "}
              <code className="font-mono font-semibold">VITE_SUPABASE_ANON_KEY</code>{" "}
              en <code className="font-mono font-semibold">.env</code> (o en Vercel) y corre{" "}
              <code className="font-mono font-semibold">supabase.sql</code> en Supabase.
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        {codigoSala ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-neutral-50 border border-neutral-200 p-5 text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-neutral-200 text-xs font-semibold text-neutral-700">
                {syncEstado === "local" || syncEstado === "error" ? (
                  <CloudOff className="w-3.5 h-3.5 text-amber-600" />
                ) : (
                  <Cloud className="w-3.5 h-3.5 text-emerald-600" />
                )}
                {syncEstado === "guardando"
                  ? "Guardando cambios..."
                  : syncEstado === "cargando"
                    ? "Sincronizando..."
                    : syncEstado === "error"
                      ? "Error al sincronizar"
                      : syncEstado === "local"
                        ? "Modo local (sin nube)"
                        : "Conectado en vivo"}
              </div>

              <div>
                <span className="text-xs text-neutral-500 block">
                  Tu código compartido
                </span>
                <p className="text-3xl font-black tracking-widest text-red-600 mt-1">
                  {codigoSala}
                </p>
              </div>

              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => copiarTexto(codigoSala, "codigo")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-semibold text-white cursor-pointer"
                >
                  {copiado === "codigo" ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiado === "codigo" ? "Código copiado" : "Copiar código"}
                </button>

                <button
                  type="button"
                  onClick={() => copiarTexto(linkCompartido, "link")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-neutral-300 hover:bg-neutral-50 text-xs font-semibold text-neutral-700 cursor-pointer"
                >
                  {copiado === "link" ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Link2 className="w-3.5 h-3.5" />
                  )}
                  {copiado === "link" ? "Enlace copiado" : "Copiar enlace directo"}
                </button>

                <button
                  type="button"
                  onClick={onForzarRefresco}
                  title="Sincronizar ahora"
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-neutral-300 hover:bg-neutral-50 text-xs font-semibold text-neutral-700 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleUnirse} className="space-y-2 pt-2 border-t border-neutral-200">
              <span className="text-xs font-semibold text-neutral-700 block">
                Cambiar a otro código compartido
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={codigoUnirse}
                  onChange={(e) => setCodigoUnirse(normalizarCodigoSala(e.target.value))}
                  placeholder="Ej. CP-4829"
                  className="flex-1 px-3 py-2 rounded-xl bg-white border border-neutral-300 focus:border-red-600 focus:outline-none text-sm font-semibold uppercase text-neutral-900"
                />
                <button
                  type="submit"
                  disabled={cargando || !supabaseConfigurado}
                  className="px-4 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 disabled:opacity-40 text-xs font-semibold text-white cursor-pointer"
                >
                  Cambiar
                </button>
              </div>
            </form>

            <div className="flex justify-between items-center pt-2">
              <button
                type="button"
                onClick={() => {
                  onSalirSala();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 hover:text-red-600 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Desconectar este dispositivo
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-white border border-neutral-300 hover:bg-neutral-50 text-xs font-semibold text-neutral-700 cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <form
              onSubmit={handleCrear}
              className="rounded-xl border border-neutral-200 p-4 space-y-3"
            >
              <div>
                <h3 className="text-sm font-bold text-neutral-900">
                  1. Crear código nuevo para compartir
                </h3>
                <p className="text-xs text-neutral-500">
                  Sube los eventos que tienes ahorita y te genera un código para abrirlo en tu celular.
                </p>
              </div>

              <input
                type="text"
                value={codigoNuevo}
                onChange={(e) => setCodigoNuevo(normalizarCodigoSala(e.target.value))}
                placeholder="Código opcional (ej. PALNORTE27) o vacío = automático"
                className="w-full px-3 py-2 rounded-xl bg-white border border-neutral-300 focus:border-red-600 focus:outline-none text-sm font-semibold uppercase text-neutral-900"
              />

              <button
                type="submit"
                disabled={cargando || !supabaseConfigurado}
                className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-40 text-sm font-semibold text-white cursor-pointer"
              >
                {cargando ? "Creando..." : "Generar código compartido"}
              </button>
            </form>

            <form
              onSubmit={handleUnirse}
              className="rounded-xl border border-neutral-200 p-4 space-y-3"
            >
              <div>
                <h3 className="text-sm font-bold text-neutral-900">
                  2. Ya tengo un código (cargar en este dispositivo)
                </h3>
                <p className="text-xs text-neutral-500">
                  Escribe el código que generaste en tu otro dispositivo para traer todo al instante.
                </p>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={codigoUnirse}
                  onChange={(e) => setCodigoUnirse(normalizarCodigoSala(e.target.value))}
                  placeholder="Ej. CP-4829"
                  className="flex-1 px-3 py-2 rounded-xl bg-white border border-neutral-300 focus:border-red-600 focus:outline-none text-sm font-semibold uppercase text-neutral-900"
                />
                <button
                  type="submit"
                  disabled={cargando || !supabaseConfigurado}
                  className="px-4 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 disabled:opacity-40 text-sm font-semibold text-white cursor-pointer"
                >
                  {cargando ? "Cargando..." : "Unirme"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
