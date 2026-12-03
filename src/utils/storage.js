const STORAGE_KEY = "cuotaplan_eventos_v1";
const LEGACY_STORAGE_KEY = "festival_pagos_eventos_v1";
const CODIGO_STORAGE_KEY = "cuotaplan_codigo_v1";

export const cargarCodigoGuardado = () => {
  try {
    return localStorage.getItem(CODIGO_STORAGE_KEY) || "";
  } catch {
    return "";
  }
};

export const guardarCodigoGuardado = (codigo) => {
  try {
    if (codigo) {
      localStorage.setItem(CODIGO_STORAGE_KEY, codigo);
    } else {
      localStorage.removeItem(CODIGO_STORAGE_KEY);
    }
  } catch {
    return;
  }
};

export const crearIntegrantesIniciales = (cantidad, yaExistentes = []) => {
  const total = Math.max(1, Math.floor(Number(cantidad) || 1));
  return Array.from({ length: total }, (_, idx) => {
    const prev = yaExistentes[idx];
    if (prev) {
      return {
        ...prev,
        modoFaltante: prev.modoFaltante || "ajustar_quincenas",
        faltanteConfirmado: Boolean(prev.faltanteConfirmado),
        adelantosPagos: Array.isArray(prev.adelantosPagos)
          ? prev.adelantosPagos
          : [],
        quincenasPagadas: prev.quincenasPagadas || {},
      };
    }
    return {
      id: `p-${idx + 1}-${Math.random().toString(36).slice(2, 6)}`,
      nombre: idx === 0 ? "Yo" : `Persona ${idx + 1}`,
      adelantoCubierto: false,
      modoFaltante: "ajustar_quincenas",
      faltanteConfirmado: false,
      adelantosPagos: [],
      quincenasPagadas: {},
    };
  });
};

export const crearEventosIniciales = () => [
  {
    id: "evt-palnorte-2027",
    nombre: "Pa'l Norte 2027",
    lugar: "Parque Fundidora · Monterrey",
    personas: 6,
    costoPorPersona: 10250,
    adelantoPorPersona: 900,
    fechaInicio: "2026-11-30",
    fechaLimite: "2027-03-31",
    fechaLimiteAgencia: "2027-04-15",
    pagosPorQuincena: {},
    abonosExtra: [],
    integrantes: crearIntegrantesIniciales(6).map((p) => ({
      ...p,
      adelantoCubierto: true,
    })),
  },
];

export const cargarEventos = () => {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return crearEventosIniciales();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return crearEventosIniciales();
    }
    return parsed;
  } catch {
    return crearEventosIniciales();
  }
};

export const guardarEventos = (eventos) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(eventos));
  } catch {
    return;
  }
};
