// ============================================================
// CONFIGURACIÓN DE CAMPAÑA DE REYES (Páginas legales) - PLASMA SIGNS
// Si cambias reyesLimite en campana.js, cambia también aquí fechaLimite (último día para pedir)
// y textoFecha (el día siguiente, porque el texto dice "antes del")
// ============================================================
const FECHA_LIMITE_REYES = {
    fechaLimite: '2026-12-28',
    textoFecha: '29 de diciembre'
};

document.addEventListener('DOMContentLoaded', () => {
    const bannerEl = document.getElementById('aviso-navidad');
    if (!bannerEl) return;

    const parts = new Intl.DateTimeFormat('es-ES', {
        timeZone: 'Europe/Madrid',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(new Date());
    const hoy = `${parts.find(p => p.type === 'year').value}-${parts.find(p => p.type === 'month').value}-${parts.find(p => p.type === 'day').value}`;

    if (hoy <= FECHA_LIMITE_REYES.fechaLimite) {
        bannerEl.innerHTML = `<span class="mx-2 text-yellow-500/50 hidden md:inline">|</span><span>👑 Pide antes del <span class="text-yellow-400 underline decoration-yellow-400">${FECHA_LIMITE_REYES.textoFecha}</span> y llega para Reyes</span>`;
        bannerEl.classList.remove('hidden');
    } else {
        bannerEl.remove();
    }

    // El menú va justo debajo de la barra superior, ocupe una línea o dos
    const barra = document.querySelector('body > div.fixed');
    const menu = document.querySelector('nav');
    const colocarMenu = () => { if (barra && menu) menu.style.top = `${barra.offsetHeight}px`; };
    colocarMenu();
    window.addEventListener('resize', colocarMenu);
});
