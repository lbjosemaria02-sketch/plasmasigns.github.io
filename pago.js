// Pago con tarjeta, Apple Pay y Google Pay dentro de la página del pedido.
// Usa el SDK oficial de Square (los datos de la tarjeta van directos a Square)
// y un servidor propio que crea el pedido y lo cobra.
// Si algo no carga, la página se queda con el botón de siempre: lleva a Square si la
// silueta es de coche o moto en MDF, y a WhatsApp si no hay enlace de Square para ella.
(function () {
    const CONFIG = {
        activo: true,       // true = se paga dentro de la página. Con false, el botón de siempre.
        servidor: 'https://pago.lbjosemaria02.workers.dev', // Dirección del servidor de cobro
        appId: 'sq0idp-sTzj3zmX7iE8kR-evTsA2w', // ID público de la aplicación de Square
        localId: 'LT024X1NBAQ4H'
    };
    const SDK = 'https://web.squarecdn.com/v1/square.js';
    const VEHICULO = document.currentScript.dataset.vehiculo;
    const NOMBRE_VEHICULO = VEHICULO === 'otro' ? 'vehículo' : VEHICULO;
    if (!CONFIG.servidor || !CONFIG.appId || !CONFIG.activo) return;

    const PROVINCIAS = ['', 'Álava', 'Albacete', 'Alicante', 'Almería', 'Ávila', 'Badajoz', 'Baleares', 'Barcelona', 'Burgos', 'Cáceres', 'Cádiz', 'Castellón', 'Ciudad Real', 'Córdoba', 'A Coruña', 'Cuenca', 'Girona', 'Granada', 'Guadalajara', 'Gipuzkoa', 'Huelva', 'Huesca', 'Jaén', 'León', 'Lleida', 'La Rioja', 'Lugo', 'Madrid', 'Málaga', 'Murcia', 'Navarra', 'Ourense', 'Asturias', 'Palencia', 'Las Palmas', 'Pontevedra', 'Salamanca', 'Santa Cruz de Tenerife', 'Cantabria', 'Segovia', 'Sevilla', 'Soria', 'Tarragona', 'Teruel', 'Toledo', 'Valencia', 'Valladolid', 'Bizkaia', 'Zamora', 'Zaragoza'];
    const WHATSAPP = 'https://wa.me/34633936692?text=' + encodeURIComponent('Hola, tengo un problema al pagar en la web');

    const CAMPO = 'w-full bg-white text-gray-900 border border-gray-300 rounded-md p-3 focus:border-black focus:outline-none transition-colors';
    const ETIQUETA = 'block mb-1 text-sm font-semibold text-gray-800';
    const ERROR = 'hidden mt-1 text-xs text-red-600 font-bold';

    const $ = (id) => document.getElementById(id);
    const paso4 = $('success_message');
    const botonAntiguo = $('checkout_button');
    if (!paso4 || !botonAntiguo || !$('zona_envio') || !$('zona_pago') || !document.querySelector('.material-btn')) return;

    $('zona_envio').innerHTML = `
        <div class="text-left mb-4">
            <label for="correo_cliente" class="${ETIQUETA}">Tu correo</label>
            <input type="email" id="correo_cliente" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="Para mandarte la confirmación" class="${CAMPO}">
            <p id="error_correo" class="${ERROR}">Revisa el correo: parece que no está bien escrito.</p>
        </div>
        <div class="text-left mb-4">
            <label for="direccion_cliente" class="${ETIQUETA}">Dirección de envío</label>
            <input type="text" id="direccion_cliente" autocomplete="street-address" maxlength="200" placeholder="Calle, número, piso y puerta" class="${CAMPO}">
            <p id="error_direccion" class="${ERROR}">Escribe la calle y el número. Si no tiene número, pon «s/n».</p>
        </div>
        <div class="grid grid-cols-5 gap-3 text-left">
            <div class="col-span-2">
                <label for="cp_cliente" class="${ETIQUETA}">Código postal</label>
                <input type="text" id="cp_cliente" autocomplete="postal-code" inputmode="numeric" maxlength="5" placeholder="28001" class="${CAMPO}">
            </div>
            <div class="col-span-3">
                <label for="ciudad_cliente" class="${ETIQUETA}">Localidad</label>
                <input type="text" id="ciudad_cliente" autocomplete="address-level2" maxlength="80" placeholder="Madrid" class="${CAMPO}">
            </div>
        </div>
        <p id="error_cp" class="${ERROR} text-left"></p>
        <p id="error_ciudad" class="${ERROR} text-left">Escribe la localidad.</p>
        <div class="my-5 rounded-md bg-pared p-4 text-left text-gray-700">
            <div class="flex justify-between gap-4"><span id="resumen_producto"></span><span id="resumen_precio" class="whitespace-nowrap"></span></div>
            <div class="mt-1 flex justify-between gap-4"><span id="resumen_zona">Envío</span><span id="resumen_envio" class="whitespace-nowrap"></span></div>
            <div id="resumen_linea_cupon" class="hidden mt-1 flex justify-between gap-4 text-green-700"><span id="resumen_cupon"></span><span id="resumen_descuento" class="whitespace-nowrap"></span></div>
            <div class="mt-2 flex justify-between gap-4 border-t border-gray-300 pt-2 text-xl font-bold text-tinta"><span>Total</span><span id="resumen_total" class="whitespace-nowrap"></span></div>
            <button type="button" id="abrir_cupon" class="mt-2 text-xs underline text-gray-600 hover:text-gray-900">¿Tienes un cupón?</button>
            <div id="caja_cupon" class="hidden mt-2">
                <div class="flex gap-2">
                    <input type="text" id="cupon_cliente" aria-label="Cupón" autocomplete="off" autocapitalize="characters" maxlength="30" class="min-w-0 flex-1 bg-white text-gray-900 border border-gray-300 rounded p-2 uppercase focus:border-black focus:outline-none">
                    <button type="button" id="aplicar_cupon" class="px-4 bg-tinta text-white text-sm font-bold rounded-md hover:bg-gray-700 transition-colors">Aplicar</button>
                </div>
                <p id="error_cupon" class="${ERROR}"></p>
            </div>
        </div>`;

    $('zona_pago').innerHTML = `
        <div id="pago_cargando" class="flex items-center justify-center rounded border border-gray-200 bg-gray-50 text-sm text-gray-500" style="min-height:92px">Cargando el pago seguro…</div>
        <div id="pago_listo" style="height:0;overflow:hidden">
            <div id="pagos_rapidos" class="hidden">
                <button type="button" id="boton_apple" aria-label="Pagar con Apple Pay" class="hidden w-full" style="height:50px;-webkit-appearance:-apple-pay-button;-apple-pay-button-type:buy;-apple-pay-button-style:black"></button>
                <div id="boton_google" class="hidden w-full" style="min-height:50px"></div>
                <div class="my-4 flex items-center gap-3 text-xs text-gray-500"><span class="h-px flex-1 bg-gray-200"></span>o con tarjeta<span class="h-px flex-1 bg-gray-200"></span></div>
            </div>
            <div id="campo_tarjeta" class="text-left"></div>
            <button type="button" id="boton_pagar" class="w-full py-4 bg-yellow-400 hover:bg-yellow-300 text-tinta text-lg font-bold rounded-md transition-colors">Pagar <span id="boton_pagar_total"></span></button>
        </div>
        <p id="aviso_pago" role="alert" class="hidden mt-3 rounded border border-red-200 bg-red-50 p-3 text-left text-sm font-semibold text-red-700"></p>
        <p id="otra_forma" class="hidden mt-3 text-sm text-gray-700">También puedes <button type="button" id="ir_a_square" class="font-bold underline"></button>.</p>`;

    const correo = $('correo_cliente');
    const direccion = $('direccion_cliente');
    const cp = $('cp_cliente');
    const ciudad = $('ciudad_cliente');

    const carrito = nuevoId();
    let cupon = null;          // { codigo, porcentaje }
    let reintento = false;     // Ya ha llegado al servidor algún intento de cobro
    let ocupado = false;
    let cobrando = false;      // El código de pago ya se ha mandado al servidor
    let abandonado = false;    // Ha preferido el botón de siempre
    let iniciado = false;
    let solicitudRapida = null;

    function nuevoId() {
        if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
        return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    }

    // ---------- Precio y envío ----------
    const euros = (centimos) => (centimos / 100).toFixed(2).replace('.', ',') + ' €';

    function zona() {
        const n = /^\d{5}$/.test(cp.value) ? Number(cp.value.slice(0, 2)) : 0;
        if (!n) return { texto: 'Envío a la Península', precio: 0, completa: false };
        if (n > 50) return { error: n > 52 ? 'Ese código postal no existe. Revísalo.' : 'A Ceuta y Melilla no hacemos envíos.' };
        const precio = n === 7 ? 500 : (n === 35 || n === 38) ? 2000 : 0;
        return { texto: 'Envío a ' + PROVINCIAS[n], provincia: PROVINCIAS[n], precio, completa: true };
    }

    function importes() {
        const boton = document.querySelector(`.size-btn[data-size="${selectedSize}"]`);
        const silueta = Number(boton.dataset.price.replace(/\D/g, ''));
        const envio = zona().precio || 0;
        const descuento = cupon ? Math.round((silueta + envio) * cupon.porcentaje / 100) : 0;
        return { silueta, envio, descuento, total: silueta + envio - descuento };
    }

    function pintarResumen() {
        const i = importes();
        const z = zona();
        $('resumen_producto').textContent = `Silueta de ${NOMBRE_VEHICULO} en ${selectedMaterial === 'metal' ? 'metal' : 'MDF'}, ${selectedSize} cm`;
        $('ir_a_square').textContent = enlaceSquare() ? 'pagar en la página de Square' : 'terminar el pedido por WhatsApp';
        $('resumen_precio').textContent = euros(i.silueta);
        $('resumen_zona').textContent = z.texto || 'Envío';
        $('resumen_envio').textContent = z.error ? '' : (i.envio ? euros(i.envio) : 'Gratis');
        $('resumen_linea_cupon').classList.toggle('hidden', !i.descuento);
        $('resumen_cupon').textContent = cupon ? `Cupón ${cupon.codigo}` : '';
        $('resumen_descuento').textContent = '-' + euros(i.descuento);
        $('resumen_total').textContent = euros(i.total);
        $('boton_pagar_total').textContent = euros(i.total);
        if (solicitudRapida && !ocupado) {
            try { solicitudRapida.update({ total: totalRapido() }); } catch (e) {}
        }
    }

    function totalRapido() {
        return { amount: (importes().total / 100).toFixed(2), label: 'PLASMA SIGNS' };
    }

    // ---------- Comprobar los datos ----------
    function marcar(campo, idError, mal, texto) {
        const aviso = $(idError);
        if (texto) aviso.textContent = texto;
        aviso.classList.toggle('hidden', !mal);
        campo.classList.toggle('border-red-500', mal);
        return !mal;
    }

    const comprobar = {
        correo: () => marcar(correo, 'error_correo', !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo.value.trim())),
        direccion: () => marcar(direccion, 'error_direccion', direccion.value.trim().length < 5 || !/\d|\bs\s*\/?\s*n\b/i.test(direccion.value)),
        cp: () => {
            const z = zona();
            return marcar(cp, 'error_cp', !z.completa, z.error || 'Escribe los 5 números del código postal.');
        },
        ciudad: () => marcar(ciudad, 'error_ciudad', ciudad.value.trim().length < 2)
    };

    function telefonoValido() {
        const n = telInputEl.value.replace(/[^\d+]/g, '').replace(/^00/, '+');
        return /^(\+?34)?[6-9]\d{8}$/.test(n) || /^\+(?!34)\d{9,15}$/.test(n);
    }

    function llevarA(campo) {
        campo.focus({ preventScroll: true });
        campo.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function datosValidos() {
        if (!validarDatosCliente()) return false;
        if (!telefonoValido()) {
            errorDatosEl.classList.remove('hidden');
            telInputEl.classList.add('border-red-500');
            llevarA(telInputEl);
            return false;
        }
        const mal = [['correo', correo], ['direccion', direccion], ['cp', cp], ['ciudad', ciudad]].filter(([nombre]) => !comprobar[nombre]());
        if (mal.length) {
            llevarA(mal[0][1]);
            return false;
        }
        const casilla = $('acepto_condiciones');
        $('error_condiciones').classList.toggle('hidden', casilla.checked);
        if (!casilla.checked) {
            llevarA(casilla);
            return false;
        }
        return fotoIdParaPedido !== '' || fotoPendienteCheck.checked;
    }

    // ---------- Avisos ----------
    function avisar(texto, conWhatsapp) {
        const aviso = $('aviso_pago');
        aviso.textContent = texto || '';
        if (conWhatsapp) {
            const enlace = document.createElement('a');
            enlace.href = WHATSAPP;
            enlace.target = '_blank';
            enlace.className = 'block mt-2 underline';
            enlace.textContent = 'Escribir por WhatsApp';
            aviso.append(enlace);
        }
        aviso.classList.toggle('hidden', !texto);
    }

    function ocupar(si, texto) {
        ocupado = si;
        const boton = $('boton_pagar');
        boton.disabled = si;
        boton.classList.toggle('opacity-60', si);
        boton.classList.toggle('cursor-wait', si);
        boton.innerHTML = si ? texto : 'Pagar <span id="boton_pagar_total"></span>';
        ['boton_apple', 'boton_google'].forEach((id) => { $(id).style.pointerEvents = si ? 'none' : ''; });
        if (!si) pintarResumen();
    }

    // Vuelve al botón de siempre, que lleva a Square o a WhatsApp.
    function usarBotonAntiguo() {
        $('zona_envio').classList.add('hidden');
        $('zona_pago').classList.add('hidden');
        $('nota_zonas').classList.remove('hidden');
        $('titulo_paso4').textContent = '4. Termina el pedido';
        botonAntiguo.classList.remove('hidden');
    }

    // ---------- Pago a medias ----------
    // Si la página se cierra o se recarga con el pago a medias (por ejemplo, al ir a la app del
    // banco), al volver a entrar se avisa de que el pedido no está hecho y se recupera lo escrito.
    // El paso y la hora duran 24 horas; los datos, solo hasta terminar el pedido o cerrar la pestaña.
    const A_MEDIAS = 'plasma_pago_a_medias';
    const BORRADOR = 'plasma_pedido_a_medias';

    function anotarPaso(paso) {
        try {
            if (paso) localStorage.setItem(A_MEDIAS, JSON.stringify({ paso, hora: Date.now() }));
            else localStorage.removeItem(A_MEDIAS);
        } catch (e) {}
        try {
            if (paso === 'banco') sessionStorage.setItem(BORRADOR, JSON.stringify(borrador()));
            else sessionStorage.removeItem(BORRADOR);
        } catch (e) {}
    }

    function borrador() {
        return {
            vehiculo: VEHICULO,
            material: selectedMaterial,
            tamano: selectedSize,
            nombre: nombreInputEl.value,
            telefono: telInputEl.value,
            whatsapp: $('acepto_whatsapp').checked,
            correo: correo.value,
            direccion: direccion.value,
            cp: cp.value,
            ciudad: ciudad.value,
            cupon,
            foto: { id: fotoIdParaPedido, nombre: fotoNombreOriginal, url: fotoUrl }
        };
    }

    // Vuelve a poner los datos y la foto. La casilla de las condiciones se marca otra vez a mano.
    function recuperarPedido() {
        let d = null;
        try { d = JSON.parse(sessionStorage.getItem(BORRADOR)); } catch (e) {}
        if (!d || d.vehiculo !== VEHICULO) return false;
        [`.material-btn[data-material="${d.material}"]`, `.size-btn[data-size="${d.tamano}"]`].forEach((s) => {
            const boton = document.querySelector(s);
            if (boton) boton.click();
        });
        nombreInputEl.value = d.nombre;
        telInputEl.value = d.telefono;
        $('acepto_whatsapp').checked = d.whatsapp;
        correo.value = d.correo;
        direccion.value = d.direccion;
        cp.value = d.cp;
        ciudad.value = d.ciudad;
        cupon = d.cupon;
        $('abrir_cupon').classList.toggle('hidden', Boolean(cupon));
        fotoIdParaPedido = d.foto.id;
        fotoNombreOriginal = d.foto.nombre;
        fotoUrl = d.foto.url;
        fotoPendienteCheck.checked = !d.foto.id;
        if (d.foto.id) {
            ['upload_widget', 'opciones_foto'].forEach((id) => $(id).classList.add('hidden'));
            paso4.classList.remove('hidden');
        } else {
            fotoPendienteCheck.dispatchEvent(new Event('change'));
        }
        $('otra_forma').classList.remove('hidden');
        pintarResumen();
        return true;
    }

    function avisarPagoAMedias() {
        let nota = null;
        try { nota = JSON.parse(localStorage.getItem(A_MEDIAS)); } catch (e) {}
        if (!nota || !(Date.now() - nota.hora < 24 * 3600 * 1000)) return anotarPaso('');
        const enDuda = nota.paso === 'cobro';
        const recuperado = !enDuda && recuperarPedido();
        const titulo = enDuda ? 'No sabemos si tu pago ha entrado' : recuperado ? 'Falta el pago para terminar tu pedido' : 'Tu pedido no está hecho todavía';
        const texto = enDuda ? 'La página se cerró mientras se cobraba. No vuelvas a pagar: escríbenos y lo miramos.'
            : recuperado ? `La página se recargó y no se te ha cobrado nada. Tus datos${fotoIdParaPedido ? ' y tu foto' : ''} siguen guardados.`
            : 'El pago se quedó a medias y no se te ha cobrado nada. Vuelve a hacer el pedido, por favor.';
        const caja = document.createElement('div');
        caja.id = 'aviso_a_medias';
        caja.setAttribute('role', 'alert');
        caja.className = 'border-b border-red-200 bg-red-50 p-3 text-center text-sm text-red-700';
        caja.innerHTML = `
            <p class="font-bold">${titulo}</p>
            <p class="mt-1">${texto}</p>
            ${recuperado ? '<button type="button" id="terminar_pedido" class="mt-2 w-full max-w-xs py-3 bg-yellow-400 hover:bg-yellow-300 text-tinta font-bold rounded-md transition-colors">Terminar mi pedido</button>' : ''}
            <p class="mt-2 flex justify-center gap-5 font-bold"><a href="${WHATSAPP}" target="_blank" class="underline">Escribir por WhatsApp</a><button type="button" id="cerrar_a_medias" class="font-bold underline">Cerrar aviso</button></p>`;
        caja.querySelector('#cerrar_a_medias').addEventListener('click', () => {
            anotarPaso('');
            caja.remove();
        });
        if (recuperado) caja.querySelector('#terminar_pedido').addEventListener('click', () => {
            caja.remove();
            $('acepto_condiciones').scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
        // Dentro de la cabecera fija: al recargar, el navegador vuelve a la mitad de la página.
        document.querySelector('header').append(caja);
    }

    // ---------- Cobro ----------
    async function llamar(ruta, cuerpo) {
        const control = new AbortController();
        const reloj = setTimeout(() => control.abort(), 60000);
        try {
            const respuesta = await fetch(CONFIG.servidor + ruta, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(cuerpo),
                signal: control.signal
            });
            return await respuesta.json();
        } finally {
            clearTimeout(reloj);
        }
    }

    // Si la respuesta se pierde, repite una vez el mismo intento: el servidor no cobra dos veces.
    async function cobrar(cuerpo) {
        const dudoso = { ok: false, codigo: 'dudoso', mensaje: 'Se ha cortado la conexión y no sabemos si el pago ha entrado. No vuelvas a pagar: escríbenos por WhatsApp y lo miramos.' };
        const r = await llamar('/pagar', cuerpo).catch(() => dudoso);
        if (r.codigo !== 'dudoso') return r;
        await new Promise((seguir) => setTimeout(seguir, 2000));
        return llamar('/pagar', { ...cuerpo, reintento: true }).catch(() => dudoso);
    }

    async function pagar(pedirCodigo) {
        if (ocupado || !datosValidos()) return;
        avisar('');
        ocupar(true, 'Un momento…');
        const total = importes().total;
        anotarPaso('banco');
        const esperaBanco = setTimeout(() => {
            $('boton_pagar').textContent = 'Esperando a tu banco…';
            avisar('Tu pedido no está hecho todavía. Si tu banco te pide confirmar el pago, hazlo y vuelve a esta página sin cerrarla.');
        }, 8000);
        const esperaLarga = setTimeout(() => { $('otra_forma').classList.remove('hidden'); }, 25000);

        let codigo;
        try {
            // Sin esperas antes de esta llamada: Apple Pay solo se abre dentro del mismo clic.
            codigo = await pedirCodigo(total);
        } catch (e) {
            codigo = null;
        }
        clearTimeout(esperaBanco);
        clearTimeout(esperaLarga);
        if (abandonado) return;
        avisar('');
        if (!codigo) {
            anotarPaso('');
            ocupar(false);
            avisar('No hemos podido leer el pago. No se te ha cobrado nada. Vuelve a intentarlo.');
            $('otra_forma').classList.remove('hidden');
            return;
        }
        if (codigo.status !== 'OK') {
            anotarPaso('');
            ocupar(false);
            const cancelado = codigo.status === 'Cancel' || codigo.status === 'Abort';
            avisar(cancelado ? 'El pago no se ha confirmado. No se te ha cobrado nada y tu pedido no está hecho todavía.' : 'Revisa los datos de la tarjeta. Tu pedido no está hecho todavía.');
            return;
        }

        cobrando = true;
        anotarPaso('cobro');
        ocupar(true, 'Confirmando el pago…');
        const { refId, nombre } = guardarPedidoLocal();
        const cuerpo = {
            token: codigo.token,
            intento: nuevoId(),
            carrito,
            reintento,
            total,
            vehiculo: VEHICULO,
            material: selectedMaterial,
            tamano: selectedSize,
            nombre,
            telefono: telInputEl.value,
            correo: correo.value.trim(),
            direccion: direccion.value.trim(),
            cp: cp.value,
            ciudad: ciudad.value.trim(),
            provincia: zona().provincia,
            whatsapp: $('acepto_whatsapp').checked,
            foto: fotoUrl,
            referencia: refId,
            cupon: cupon ? cupon.codigo : ''
        };

        const r = await cobrar(cuerpo);
        reintento = true;

        if (r.ok) {
            anotarPaso('');
            try {
                const pedido = JSON.parse(localStorage.getItem('plasma_ultimo_pedido')) || {};
                localStorage.setItem('plasma_ultimo_pedido', JSON.stringify({ ...pedido, numero: r.numero, recibo: r.recibo }));
            } catch (e) {}
            const destino = new URLSearchParams({ orderId: r.orden, transactionId: r.pago, pedido: r.numero });
            window.location.href = 'pedido-completado.html?' + destino;
            return;
        }
        if (r.codigo === 'dudoso') {
            // Con el resultado en duda no se deja volver a pulsar.
            avisar(r.mensaje, true);
            $('boton_pagar').textContent = 'Pago sin confirmar';
            return;
        }
        cobrando = false;
        anotarPaso('');
        ocupar(false);
        avisar((r.mensaje || 'No se ha podido hacer el pago. No se te ha cobrado nada.') + ' Tu pedido no está hecho todavía.');
        $('aviso_pago').scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (r.codigo === 'servidor') $('otra_forma').classList.remove('hidden');
    }

    function datosDelBanco(total) {
        const partes = nombreInputEl.value.trim().split(/\s+/);
        return {
            amount: (total / 100).toFixed(2),
            currencyCode: 'EUR',
            intent: 'CHARGE',
            customerInitiated: true,
            sellerKeyedIn: false,
            billingContact: {
                givenName: partes[0],
                familyName: partes.slice(1).join(' ') || partes[0],
                email: correo.value.trim(),
                phone: telInputEl.value.trim(),
                addressLines: [direccion.value.trim()],
                city: ciudad.value.trim(),
                state: zona().provincia,
                postalCode: cp.value,
                countryCode: 'ES'
            }
        };
    }

    // ---------- Carga del SDK (solo al llegar al paso 4) ----------
    function cargarSdk() {
        return new Promise((bien, mal) => {
            if (window.Square) return bien();
            const s = document.createElement('script');
            s.src = SDK;
            s.onload = bien;
            s.onerror = mal;
            document.head.append(s);
            setTimeout(mal, 15000);
        });
    }

    async function preparar() {
        if (iniciado) return;
        iniciado = true;
        try {
            await cargarSdk();
            const pagos = window.Square.payments(CONFIG.appId, CONFIG.localId);
            try { await pagos.setLocale('es-ES'); } catch (e) {}
            const tarjeta = await pagos.card({
                style: {
                    input: { fontSize: '16px', color: '#111827' },
                    'input::placeholder': { color: '#6b7280' },
                    '.input-container': { borderColor: '#d1d5db', borderRadius: '6px' },
                    '.input-container.is-focus': { borderColor: '#000000' },
                    '.input-container.is-error': { borderColor: '#dc2626' }
                }
            });
            await tarjeta.attach('#campo_tarjeta');
            $('boton_pagar').addEventListener('click', () => pagar((total) => tarjeta.tokenize(datosDelBanco(total))));
            $('pago_cargando').classList.add('hidden');
            $('pago_listo').removeAttribute('style');
            prepararPagosRapidos(pagos);
        } catch (e) {
            usarBotonAntiguo();
        }
    }

    async function prepararPagosRapidos(pagos) {
        solicitudRapida = pagos.paymentRequest({ countryCode: 'ES', currencyCode: 'EUR', total: totalRapido() });
        const mostrar = (id) => {
            $(id).classList.remove('hidden');
            $('pagos_rapidos').classList.remove('hidden');
        };
        if (window.ApplePaySession) {
            try {
                const apple = await pagos.applePay(solicitudRapida);
                $('boton_apple').addEventListener('click', () => pagar(() => apple.tokenize()));
                mostrar('boton_apple');
                return;
            } catch (e) {}
        }
        try {
            const google = await pagos.googlePay(solicitudRapida);
            mostrar('boton_google');
            await google.attach('#boton_google', { buttonColor: 'black', buttonType: 'buy', buttonSizeMode: 'fill', buttonLocale: 'es' });
            $('boton_google').addEventListener('click', () => pagar(() => google.tokenize()));
        } catch (e) {
            $('boton_google').classList.add('hidden');
            $('pagos_rapidos').classList.add('hidden');
        }
    }

    // ---------- Cupón ----------
    $('abrir_cupon').addEventListener('click', () => {
        $('abrir_cupon').classList.add('hidden');
        $('caja_cupon').classList.remove('hidden');
        $('cupon_cliente').focus();
    });

    $('aplicar_cupon').addEventListener('click', async () => {
        const codigo = $('cupon_cliente').value.trim().toUpperCase();
        if (!codigo || ocupado) return;
        const error = $('error_cupon');
        let r;
        try {
            r = await llamar('/cupon', { cupon: codigo });
        } catch (e) {
            r = { mensaje: 'No hemos podido comprobar el cupón. Inténtalo otra vez.' };
        }
        cupon = r.ok ? { codigo, porcentaje: r.porcentaje } : null;
        error.textContent = r.ok ? '' : r.mensaje;
        error.classList.toggle('hidden', Boolean(r.ok));
        $('caja_cupon').classList.toggle('hidden', Boolean(r.ok));
        pintarResumen();
    });
    $('cupon_cliente').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('aplicar_cupon').click(); });

    // ---------- Arranque ----------
    cp.addEventListener('input', () => {
        cp.value = cp.value.replace(/\D/g, '').slice(0, 5);
        const z = zona();
        if (z.completa) comprobar.cp();
        else if (z.error) marcar(cp, 'error_cp', true, z.error);
        pintarResumen();
    });
    [['correo', correo], ['direccion', direccion], ['ciudad', ciudad]].forEach(([nombre, campo]) => {
        campo.addEventListener('blur', () => { if (campo.value.trim()) comprobar[nombre](); });
        campo.addEventListener('input', () => campo.classList.contains('border-red-500') && comprobar[nombre]());
    });
    document.querySelectorAll('.size-btn, .material-btn').forEach((b) => b.addEventListener('click', pintarResumen));
    $('ir_a_square').addEventListener('click', () => {
        if (cobrando) return;
        abandonado = true;
        anotarPaso('');
        usarBotonAntiguo();
    });

    $('titulo_paso4').textContent = '4. Envío y pago';
    $('nota_zonas').classList.add('hidden');
    botonAntiguo.classList.add('hidden');
    pintarResumen();
    avisarPagoAMedias();

    const visible = () => !paso4.classList.contains('hidden');
    if (visible()) preparar();
    new MutationObserver(() => { if (visible()) preparar(); }).observe(paso4, { attributes: true, attributeFilter: ['class'] });

    // Mientras la persona escribe sus datos, ir abriendo la conexión con Square.
    nombreInputEl.addEventListener('focus', () => {
        const enlace = document.createElement('link');
        enlace.rel = 'preconnect';
        enlace.href = 'https://web.squarecdn.com';
        document.head.append(enlace);
    }, { once: true });
})();
