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
    var id = "km" + (++mascotSeq);
    return '<svg class="km" data-mood="' + (mood || "welcome") + '" viewBox="0 0 132 124" aria-hidden="true" focusable="false">' +
      '<defs>' +
        '<radialGradient id="' + id + 'body" cx="38%" cy="30%" r="76%">' +
          '<stop offset="0%" stop-color="#d9924a"/>' +
          '<stop offset="32%" stop-color="#b56a2c"/>' +
          '<stop offset="68%" stop-color="#7c4318"/>' +
          '<stop offset="100%" stop-color="#4a240e"/>' +
        '</radialGradient>' +
        '<radialGradient id="' + id + 'belly" cx="55%" cy="40%" r="70%">' +
          '<stop offset="0%" stop-color="#f0c48a" stop-opacity="0.95"/>' +
          '<stop offset="55%" stop-color="#d9a066" stop-opacity="0.55"/>' +
          '<stop offset="100%" stop-color="#c48448" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<linearGradient id="' + id + 'beak" x1="0" y1="1" x2="1" y2="0">' +
          '<stop offset="0%" stop-color="#d8891c"/>' +
          '<stop offset="42%" stop-color="#f6c24a"/>' +
          '<stop offset="100%" stop-color="#ffe9a0"/>' +
        '</linearGradient>' +
        '<linearGradient id="' + id + 'beak2" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="#f0b43a"/>' +
          '<stop offset="100%" stop-color="#c97a14"/>' +
        '</linearGradient>' +
        '<linearGradient id="' + id + 'foot" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#f0b24a"/>' +
          '<stop offset="100%" stop-color="#c56d16"/>' +
        '</linearGradient>' +
        '<linearGradient id="' + id + 'wing" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="#8a4e22"/>' +
          '<stop offset="100%" stop-color="#4e280f"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<ellipse class="km-aura" cx="60" cy="64" rx="54" ry="48" fill="rgba(255,132,48,0.10)"/>' +
      '<g class="km-float">' +
        '<g class="km-feet">' +
          '<g class="km-foot km-foot-a">' +
            '<path d="M48 92c-1 6-2 11-2 15" fill="none" stroke="#c97a22" stroke-width="4.2" stroke-linecap="round"/>' +
            '<path d="M46 106c-5 1-9 3-11 6 4 1 8 0 12-2 1 2 3 4 6 3-2-2-3-4-3-6 3 1 6 2 8 3-2-3-5-5-8-5-1 0-3 0-4 1z" fill="url(#' + id + 'foot)"/>' +
          '</g>' +
          '<g class="km-foot km-foot-b">' +
            '<path d="M66 93c1 6 2 10 2 14" fill="none" stroke="#d4892a" stroke-width="4.2" stroke-linecap="round"/>' +
            '<path d="M68 106c-5 2-8 4-9 6 4 0 8-1 11-3 2 2 4 3 7 3-2-2-3-4-3-6 3 1 6 2 8 4-2-3-5-5-9-5z" fill="url(#' + id + 'foot)"/>' +
          '</g>' +
        '</g>' +
        '<g class="km-body">' +
          '<path d="M14 70C2 58 4 36 20 24 32 14 50 14 64 24c11 7 16 18 14 29 6 8 4 18-4 26-12 12-30 20-46 14C16 88 10 80 14 70z" fill="url(#' + id + 'body)"/>' +
          '<path d="M28 78c8 8 22 12 34 8 8-3 14-10 16-18-8 8-18 13-30 13-8 0-14-1-20-3z" fill="url(#' + id + 'belly)"/>' +
          '<ellipse cx="58" cy="78" rx="16" ry="11" fill="#e8b57a" opacity="0.28"/>' +
          '<path d="M14 66C8 52 14 34 30 26c10-6 22-6 30-1" fill="none" stroke="#ffc07a" stroke-opacity="0.8" stroke-width="3.2" stroke-linecap="round"/>' +
          '<path d="M28 28c1-7 7-11 12-8-3 2-5 5-5 8 4-3 8-4 11-1-4 1-7 3-9 6" fill="#c9843e"/>' +
          '<path d="M16 50c3 4 4 8 3 12" fill="none" stroke="#5a3014" stroke-opacity="0.35" stroke-width="1.4" stroke-linecap="round"/>' +
          '<path d="M14 62c3 3 4 7 3 11" fill="none" stroke="#5a3014" stroke-opacity="0.3" stroke-width="1.3" stroke-linecap="round"/>' +
          '<path d="M14 68c6 1 10 4 12 9" fill="none" stroke="#4a260f" stroke-opacity="0.34" stroke-width="1.4" stroke-linecap="round"/>' +
          '<path d="M20 78c5 2 8 5 9 9" fill="none" stroke="#4a260f" stroke-opacity="0.28" stroke-width="1.3" stroke-linecap="round"/>' +
          '<g class="km-wing">' +
            '<ellipse cx="42" cy="72" rx="17" ry="11" transform="rotate(-32 42 72)" fill="#6a3917"/>' +
            
          '</g>' +
          '<g class="km-beak">' +
            '<path class="km-beak-upper" d="M76 40c11-2 24-11 38-26 2 1 3 3 2 6-9 13-20 23-32 29-4 2-8 2-11-1 1-3 2-6 3-8z" fill="url(#' + id + 'beak)"/>' +
            '<path d="M80 40c10-3 20-12 32-23" fill="none" stroke="#fff6cc" stroke-opacity="0.8" stroke-width="1.5" stroke-linecap="round"/>' +
            '<path class="km-beak-lower" d="M76 46c9 1 17-2 26-9-4 9-13 15-24 15-3 0-5-2-4-5z" fill="url(#' + id + 'beak2)"/>' +
            '<path class="km-beak-open" d="M75 47c8 6 17 8 27 4-6 9-17 13-26 9-3-2-4-8-1-13z" fill="#c46a12"/>' +
            '<path class="km-beak-open km-beak-tongue" d="M80 52c4 2 9 2 14 0-2 3-7 5-11 3z" fill="#ff8a72"/>' +
          '</g>' +
          '<g class="km-face">' +
            '<ellipse class="km-cheek" cx="64" cy="51" rx="6.2" ry="3.6" fill="#ff7a62" opacity="0.55"/>' +
            '<g class="km-eyes km-eyes-open"><g class="km-blink">' +
              '<ellipse cx="60" cy="40" rx="8.4" ry="9.6" fill="#120c09"/>' +
              '<ellipse cx="57.4" cy="36.4" rx="2.9" ry="3.4" fill="#fff"/>' +
              '<circle cx="63.2" cy="43.6" r="1.35" fill="#fff" opacity="0.8"/>' +
            '</g></g>' +
            '<g class="km-eyes km-eyes-think">' +
              '<ellipse cx="60.5" cy="39" rx="8.2" ry="9.4" fill="#120c09"/>' +
              '<circle cx="63.4" cy="34.4" r="2.9" fill="#fff"/>' +
              '<circle cx="58" cy="41.6" r="1.2" fill="#fff" opacity="0.55"/>' +
            '</g>' +
            '<g class="km-eyes km-eyes-spark">' +
              '<ellipse cx="60" cy="40" rx="8.8" ry="9.8" fill="#120c09"/>' +
              '<path d="M57.1 34.4l1.6 3.1 3.3.4-2.5 2.2.6 3.2-3-1.8-3 1.8.6-3.2-2.5-2.2 3.3-.4z" fill="#ffe08a"/>' +
            '</g>' +
            '<g class="km-eyes km-eyes-happy">' +
              '<path d="M51.2 41.6c2.7-7.2 13.6-7.2 16.4 0" fill="none" stroke="#1a100c" stroke-width="3.3" stroke-linecap="round"/>' +
            '</g>' +
            '<g class="km-eyes km-eyes-curious">' +
              '<ellipse cx="60" cy="41" rx="7.6" ry="8.4" fill="#120c09"/>' +
              '<circle cx="58.1" cy="38.1" r="2.6" fill="#fff"/>' +
            '</g>' +
            '<path class="km-brow" d="M51.5 29c3.4-3.7 9.8-3.5 12.6.4" fill="none" stroke="#3a1c0b" stroke-width="2.3" stroke-linecap="round"/>' +
          '</g>' +
        '</g>' +
        '<g class="km-thought">' +
          '<circle cx="90" cy="16" r="3.4" fill="#ffe08a"/>' +
          '<circle cx="100" cy="10" r="2.4" fill="#ffd36a"/>' +
          '<circle cx="110" cy="6" r="1.6" fill="#fff3c4"/>' +
        '</g>' +
        '<g class="km-question"><circle cx="104" cy="20" r="8" fill="#1a1e27" stroke="#e8b14a" stroke-width="1.4"/><text x="104" y="24" text-anchor="middle" font-size="11" font-family="Arial, sans-serif" font-weight="800" fill="#ffe08a">?</text></g>' +
        '<g class="km-sparkles">' +
          '<path d="M14 20l1.6 3.8 3.8 1.6-3.8 1.6L14 30.8l-1.6-3.8-3.8-1.6 3.8-1.6z" fill="#ffe08a"/>' +
          '<path d="M112 80l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" fill="#c6ee78"/>' +
          '<path d="M104 28l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" fill="#ffd36a"/>' +
          '<path d="M18 92l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1z" fill="#ffe9a0"/>' +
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
    if (intent.id === "video_tutorials" || intent.id === "create_gamepass" || intent.id === "copy_experience_id" || intent.id === "copy_gamepass_link" || intent.id === "buy_robux_plus") return "guiding";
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
      id: "plus_limits_video",
      topic: "Tutorial · Límite de Robux vía Plus",
      priority: 1.5,
      phrases: [
        "como ver mi limite diario y mensual", "como ver mi limite", "ver mi limite de robux",
        "limite diario y mensual", "limite de robux via plus", "donde veo mi limite",
        "como se cual es mi limite", "como saber mi limite", "video del limite",
        "limite para recibir robux", "cuanto puedo recibir por dia", "cuanto puedo recibir por mes"
      ],
      keywords: [],
      reply:
        "<p>Para ver tu <strong>límite diario y mensual</strong> para recibir Robux vía Plus:</p>" +
        "<ul>" +
        "<li>Abrí <a class=\"ka-link\" href=\"https://www.roblox.com/es/my/account#!/robux\" target=\"_blank\" rel=\"noopener noreferrer\">roblox.com/es/my/account#!/robux</a> en la pestaña <strong>Robux</strong>.</li>" +
        "<li>Buscá <strong>Límites de transferencia</strong>: ahí figuran tu <strong>límite diario</strong> y tu <strong>límite mensual</strong>.</li>" +
        "</ul>",
      actions: [
        { label: "Ver video: Ver mi límite diario y mensual", icon: "fa-circle-play", style: "video", run: "video:plus" },
        { label: "Ver mi límite en Roblox ↗", icon: "fa-arrow-up-right-from-square", style: "secondary", run: "link:roblox_limits" },
        { label: "Ir a Robux vía Plus", icon: "fa-bolt", style: "secondary", run: "nav:robux_plus" }
      ]
    },
    {
      id: "copy_gamepass_link",
      topic: "Tutorial · Link del Gamepass",
      priority: 1.45,
      phrases: [
        "como copio el link de mi gamepass", "como copiar el link de mi gamepass",
        "como copiar el link de tu gamepass", "copiar link", "copio el link",
        "link del gamepass", "link de mi gamepass", "link de tu gamepass", "link gamepass",
        "link del pase", "link de mi pase", "link del pass", "link al gamepass",
        "url del gamepass", "url de mi gamepass", "url del pase", "url gamepass",
        "enlace del gamepass", "enlace de mi gamepass", "enlace del pase",
        "donde saco el link", "como obtengo el link", "como saco el link",
        "id del gamepass", "id de mi gamepass"
      ],
      keywords: [],
      reply:
        "<p>Para copiar el link de tu Gamepass desde PC:</p>" +
        "<ul>" +
        "<li>Entrá a <strong>Roblox → Crear</strong> y abrí la experiencia donde creaste tu pase.</li>" +
        "<li>En el menú izquierdo entrá a <strong>Monetización → Pases</strong> y abrí la página de tu Gamepass en Roblox.</li>" +
        "<li>Hacé clic en la <strong>barra de direcciones</strong> del navegador, seleccioná el link y copialo con <strong>Ctrl + C</strong>.</li>" +
        "<li>Pegalo en Kiwii Store junto con tu usuario de Roblox. <strong>Pegar el link del Gamepass es la opción más precisa</strong>, porque identifica exactamente tu pase.</li>" +
        "</ul>" +
        "<p>Mirá el video corto de <strong>37 segundos</strong> directo acá adentro:</p>",
      actions: [
        { label: "Ver video: Copiar link del Gamepass", icon: "fa-circle-play", style: "video", run: "video:link" },
        { label: "Ver video: Copiar ID de experiencia", icon: "fa-circle-play", style: "secondary", run: "video:id" },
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
        "<p>Tenemos <strong>tres videos cortos</strong> integrados directo en Kiwii Store (sin salir de la página):</p>" +
        "<ul>" +
        "<li><strong>1. ¿Cómo crear tu Gamepass?</strong> (52 seg)</li>" +
        "<li><strong>2. ¿Cómo copiar el ID de tu experiencia?</strong> (31 seg)</li>" +
        "<li><strong>3. ¿Cómo copiar el link de tu Gamepass?</strong> (37 seg)</li>" +
        "</ul>" +
        "<p>Elegí cuál querés reproducir ahora:</p>",
      actions: [
        { label: "Ver video: Crear Gamepass", icon: "fa-circle-play", style: "video", run: "video:gp" },
        { label: "Ver video: Copiar ID de experiencia", icon: "fa-circle-play", style: "video", run: "video:id" },
        { label: "Ver video: Copiar link del Gamepass", icon: "fa-circle-play", style: "video", run: "video:link" },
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
        "<li>Al comprar, escribí tu usuario de Roblox y pegá el <strong>link de tu Gamepass</strong>: es la <strong>opción más precisa</strong>, porque identifica exactamente tu pase. También podés usar el ID de tu experiencia.</li>" +
        "<li>Podés pagar con <strong>Comprar con saldo</strong> o <strong>Compra directa</strong>. Al confirmarse el pago, tu pedido se envía automáticamente en la página, sin pasar por WhatsApp. Seguí el estado en <strong>Mis pedidos</strong>.</li>" +
        "<li>Cuando se confirma tu pago, compramos tu pase <strong>automáticamente</strong>, siempre que tenga el <strong>precio exacto</strong> de la calculadora. Si el precio no coincide, el pedido queda para entrega manual.</li>" +
        "<li>Después, los Robux aparecen como <em>Pendientes</em> en Roblox durante unos <strong>5 días</strong>.</li>" +
        "</ul>",
      actions: [
        { label: "Iniciar guía paso a paso", icon: "fa-route", style: "primary", run: "tour:tour_gamepass" },
        { label: "Ver video: Crear Gamepass", icon: "fa-circle-play", style: "video", run: "video:gp" },
        { label: "Ver video: Copiar ID", icon: "fa-circle-play", style: "video", run: "video:id" },
        { label: "Ver video: Copiar link del Gamepass", icon: "fa-circle-play", style: "video", run: "video:link" }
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
        "<li>Tenés que estar en <strong>todos los grupos</strong> de la pestaña que elegiste y tener al menos <strong>15 días</strong> en uno de ellos para poder recibir el envío.</li>" +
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
        "<li>Tené en cuenta que Roblox fija un límite diario/mensual para recibir por este método (podés verlo en <a class=\"ka-link\" href=\"https://www.roblox.com/es/my/account#!/robux\" target=\"_blank\" rel=\"noopener noreferrer\">roblox.com/es/my/account#!/robux</a>).</li>" +
        "</ul>",
      actions: [
        { label: "Ver video: Ver mi límite diario y mensual", icon: "fa-circle-play", style: "video", run: "video:plus" },
        { label: "Ver mi límite en Roblox ↗", icon: "fa-arrow-up-right-from-square", style: "secondary", run: "link:roblox_limits" },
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
        "mercado pago", "mercadopago", "bancolombia", "binance", "yape",
        "prex", "sinpe", "takenos", "transferencia", "usdt", "cripto"
      ],
      keywords: [
        "pago", "pagar", "medios", "metodos", "mercadopago", "mercado", "bancolombia",
        "binance", "usdt", "yape", "prex", "sinpe", "takenos",
        "transferencia", "alias", "tarjeta", "cripto", "bancoestado"
      ],
      reply:
        "<p>Aceptamos pagos en toda Latinoamérica y cripto (con acreditación automática de saldo):</p>" +
        "<ul>" +
        "<li><strong>Argentina (ARS):</strong> Transferencia por alias (Mercado Pago, bancos y billeteras).</li>" +
        "<li><strong>Colombia (COP):</strong> Bancolombia · <strong>Perú (PEN):</strong> Yape.</li>" +
        "<li><strong>Chile (CLP):</strong> Transferencia · <strong>Uruguay (UYU):</strong> Prex · <strong>Costa Rica (CRC):</strong> SINPE Móvil.</li>" +
        "<li><strong>Cripto / Global:</strong> Binance Pay, USDT (TRC20 / BEP20), USD (Takenos).</li>" +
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
        "<li><strong>Robux vía Gamepass:</strong> compramos tu pase <strong>automáticamente</strong> al confirmarse tu pago, si tiene el precio exacto. Luego Roblox los muestra en <a class=\"ka-link\" href=\"https://www.roblox.com/es/transactions\" target=\"_blank\" rel=\"noopener noreferrer\">Robux Pendientes</a> y los acredita en <strong>5 días</strong>.</li>" +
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
        "pubg", "blood strike", "blox fruits", "volleyball legends", "juegos de roblox", "streaming", "netflix", "spotify",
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
        "<li><strong>Roblox:</strong> Robux (Gamepass, Grupo, Plus) y <strong>Juegos de Roblox</strong>: Blox Fruits (frutas y gamepasses) y Volleyball Legends (gamepasses).</li>" +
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
        "<li><strong>Oferta Especial Gamepass:</strong> desde <strong>1.000 Robux</strong> (stock limitado). Al comprar, pegar el <strong>link de tu Gamepass</strong> es la opción más precisa.</li>" +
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
    var linkWords = ["link", "links", "linck", "url", "urls", "enlace", "enlaces"];
    var passWords = ["gamepass", "gamepasses", "gamepas", "gamepase", "gamepases", "pase", "pases", "pass", "passes"];
    var keepOther = ["discord", "whatsapp", "wsp", "grupo", "grupos", "reembolso", "soporte", "pago", "referido", "referidos"];
    if (tokens.some(function (w) { return linkWords.indexOf(w) !== -1; }) &&
        tokens.some(function (w) { return passWords.indexOf(w) !== -1; }) &&
        !tokens.some(function (w) { return keepOther.indexOf(w) !== -1; }) &&
        !/problema|no funciona|no llego|no me llego|equivoc/.test(clean)) {
      return findIntentById("copy_gamepass_link");
    }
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
          body: "¿Primera vez comprando por Gamepass? Desde acá podés abrir los videos cortos de cómo crear tu pase (52 s), cómo copiar el ID de tu experiencia (31 s) y cómo copiar el link de tu Gamepass (37 s).",
          extraActions: [
            { label: "Ver video: Crear Gamepass", icon: "fa-circle-play", style: "video", run: "video:gp" },
            { label: "Ver video: Copiar ID", icon: "fa-circle-play", style: "video", run: "video:id" },
            { label: "Ver video: Copiar link del Gamepass", icon: "fa-circle-play", style: "video", run: "video:link" }
          ]
        },
        {
          selector: "#krx-buy-btn",
          title: "Tocá Comprar Robux",
          body: "Cuando tengas el monto listo, tocá este botón. En el paso siguiente cargás tu usuario de Roblox, el enlace o ID de tu experiencia y elegís tu medio de pago. Pegar el link de tu Gamepass es la opción más precisa."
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
        window.kiwiOpenTutorial(arg === "id" || arg === "link" || arg === "plus" ? arg : "gp");
      } else {
        var btn = document.querySelector('[data-ktut-open="' + (arg === "id" || arg === "link" || arg === "plus" ? arg : "gp") + '"]');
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
      var url = arg === "discord" ? DISCORD_INVITE : arg === "roblox_limits" ? "https://www.roblox.com/es/my/account#!/robux" : WA_SUPPORT;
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

  var layoutAssistant = null;

  function openPanel() {
    stopTour();
    setMood("welcome");
    isOpen = true;
    panel.hidden = false;
    requestAnimationFrame(function () {
      panel.classList.add("is-open");
      fab.classList.add("is-open");
      fab.setAttribute("aria-expanded", "true");
      if (layoutAssistant) layoutAssistant();
    });
    if (layoutAssistant) layoutAssistant();
  }

  function closePanel() {
    isOpen = false;
    if (!panel) return;
    panel.classList.remove("is-open");
    fab.classList.remove("is-open");
    fab.setAttribute("aria-expanded", "false");
    if (layoutAssistant) layoutAssistant();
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

    var POS_KEY = "kiwii_assistant_position";
    var savedPos = null;
    var gesture = null;
    var suppressClick = false;

    function clampPos(v, lo, hi) {
      return Math.max(lo, Math.min(v, Math.max(lo, hi)));
    }
    function viewportSize() {
      return {
        w: document.documentElement.clientWidth || window.innerWidth,
        h: document.documentElement.clientHeight || window.innerHeight
      };
    }
    function edgeMargin() {
      return window.innerWidth <= 520 ? 12 : 18;
    }
    function savePosition() {
      try {
        localStorage.setItem(POS_KEY, JSON.stringify(savedPos));
      } catch (_) {}
    }
    function placePanel() {
      if (!panel || panel.hidden) return;
      var v = viewportSize();
      var mobile = window.innerWidth <= 520;
      var m = mobile ? 10 : 12;
      var gap = 12;
      var fw = fab.offsetWidth, fh = fab.offsetHeight;
      var fr = fab.getBoundingClientRect();
      var fx = clampPos(fr.left, 0, v.w - fw);
      var fy = clampPos(fr.top, 0, v.h - fh);
      if (savedPos) {
        fx = savedPos.side === "left" ? edgeMargin() : v.w - fw - edgeMargin();
        var topMin = edgeMargin();
        fy = topMin + savedPos.ratio * Math.max(0, v.h - fh - topMin * 2);
        if (gesture && gesture.dragging) {
          fx = parseFloat(fab.style.left);
          fy = parseFloat(fab.style.top);
        }
      }
      var leftSide = fx + fw / 2 < v.w / 2;
      var pw = mobile ? Math.max(0, v.w - m * 2) : Math.min(392, Math.max(0, v.w - m * 2));
      var desired = mobile ? Math.min(640, v.h * 0.82) : Math.min(610, v.h - 102);
      desired = Math.min(desired, Math.max(0, v.h - m * 2));
      var above = fy - gap - m;
      var below = v.h - m - (fy + fh + gap);
      var ph = desired;
      var px, py;

      px = leftSide ? fx : fx + fw - pw;

      if (mobile) {
        // On phones the launcher is hidden while the chat is open.
        // Keep the panel near it and leave space beside it when possible.
        var mobileAbove = fy + fh / 2 > v.h / 2;
        var room = mobileAbove ? above : below;
        if (room >= Math.min(desired, 340)) {
          ph = Math.min(desired, room);
          py = mobileAbove ? fy - gap - ph : fy + fh + gap;
        } else if (mobileAbove) {
          py = fy + fh - ph;
        } else {
          py = fy;
        }
      } else if (fy + fh / 2 >= v.h / 2 && above >= desired) {
        py = fy - gap - ph;
      } else if (fy + fh / 2 < v.h / 2 && below >= desired) {
        py = fy + fh + gap;
      } else {
        var sideRoom = leftSide ? v.w - m - (fx + fw + gap) : fx - gap - m;
        if (sideRoom >= Math.min(pw, 300)) {
          pw = Math.min(pw, sideRoom);
          px = leftSide ? fx + fw + gap : fx - gap - pw;
          py = fy + fh / 2 - ph / 2;
        } else if (Math.max(above, below) >= 280) {
          if (above >= below) {
            ph = Math.min(desired, above);
            py = fy - gap - ph;
          } else {
            ph = Math.min(desired, below);
            py = fy + fh + gap;
          }
        } else {
          py = fy + fh / 2 >= v.h / 2 ? fy + fh - ph : fy;
        }
      }
      px = clampPos(px, m, v.w - pw - m);
      py = clampPos(py, m, v.h - ph - m);
      panel.style.left = Math.round(px) + "px";
      panel.style.top = Math.round(py) + "px";
      panel.style.right = "auto";
      panel.style.bottom = "auto";
      panel.style.width = Math.round(pw) + "px";
      panel.style.height = Math.round(ph) + "px";
    }

    layoutAssistant = function () {
      if (savedPos && !(gesture && gesture.dragging)) {
        var v = viewportSize();
        var m = edgeMargin();
        var fw = fab.offsetWidth, fh = fab.offsetHeight;
        var x = savedPos.side === "left" ? m : v.w - fw - m;
        var y = m + savedPos.ratio * Math.max(0, v.h - fh - m * 2);
        x = clampPos(x, 0, v.w - fw);
        y = clampPos(y, 0, v.h - fh);
        fab.style.left = Math.round(x) + "px";
        fab.style.top = Math.round(y) + "px";
        fab.style.right = "auto";
        fab.style.bottom = "auto";
        fab.classList.toggle("ka-side-left", savedPos.side === "left");
      }
      placePanel();
    };

    try {
      var stored = JSON.parse(localStorage.getItem(POS_KEY) || "null");
      if (stored && (stored.side === "left" || stored.side === "right") &&
          typeof stored.ratio === "number" && isFinite(stored.ratio)) {
        savedPos = { side: stored.side, ratio: clampPos(stored.ratio, 0, 1) };
      }
    } catch (_) {}

    function moveGesture(e) {
      if (!gesture || e.pointerId !== gesture.id) return;
      var dx = e.clientX - gesture.startX;
      var dy = e.clientY - gesture.startY;
      if (!gesture.dragging) {
        if (Math.sqrt(dx * dx + dy * dy) <= 6) return;
        gesture.dragging = true;
        suppressClick = true;
        fab.classList.add("ka-dragging");
      }
      e.preventDefault();
      var v = viewportSize();
      var x = clampPos(gesture.left + dx, 0, v.w - fab.offsetWidth);
      var y = clampPos(gesture.top + dy, 0, v.h - fab.offsetHeight);
      fab.style.left = x + "px";
      fab.style.top = y + "px";
      fab.style.right = "auto";
      fab.style.bottom = "auto";
      placePanel();
    }

    function endGesture(e) {
      if (!gesture || e.pointerId !== gesture.id) return;
      var wasDragging = gesture.dragging;
      if (wasDragging) {
        var v = viewportSize();
        var m = edgeMargin();
        var x = parseFloat(fab.style.left) || 0;
        var y = parseFloat(fab.style.top) || 0;
        var available = Math.max(0, v.h - fab.offsetHeight - m * 2);
        savedPos = {
          side: x + fab.offsetWidth / 2 < v.w / 2 ? "left" : "right",
          ratio: available > 0 ? clampPos((y - m) / available, 0, 1) : 0
        };
        suppressClick = true;
        savePosition();
      }
      gesture = null;
      fab.classList.remove("ka-dragging");
      try {
        if (fab.hasPointerCapture && fab.hasPointerCapture(e.pointerId)) fab.releasePointerCapture(e.pointerId);
      } catch (_) {}
      if (wasDragging) layoutAssistant();
    }

    fab.setAttribute("draggable", "false");
    fab.title = "Arrastrá para mover el Asistente Kiwii";
    fab.addEventListener("dragstart", function (e) { e.preventDefault(); });
    fab.addEventListener("pointerdown", function (e) {
      if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
      suppressClick = false;
      var r = fab.getBoundingClientRect();
      gesture = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        left: savedPos && fab.style.left ? parseFloat(fab.style.left) : r.left,
        top: savedPos && fab.style.top ? parseFloat(fab.style.top) : r.top,
        dragging: false
      };
      try { fab.setPointerCapture(e.pointerId); } catch (_) {}
    });
    fab.addEventListener("pointermove", moveGesture);
    fab.addEventListener("pointerup", function (e) {
      if (!gesture || e.pointerId !== gesture.id) return;
      if (gesture.dragging) moveGesture(e);
      endGesture(e);
    });
    fab.addEventListener("pointercancel", endGesture);
    fab.addEventListener("lostpointercapture", endGesture);
    fab.addEventListener("click", function (e) {
      if (suppressClick && e.detail !== 0) {
        suppressClick = false;
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true);
    window.addEventListener("resize", layoutAssistant);
    window.addEventListener("orientationchange", function () {
      layoutAssistant();
      setTimeout(layoutAssistant, 250);
    });
    if (window.visualViewport) window.visualViewport.addEventListener("resize", layoutAssistant);
    layoutAssistant();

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
