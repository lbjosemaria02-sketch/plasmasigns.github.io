// ============================================================
// CONFIGURACIÓN DE CAMPAÑA - PLASMA SIGNS
// Cambia aquí el último día para pedir en Reyes (formato AAAA-MM-DD) y también en navidad.js.
// Se puede pedir hasta las 23:59 de ese día (hora de España: Europe/Madrid).
// Los textos dicen "antes del" día siguiente: con 2026-12-28 se lee "antes del 29 de diciembre".
// Modo de prueba: añade ?fecha=2026-12-20 (o 2026-12-29) a la URL.
// ============================================================
const CAMPANA = {
  reyesLimite: "2026-12-28" // último día para pedir y que llegue en Reyes
};

(function () {
  const MESES = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"
  ];

  function obtenerFechaHoyMadrid() {
    try {
      const params = new URLSearchParams(window.location.search);
      const fechaPrueba = params.get("fecha");
      if (fechaPrueba && /^\d{4}-\d{2}-\d{2}$/.test(fechaPrueba.trim())) {
        return fechaPrueba.trim();
      }
    } catch (e) {}

    const parts = new Intl.DateTimeFormat("es-ES", {
      timeZone: "Europe/Madrid",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(new Date());

    const year = parts.find(p => p.type === "year").value;
    const month = parts.find(p => p.type === "month").value;
    const day = parts.find(p => p.type === "day").value;
    return `${year}-${month}-${day}`;
  }

  function parsearISO(fechaStr) {
    const [y, m, d] = fechaStr.split("-").map(Number);
    return { year: y, month: m, day: d };
  }

  function formatearFechaLarga(fechaStr) {
    const { month, day } = parsearISO(fechaStr);
    return `${day} de ${MESES[month - 1]}`;
  }

  function formatearFechaCorta(fechaStr) {
    const { month, day } = parsearISO(fechaStr);
    return `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}`;
  }

  function diaSiguiente(fechaStr) {
    const { year, month, day } = parsearISO(fechaStr);
    return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
  }

  function obtenerFase(hoyStr) {
    // Fase 2: Campaña de Reyes activa; Fase 3: campaña finalizada
    if (hoyStr <= CAMPANA.reyesLimite) return 2;
    return 3;
  }

  const hoy = obtenerFechaHoyMadrid();
  const fase = obtenerFase(hoy);
  const reyesLarga = formatearFechaLarga(diaSiguiente(CAMPANA.reyesLimite));
  const reyesCorta = formatearFechaCorta(diaSiguiente(CAMPANA.reyesLimite));
  const fechaLimiteFase = fase === 2 ? reyesLarga : "";

  window.PLASMA_CAMPANA = {
    CAMPANA,
    hoy,
    fase,
    reyesLarga,
    reyesCorta,
    fechaLimiteFase
  };

  function aplicarCampana() {
    // 1. Barra superior (todas las páginas)
    const barraDesktop = document.getElementById("barra-fase-texto-desktop");
    const barraMovil = document.getElementById("barra-fase-texto-movil");

    if (barraDesktop) {
      if (fase === 2) {
        barraDesktop.innerHTML = `<span class="mx-2 text-yellow-500/50">|</span><span class="text-white">👑 Pide antes del <span class="text-yellow-400 underline decoration-yellow-400">${reyesLarga}</span> y llega para Reyes ✨</span>`;
      } else {
        barraDesktop.remove();
      }
    }

    if (barraMovil) {
      if (fase === 2) {
        barraMovil.innerHTML = `👑 Pide antes del <span class="text-yellow-400 underline decoration-yellow-400">${reyesLarga}</span> y llega para Reyes ✨`;
      } else {
        barraMovil.remove();
      }
    }

    // 2. Elementos visibles solo durante la campaña de Reyes
    document.querySelectorAll("[data-campana-solo-fases='1,2']").forEach(el => {
      if (fase === 2) {
        el.classList.remove("hidden");
      } else {
        el.remove();
      }
    });

    // 3. Texto de fecha debajo del banner de portada (index.html)
    const portadaFechaEl = document.getElementById("portada-fecha-texto");
    if (portadaFechaEl && fase === 2) {
      portadaFechaEl.innerHTML = `👑 Pide antes del <strong>${reyesLarga}</strong> y llega para Reyes`;
    }

    // 4. Bloque para quien regala debajo del título (coche.html / moto.html)
    const bloqueRegaloEl = document.getElementById("bloque-regalo-titulo");
    if (bloqueRegaloEl) {
      const vehiculo = bloqueRegaloEl.dataset.vehiculo === "moto" ? "moto" : "coche";
      if (fase === 2) {
        bloqueRegaloEl.textContent = `🎁 ¿Para tu novio, tu padre o tu hijo? Mándanos una foto de su ${vehiculo} y te llega lista para regalar en Reyes.`;
      } else {
        bloqueRegaloEl.textContent = `🎁 ¿Para tu novio, tu padre o tu hijo? Mándanos una foto de su ${vehiculo}: la fabricamos y te la enviamos en 2–5 días laborables.`;
      }
    }

    // 5. Texto de fecha límite si la foto queda pendiente por WhatsApp (coche.html / moto.html)
    const fotoPendientePlazoEl = document.getElementById("foto-pendiente-plazo");
    if (fotoPendientePlazoEl) {
      if (fase === 2) {
        fotoPendientePlazoEl.textContent = `Para que llegue a tiempo, mándala antes del ${fechaLimiteFase}.`;
        fotoPendientePlazoEl.classList.remove("hidden");
      } else {
        fotoPendientePlazoEl.textContent = "";
        fotoPendientePlazoEl.classList.add("hidden");
      }
    }

    // 6. Nota junto al botón Pagar (coche.html / moto.html)
    const notaEnvioPagarEl = document.getElementById("nota-envio-pagar");
    if (notaEnvioPagarEl) {
      if (fase === 2) {
        notaEnvioPagarEl.innerHTML = `📦 La fabricamos y la enviamos en 2–5 días laborables. <span class="block sm:inline font-semibold text-gray-700 mt-0.5 sm:mt-0">👑 Pide antes del ${reyesLarga} y llega para Reyes.</span>`;
      } else {
        notaEnvioPagarEl.textContent = "📦 La fabricamos y la enviamos en 2–5 días laborables.";
      }
    }

    // 7. FAQ "¿Llega a tiempo?" dinámica
    const faqPlazoEl = document.getElementById("faq-plazo-campana");
    if (faqPlazoEl) {
      if (fase === 2) {
        faqPlazoEl.textContent = ` Si pides antes del ${reyesLarga}, llega para Reyes.`;
      } else {
        faqPlazoEl.textContent = "";
      }
    }

    // Actualizar también el JSON-LD de FAQPage con la fecha activa de Reyes
    const faqJsonEl = document.getElementById("faq-jsonld");
    if (faqJsonEl) {
      try {
        const schema = JSON.parse(faqJsonEl.textContent);
        if (schema && Array.isArray(schema.mainEntity)) {
          const itemTiempo = schema.mainEntity.find(q => q.name && q.name.includes("Llega a tiempo"));
          if (itemTiempo && itemTiempo.acceptedAnswer) {
            const extra = fase === 2
              ? ` Si pides antes del ${reyesLarga}, llega para Reyes. La fecha de Reyes es para la Península.`
              : "";
            itemTiempo.acceptedAnswer.text = `La fabricamos y la enviamos en 2–5 días laborables, con envío gratis a la Península.${extra} Península gratis · Baleares 5 € · Canarias 20 €.`;
            faqJsonEl.textContent = JSON.stringify(schema, null, 2);
          }
        }
      } catch (e) {}
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", aplicarCampana);
  } else {
    aplicarCampana();
  }
})();
