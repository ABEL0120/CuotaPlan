import { supabase, supabaseConfigurado } from "./supabaseClient";

const TABLA = "cuotaplan_salas";
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const normalizarCodigoSala = (raw) =>
  String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "");

export const generarCodigoAleatorio = () => {
  let sufijo = "";
  for (let i = 0; i < 4; i++) {
    sufijo += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return `CP-${sufijo}`;
};

export const leerCodigoDesdeUrl = () => {
  try {
    const params = new URLSearchParams(window.location.search);
    const code = normalizarCodigoSala(params.get("sala"));
    return code.length >= 3 ? code : "";
  } catch {
    return "";
  }
};

export const actualizarCodigoEnUrl = (codigo) => {
  try {
    const url = new URL(window.location.href);
    if (codigo) {
      url.searchParams.set("sala", codigo);
    } else {
      url.searchParams.delete("sala");
    }
    window.history.replaceState({}, "", url.toString());
  } catch {
    return;
  }
};

export const construirLinkCompartido = (codigo) => {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set("sala", codigo);
    return url.toString();
  } catch {
    return `?sala=${encodeURIComponent(codigo)}`;
  }
};

export const crearSalaCompartida = async (codigoOpcional, eventos) => {
  if (!supabaseConfigurado || !supabase) {
    return {
      ok: false,
      error:
        "Falta configurar VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY para sincronizar en la nube.",
    };
  }

  let codigo = normalizarCodigoSala(codigoOpcional);
  const fuePersonalizado = Boolean(codigo);
  if (!codigo) {
    codigo = generarCodigoAleatorio();
  } else if (codigo.length < 3) {
    return {
      ok: false,
      error: "El código debe tener al menos 3 caracteres (letras o números).",
    };
  }

  const { data: existente, error: errorBusqueda } = await supabase
    .from(TABLA)
    .select("codigo")
    .eq("codigo", codigo)
    .maybeSingle();

  if (errorBusqueda) {
    return { ok: false, error: errorBusqueda.message };
  }

  if (existente) {
    if (fuePersonalizado) {
      return {
        ok: false,
        error: `El código "${codigo}" ya está en uso. Únete a él o escribe otro diferente.`,
      };
    }
    codigo = `${generarCodigoAleatorio()}-${Math.floor(10 + Math.random() * 89)}`;
  }

  const { error } = await supabase.from(TABLA).insert({
    codigo,
    eventos,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, codigo };
};

export const obtenerSalaCompartida = async (codigoRaw) => {
  if (!supabaseConfigurado || !supabase) {
    return {
      ok: false,
      error:
        "Falta configurar VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY para sincronizar en la nube.",
    };
  }

  const codigo = normalizarCodigoSala(codigoRaw);
  if (codigo.length < 3) {
    return {
      ok: false,
      error: "Ingresa un código válido de al menos 3 caracteres.",
    };
  }

  const { data, error } = await supabase
    .from(TABLA)
    .select("codigo, eventos, updated_at")
    .eq("codigo", codigo)
    .maybeSingle();

  if (error) {
    return { ok: false, error: error.message };
  }

  if (!data) {
    return {
      ok: false,
      error: `No se encontró ninguna sala con el código "${codigo}".`,
    };
  }

  const eventos = Array.isArray(data.eventos) ? data.eventos : [];
  return { ok: true, codigo: data.codigo, eventos };
};

export const guardarCambiosSala = async (codigoRaw, eventos) => {
  if (!supabaseConfigurado || !supabase) return { ok: false };
  const codigo = normalizarCodigoSala(codigoRaw);
  if (!codigo) return { ok: false };

  const { error } = await supabase
    .from(TABLA)
    .upsert(
      {
        codigo,
        eventos,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "codigo" },
    );

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
};

export const suscribirSalaTiempoReal = (
  codigoRaw,
  onRemoteEventos,
  onStatusChange,
) => {
  if (!supabaseConfigurado || !supabase) return () => {};
  const codigo = normalizarCodigoSala(codigoRaw);
  if (!codigo) return () => {};

  const channel = supabase
    .channel(`cuotaplan-sala-${codigo}-${Date.now()}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: TABLA,
        filter: `codigo=eq.${codigo}`,
      },
      (payload) => {
        const nuevos = payload?.new?.eventos;
        if (Array.isArray(nuevos) && nuevos.length > 0) {
          onRemoteEventos(nuevos);
        }
      },
    )
    .subscribe((status) => {
      if (onStatusChange) onStatusChange(status);
    });

  return () => {
    supabase.removeChannel(channel);
  };
};
