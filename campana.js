// ============================================================
// CONFIGURACIÓN DE CAMPAÑA - PLASMA SIGNS
// Cambia aquí las fechas límite (formato AAAA-MM-DD).
// Cada fecha es válida hasta las 23:59 de ese día (hora de España: Europe/Madrid).
// Modo de prueba: añade ?fecha=2026-12-20 a la URL para simular cualquier día.
// ============================================================
const CAMPANA = {
  navidadLimite: "2026-12-18", // último día para pedir y que llegue en Navidad
  reyesLimite:   "2026-12-28"  // último día para pedir y que llegue en Reyes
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

  function obtenerFase(hoyStr) {
    if (hoyStr <= CAMPANA.navidadLimite) return 1;
    if (hoyStr <= CAMPANA.reyesLimite) return 2;
    return 3;
  }

  const hoy = obtenerFechaHoyMadrid();
  const fase = obtenerFase(hoy);

  const navParsed = parsearISO(CAMPANA.navidadLimite);
  const reyParsed = parsearISO(CAMPANA.reyesLimite);

  const navidadLarga = formatearFechaLarga(CAMPANA.navidadLimite);
  const reyesLarga = formatearFechaLarga(CAMPANA.reyesLimite);
  const navidadCorta = formatearFechaCorta(CAMPANA.navidadLimite);
  const reyesCorta = formatearFechaCorta(CAMPANA.reyesLimite);

  // Si ambos límites caen en el mismo mes (p. ej. diciembre), en Fase 1 abreviamos "Antes del 28"
  const reyesCortoEnFase1 = (navParsed.month === reyParsed.month && navParsed.year === reyParsed.year)
    ? String(reyParsed.day)
    : reyesLarga;

  const fechaLimiteFase = fase === 1 ? navidadLarga : (fase === 2 ? reyesLarga : "");

  window.PLASMA_CAMPANA = {
    CAMPANA,
    hoy,
    fase,
    navidadLarga,
    reyesLarga,
    navidadCorta,
    reyesCorta,
    reyesCortoEnFase1,
    fechaLimiteFase
  };

  function aplicarCampana() {
    // 1. Barra superior (todas las páginas)
    const barraDesktop = document.getElementById("barra-fase-texto-desktop");
    const barraMovil = document.getElementById("barra-fase-texto-movil");

    if (barraDesktop) {
      if (fase === 1) {
        barraDesktop.innerHTML = `<span class="mx-2 text-yellow-500/50">|</span><span class="text-white">🎄 Pide antes del <span class="text-yellow-400 underline decoration-yellow-400">${navidadLarga}</span> y llega para Navidad · 👑 Antes del <span class="text-yellow-400 underline decoration-yellow-400">${reyesCortoEnFase1}</span>, para Reyes ✨</span>`;
      } else if (fase === 2) {
        barraDesktop.innerHTML = `<span class="mx-2 text-yellow-500/50">|</span><span class="text-white">👑 Pide antes del <span class="text-yellow-400 underline decoration-yellow-400">${reyesLarga}</span> y llega para Reyes ✨</span>`;
      } else {
        barraDesktop.remove();
      }
    }

    if (barraMovil) {
      if (fase === 1) {
        const mensajesMovil = [
          `🎄 Antes del <span class="text-yellow-400 underline decoration-yellow-400">${navidadCorta}</span> llega para Navidad`,
          `👑 Antes del <span class="text-yellow-400 underline decoration-yellow-400">${reyesCorta}</span> llega para Reyes ✨`
        ];
        let indiceMovil = 0;
        barraMovil.innerHTML = mensajesMovil[0];

        setInterval(() => {
          barraMovil.classList.add("opacity-0");
          setTimeout(() => {
            indiceMovil = (indiceMovil + 1) % mensajesMovil.length;
            barraMovil.innerHTML = mensajesMovil[indiceMovil];
            barraMovil.classList.remove("opacity-0");
          }, 400);
        }, 4000);
      } else if (fase === 2) {
        barraMovil.innerHTML = `👑 Pide antes del <span class="text-yellow-400 underline decoration-yellow-400">${reyesLarga}</span> y llega para Reyes ✨`;
      } else {
        barraMovil.remove();
      }
    }

    // 2. Elementos visibles solo en fases 1 y 2 (banner portada, decoración Reyes, notas de plazo)
    document.querySelectorAll("[data-campana-solo-fases='1,2']").forEach(el => {
      if (fase === 1 || fase === 2) {
        el.classList.remove("hidden");
      } else {
        el.remove();
      }
    });

    // 3. Texto de fecha debajo del banner de portada (index.html)
    const portadaFechaEl = document.getElementById("portada-fecha-texto");
    if (portadaFechaEl) {
      if (fase === 1) {
        portadaFechaEl.innerHTML = `🎄 Pide antes del <strong>${navidadLarga}</strong> y llega para Navidad · 👑 antes del <strong>${reyesCortoEnFase1}</strong>, para Reyes`;
      } else if (fase === 2) {
        portadaFechaEl.innerHTML = `👑 Pide antes del <strong>${reyesLarga}</strong> y llega para Reyes`;
      }
    }

    // 4. Bloque para quien regala debajo del título (coche.html / moto.html)
    const bloqueRegaloEl = document.getElementById("bloque-regalo-titulo");
    if (bloqueRegaloEl) {
      const vehiculo = bloqueRegaloEl.dataset.vehiculo === "moto" ? "moto" : "coche";
      if (fase === 1) {
        bloqueRegaloEl.textContent = `🎁 ¿Para tu novio, tu padre o tu hijo? Mándanos una foto de su ${vehiculo} y te llega lista para regalar en Navidad o en Reyes.`;
      } else if (fase === 2) {
        bloqueRegaloEl.textContent = `🎁 ¿Para tu novio, tu padre o tu hijo? Mándanos una foto de su ${vehiculo} y te llega lista para regalar en Reyes.`;
      } else {
        bloqueRegaloEl.textContent = `🎁 ¿Para tu novio, tu padre o tu hijo? Mándanos una foto de su ${vehiculo} y en 2–3 días laborables la tienes en casa.`;
      }
    }

    // 5. Texto de fecha límite si la foto queda pendiente por WhatsApp (coche.html / moto.html)
    const fotoPendientePlazoEl = document.getElementById("foto-pendiente-plazo");
    if (fotoPendientePlazoEl) {
      if (fase === 1 || fase === 2) {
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
      if (fase === 1) {
        notaEnvioPagarEl.innerHTML = `📦 La fabricamos y la enviamos en 2–3 días laborables. <span class="block sm:inline font-semibold text-gray-700 mt-0.5 sm:mt-0">🎄 Pide antes del ${navidadLarga} y llega para Navidad.</span>`;
      } else if (fase === 2) {
        notaEnvioPagarEl.innerHTML = `📦 La fabricamos y la enviamos en 2–3 días laborables. <span class="block sm:inline font-semibold text-gray-700 mt-0.5 sm:mt-0">👑 Pide antes del ${reyesLarga} y llega para Reyes.</span>`;
      } else {
        notaEnvioPagarEl.textContent = "📦 La fabricamos y la enviamos en 2–3 días laborables.";
      }
    }

    // 7. FAQ "¿Llega a tiempo?" dinámica
    const faqPlazoEl = document.getElementById("faq-plazo-campana");
    if (faqPlazoEl) {
      if (fase === 1) {
        faqPlazoEl.textContent = ` Si pides antes del ${navidadLarga}, llega para Navidad, y antes del ${reyesCortoEnFase1}, para Reyes.`;
      } else if (fase === 2) {
        faqPlazoEl.textContent = ` Si pides antes del ${reyesLarga}, llega para Reyes.`;
      } else {
        faqPlazoEl.textContent = "";
      }
    }

    // Actualizar también el JSON-LD de FAQPage con las fechas activas de CAMPANA
    const faqJsonEl = document.getElementById("faq-jsonld");
    if (faqJsonEl) {
      try {
        const schema = JSON.parse(faqJsonEl.textContent);
        if (schema && Array.isArray(schema.mainEntity)) {
          const itemTiempo = schema.mainEntity.find(q => q.name && q.name.includes("Llega a tiempo"));
          if (itemTiempo && itemTiempo.acceptedAnswer) {
            let extra = "";
            if (fase === 1) {
              extra = ` Si pides antes del ${navidadLarga}, llega para Navidad, y antes del ${reyesCortoEnFase1}, para Reyes. Las fechas de Navidad y Reyes son para la Península.`;
            } else if (fase === 2) {
              extra = ` Si pides antes del ${reyesLarga}, llega para Reyes. Las fechas de Navidad y Reyes son para la Península.`;
            }
            itemTiempo.acceptedAnswer.text = `La fabricamos y la enviamos en 2–3 días laborables, con envío gratis a la Península.${extra} Baleares y Canarias: consúltanos el precio y el plazo por WhatsApp.`;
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
