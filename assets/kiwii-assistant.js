(function () {
  "use strict";
  if (window.__kiwiiAssistantLoaded) return;
  window.__kiwiiAssistantLoaded = true;

  var WA_SUPPORT = "https://wa.me/5491139172595?text=Hola%20Kiwi%20Store,%20tengo%20una%20consulta";
  var DISCORD_INVITE = "https://discord.gg/kiwiistore";


  /* =========================================================
   * MASCOTA KIWII ANIMADA (inspirada en el kiwi del hero)
   * ========================================================= */
  var mascotSeq = 0;
  var currentMood = "welcome";
  var MOODS = {
    welcome: "En línea · Listo para ayudarte",
    thinking: "Pensando...",
    guiding: "Guiándote paso a paso",
    helpful: "En línea · Te explico",
    curious: "Mmm... contame un poco más",
    celebrate: "¡Misión cumplida!"
  };

  function mascotSvg(mood) {
    mascotSeq += 1;
    var id = "km" + mascotSeq;
    return '<svg class="km" data-mood="' + (mood || "welcome") + '" viewBox="0 0 96 96" aria-hidden="true" focusable="false">' +
      '<defs>' +
        '<radialGradient id="' + id + 'body" cx="36%" cy="30%" r="74%">' +
          '<stop offset="0%" stop-color="#d08945"/>' +
          '<stop offset="38%" stop-color="#9a5422"/>' +
          '<stop offset="74%" stop-color="#623214"/>' +
          '<stop offset="100%" stop-color="#3a1c0b"/>' +
        '</radialGradient>' +
        '<linearGradient id="' + id + 'beak" x1="0" y1="1" x2="1" y2="0">' +
          '<stop offset="0%" stop-color="#e89a22"/>' +
          '<stop offset="42%" stop-color="#ffd56a"/>' +
          '<stop offset="100%" stop-color="#fff4c2"/>' +
        '</linearGradient>' +
        '<linearGradient id="' + id + 'shirt" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#2c261f"/>' +
          '<stop offset="100%" stop-color="#0b0908"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<circle class="km-ring" cx="48" cy="50" r="43" fill="rgba(255,122,42,0.08)" stroke="#ff8a3a" stroke-opacity="0.7" stroke-width="2.4"/>' +
      '<g class="km-float">' +
        '<g class="km-body">' +
          '<ellipse cx="45" cy="50" rx="26.5" ry="28.5" fill="url(#' + id + 'body)"/>' +
          '<path d="M22 38c3-13 14-23 26-23 5 0 9 1.5 13 4.5" fill="none" stroke="#ffb15a" stroke-opacity="0.65" stroke-width="3.2" stroke-linecap="round"/>' +
          '<ellipse cx="33" cy="36" rx="8" ry="5" fill="#e8a15a" opacity="0.22"/>' +
          '<g class="km-wing km-wing-l"><ellipse cx="23" cy="60" rx="6.5" ry="11" fill="#4a260f" transform="rotate(22 23 60)"/></g>' +
          '<g class="km-wing km-wing-r"><ellipse cx="66" cy="63" rx="6.2" ry="10" fill="#542c12" transform="rotate(-18 66 63)"/></g>' +
          '<path d="M27 68c1.5 9 10 15.5 20.5 16.2 12 .8 22-6 23.5-16.4-8 6.2-18.5 8.2-28.5 6.2-6.4-1.3-11.4-3.4-15.5-6z" fill="url(#' + id + 'shirt)"/>' +
          '<path d="M43.5 76c-1.7-2.5-5.4-2.3-5.4.5 0 2.3 3.3 4.4 5.4 5.6 2.1-1.2 5.4-3.3 5.4-5.6 0-2.8-3.7-3-5.4-.5z" fill="#ef3b3b"/>' +
          '<g class="km-beak">' +
            '<path d="M56 45.5c9-1.5 18-9.5 29-21.5 1.4 6.2-1.6 14.6-8.2 20.2-6.2 5.3-13.2 7.4-20.4 6.6z" fill="url(#' + id + 'beak)"/>' +
            '<path d="M59 47c8-1.2 15.5-7.4 23-16.5" fill="none" stroke="#fff8d6" stroke-opacity="0.75" stroke-width="1.4" stroke-linecap="round"/>' +
          '</g>' +
          '<g class="km-face">' +
            '<g class="km-cheeks"><ellipse cx="33" cy="54.5" rx="5.4" ry="3.3" fill="#ff7a6a" opacity="0.62"/><ellipse cx="55" cy="55.5" rx="4" ry="2.5" fill="#ff7a6a" opacity="0.42"/></g>' +
            '<g class="km-eyes km-eyes-open"><g class="km-blink">' +
              '<ellipse cx="37.5" cy="43.5" rx="7.1" ry="8.3" fill="#120c09"/>' +
              '<ellipse cx="35.6" cy="40.6" rx="2.5" ry="2.9" fill="#fff"/>' +
              '<circle cx="40.2" cy="46.4" r="1.15" fill="#fff" opacity="0.75"/>' +
              '<ellipse cx="53.2" cy="44.6" rx="5.3" ry="6.5" fill="#120c09"/>' +
              '<ellipse cx="51.8" cy="42.2" rx="1.8" ry="2.2" fill="#fff"/>' +
            '</g></g>' +
            '<g class="km-eyes km-eyes-think">' +
              '<ellipse cx="38.5" cy="42.5" rx="7" ry="8.1" fill="#120c09"/>' +
              '<circle cx="41.2" cy="38.8" r="2.4" fill="#fff"/>' +
              '<ellipse cx="54.2" cy="43.4" rx="5.2" ry="6.3" fill="#120c09"/>' +
              '<circle cx="56.2" cy="40.2" r="1.8" fill="#fff"/>' +
            '</g>' +
            '<g class="km-eyes km-eyes-spark">' +
              '<ellipse cx="37.5" cy="43.5" rx="7.4" ry="8.5" fill="#120c09"/>' +
              '<path d="M35.4 39.4l1.2 2.4 2.6.3-1.9 1.7.5 2.5-2.4-1.4-2.4 1.4.5-2.5-1.9-1.7 2.6-.3z" fill="#ffe08a"/>' +
              '<ellipse cx="53.2" cy="44.6" rx="5.6" ry="6.7" fill="#120c09"/>' +
              '<path d="M51.8 41.2l.85 1.7 1.9.25-1.4 1.25.4 1.85-1.75-1-1.75 1 .4-1.85-1.4-1.25 1.9-.25z" fill="#ffe08a"/>' +
            '</g>' +
            '<g class="km-eyes km-eyes-happy">' +
              '<path d="M30.8 45c2.4-5.6 10.8-5.6 13.2 0" fill="none" stroke="#1a100c" stroke-width="2.8" stroke-linecap="round"/>' +
              '<path d="M48.8 45.8c1.9-4.4 8.4-4.4 10.3 0" fill="none" stroke="#1a100c" stroke-width="2.5" stroke-linecap="round"/>' +
            '</g>' +
            '<g class="km-brow"><path d="M47.5 34.8c3-3.2 8.2-2.6 10.2.6" fill="none" stroke="#2c160a" stroke-width="2.2" stroke-linecap="round"/></g>' +
            '<g class="km-mouth km-mouth-smile"><path d="M39.5 56.2c3.4 3.8 9.8 3.8 13 0" fill="none" stroke="#2a160c" stroke-width="1.9" stroke-linecap="round"/></g>' +
            '<g class="km-mouth km-mouth-think"><ellipse cx="45.5" cy="58" rx="2.2" ry="2.5" fill="#2a160c"/></g>' +
            '<g class="km-mouth km-mouth-grin"><path d="M38 55.2c3.8 6 13 6 16.8 0" fill="#2a160c"/><path d="M40.6 57c2.6 2.4 8.6 2.4 11.2 0" fill="#ff8d7a"/></g>' +
            '<g class="km-mouth km-mouth-curious"><path d="M40 58.4c2.4-2 4.4 1.6 6.8-.2 2.1-1.6 3.8.8 5.8-.6" fill="none" stroke="#2a160c" stroke-width="1.8" stroke-linecap="round"/></g>' +
            '<g class="km-mouth km-mouth-joy"><path d="M37.6 54.6c4.2 7.4 14.6 7.4 18.8 0z" fill="#2a160c"/><ellipse cx="47" cy="58.4" rx="4.4" ry="2.1" fill="#ff7d6e"/></g>' +
          '</g>' +
        '</g>' +
        '<g class="km-thought"><circle cx="79" cy="17" r="3.3" fill="#ffe08a"/><circle cx="87" cy="11" r="2.1" fill="#ffd36a"/><circle cx="73" cy="11" r="1.5" fill="#fff3c4"/></g>' +
        '<g class="km-sparkles">' +
          '<path d="M15 20l1.4 3.4 3.4 1.4-3.4 1.4L15 29.6l-1.4-3.4-3.4-1.4 3.4-1.4z" fill="#ffe08a"/>' +
          '<path d="M81 71l1.1 2.6 2.6 1.1-2.6 1.1-1.1 2.6-1.1-2.6-2.6-1.1 2.6-1.1z" fill="#c6ee78"/>' +
          '<path d="M76 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" fill="#ffd36a"/>' +
        '</g>' +
      '</g>' +
    '</svg>';
  }

  function applyMood(el, mood) {
    if (!el) return;
    var svg = el.classList && el.classList.contains("km") ? el : el.querySelector(".km");
    if (svg) svg.setAttribute("data-mood", mood);
  }

  function setMood(mood) {
    if (!MOODS[mood]) mood = "welcome";
    currentMood = mood;
    applyMood(fab, mood);
    applyMood(panel, mood);
    var status = panel && panel.querySelector("#ka-status-text");
    if (status) status.textContent = MOODS[mood];
    if (panel) panel.setAttribute("data-mood", mood);
  }

  function setTourMood(mood) {
    if (!tourCard) return;
    applyMood(tourCard, mood);
  }

  function moodForAnswer(intent, text) {
    var n = norm(text || "");
    if (/\bgracias\b|\bgenial\b|\bperfecto\b/.test(n)) return "celebrate";
    if (!intent) return "curious";
    if (intent.id === "refunds_problems") return "curious";
    if (intent.id === "smalltalk") {
      if (/chau|adios|nos vemos/.test(n)) return "welcome";
      return "welcome";
    }
    if (intent.id === "video_tutorials" || intent.id === "create_gamepass" || intent.id === "copy_experience_id") return "guiding";
    return "helpful";
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* =========================================================
   * 1. MOTOR LOCAL DE INTENCIONES EN ESPAÑOL (100% sin IA)
   * ========================================================= */
  var STOPWORDS = {
    a: 1, al: 1, algo: 1, ante: 1, con: 1, de: 1, del: 1, desde: 1,
    el: 1, en: 1, es: 1, esa: 1, ese: 1, esta: 1, este: 1, esto: 1,
    hay: 1, la: 1, las: 1, le: 1, lo: 1, los: 1, me: 1, mi: 1, mis: 1,
    nos: 1, o: 1, para: 1, pero: 1, por: 1, que: 1, se: 1, si: 1, sin: 1,
    su: 1, sus: 1, te: 1, tu: 1, tus: 1, un: 1, una: 1, unos: 1, y: 1, ya: 1
  };

  function norm(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/([a-z])\1{2,}/g, "$1")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function tokenize(normalized) {
    if (!normalized) return [];
    var parts = normalized.split(" ");
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var w = parts[i];
      if (w && !STOPWORDS[w]) out.push(w);
    }
    return out.length ? out : parts;
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 2) return 99;
    var prev = new Array(lb + 1);
    var curr = new Array(lb + 1);
    for (var j = 0; j <= lb; j++) prev[j] = j;
    for (var i = 1; i <= la; i++) {
      curr[0] = i;
      var ca = a.charCodeAt(i - 1);
      for (var k = 1; k <= lb; k++) {
        var cost = ca === b.charCodeAt(k - 1) ? 0 : 1;
        var del = prev[k] + 1;
        var ins = curr[k - 1] + 1;
        var sub = prev[k - 1] + cost;
        curr[k] = del < ins ? (del < sub ? del : sub) : (ins < sub ? ins : sub);
      }
      var tmp = prev; prev = curr; curr = tmp;
    }
    return prev[lb];
  }

  function fuzzyMatch(token, kw) {
    if (token === kw) return 3.0;
    if (token.length >= 4 && kw.length >= 4) {
      if (token.indexOf(kw) === 0 || kw.indexOf(token) === 0) return 2.1;
      var maxDist = kw.length >= 7 ? 2 : 1;
      if (levenshtein(token, kw) <= maxDist) return 2.0;
    }
    return 0;
  }

  /* =========================================================
   * 2. BASE DE CONOCIMIENTO (20 intenciones reales de Kiwii Store)
   * ========================================================= */
  var INTENTS = [
    {
      id: "copy_experience_id",
      topic: "Tutorial · ID de experiencia",
      priority: 1.35,
      phrases: [
        "copiar id", "id de experiencia", "id de mi experiencia", "lugar de inicio",
        "id del lugar de inicio", "place id", "start place id", "id universo",
        "donde saco el id", "como copio el id", "como obtengo el id"
      ],
      keywords: ["copiar", "id", "experiencia", "lugar", "inicio", "place", "universo", "juego", "mapa"],
      reply:
        "<p>Para copiar el ID correcto de tu experiencia desde PC:</p>" +
        "<ul>" +
        "<li>Entrá a <strong>Roblox → Crear → Creaciones</strong>.</li>" +
        "<li>Tocá los tres puntitos (<strong>...</strong>) de la experiencia donde creaste tu Gamepass.</li>" +
        "<li>Elegí <strong>\"Copiar ID del lugar de inicio\"</strong> (⚠️ no elijas el ID del universo).</li>" +
        "</ul>" +
        "<p>Mirá el video corto de <strong>31 segundos</strong> directo acá adentro:</p>",
      actions: [
        { label: "Ver video: Copiar ID de experiencia", icon: "fa-circle-play", style: "video", run: "video:id" },
        { label: "Ver video: Crear Gamepass", icon: "fa-circle-play", style: "secondary", run: "video:gp" },
        { label: "Iniciar guía: Comprar Gamepass", icon: "fa-route", style: "primary", run: "tour:tour_gamepass" }
      ]
    },
    {
      id: "create_gamepass",
      topic: "Tutorial · Crear Gamepass",
      priority: 1.3,
      phrases: [
        "crear gamepass", "hacer gamepass", "crear un gamepass", "como creo un gamepass",
        "como crear un pase", "crear pase", "hacer pase", "poner precio al gamepass",
        "como creo el pase", "tutorial gamepass"
      ],
      keywords: ["crear", "creo", "hacer", "hago", "gamepass", "gamepas", "pase", "pass", "precio", "ventas"],
      reply:
        "<p>Crear tu Gamepass en Roblox lleva menos de 1 minuto:</p>" +
        "<ul>" +
        "<li>Entrá a <strong>Roblox → Crear → Creaciones</strong> y abrí una experiencia <strong>PÚBLICA</strong> tuya.</li>" +
        "<li>En el menú izquierdo entrá a <strong>Pases → Crear un pase</strong> y guardalo.</li>" +
        "<li>Abrí el pase creado, andá a <strong>Ventas</strong>, activá <strong>Objeto en venta</strong> y poné el <strong>precio exacto</strong> que te indica nuestra calculadora (ya incluye el 30% de comisión de Roblox).</li>" +
        "</ul>",
      actions: [
        { label: "Ver video: Crear Gamepass", icon: "fa-circle-play", style: "video", run: "video:gp" },
        { label: "Ver video: Copiar ID de experiencia", icon: "fa-circle-play", style: "secondary", run: "video:id" },
        { label: "Iniciar guía: Comprar Gamepass", icon: "fa-route", style: "primary", run: "tour:tour_gamepass" }
      ]
    },
    {
      id: "video_tutorials",
      topic: "Tutoriales en video",
      priority: 1.25,
      phrases: [
        "ver tutoriales", "tutoriales en video", "videos tutoriales", "ver videos",
        "tienen videos", "video explicativo", "mostrar videos"
      ],
      keywords: ["video", "videos", "tutorial", "tutoriales", "guia", "explicacion", "youtube"],
      reply:
        "<p>Tenemos <strong>dos videos cortos</strong> integrados directo en Kiwii Store (sin salir de la página):</p>" +
        "<ul>" +
        "<li><strong>1. ¿Cómo crear tu Gamepass?</strong> (52 seg)</li>" +
        "<li><strong>2. ¿Cómo copiar el ID de tu experiencia?</strong> (31 seg)</li>" +
        "</ul>" +
        "<p>Elegí cuál querés reproducir ahora:</p>",
      actions: [
        { label: "Ver video: Crear Gamepass", icon: "fa-circle-play", style: "video", run: "video:gp" },
        { label: "Ver video: Copiar ID de experiencia", icon: "fa-circle-play", style: "video", run: "video:id" },
        { label: "Iniciar guía paso a paso", icon: "fa-route", style: "primary", run: "tour:tour_gamepass" }
      ]
    },
    {
      id: "buy_robux_gamepass",
      topic: "Robux vía Gamepass",
      priority: 1.2,
      phrases: [
        "comprar robux gamepass", "robux via gamepass", "comprar por gamepass",
        "como compro robux", "comision 30",
        "30 por ciento", "tax de roblox", "cubren el 30"
      ],
      keywords: ["comprar", "compro", "robux", "robuxs", "gamepass", "gamepas", "pase", "30", "comision", "tax"],
      reply:
        "<p>Con <strong>Robux vía Gamepass</strong> podés comprar desde <strong>100 Robux</strong> (o desde 1.000 en Oferta Especial):</p>" +
        "<ul>" +
        "<li><strong>Cubrimos el 30% de comisión de Roblox:</strong> la calculadora te dice el precio exacto a ponerle al pase para que recibas el 100% de lo que compraste.</li>" +
        "<li>Tu experiencia debe ser <strong>pública</strong>.</li>" +
        "<li>Compramos tu pase en <strong>1 a 24 horas</strong> y los Robux aparecen como <em>Pendientes</em> en Roblox durante <strong>5 días</strong>.</li>" +
        "</ul>",
      actions: [
        { label: "Iniciar guía paso a paso", icon: "fa-route", style: "primary", run: "tour:tour_gamepass" },
        { label: "Ver video: Crear Gamepass", icon: "fa-circle-play", style: "video", run: "video:gp" },
        { label: "Ver video: Copiar ID", icon: "fa-circle-play", style: "video", run: "video:id" }
      ]
    },
    {
      id: "buy_robux_grupo",
      topic: "Robux vía Grupo",
      priority: 1.2,
      phrases: [
        "robux via grupo", "comprar robux grupo", "robux por grupo", "comprar por grupo", "por grupo", "grupos de roblox",
        "15 dias", "quince dias", "unirme al grupo", "al por mayor", "grupo especial"
      ],
      keywords: ["grupo", "grupos", "15", "dias", "unirme", "miembro", "mayor", "instantaneo"],
      reply:
        "<p>Con <strong>Robux vía Grupo</strong> recibís el <strong>100% de los Robux</strong> solo con tu usuario de Roblox:</p>" +
        "<ul>" +
        "<li>Primero te unís a nuestros grupos de Roblox desde la sección <strong>Robux vía Grupo</strong>.</li>" +
        "<li>Por regla de Roblox, necesitás tener al menos <strong>15 días</strong> en uno de nuestros grupos para poder recibir el envío.</li>" +
        "<li>Tenés modalidades <strong>Al por menor</strong> (100 a 10.000), <strong>Al por mayor</strong> (desde 1.000) y <strong>Grupo especial</strong>.</li>" +
        "</ul>",
      actions: [
        { label: "Iniciar guía: Robux vía Grupo", icon: "fa-route", style: "primary", run: "tour:tour_grupo" },
        { label: "Ir a Robux vía Grupo", icon: "fa-users", style: "secondary", run: "nav:robux_grupo" }
      ]
    },
    {
      id: "buy_robux_plus",
      topic: "Robux vía Plus",
      priority: 1.15,
      phrases: ["robux via plus", "comprar por plus", "metodo plus", "limite diario", "limite mensual"],
      keywords: ["plus", "limite", "diario", "mensual"],
      reply:
        "<p><strong>Robux vía Plus</strong> te acredita el total al instante solo con tu <strong>usuario de Roblox</strong>:</p>" +
        "<ul>" +
        "<li>Plazo estimado de entrega: <strong>5 minutos a 2 horas</strong>.</li>" +
        "<li>Se acredita el 100% de lo que comprás sin esperar 5 días pendientes.</li>" +
        "<li>Tené en cuenta que Roblox fija un límite diario/mensual para recibir por este método (podés verlo en <a class=\"ka-link\" href=\"https://www.roblox.com/es/my/account#!/robux\" target=\"_blank\" rel=\"noopener noreferrer\">roblox.com/my/account</a>).</li>" +
        "</ul>",
      actions: [
        { label: "Ir a Robux vía Plus", icon: "fa-bolt", style: "primary", run: "nav:robux_plus" }
      ]
    },
    {
      id: "register_account",
      topic: "Mi cuenta · Registro",
      priority: 1.2,
      phrases: [
        "registrarme", "crear cuenta", "hacerme una cuenta", "nueva cuenta",
        "como me registro", "quiero registrarme", "abrir cuenta"
      ],
      keywords: ["registrar", "registrarme", "registro", "crear", "cuenta", "usuario", "inscribirme"],
      reply:
        "<p>Crear tu cuenta en Kiwii Store es gratis y te permite <strong>guardar tu saldo, ver el estado de tus pedidos</strong> y agilizar cada compra.</p>" +
        "<p>Solo tocás <strong>INGRESAR</strong> arriba a la derecha, cambiás a la pestaña <strong>REGISTRARSE</strong> y completás tu usuario, email y contraseña.</p>",
      actions: [
        { label: "Iniciar guía: Crear cuenta", icon: "fa-route", style: "primary", run: "tour:tour_auth" },
        { label: "Abrir registro ahora", icon: "fa-user-plus", style: "secondary", run: "modal:register" }
      ]
    },
    {
      id: "login_account",
      topic: "Mi cuenta · Iniciar sesión",
      priority: 1.1,
      phrases: [
        "iniciar sesion", "entrar a mi cuenta", "ingresar", "loguearme", "acceder a mi cuenta"
      ],
      keywords: ["iniciar", "sesion", "login", "ingresar", "entrar", "loguear", "acceder"],
      reply:
        "<p>Para entrar a tu cuenta tocá el botón <strong>INGRESAR</strong> en la barra superior e introducí tu usuario y contraseña.</p>" +
        "<p>¿Querés que te abra la ventana de inicio de sesión o que te guíe paso a paso?</p>",
      actions: [
        { label: "Abrir Iniciar Sesión", icon: "fa-right-to-bracket", style: "primary", run: "modal:login" },
        { label: "Iniciar guía: Mi cuenta", icon: "fa-route", style: "secondary", run: "tour:tour_auth" }
      ]
    },
    {
      id: "forgot_password",
      topic: "Recuperar contraseña",
      priority: 1.25,
      phrases: [
        "olvide mi contraseña", "recuperar contraseña", "no me acuerdo la clave",
        "perdi mi contraseña", "cambiar contraseña", "resetear clave"
      ],
      keywords: ["olvide", "recuperar", "contrasena", "clave", "password", "pass", "perdi", "acuerdo", "resetear"],
      reply:
        "<p>Si olvidaste tu contraseña:</p>" +
        "<ul>" +
        "<li>Abrí <strong>Iniciar Sesión</strong> y tocá la opción de <strong>recuperar contraseña</strong> con tu email registrado.</li>" +
        "<li>Si ya estás logueado y querés cambiarla, entrá a <strong>Mi perfil → Editar perfil → Nueva contraseña</strong>.</li>" +
        "<li>Si necesitás ayuda manual con tu acceso, escribinos por WhatsApp.</li>" +
        "</ul>",
      actions: [
        { label: "Abrir Iniciar Sesión", icon: "fa-key", style: "primary", run: "modal:login" },
        { label: "Soporte por WhatsApp", icon: "fa-brands fa-whatsapp", style: "wa", run: "link:wa" }
      ]
    },
    {
      id: "payment_methods",
      topic: "Medios de pago",
      priority: 1.25,
      phrases: [
        "medios de pago", "metodos de pago", "como pago", "como pagar", "formas de pago",
        "mercado pago", "mercadopago", "bancolombia", "binance", "yape", "spei", "arq",
        "prex", "sinpe", "takenos", "wise", "transferencia", "usdt", "cripto"
      ],
      keywords: [
        "pago", "pagar", "medios", "metodos", "mercadopago", "mercado", "bancolombia",
        "binance", "usdt", "arq", "spei", "yape", "prex", "sinpe", "takenos", "wise",
        "transferencia", "alias", "tarjeta", "cripto", "hey", "nu", "bancoestado"
      ],
      reply:
        "<p>Aceptamos pagos en toda Latinoamérica y cripto (con acreditación automática de saldo):</p>" +
        "<ul>" +
        "<li><strong>Argentina (ARS):</strong> Transferencia por alias (Mercado Pago, bancos y billeteras).</li>" +
        "<li><strong>México (MXN):</strong> ARQ (SPEI), Hey Banco (SPEI) y Nu México (SPEI).</li>" +
        "<li><strong>Colombia (COP):</strong> Bancolombia · <strong>Perú (PEN):</strong> Yape.</li>" +
        "<li><strong>Chile (CLP):</strong> Transferencia · <strong>Uruguay (UYU):</strong> Prex · <strong>Costa Rica (CRC):</strong> SINPE Móvil.</li>" +
        "<li><strong>Cripto / Global:</strong> Binance Pay, USDT (TRC20 / BEP20), USD (Takenos) y EUR (Wise).</li>" +
        "</ul>",
      actions: [
        { label: "Abrir recarga automática", icon: "fa-bolt", style: "primary", run: "modal:kpay" },
        { label: "Cambiar moneda de precios", icon: "fa-coins", style: "secondary", run: "modal:currency" }
      ]
    },
    {
      id: "recharge_balance",
      topic: "Recarga automática de saldo",
      priority: 1.15,
      phrases: [
        "cargar saldo", "recargar saldo", "recarga automatica", "agregar saldo",
        "como cargo saldo", "saldo disponible", "mi saldo"
      ],
      keywords: ["saldo", "recarga", "recargar", "cargar", "billetera", "depositar", "deposito"],
      reply:
        "<p>Podés cargar saldo en cualquier momento con <strong>Recarga automática</strong>:</p>" +
        "<ul>" +
        "<li>Elegís tu método de pago y el monto.</li>" +
        "<li>Tu saldo se acredita en <strong>USDT</strong> automáticamente en cuanto detectamos la transferencia.</li>" +
        "<li>Con saldo disponible comprás al instante en toda la tienda.</li>" +
        "</ul>",
      actions: [
        { label: "Abrir recarga automática", icon: "fa-bolt", style: "primary", run: "modal:kpay" },
        { label: "Ver medios de pago", icon: "fa-credit-card", style: "secondary", run: "intent:payment_methods" }
      ]
    },
    {
      id: "currency_change",
      topic: "Moneda y precios",
      priority: 1.15,
      phrases: [
        "cambiar moneda", "ver precios en", "cuanto sale", "en pesos", "en dolares",
        "pesos argentinos", "pesos mexicanos", "pesos colombianos", "soles", "pesos chilenos"
      ],
      keywords: ["moneda", "divisa", "pesos", "dolares", "ars", "mxn", "cop", "pen", "clp", "soles", "tasa", "cotizacion"],
      reply:
        "<p>Podés ver todos los precios de la tienda en <strong>ARS, MXN, COP, PEN o CLP</strong>, actualizados con la tasa del P2P de Binance.</p>" +
        "<p>Cambiar la moneda solo cambia cómo se muestran los precios, nunca afecta tu saldo.</p>",
      actions: [
        { label: "Cambiar moneda ahora", icon: "fa-coins", style: "primary", run: "modal:currency" }
      ]
    },
    {
      id: "delivery_times",
      topic: "Tiempos de entrega",
      priority: 1.2,
      phrases: [
        "cuanto tarda", "cuanto demora", "tiempo de entrega", "cuando llegan",
        "robux pendientes", "pendientes", "5 dias", "cinco dias", "en cuanto tiempo"
      ],
      keywords: ["tarda", "tardan", "demora", "demoran", "tiempo", "entrega", "llegan", "pendientes", "pendiente", "horas", "minutos"],
      reply:
        "<p>Los tiempos dependen del producto o método elegido:</p>" +
        "<ul>" +
        "<li><strong>Robux vía Gamepass:</strong> compramos tu pase en <strong>1 a 24 horas</strong>. Luego Roblox los muestra en <a class=\"ka-link\" href=\"https://www.roblox.com/es/transactions\" target=\"_blank\" rel=\"noopener noreferrer\">Robux Pendientes</a> y los acredita en <strong>5 días</strong>.</li>" +
        "<li><strong>Robux vía Grupo:</strong> entrega directa (requiere 15 días previos en uno de nuestros grupos).</li>" +
        "<li><strong>Robux vía Plus:</strong> entre <strong>5 minutos y 2 horas</strong>, al instante en tu cuenta.</li>" +
        "<li><strong>Otros juegos y recargas:</strong> en el catálogo podés filtrar entre <strong>⚡ Instantáneas</strong> y <strong>🕒 Manuales</strong>.</li>" +
        "</ul>",
      actions: [
        { label: "Ver estado de mi pedido", icon: "fa-box-open", style: "primary", run: "tour:tour_orders" },
        { label: "Explorar catálogo", icon: "fa-store", style: "secondary", run: "nav:catalog" }
      ]
    },
    {
      id: "order_status",
      topic: "Estado de mi pedido",
      priority: 1.2,
      phrases: [
        "estado de mi pedido", "ver mis pedidos", "mis compras", "donde veo mi pedido",
        "seguimiento", "mi pedido", "historial de compras"
      ],
      keywords: ["pedido", "pedidos", "estado", "compra", "compras", "historial", "seguimiento", "orden", "ordenes"],
      reply:
        "<p>Para revisar el estado de tus compras en tiempo real:</p>" +
        "<ul>" +
        "<li>Iniciá sesión en tu cuenta.</li>" +
        "<li>Entrá desde el ícono de caja (<strong>Mis pedidos</strong>) en la barra superior, o abrí el <strong>MENÚ → Mi perfil</strong>.</li>" +
        "</ul>",
      actions: [
        { label: "Abrir Mis pedidos", icon: "fa-box-open", style: "primary", run: "modal:orders" },
        { label: "Iniciar guía: Ver mis pedidos", icon: "fa-route", style: "secondary", run: "tour:tour_orders" }
      ]
    },
    {
      id: "catalog_products",
      topic: "Catálogo de productos",
      priority: 1.1,
      phrases: [
        "que venden", "ver catalogo", "otros juegos", "free fire", "mobile legends",
        "pubg", "blood strike", "blox fruits", "streaming", "netflix", "spotify",
        "chatgpt", "instagram", "tiktok", "diamantes", "seguidores"
      ],
      keywords: [
        "catalogo", "productos", "juegos", "venden", "freefire", "free", "fire", "diamantes",
        "mlbb", "legends", "pubg", "uc", "bloodstrike", "strike", "blox", "fruits",
        "streaming", "netflix", "spotify", "chatgpt", "instagram", "tiktok", "redes"
      ],
      reply:
        "<p>En <strong>Kiwii Store</strong> encontrás recargas y servicios digitales para:</p>" +
        "<ul>" +
        "<li><strong>Roblox:</strong> Robux (Gamepass, Grupo, Plus) y Blox Fruits.</li>" +
        "<li><strong>Juegos móviles:</strong> Free Fire (Diamantes y Pases), Mobile Legends, PUBG Mobile (UC) y Blood Strike (Gold y Strike Pass).</li>" +
        "<li><strong>Digitales:</strong> Streaming (Netflix, Spotify, ChatGPT y más) y Redes Sociales (Instagram y TikTok).</li>" +
        "</ul>",
      actions: [
        { label: "Abrir catálogo completo", icon: "fa-store", style: "primary", run: "nav:catalog" },
        { label: "Ir a Roblox", icon: "fa-gamepad", style: "secondary", run: "nav:robux_gamepass" },
        { label: "Ir a Free Fire", icon: "fa-fire", style: "secondary", run: "nav:freefire" }
      ]
    },
    {
      id: "offers_wholesale",
      topic: "Ofertas y por mayor",
      priority: 1.15,
      phrases: [
        "oferta especial", "ofertas", "descuento", "mas barato", "al por mayor",
        "revender", "precio mayorista", "promocion"
      ],
      keywords: ["oferta", "ofertas", "descuento", "descuentos", "barato", "promo", "promocion", "mayorista", "revender"],
      reply:
        "<p>Tenemos opciones con <strong>precio preferencial</strong> para compras grandes:</p>" +
        "<ul>" +
        "<li><strong>Oferta Especial Gamepass:</strong> desde <strong>1.000 Robux</strong> (stock limitado).</li>" +
        "<li><strong>Robux vía Grupo al por mayor / Grupo especial:</strong> descuentos para pedidos grandes desde 1.000 Robux.</li>" +
        "</ul>",
      actions: [
        { label: "Ver Gamepass", icon: "fa-fire", style: "primary", run: "nav:robux_gamepass" },
        { label: "Ver Grupo al por mayor", icon: "fa-boxes-stacked", style: "secondary", run: "nav:robux_grupo" }
      ]
    },
    {
      id: "safety_trust",
      topic: "Seguridad y confianza",
      priority: 1.15,
      phrases: [
        "es seguro", "es confiable", "es estafa", "piden contraseña", "piden clave",
        "me pueden banear", "reseñas", "opiniones"
      ],
      keywords: ["seguro", "confiable", "estafa", "scam", "legit", "real", "ban", "banear", "resenas", "opiniones"],
      reply:
        "<p>Comprar en <strong>Kiwii Store</strong> es seguro:</p>" +
        "<ul>" +
        "<li><strong>Nunca te pedimos tu contraseña</strong> de Roblox ni códigos privados.</li>" +
        "<li>En Gamepass y Grupo solo trabajamos con tu usuario público y tu pase.</li>" +
        "<li>Contamos con reseñas verificadas de clientes y comunidad activa en Discord + atención directa por WhatsApp.</li>" +
        "</ul>",
      actions: [
        { label: "Unirme al Discord", icon: "fa-brands fa-discord", style: "secondary", run: "link:discord" },
        { label: "Hablar por WhatsApp", icon: "fa-brands fa-whatsapp", style: "wa", run: "link:wa" }
      ]
    },
    {
      id: "refunds_problems",
      topic: "Ayuda con un pedido",
      priority: 1.2,
      phrases: [
        "problema con mi pedido", "no me llego", "no llego", "reembolso", "devolucion",
        "error en el pago", "me equivoque", "cancelar pedido", "reclamo"
      ],
      keywords: ["problema", "error", "reembolso", "devolucion", "cancelar", "reclamo", "equivoque", "fallo", "llego"],
      reply:
        "<p>Si tuviste un inconveniente con un pedido o una recarga:</p>" +
        "<ul>" +
        "<li>Primero revisá el estado actualizado en <strong>Mis pedidos</strong>.</li>" +
        "<li>Si ya pasó el plazo estimado o hubo un error, escribinos por <strong>WhatsApp</strong> indicando tu <strong>usuario, número de pedido y comprobante</strong> para resolverlo rápido.</li>" +
        "</ul>",
      actions: [
        { label: "Ver Mis pedidos", icon: "fa-box-open", style: "secondary", run: "modal:orders" },
        { label: "Contactar soporte WhatsApp", icon: "fa-brands fa-whatsapp", style: "wa", run: "link:wa" }
      ]
    },
    {
      id: "support_contact",
      topic: "Soporte y contacto",
      priority: 1.1,
      phrases: [
        "hablar con soporte", "atencion al cliente", "contacto", "whatsapp", "discord",
        "hablar con alguien", "humano", "asesor", "ayuda personal"
      ],
      keywords: ["soporte", "contacto", "whatsapp", "wsp", "wpp", "discord", "humano", "asesor", "atencion", "staff"],
      reply:
        "<p>Podés comunicarte directo con nuestro equipo:</p>" +
        "<ul>" +
        "<li><strong>WhatsApp:</strong> atención rápida para consultas, pedidos y recargas.</li>" +
        "<li><strong>Discord oficial:</strong> novedades, sorteos, reseñas y comunidad.</li>" +
        "</ul>",
      actions: [
        { label: "Abrir WhatsApp", icon: "fa-brands fa-whatsapp", style: "wa", run: "link:wa" },
        { label: "Entrar al Discord", icon: "fa-brands fa-discord", style: "secondary", run: "link:discord" }
      ]
    },
    {
      id: "smalltalk",
      topic: "Asistente Kiwii",
      priority: 0.9,
      phrases: [
        "hola", "buenas", "buen dia", "buenas tardes", "buenas noches", "hey",
        "gracias", "muchas gracias", "genial", "perfecto", "chau", "adios", "nos vemos"
      ],
      keywords: ["hola", "buenas", "hey", "gracias", "genial", "perfecto", "chau", "adios", "listo"],
      reply:
        "<p>¡Hola! 👋 Soy el <strong>Asistente de Kiwii Store</strong>. Te puedo guiar paso a paso dentro de la página para comprar Robux, crear tu cuenta, abrir los videos tutoriales o revisar tus pedidos.</p>" +
        "<p>Elegí un tema rápido o escribime qué necesitás hacer:</p>",
      actions: [
        { label: "Guía: Comprar Gamepass", icon: "fa-route", style: "primary", run: "tour:tour_gamepass" },
        { label: "Ver videos tutoriales", icon: "fa-circle-play", style: "video", run: "intent:video_tutorials" },
        { label: "Medios de pago", icon: "fa-credit-card", style: "secondary", run: "intent:payment_methods" }
      ]
    }
  ];

  function classify(rawText) {
    var clean = norm(rawText);
    if (!clean) return null;
    var tokens = tokenize(clean);
    var best = null;
    var bestScore = 0;

    for (var i = 0; i < INTENTS.length; i++) {
      var intent = INTENTS[i];
      var score = 0;

      for (var p = 0; p < intent.phrases.length; p++) {
        var ph = norm(intent.phrases[p]);
        if (ph && clean.indexOf(ph) !== -1) {
          score += 6.5;
        }
      }

      for (var t = 0; t < tokens.length; t++) {
        var tok = tokens[t];
        var bestTok = 0;
        for (var k = 0; k < intent.keywords.length; k++) {
          var m = fuzzyMatch(tok, intent.keywords[k]);
          if (m > bestTok) bestTok = m;
        }
        score += bestTok;
      }

      score *= intent.priority || 1;
      if (score > bestScore) {
        bestScore = score;
        best = intent;
      }
    }

    return bestScore >= 2.2 ? best : null;
  }

  function findIntentById(id) {
    for (var i = 0; i < INTENTS.length; i++) {
      if (INTENTS[i].id === id) return INTENTS[i];
    }
    return null;
  }

  /* =========================================================
   * 3. CONTROL REAL DE LA PÁGINA
   * ========================================================= */
  function closeDrawersAndModals() {
    try {
      var d = document.getElementById("user-drawer");
      if (d && !d.classList.contains("translate-x-full") && typeof window.toggleUserDrawer === "function") {
        window.toggleUserDrawer();
      }
    } catch (_) {}
    try {
      var am = document.getElementById("auth-modal");
      if (am && !am.classList.contains("hidden") && typeof window.closeAuthModal === "function") {
        window.closeAuthModal();
      }
    } catch (_) {}
  }

  function goToRobloxSub(sub) {
    closeDrawersAndModals();
    try {
      if (typeof window.goToCategory === "function") window.goToCategory("roblox");
    } catch (_) {}
    setTimeout(function () {
      try {
        if (typeof window.filterRobloxSub === "function") window.filterRobloxSub(sub);
      } catch (_) {}
    }, 60);
  }

  function waitForElement(selector, timeoutMs, cb) {
    var start = Date.now();
    function check() {
      var el = document.querySelector(selector);
      if (el) {
        var r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          cb(el);
          return;
        }
      }
      if (Date.now() - start >= timeoutMs) {
        cb(el || null);
        return;
      }
      requestAnimationFrame(check);
    }
    check();
  }

  /* =========================================================
   * 4. MOTOR DE TOURS INTERACTIVOS (SPOTLIGHT)
   * ========================================================= */
  var TOURS = {
    tour_gamepass: {
      name: "Comprar Robux vía Gamepass",
      steps: [
        {
          selector: "#tab-roblox-robux_gamepass",
          title: "Elegí Robux vía Gamepass",
          body: "Entramos a la sección de Roblox y seleccionamos el método Gamepass. Acá podés comprar desde 100 Robux y cubrimos el 30% de comisión de Roblox.",
          prepare: function () { goToRobloxSub("robux_gamepass"); }
        },
        {
          selector: "#custom-robux-amount",
          title: "Elegí cuántos Robux querés",
          body: "Escribí la cantidad exacta o tocá un botón rápido (100, 400, 800, 1.000...). Debajo vas a ver el total a pagar y el precio exacto que tenés que ponerle a tu pase.",
          prepare: function () {
            if (!document.querySelector("#custom-robux-amount")) goToRobloxSub("robux_gamepass");
          }
        },
        {
          selector: '[data-ktut="calc"]',
          title: "Mirá los tutoriales en video",
          body: "¿Primera vez comprando por Gamepass? Desde acá podés abrir los videos cortos de cómo crear tu pase (52 s) y cómo copiar el ID de tu experiencia (31 s).",
          extraActions: [
            { label: "Ver video: Crear Gamepass", icon: "fa-circle-play", style: "video", run: "video:gp" },
            { label: "Ver video: Copiar ID", icon: "fa-circle-play", style: "video", run: "video:id" }
          ]
        },
        {
          selector: "#krx-buy-btn",
          title: "Tocá Comprar Robux",
          body: "Cuando tengas el monto listo, tocá este botón. En el paso siguiente cargás tu usuario de Roblox, el enlace o ID de tu experiencia y elegís tu medio de pago."
        }
      ]
    },
    tour_grupo: {
      name: "Comprar Robux vía Grupo",
      steps: [
        {
          selector: "#tab-roblox-robux_grupo",
          title: "Elegí Robux vía Grupo",
          body: "En este método recibís el 100% de tus Robux solo con tu usuario de Roblox (sin crear Gamepass).",
          prepare: function () { goToRobloxSub("robux_grupo"); }
        },
        {
          selector: ".krx-seg",
          title: "Elegí la modalidad",
          body: "Podés elegir Al por menor (100 a 10.000 Robux), Al por mayor (desde 1.000 con oferta) o Grupo especial. Recordá tener 15 días en al menos uno de nuestros grupos.",
          prepare: function () {
            if (!document.querySelector(".krx-seg")) goToRobloxSub("robux_grupo");
          }
        },
        {
          selector: "#custom-robux-amount",
          title: "Indicá la cantidad",
          body: "Ingresá cuántos Robux querés recibir y verificá el total en tu moneda preferida."
        },
        {
          selector: "#krx-buy-btn",
          title: "Confirmá tu compra",
          body: "Tocá Comprar Robux para ingresar tu usuario de Roblox y completar el pago."
        }
      ]
    },
    tour_auth: {
      name: "Crear cuenta / Iniciar sesión",
      steps: [
        {
          selector: "#register-main-btn",
          title: "Botón de acceso en la barra superior",
          body: "Tocando INGRESAR accedés al panel para iniciar sesión o crear una cuenta nueva gratis.",
          prepare: function () { closeDrawersAndModals(); }
        },
        {
          selector: "#tab-register",
          title: "Pestaña Registrarse",
          body: "Desde acá alternás entre Iniciar Sesión (si ya tenés cuenta) y Registrarse (si sos nuevo en Kiwii Store).",
          prepare: function () {
            if (typeof window.openAuthModal === "function") window.openAuthModal("register");
          }
        },
        {
          selector: "#auth-modal-card",
          title: "Completá tus datos",
          body: "Elegí tu usuario, email y contraseña. Con tu cuenta podés cargar saldo automático y hacer seguimiento de todos tus pedidos.",
          prepare: function () {
            var m = document.getElementById("auth-modal");
            if (m && m.classList.contains("hidden") && typeof window.openAuthModal === "function") {
              window.openAuthModal("register");
            }
          }
        }
      ]
    },
    tour_orders: {
      name: "Ver mis pedidos",
      steps: [
        {
          selector: "#register-main-btn",
          title: "Iniciá sesión en tu cuenta",
          body: "Tus compras quedan vinculadas a tu usuario. Si todavía no entraste, tocá INGRESAR arriba a la derecha.",
          prepare: function () { closeDrawersAndModals(); }
        },
        {
          selector: ".kiwi-menu-btn",
          title: "Abrí el Menú lateral",
          body: "Tocá el botón MENÚ para acceder rápido a Mi perfil, Mis pedidos, Recarga automática y Cambiar moneda."
        },
        {
          selector: "#user-drawer",
          title: "Entrá a Mi perfil / Mis pedidos",
          body: "Desde Mi perfil ves tu saldo disponible y el listado completo de todos tus pedidos con su estado actualizado.",
          prepare: function () {
            var d = document.getElementById("user-drawer");
            if (d && d.classList.contains("translate-x-full") && typeof window.toggleUserDrawer === "function") {
              window.toggleUserDrawer();
            }
          }
        }
      ]
    }
  };

  var tourLayer = null, tourRing = null, tourCard = null;
  var activeTour = null, activeStepIdx = 0, activeTargetEl = null;

  function ensureTourDom() {
    if (tourLayer) return;
    tourLayer = document.createElement("div");
    tourLayer.id = "ka-tour-layer";
    tourLayer.className = "ka-tour-layer";
    tourLayer.hidden = true;
    tourLayer.setAttribute("role", "dialog");
    tourLayer.setAttribute("aria-modal", "true");
    tourLayer.innerHTML =
      '<div class="ka-tour-ring" id="ka-tour-ring"></div>' +
      '<div class="ka-tour-card" id="ka-tour-card">' +
      '  <div class="ka-tour-top">' +
      '    <span class="ka-tour-kicker" id="ka-tour-kicker"></span>' +
      '    <button type="button" class="ka-btn-icon" id="ka-tour-close" aria-label="Cerrar guía"><i class="fa-solid fa-xmark"></i></button>' +
      '  </div>' +
      '  <div class="ka-tour-title-row"><span class="ka-tour-mascot" id="ka-tour-mascot"></span><h4 class="ka-tour-title" id="ka-tour-title"></h4></div>' +
      '  <p class="ka-tour-body" id="ka-tour-body"></p>' +
      '  <div class="ka-tour-extra" id="ka-tour-extra" hidden></div>' +
      '  <div class="ka-tour-foot">' +
      '    <div class="ka-tour-dots" id="ka-tour-dots"></div>' +
      '    <div class="ka-tour-btns">' +
      '      <button type="button" class="ka-tour-btn" id="ka-tour-prev">Anterior</button>' +
      '      <button type="button" class="ka-tour-btn ka-tour-btn-next" id="ka-tour-next">Siguiente</button>' +
      '    </div>' +
      '  </div>' +
      '</div>';
    document.body.appendChild(tourLayer);
    tourRing = tourLayer.querySelector("#ka-tour-ring");
    tourCard = tourLayer.querySelector("#ka-tour-card");
    var tourMascot = tourLayer.querySelector("#ka-tour-mascot");
    if (tourMascot) tourMascot.innerHTML = mascotSvg("guiding");

    tourLayer.querySelector("#ka-tour-close").addEventListener("click", stopTour);
    tourLayer.querySelector("#ka-tour-prev").addEventListener("click", function () {
      if (activeTour && activeStepIdx > 0) showTourStep(activeStepIdx - 1);
    });
    tourLayer.querySelector("#ka-tour-next").addEventListener("click", function () {
      if (!activeTour) return;
      if (activeStepIdx < activeTour.steps.length - 1) showTourStep(activeStepIdx + 1);
      else { stopTour(); setMood("celebrate"); }
    });
    tourLayer.addEventListener("click", function (e) {
      if (e.target === tourLayer) stopTour();
      var act = e.target.closest && e.target.closest("[data-ka-run]");
      if (act) {
        var cmd = act.getAttribute("data-ka-run");
        stopTour();
        runAction(cmd);
      }
    });
  }

  function positionTourElements(el) {
    if (!tourLayer || tourLayer.hidden) return;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var pad = 6;
    var rect;

    if (el) {
      rect = el.getBoundingClientRect();
      var top = Math.max(8, rect.top - pad);
      var left = Math.max(8, rect.left - pad);
      var width = Math.min(vw - left - 8, rect.width + pad * 2);
      var height = Math.min(vh - top - 8, rect.height + pad * 2);
      tourRing.style.top = top + "px";
      tourRing.style.left = left + "px";
      tourRing.style.width = Math.max(24, width) + "px";
      tourRing.style.height = Math.max(24, height) + "px";
      tourRing.style.opacity = "1";
    } else {
      rect = { top: vh / 2, bottom: vh / 2, left: vw / 2, right: vw / 2, width: 0, height: 0 };
      tourRing.style.top = vh / 2 + "px";
      tourRing.style.left = vw / 2 + "px";
      tourRing.style.width = "0px";
      tourRing.style.height = "0px";
      tourRing.style.opacity = "0";
    }

    var cardRect = tourCard.getBoundingClientRect();
    var ch = cardRect.height || 210;
    var cw = cardRect.width || 344;
    var margin = 12;

    if (vw <= 520) {
      tourCard.style.left = "10px";
      var placeTop = rect.bottom > vh - ch - 28 && rect.top > ch + 24;
      tourCard.style.top = (placeTop ? margin : Math.max(margin, vh - ch - margin)) + "px";
      return;
    }

    var cLeft = Math.min(Math.max(margin, rect.left), vw - cw - margin);
    var spaceBelow = vh - rect.bottom - margin;
    var spaceAbove = rect.top - margin;
    var cTop;

    if (spaceBelow >= ch + 12) {
      cTop = rect.bottom + 14;
    } else if (spaceAbove >= ch + 12) {
      cTop = rect.top - ch - 14;
    } else {
      var spaceLeft = rect.left - margin;
      var spaceRight = vw - rect.right - margin;
      if (spaceLeft >= cw + 14) {
        cLeft = rect.left - cw - 14;
        cTop = Math.min(Math.max(margin, rect.top), vh - ch - margin);
      } else if (spaceRight >= cw + 14) {
        cLeft = rect.right + 14;
        cTop = Math.min(Math.max(margin, rect.top), vh - ch - margin);
      } else {
        cTop = Math.max(margin, vh - ch - margin);
      }
    }
    tourCard.style.left = Math.round(cLeft) + "px";
    tourCard.style.top = Math.round(Math.min(Math.max(margin, cTop), vh - ch - margin)) + "px";
  }

  function showTourStep(idx) {
    if (!activeTour) return;
    activeStepIdx = idx;
    var step = activeTour.steps[idx];
    if (!step) { stopTour(); return; }

    ensureTourDom();
    tourLayer.hidden = false;

    if (typeof step.prepare === "function") {
      try { step.prepare(); } catch (_) {}
    }

    tourLayer.querySelector("#ka-tour-kicker").innerHTML =
      '<i class="fa-solid fa-route"></i> Paso ' + (idx + 1) + " de " + activeTour.steps.length + " · " + esc(activeTour.name);
    tourLayer.querySelector("#ka-tour-title").textContent = step.title;
    tourLayer.querySelector("#ka-tour-body").textContent = step.body;

    var extraBox = tourLayer.querySelector("#ka-tour-extra");
    if (step.extraActions && step.extraActions.length) {
      extraBox.innerHTML = renderActionButtons(step.extraActions);
      extraBox.hidden = false;
    } else {
      extraBox.innerHTML = "";
      extraBox.hidden = true;
    }

    var dotsHtml = "";
    for (var i = 0; i < activeTour.steps.length; i++) {
      dotsHtml += '<span class="ka-tour-dot' + (i === idx ? " is-active" : "") + '"></span>';
    }
    tourLayer.querySelector("#ka-tour-dots").innerHTML = dotsHtml;

    var prevBtn = tourLayer.querySelector("#ka-tour-prev");
    var nextBtn = tourLayer.querySelector("#ka-tour-next");
    prevBtn.disabled = idx === 0;
    nextBtn.textContent = idx === activeTour.steps.length - 1 ? "Finalizar" : "Siguiente";
    setTourMood(idx === activeTour.steps.length - 1 ? "celebrate" : "guiding");
    setMood(idx === activeTour.steps.length - 1 ? "celebrate" : "guiding");

    setTimeout(function () {
      waitForElement(step.selector, 1200, function (el) {
        activeTargetEl = el;
        if (el) {
          try {
            el.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
          } catch (_) {}
        }
        positionTourElements(el);
        setTimeout(function () { positionTourElements(activeTargetEl); }, 320);
      });
    }, 120);
  }

  function startTour(tourId) {
    var t = TOURS[tourId];
    if (!t) return;
    closePanel();
    activeTour = t;
    showTourStep(0);
  }

  function stopTour() {
    activeTour = null;
    activeTargetEl = null;
    if (tourLayer) tourLayer.hidden = true;
  }

  window.addEventListener("resize", function () {
    if (activeTour && activeTargetEl) positionTourElements(activeTargetEl);
  });
  window.addEventListener("scroll", function () {
    if (activeTour && activeTargetEl) positionTourElements(activeTargetEl);
  }, true);

  /* =========================================================
   * 5. EJECUTOR DE ACCIONES
   * ========================================================= */
  function runAction(cmd) {
    if (!cmd) return;
    var parts = cmd.split(":");
    var kind = parts[0];
    var arg = parts.slice(1).join(":");

    if (kind === "video") {
      setMood("guiding");
      closePanel();
      if (typeof window.kiwiOpenTutorial === "function") {
        window.kiwiOpenTutorial(arg === "id" ? "id" : "gp");
      } else {
        var btn = document.querySelector('[data-ktut-open="' + (arg === "id" ? "id" : "gp") + '"]');
        if (btn) btn.click();
      }
      return;
    }

    if (kind === "tour") {
      setMood("guiding");
      startTour(arg);
      return;
    }

    if (kind === "intent") {
      var found = findIntentById(arg);
      if (found) {
        addBotIntent(found);
        setMood(moodForAnswer(found, ""));
      }
      return;
    }

    if (kind === "nav") {
      closePanel();
      if (arg === "catalog") {
        if (typeof window.goToCatalog === "function") window.goToCatalog();
      } else if (arg === "robux_gamepass" || arg === "robux_grupo" || arg === "robux_plus") {
        goToRobloxSub(arg);
      } else {
        if (typeof window.goToCategory === "function") window.goToCategory(arg);
      }
      return;
    }

    if (kind === "modal") {
      closePanel();
      if (arg === "register" && typeof window.openAuthModal === "function") {
        window.openAuthModal("register");
      } else if (arg === "login" && typeof window.openAuthModal === "function") {
        window.openAuthModal("login");
      } else if (arg === "kpay" && typeof window.kpayOpen === "function") {
        window.kpayOpen();
      } else if (arg === "currency" && typeof window.openCurrencyModal === "function") {
        window.openCurrencyModal();
      } else if (arg === "orders") {
        if (typeof window.kpedOpen === "function") {
          window.kpedOpen();
        } else if (typeof window.openOrdersPanel === "function") {
          window.openOrdersPanel();
        } else if (typeof window.goToProfile === "function") {
          window.goToProfile();
        }
      }
      return;
    }

    if (kind === "link") {
      var url = arg === "discord" ? DISCORD_INVITE : WA_SUPPORT;
      window.open(url, "_blank", "noopener,noreferrer");
    }
  }

  /* =========================================================
   * 6. UI DEL ASISTENTE (FAB + PANEL)
   * ========================================================= */
  var WELCOME_CHIPS = [
    { label: "Comprar Robux (Gamepass)", icon: "fa-ticket", intent: "buy_robux_gamepass" },
    { label: "Comprar Robux (Grupo)", icon: "fa-users", intent: "buy_robux_grupo" },
    { label: "Registrarme / Iniciar sesión", icon: "fa-user-plus", intent: "register_account" },
    { label: "Ver tutoriales en video", icon: "fa-circle-play", intent: "video_tutorials" },
    { label: "Medios de pago", icon: "fa-credit-card", intent: "payment_methods" },
    { label: "Estado de mi pedido", icon: "fa-box-open", intent: "order_status" }
  ];

  var QUICKBAR_PILLS = [
    { label: "Crear Gamepass", query: "como crear gamepass" },
    { label: "Copiar ID", query: "como copio el id de experiencia" },
    { label: "Tiempos", query: "cuanto tarda la entrega" },
    { label: "Catálogo", query: "que productos venden" },
    { label: "Moneda", query: "cambiar moneda" },
    { label: "Soporte", query: "hablar con soporte" }
  ];

  var fab = null, panel = null, feed = null, inputEl = null, isOpen = false;

  function renderActionButtons(actions) {
    if (!actions || !actions.length) return "";
    var html = "";
    for (var i = 0; i < actions.length; i++) {
      var a = actions[i];
      var cls = "ka-act";
      if (a.style === "primary") cls += " ka-act-primary";
      else if (a.style === "video") cls += " ka-act-video";
      else if (a.style === "wa") cls += " ka-act-wa";
      var ic = a.icon ? (a.icon.indexOf("fa-brands") === 0 ? a.icon : "fa-solid " + a.icon) : "fa-solid fa-arrow-right";
      html += '<button type="button" class="' + cls + '" data-ka-run="' + esc(a.run) + '"><i class="' + ic + '" aria-hidden="true"></i><span>' + esc(a.label) + "</span></button>";
    }
    return html;
  }

  function scrollFeedBottom() {
    if (!feed) return;
    requestAnimationFrame(function () {
      feed.scrollTop = feed.scrollHeight;
    });
  }

  function addUserMsg(text) {
    var wrap = document.createElement("div");
    wrap.className = "ka-msg ka-msg-user";
    wrap.innerHTML = '<div class="ka-bubble">' + esc(text) + "</div>";
    feed.appendChild(wrap);
    scrollFeedBottom();
  }

  function addBotHtml(html, actions, topic) {
    var wrap = document.createElement("div");
    wrap.className = "ka-msg ka-msg-bot";
    var badge = topic ? '<div class="ka-badge-topic"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i>' + esc(topic) + "</div>" : "";
    var acts = actions && actions.length ? '<div class="ka-actions">' + renderActionButtons(actions) + "</div>" : "";
    wrap.innerHTML = '<div class="ka-bubble">' + badge + html + "</div>" + acts;
    feed.appendChild(wrap);
    scrollFeedBottom();
  }

  function addBotIntent(intent) {
    addBotHtml(intent.reply, intent.actions, intent.topic);
  }

  function addWelcome() {
    setMood("welcome");
    feed.innerHTML = "";
    var wrap = document.createElement("div");
    wrap.className = "ka-msg ka-msg-bot";
    var chipsHtml = "";
    for (var i = 0; i < WELCOME_CHIPS.length; i++) {
      var c = WELCOME_CHIPS[i];
      chipsHtml += '<button type="button" class="ka-chip" data-ka-chip="' + esc(c.intent) + '"><i class="fa-solid ' + c.icon + '" aria-hidden="true"></i>' + esc(c.label) + "</button>";
    }
    wrap.innerHTML =
      '<div class="ka-bubble">' +
      '<p><strong>¡Hola! Soy el Asistente Kiwii 👋</strong></p>' +
      '<p>Elegí qué querés hacer o escribime tu consulta abajo. Puedo guiarte paso a paso dentro de la página y abrir los videos tutoriales al instante.</p>' +
      "</div>" +
      '<div class="ka-chips">' + chipsHtml + "</div>";
    feed.appendChild(wrap);
    scrollFeedBottom();
  }

  function handleQuery(rawText) {
    var text = String(rawText || "").trim();
    if (!text) return;
    addUserMsg(text);
    setMood("thinking");

    var matched = classify(text);
    var replyMood = moodForAnswer(matched, text);
    setTimeout(function () {
      if (matched) addBotIntent(matched);
      else addFallback();
      setMood(replyMood);
    }, 280);
  }

  function addFallback() {
    addBotHtml(
      "<p>No estoy seguro de haber entendido del todo tu consulta, pero puedo ayudarte con cualquiera de estos temas:</p>",
      [
        { label: "Comprar Robux (Gamepass)", icon: "fa-ticket", style: "primary", run: "intent:buy_robux_gamepass" },
        { label: "Ver videos tutoriales", icon: "fa-circle-play", style: "video", run: "intent:video_tutorials" },
        { label: "Medios de pago", icon: "fa-credit-card", style: "secondary", run: "intent:payment_methods" },
        { label: "Registrarme / Mi cuenta", icon: "fa-user-plus", style: "secondary", run: "intent:register_account" },
        { label: "Consultar por WhatsApp", icon: "fa-brands fa-whatsapp", style: "wa", run: "link:wa" }
      ],
      "Temas sugeridos"
    );
  }

  function openPanel() {
    stopTour();
    setMood("welcome");
    isOpen = true;
    panel.hidden = false;
    requestAnimationFrame(function () {
      panel.classList.add("is-open");
      fab.classList.add("is-open");
      fab.setAttribute("aria-expanded", "true");
    });
  }

  function closePanel() {
    isOpen = false;
    if (!panel) return;
    panel.classList.remove("is-open");
    fab.classList.remove("is-open");
    fab.setAttribute("aria-expanded", "false");
    setTimeout(function () {
      if (!isOpen && panel) panel.hidden = true;
    }, 200);
  }

  function buildUI() {
    if (fab) return;

    fab = document.createElement("button");
    fab.type = "button";
    fab.id = "ka-fab";
    fab.className = "ka-fab";
    fab.setAttribute("aria-label", "Abrir Asistente Kiwii");
    fab.setAttribute("aria-expanded", "false");
    fab.setAttribute("aria-controls", "ka-panel");
    fab.innerHTML =
      '<span class="ka-fab-ic">' + mascotSvg("welcome") + '<span class="ka-fab-dot"></span></span>' +
      '<span class="ka-fab-lbl">¿Necesitás ayuda?</span>';

    panel = document.createElement("aside");
    panel.id = "ka-panel";
    panel.className = "ka-panel";
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Asistente Kiwii");

    var qHtml = "";
    for (var i = 0; i < QUICKBAR_PILLS.length; i++) {
      qHtml += '<button type="button" class="ka-qpill" data-ka-query="' + esc(QUICKBAR_PILLS[i].query) + '">' + esc(QUICKBAR_PILLS[i].label) + "</button>";
    }

    panel.innerHTML =
      '<div class="ka-head">' +
      '  <div class="ka-head-left">' +
      '    <span class="ka-avatar">' + mascotSvg("welcome") + '</span>' +
      '    <div class="ka-head-tx">' +
      '      <h3 class="ka-title">ASISTENTE KIWII</h3>' +
      '      <p class="ka-sub"><span class="ka-status-dot"></span><span id="ka-status-text">En línea · Listo para ayudarte</span></p>' +
      '    </div>' +
      '  </div>' +
      '  <div class="ka-head-actions">' +
      '    <button type="button" class="ka-btn-icon" id="ka-reset" title="Reiniciar conversación" aria-label="Reiniciar conversación"><i class="fa-solid fa-rotate-right"></i></button>' +
      '    <button type="button" class="ka-btn-icon" id="ka-close" title="Cerrar" aria-label="Cerrar asistente"><i class="fa-solid fa-xmark"></i></button>' +
      '  </div>' +
      '</div>' +
      '<div class="ka-feed" id="ka-feed" aria-live="polite"></div>' +
      '<div class="ka-quickbar" aria-label="Atajos rápidos">' + qHtml + '</div>' +
      '<form class="ka-form" id="ka-form" autocomplete="off">' +
      '  <input type="text" class="ka-input" id="ka-input" placeholder="Escribí tu consulta... (ej: cómo creo un gamepass)" aria-label="Escribí tu consulta">' +
      '  <button type="submit" class="ka-send" aria-label="Enviar consulta"><i class="fa-solid fa-paper-plane"></i></button>' +
      '</form>';

    document.body.appendChild(fab);
    document.body.appendChild(panel);

    feed = panel.querySelector("#ka-feed");
    inputEl = panel.querySelector("#ka-input");

    addWelcome();

    fab.addEventListener("click", function () {
      if (isOpen) closePanel();
      else openPanel();
    });
    fab.addEventListener("mouseenter", function () {
      if (!isOpen) applyMood(fab, "welcome");
      fab.classList.add("is-hover");
    });
    fab.addEventListener("mouseleave", function () {
      fab.classList.remove("is-hover");
      applyMood(fab, currentMood);
    });
    inputEl.addEventListener("input", function () {
      if (inputEl.value.trim()) setMood("thinking");
      else if (currentMood === "thinking") setMood("welcome");
    });

    panel.querySelector("#ka-close").addEventListener("click", closePanel);
    panel.querySelector("#ka-reset").addEventListener("click", addWelcome);

    panel.querySelector("#ka-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var v = inputEl.value;
      inputEl.value = "";
      handleQuery(v);
    });

    panel.addEventListener("click", function (e) {
      var chip = e.target.closest && e.target.closest("[data-ka-chip]");
      if (chip) {
        var id = chip.getAttribute("data-ka-chip");
        var lbl = chip.textContent.trim();
        addUserMsg(lbl);
        var intent = findIntentById(id);
        if (intent) {
          addBotIntent(intent);
          setMood(moodForAnswer(intent, lbl));
        }
        return;
      }

      var qbtn = e.target.closest && e.target.closest("[data-ka-query]");
      if (qbtn) {
        handleQuery(qbtn.getAttribute("data-ka-query"));
        return;
      }

      var act = e.target.closest && e.target.closest("[data-ka-run]");
      if (act) {
        runAction(act.getAttribute("data-ka-run"));
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (activeTour) {
          e.preventDefault();
          stopTour();
        } else if (isOpen) {
          e.preventDefault();
          closePanel();
        }
      } else if (activeTour && e.key === "ArrowRight") {
        if (activeStepIdx < activeTour.steps.length - 1) showTourStep(activeStepIdx + 1);
      } else if (activeTour && e.key === "ArrowLeft") {
        if (activeStepIdx > 0) showTourStep(activeStepIdx - 1);
      }
    });
  }

  window.KiwiiAssistant = {
    open: openPanel,
    close: closePanel,
    ask: handleQuery,
    classify: classify,
    startTour: startTour,
    stopTour: stopTour,
    setMood: setMood,
    getMood: function () { return currentMood; },
    intentCount: INTENTS.length,
    tourIds: Object.keys(TOURS)
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildUI);
  } else {
    buildUI();
  }
})();
