(() => {
  "use strict";

  const CATEGORIES = {
    marco: { label: "Marco PGC", labelEn: "PGC framework", short: "PGC", shortEn: "PGC", color: "#0d5c4a", tint: "#e4f1eb" },
    asientos: { label: "Partida doble", labelEn: "Double-entry", short: "Asientos", shortEn: "Entries", color: "#9a3412", tint: "#fbe9df" },
    iva: { label: "IVA y fiscalidad", labelEn: "VAT & tax", short: "Fiscal", shortEn: "Tax", color: "#8a5a00", tint: "#fbf0cf" },
    cierre: { label: "Cierre y amortización", labelEn: "Closing & depreciation", short: "Cierre", shortEn: "Closing", color: "#5b3f8c", tint: "#eee8f9" },
    analisis: { label: "Análisis financiero", labelEn: "Financial analysis", short: "Análisis", shortEn: "Analysis", color: "#1e4e79", tint: "#e6eff8" },
    practica: { label: "Casos prácticos", labelEn: "Practical cases", short: "Casos", shortEn: "Cases", color: "#2f6f4e", tint: "#e8f3ec" }
  };

  const MODES = {
    sprint: { label: "Sprint", labelEn: "Sprint", count: 10, seconds: 25, multiplier: 1 },
    examen: { label: "Examen", labelEn: "Exam", count: 15, seconds: 30, multiplier: 1.25 },
    experto: { label: "Experto", labelEn: "Expert", count: 20, seconds: 15, multiplier: 1.5 },
    repaso: { label: "Repaso", labelEn: "Review", count: 10, seconds: 30, multiplier: 1 },
    daily: { label: "Reto diario", labelEn: "Daily challenge", count: 10, seconds: 30, multiplier: 1 },
    challenge: { label: "Reto", labelEn: "Challenge", count: 10, seconds: 30, multiplier: 1 }
  };
  const PLAY_MODES = ["sprint", "examen", "experto"];
  const SPECIAL_MODES = ["repaso", "daily", "challenge"];
  const GAME_URL = "https://jo42sites.github.io/spanish-accounting-game/";
  const PROGRESS_KEY = "cuadra-progress-v1";
  const PLAYER_KEY = "cuadra-player-v1";
  const REVIEW_INTERVALS = [1, 3, 7, 14, 30];
  const API_META = document.querySelector('meta[name="cuadra-api"]');
  const API_BASE = API_META && API_META.content ? API_META.content.trim().replace(/\/+$/, "") : "";
  const API_ENABLED = Boolean(API_BASE);
  const LANG_KEY = "cuadra-lang";
  let currentLang = "es";

  const STATIC_EN = {
    "brand.sub": "Spanish accounting",
    "nav.league": "League",
    "nav.progress": "Progress",
    "hero.eyebrow": "PGC 2007 · Interactive review",
    "hero.title": "Accounting, <em>put to the test.</em>",
    "hero.copy": "Journal entries, VAT and analysis. Learn by playing.",
    "meta.questions": "questions",
    "meta.areas": "areas",
    "meta.modes": "modes",
    "meta.games": "games",
    "today.kicker": "Today",
    "ledger.title": "Sample entry",
    "ledger.account1": "600 Purchases of goods",
    "ledger.account2": "472 VAT receivable",
    "ledger.account3": "400 Suppliers",
    "ledger.debit": "DEBIT",
    "ledger.credit": "CREDIT",
    "panel.kicker": "Set up your game",
    "panel.ready": "Ready",
    "mode.sprint.desc": "10 questions · 25 s",
    "mode.exam.name": "Exam",
    "mode.exam.desc": "15 questions · 30 s",
    "mode.exam.mult": "×1.25",
    "mode.expert.name": "Expert",
    "mode.expert.desc": "20 questions · 15 s",
    "mode.expert.mult": "×1.5",
    "panel.note": "Each game shuffles questions, figures and options. Lifelines are used up once spent.",
    "review.kicker": "Review",
    "daily.kicker": "Daily challenge",
    "game.home": "← Home",
    "game.streak": "Streak",
    "game.questionLabel": "Question",
    "game.pointsLabel": "Points",
    "game.lifelines": "Lifelines",
    "game.skip": "Skip",
    "game.why": "Why",
    "game.next": "Next",
    "game.boss": "Final boss · ×2",
    "game.shortcuts": "Shortcuts: <kbd>1</kbd>–<kbd>4</kbd> to answer · <kbd>Enter</kbd> to continue",
    "result.accuracy": "correct",
    "result.finished": "Game over",
    "result.newRecord": "★ New personal best",
    "result.replay": "Play again",
    "result.changeMode": "Change mode",
    "result.share": "Share card",
    "result.publish": "Publish to league",
    "result.createChallenge": "Create challenge",
    "result.viewProgress": "View progress",
    "result.achievements": "Achievements",
    "result.newBadges": "New badges",
    "result.reviewEyebrow": "Review",
    "result.reviewTitle": "Missed questions",
    "footer.game": "CUADRA · Educational Spanish accounting game based on the 2007 PGC.",
    "footer.legal": "Not a substitute for professional accounting or tax advice.",
    "progress.kicker": "Your ledger",
    "progress.title": "Progress and review",
    "share.kicker": "Share",
    "share.title": "Your result card",
    "share.download": "Download image",
    "share.copyText": "Copy text",
    "share.hint": "Drag the image into Slack or copy the text with the link. Your best score stays in this browser.",
    "league.week": "Week",
    "league.all": "All time",
    "common.close": "Close",
    "player.kicker": "League and challenges",
    "player.title": "Choose your name",
    "player.copy": "Your name will appear in the league and challenges. No password needed: this browser stores your identity.",
    "player.label": "Display name",
    "player.placeholder": "e.g. Ana Accountant",
    "player.save": "Save name",
    "challenge.kicker": "Challenge a colleague",
    "challenge.title": "You've been challenged",
    "challenge.accept": "Accept challenge",
    "challenge.later": "Not now",
    "invite.kicker": "New challenge",
    "invite.title": "Share the link",
    "invite.copy": "Anyone opening this link will play the exact same challenge. One attempt per person.",
    "invite.copyButton": "Copy"
  };

  const DIFF_EN = { "Fácil": "Easy", "Media": "Medium", "Alta": "High" };
  const STATIC_ORIGINALS = new WeakMap();

  function isEnglish() {
    return currentLang === "en";
  }

  function t(es, en) {
    return isEnglish() ? en : es;
  }

  function modeLabel(mode) {
    const config = MODES[mode];
    if (!config) return mode;
    return isEnglish() ? config.labelEn : config.label;
  }

  function categoryLabel(categoryKey, short) {
    const category = CATEGORIES[categoryKey];
    if (!category) return categoryKey;
    if (short) return isEnglish() ? category.shortEn : category.short;
    return isEnglish() ? category.labelEn : category.label;
  }

  function diffLabel(diff) {
    return isEnglish() ? (DIFF_EN[diff] || diff) : diff;
  }

  function applyStaticLanguage() {
    document.documentElement.lang = currentLang;

    document.querySelectorAll("[data-i18n]").forEach((element) => {
      let original = STATIC_ORIGINALS.get(element);
      if (!original) {
        original = { text: element.textContent };
        STATIC_ORIGINALS.set(element, original);
      }
      const translation = STATIC_EN[element.dataset.i18n];
      element.textContent = isEnglish() && translation ? translation : original.text;
    });

    document.querySelectorAll("[data-i18n-html]").forEach((element) => {
      let original = STATIC_ORIGINALS.get(element);
      if (!original) {
        original = { html: element.innerHTML };
        STATIC_ORIGINALS.set(element, original);
      }
      const translation = STATIC_EN[element.dataset.i18nHtml];
      element.innerHTML = isEnglish() && translation ? translation : original.html;
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
      let original = STATIC_ORIGINALS.get(element);
      if (!original) {
        original = { placeholder: element.getAttribute("placeholder") || "" };
        STATIC_ORIGINALS.set(element, original);
      }
      const translation = STATIC_EN[element.dataset.i18nPlaceholder];
      element.setAttribute("placeholder", isEnglish() && translation ? translation : original.placeholder);
    });

    if (typeof el !== "undefined" && el.langBtn) {
      el.langBtn.textContent = isEnglish() ? "ES" : "EN";
      el.langBtn.setAttribute("aria-label", isEnglish() ? "Cambiar a español" : "Switch to English");
      el.leagueBtn.setAttribute("aria-label", t("Liga", "League"));
    }
  }

  function setLanguage(lang) {
    currentLang = lang === "en" ? "en" : "es";
    storageSet(LANG_KEY, currentLang);
    applyStaticLanguage();
    renderSound();
    renderLevel();
    updateProgressUI();
    if (!el.startView.hidden) {
      selectMode(state.mode);
    }
    renderDailyCard();
    if (!el.progressModal.hidden) renderProgressModal();
  }

  const QUESTIONS = [
    {
      id: 1, cat: "marco", diff: "Fácil",
      q: "¿Qué real decreto aprueba el Plan General de Contabilidad actualmente vigente en España?",
      options: [
        "Real Decreto 1514/2007",
        "Real Decreto 1643/1990",
        "Ley 43/1995, del Impuesto sobre Sociedades",
        "Real Decreto 1515/2007"
      ],
      answer: 0,
      explain: "El PGC vigente se aprobó mediante el Real Decreto 1514/2007. El Real Decreto 1515/2007 aprueba el Plan General de Contabilidad de PYMES."
    },
    {
      id: 2, cat: "marco", diff: "Fácil",
      q: "¿Cuál es la ecuación fundamental del balance de situación?",
      options: [
        "Activo = Patrimonio Neto + Pasivo",
        "Activo = Ingresos − Gastos",
        "Patrimonio Neto = Activo + Pasivo",
        "Activo corriente = Pasivo corriente"
      ],
      answer: 0,
      explain: "El balance siempre cuadra: todo lo que la empresa tiene (activo) se financia con recursos propios (patrimonio neto) o ajenos (pasivo)."
    },
    {
      id: 3, cat: "marco", diff: "Media",
      q: "¿Cuál de las siguientes NO es un principio contable recogido en el PGC?",
      options: [
        "Devengo",
        "Prudencia",
        "Empresa en funcionamiento",
        "Capitalización bursátil"
      ],
      answer: 3,
      explain: "El PGC recoge, entre otros, los principios de empresa en funcionamiento, devengo, uniformidad, prudencia, no compensación e importancia relativa. La capitalización bursátil no es un principio contable."
    },
    {
      id: 4, cat: "marco", diff: "Fácil",
      q: "Según el principio de devengo, ¿cuándo debe registrarse un ingreso?",
      options: [
        "Cuando se cobra efectivamente",
        "Cuando se produce el hecho económico que lo genera, aunque no se haya cobrado",
        "Solo al cierre del ejercicio",
        "Cuando se presenta el modelo 303"
      ],
      answer: 1,
      explain: "El devengo atiende al momento en que nace el derecho o la obligación, no al momento del cobro o pago. La tesorería se registra por separado."
    },
    {
      id: 5, cat: "marco", diff: "Fácil",
      q: "¿En qué grupo del PGC se clasifican las existencias?",
      options: ["Grupo 2", "Grupo 3", "Grupo 4", "Grupo 5"],
      answer: 1,
      explain: "Las existencias están en el grupo 3: mercaderías, materias primas, productos terminados u otros aprovisionamientos."
    },
    {
      id: 6, cat: "marco", diff: "Media",
      q: "¿En qué plazo deben formularse las cuentas anuales desde el cierre del ejercicio?",
      options: ["Un mes", "Dos meses", "Tres meses", "Seis meses"],
      answer: 2,
      explain: "Los administradores deben formular las cuentas anuales en los tres meses siguientes al cierre. La junta general las aprueba dentro de los seis meses siguientes al cierre."
    },
    {
      id: 7, cat: "marco", diff: "Media",
      q: "¿Cuál de estos documentos NO forma parte de las cuentas anuales?",
      options: [
        "Balance de situación",
        "Cuenta de pérdidas y ganancias",
        "Memoria",
        "Libro diario"
      ],
      answer: 3,
      explain: "Con carácter general, las cuentas anuales incluyen balance, cuenta de pérdidas y ganancias, estado de cambios en el patrimonio neto, estado de flujos de efectivo y memoria. El libro diario es un libro contable, no una cuenta anual."
    },
    {
      id: 8, cat: "marco", diff: "Media",
      q: "El principio de prudencia exige, entre otras cosas...",
      options: [
        "Registrar los beneficios potenciales antes de que se realicen",
        "Elegir siempre la opción que sobrevalore el activo",
        "Ser cauto en las estimaciones, sin sobrevalorar activos e ingresos ni infravalorar gastos y pasivos",
        "Ignorar los riesgos si no están documentados"
      ],
      answer: 2,
      explain: "La prudencia introduce cautela en las estimaciones bajo incertidumbre, pero no permite crear reservas ocultas ni infravalorar sistemáticamente el patrimonio."
    },
    {
      id: 9, cat: "asientos", diff: "Media",
      q: "Compra mercaderías a crédito por 1.000 € con IVA general del 21%. ¿Cuál es el asiento correcto?",
      options: [
        "Debe 600 por 1.210 / Haber 400 por 1.210",
        "Debe 600 por 1.000 y 472 por 210 / Haber 400 por 1.210",
        "Debe 400 por 1.210 / Haber 700 por 1.000 y 477 por 210",
        "Debe 600 por 1.000 / Haber 400 por 1.000"
      ],
      answer: 1,
      explain: "La compra se registra por su base imponible en la cuenta 600 y el IVA soportado en la 472. La deuda total con el proveedor, 1.210 €, va al haber de la 400."
    },
    {
      id: 10, cat: "asientos", diff: "Media",
      q: "Vende mercaderías a crédito por 2.000 € con IVA del 21%. ¿Qué asiento procede?",
      options: [
        "Debe 430 Clientes 2.420 / Haber 700 Ventas 2.000 y 477 IVA repercutido 420",
        "Debe 430 Clientes 2.000 / Haber 700 Ventas 2.000",
        "Debe 700 Ventas 2.420 / Haber 430 Clientes 2.420",
        "Debe 430 Clientes 2.420 / Haber 700 Ventas 2.420"
      ],
      answer: 0,
      explain: "El cliente debe 2.420 €; la empresa reconoce 2.000 € de ventas y 420 € de IVA repercutido, que es una deuda con Hacienda."
    },
    {
      id: 11, cat: "asientos", diff: "Fácil",
      q: "Cobra por banco 1.210 € de un cliente. ¿Cuál es el asiento?",
      options: [
        "Debe 430 Clientes / Haber 572 Banco",
        "Debe 572 Banco / Haber 430 Clientes",
        "Debe 570 Caja / Haber 700 Ventas",
        "Debe 572 Banco / Haber 400 Proveedores"
      ],
      answer: 1,
      explain: "Entra dinero en el banco (debe 572) y se cancela el derecho de cobro frente al cliente (haber 430)."
    },
    {
      id: 12, cat: "asientos", diff: "Media",
      q: "Compra un ordenador por 1.500 € más 315 € de IVA, pagado por banco. ¿Dónde se registra el equipo?",
      options: [
        "Debe 600 Compras 1.815 / Haber 572 Banco 1.815",
        "Debe 217 Equipos para procesos de información 1.500 y 472 IVA soportado 315 / Haber 572 Banco 1.815",
        "Debe 572 Banco 1.815 / Haber 217 Equipos 1.500 y 477 IVA repercutido 315",
        "Debe 217 Equipos 1.815 / Haber 572 Banco 1.815"
      ],
      answer: 1,
      explain: "El ordenador es inmovilizado material y se registra en la cuenta 217 Equipos para procesos de información. El IVA soportado se separa en la 472 y el pago sale del banco."
    },
    {
      id: 13, cat: "asientos", diff: "Fácil",
      q: "¿Qué cuenta utiliza una empresa para registrar el IVA soportado en sus compras?",
      options: [
        "477 Hacienda Pública, IVA repercutido",
        "472 Hacienda Pública, IVA soportado",
        "400 Proveedores",
        "430 Clientes"
      ],
      answer: 1,
      explain: "La 472 recoge el IVA soportado deducible. La 477 recoge el IVA repercutido en las ventas."
    },
    {
      id: 14, cat: "asientos", diff: "Fácil",
      q: "¿Cuál es el saldo normal de la cuenta 400 Proveedores?",
      options: ["Deudor", "Acreedor", "Cero", "Indistinto"],
      answer: 1,
      explain: "Proveedores es una cuenta de pasivo: normalmente presenta saldo acreedor porque la empresa debe dinero a sus proveedores."
    },
    {
      id: 15, cat: "asientos", diff: "Fácil",
      q: "Paga una factura de suministros de 300 € mediante transferencia. ¿Cuál es el asiento?",
      options: [
        "Debe 628 Suministros 300 / Haber 572 Bancos 300",
        "Debe 572 Bancos 300 / Haber 628 Suministros 300",
        "Debe 628 Suministros 300 / Haber 430 Clientes 300",
        "Debe 400 Proveedores 300 / Haber 628 Suministros 300"
      ],
      answer: 0,
      explain: "El consumo de suministros es un gasto (debe 628) y la salida de dinero del banco un menor activo (haber 572)."
    },
    {
      id: 16, cat: "asientos", diff: "Media",
      q: "Registra una nómina bruta de 2.000 € que queda pendiente de pago. ¿Qué asiento procede?",
      options: [
        "Debe 640 Sueldos y salarios 2.000 / Haber 465 Remuneraciones pendientes de pago 2.000",
        "Debe 465 Remuneraciones pendientes de pago 2.000 / Haber 640 Sueldos y salarios 2.000",
        "Debe 572 Bancos 2.000 / Haber 640 Sueldos y salarios 2.000",
        "Debe 640 Sueldos y salarios 2.000 / Haber 570 Caja 2.000"
      ],
      answer: 0,
      explain: "El gasto de personal se reconoce en la 640 y la deuda con los trabajadores en la 465. En un caso completo se separarían también las retenciones y la Seguridad Social."
    },
    {
      id: 17, cat: "iva", diff: "Fácil",
      q: "¿Cuál es el tipo general del IVA en España?",
      options: ["4%", "10%", "21%", "25%"],
      answer: 2,
      explain: "El tipo general es el 21%. Existen tipos reducidos del 10% y 4%, además de operaciones exentas."
    },
    {
      id: 18, cat: "iva", diff: "Media",
      q: "Para la empresa, el IVA soportado en una compra es...",
      options: ["Un gasto", "Un ingreso", "Un activo (crédito fiscal)", "Un pasivo"],
      answer: 2,
      explain: "Si es deducible, el IVA soportado se registra como un derecho frente a Hacienda (472), no como gasto. Si no es deducible, se incorpora al coste o al gasto."
    },
    {
      id: 19, cat: "iva", diff: "Media",
      q: "El IVA repercutido en las ventas representa para la empresa...",
      options: ["Un activo", "Un pasivo", "Un gasto", "Patrimonio neto"],
      answer: 1,
      explain: "La empresa cobra el IVA por cuenta de Hacienda: es una deuda (477) hasta que liquida el impuesto."
    },
    {
      id: 20, cat: "iva", diff: "Media",
      q: "En el trimestre, el IVA repercutido es 5.000 € y el IVA soportado 3.500 €. ¿Cuál es el resultado de la liquidación?",
      options: [
        "1.500 € a ingresar",
        "1.500 € a devolver",
        "8.500 € a ingresar",
        "0 €"
      ],
      answer: 0,
      explain: "Se resta el IVA soportado deducible del repercutido: 5.000 − 3.500 = 1.500 €. Si el resultado fuera negativo, podría compensarse o solicitarse la devolución según el caso."
    },
    {
      id: 21, cat: "iva", diff: "Fácil",
      q: "¿Qué modelo se presenta para la autoliquidación trimestral del IVA?",
      options: ["Modelo 111", "Modelo 130", "Modelo 303", "Modelo 200"],
      answer: 2,
      explain: "El modelo 303 es la autoliquidación periódica de IVA. El 111 recoge retenciones del trabajo, el 130 el pago fraccionado de IRPF y el 200 el Impuesto sobre Sociedades."
    },
    {
      id: 22, cat: "iva", diff: "Media",
      q: "¿Cuál de estas operaciones suele estar exenta de IVA?",
      options: [
        "Venta de ordenadores",
        "Servicios médicos",
        "Asesoría fiscal",
        "Servicio de restaurante"
      ],
      answer: 1,
      explain: "Los servicios médicos, sanitarios, educativos, financieros o de seguros suelen estar exentos en los términos de la ley del IVA. La asesoría y la hostelería tributan."
    },
    {
      id: 23, cat: "iva", diff: "Alta",
      q: "Un profesional emite una factura con retención de IRPF. ¿Qué efecto tiene la retención?",
      options: [
        "Aumenta el IVA repercutido",
        "Reduce el importe que cobra el profesional y se ingresa en Hacienda",
        "Es un gasto deducible para el cliente",
        "Se suma al precio de la factura"
      ],
      answer: 1,
      explain: "El cliente retiene una parte del honorario y la ingresa en Hacienda mediante el modelo 111. El profesional cobra menos, pero la retención se le tiene en cuenta en su IRPF."
    },
    {
      id: 24, cat: "iva", diff: "Alta",
      q: "¿Cuándo se aplica la regla de prorrata del IVA?",
      options: [
        "Siempre que la empresa venda a crédito",
        "Cuando se realizan simultáneamente operaciones con derecho a deducción y operaciones exentas",
        "Solo si la empresa es sociedad anónima",
        "Cuando el IVA soportado supera al repercutido"
      ],
      answer: 1,
      explain: "La prorrata limita la deducción del IVA soportado cuando la empresa realiza a la vez actividades que generan derecho a deducir y actividades exentas que no lo generan."
    },
    {
      id: 25, cat: "cierre", diff: "Media",
      q: "¿Cuál es la fórmula de la amortización lineal?",
      options: [
        "Valor de adquisición / vida útil",
        "(Valor de adquisición − valor residual) / vida útil",
        "(Valor de adquisición + valor residual) × vida útil",
        "Valor de adquisición × tasa de IVA"
      ],
      answer: 1,
      explain: "El método lineal reparte de forma constante la base amortizable, es decir, el valor de adquisición menos el valor residual, durante la vida útil."
    },
    {
      id: 26, cat: "cierre", diff: "Media",
      q: "¿Cuál es el asiento de la amortización anual del inmovilizado material?",
      options: [
        "Debe 281 Amortización acumulada / Haber 681 Amortización",
        "Debe 681 Amortización del inmovilizado material / Haber 281 Amortización acumulada",
        "Debe 217 Equipos / Haber 572 Banco",
        "Debe 681 Amortización / Haber 572 Banco"
      ],
      answer: 1,
      explain: "La amortización es un gasto (debe 681) y se acumula como menor valor del activo (haber 281). No implica una salida de caja."
    },
    {
      id: 27, cat: "cierre", diff: "Fácil",
      q: "¿Qué elemento del inmovilizado material no se amortiza con carácter general?",
      options: ["Maquinaria", "Terrenos", "Edificios", "Vehículos"],
      answer: 1,
      explain: "Los terrenos tienen, con carácter general, vida útil indefinida y no se amortizan. Los edificios sí, salvo que formen parte de una inversión inmobiliaria medida por valor razonable."
    },
    {
      id: 28, cat: "cierre", diff: "Fácil",
      q: "Una empresa tiene ingresos de 100.000 € y gastos de 80.000 €. ¿Cuál es el resultado antes de impuestos?",
      options: [
        "20.000 € de beneficio",
        "20.000 € de pérdida",
        "180.000 € de beneficio",
        "80.000 € de beneficio"
      ],
      answer: 0,
      explain: "Resultado = ingresos − gastos = 100.000 − 80.000 = 20.000 € de beneficio antes de impuestos."
    },
    {
      id: 29, cat: "cierre", diff: "Media",
      q: "¿A qué cuenta se trasladan los ingresos y gastos al regularizar el ejercicio?",
      options: [
        "100 Capital social",
        "129 Resultado del ejercicio",
        "113 Reservas voluntarias",
        "570 Caja"
      ],
      answer: 1,
      explain: "La cuenta 129 recoge el resultado del ejercicio. Los grupos 6 y 7 se saldan contra ella en el asiento de regularización."
    },
    {
      id: 30, cat: "cierre", diff: "Media",
      q: "La amortización acumulada del inmovilizado material (cuenta 281) es...",
      options: [
        "Una cuenta de gasto",
        "Una cuenta compensadora del activo con saldo acreedor",
        "Una cuenta de pasivo corriente",
        "Una cuenta de patrimonio neto"
      ],
      answer: 1,
      explain: "La 281 aparece en el activo con signo negativo: reduce el valor contable del inmovilizado. Su saldo es acreedor."
    },
    {
      id: 31, cat: "cierre", diff: "Alta",
      q: "¿Qué cuenta se utiliza para regularizar las existencias al cierre?",
      options: [
        "610 Variación de existencias",
        "700 Ventas",
        "400 Proveedores",
        "129 Resultado del ejercicio"
      ],
      answer: 0,
      explain: "Al cierre se ajustan las existencias con la cuenta 610: se regularizan las iniciales y se incorporan las finales, trasladando la variación al resultado."
    },
    {
      id: 32, cat: "cierre", diff: "Alta",
      q: "¿Qué hace el asiento de cierre?",
      options: [
        "Cierra las cuentas de ingresos y gastos",
        "Salda las cuentas de balance para iniciar el ejercicio siguiente",
        "Calcula la amortización del ejercicio",
        "Registra el pago del Impuesto sobre Sociedades"
      ],
      answer: 1,
      explain: "El asiento de cierre salda las cuentas patrimoniales del balance. El cierre de ingresos y gastos se hace antes, en la regularización, contra la 129."
    },
    {
      id: 33, cat: "analisis", diff: "Fácil",
      q: "¿Cómo se calcula el fondo de maniobra?",
      options: [
        "Activo corriente − Pasivo corriente",
        "Activo total − Pasivo total",
        "Patrimonio neto − Pasivo corriente",
        "Ingresos − Gastos"
      ],
      answer: 0,
      explain: "El fondo de maniobra es la parte del activo corriente financiada con recursos permanentes. También equivale a Patrimonio Neto + Pasivo no corriente − Activo no corriente."
    },
    {
      id: 34, cat: "analisis", diff: "Fácil",
      q: "¿Qué mide el ratio de liquidez corriente?",
      options: [
        "Activo corriente / Pasivo corriente",
        "Pasivo / Patrimonio neto",
        "Beneficio / Ventas",
        "Activo no corriente / Activo total"
      ],
      answer: 0,
      explain: "El ratio de liquidez corriente compara los activos a corto plazo con las deudas a corto plazo. Un valor inferior a 1 puede indicar tensión de liquidez."
    },
    {
      id: 35, cat: "analisis", diff: "Media",
      q: "Un fondo de maniobra negativo suele indicar...",
      options: [
        "Mayor capacidad para pagar deudas a corto plazo",
        "Posible tensión de liquidez a corto plazo",
        "Que la empresa no tiene deudas",
        "Que el beneficio es negativo con seguridad"
      ],
      answer: 1,
      explain: "Un fondo de maniobra negativo significa que el pasivo corriente supera al activo corriente. Puede ser habitual en algunos negocios, pero suele señalar tensión de liquidez."
    },
    {
      id: 36, cat: "analisis", diff: "Fácil",
      q: "¿Cuál de estos elementos forma parte del activo no corriente?",
      options: ["Clientes", "Existencias", "Maquinaria", "Caja"],
      answer: 2,
      explain: "La maquinaria es inmovilizado material y pertenece al activo no corriente. Clientes, existencias y caja son activos corrientes."
    },
    {
      id: 37, cat: "analisis", diff: "Fácil",
      q: "¿Cuál de estas partidas forma parte del patrimonio neto?",
      options: ["Proveedores", "Reservas", "Clientes", "Deudas a corto plazo"],
      answer: 1,
      explain: "El patrimonio neto incluye capital, reservas, resultados acumulados y ajustes por valoración. Proveedores y deudas son pasivos; clientes, un activo."
    },
    {
      id: 38, cat: "analisis", diff: "Fácil",
      q: "¿Qué refleja la cuenta de pérdidas y ganancias?",
      options: [
        "La situación patrimonial en una fecha concreta",
        "Los ingresos y gastos del periodo y el resultado",
        "Los cobros y pagos del periodo",
        "Los cambios en el patrimonio neto"
      ],
      answer: 1,
      explain: "La cuenta de pérdidas y ganancias es dinámica: recoge ingresos y gastos del ejercicio y determina el resultado. El balance muestra la situación patrimonial a una fecha."
    },
    {
      id: 39, cat: "analisis", diff: "Alta",
      q: "El ratio de endeudamiento se calcula como Pasivo / Activo total. Si vale 0,60, significa que...",
      options: [
        "El 60% de los activos se financia con deuda",
        "El 60% de los beneficios se reparte como dividendos",
        "La empresa tiene un 60% de liquidez",
        "El patrimonio neto es el 60% del activo"
      ],
      answer: 0,
      explain: "El ratio mide el peso de la financiación ajena sobre el total del activo. Si es 0,60, el 60% de los activos se financia con pasivo y el 40% con patrimonio neto."
    },
    {
      id: 40, cat: "analisis", diff: "Media",
      q: "Un activo se clasifica como corriente cuando...",
      options: [
        "Se espera realizar, vender o consumir en el ciclo normal de explotación",
        "Siempre permanece más de 12 meses en la empresa",
        "Es un terreno o un edificio",
        "No puede convertirse en efectivo"
      ],
      answer: 0,
      explain: "Un activo es corriente si se espera realizar en el ciclo normal de explotación, se mantiene para negociar, se espera realizar en los 12 meses siguientes o es efectivo o equivalente."
    },
    {
      id: 41, cat: "practica", diff: "Fácil",
      q: "El propietario aporta 10.000 € en efectivo al negocio. ¿Qué efecto tiene en la ecuación contable?",
      options: [
        "Los activos aumentan 10.000 € y el patrimonio neto aumenta 10.000 €",
        "Los activos aumentan 10.000 € y el pasivo aumenta 10.000 €",
        "Los activos disminuyen 10.000 € y el patrimonio neto disminuye 10.000 €",
        "El total de activos no cambia"
      ],
      answer: 0,
      explain: "Entra efectivo (activo +10.000 €) y nace una aportación de los propietarios (patrimonio neto +10.000 €). La ecuación sigue cuadrando."
    },
    {
      id: 42, cat: "practica", diff: "Fácil",
      q: "La empresa compra un equipo por 3.000 € y paga al contado. ¿Qué ocurre con el total de activos?",
      options: [
        "Los activos aumentan y el patrimonio neto aumenta",
        "Los activos aumentan y el pasivo aumenta",
        "El total de activos no cambia: cambia la composición del activo",
        "Los activos y el patrimonio neto disminuyen"
      ],
      answer: 2,
      explain: "El equipo aumenta 3.000 € y la caja disminuye 3.000 €. El total de activos no cambia; solo se transforma efectivo en inmovilizado."
    },
    {
      id: 43, cat: "practica", diff: "Fácil",
      q: "La empresa compra 2.000 € de mercaderías a crédito. ¿Cuál es el efecto?",
      options: [
        "Activos +2.000 € y patrimonio neto +2.000 €",
        "Activos +2.000 € y pasivo +2.000 €",
        "Activos −2.000 € y pasivo −2.000 €",
        "El total de activos no cambia"
      ],
      answer: 1,
      explain: "Aumentan las existencias (activo) y la deuda con proveedores (pasivo). No hay todavía ningún gasto ni ingreso."
    },
    {
      id: 44, cat: "practica", diff: "Fácil",
      q: "La empresa paga 500 € a un proveedor. ¿Cuál es el efecto en la ecuación contable?",
      options: [
        "Activos −500 € y pasivo −500 €",
        "Activos +500 € y pasivo +500 €",
        "Activos −500 € y patrimonio neto −500 €",
        "El total de activos no cambia"
      ],
      answer: 0,
      explain: "Sale efectivo (activo −500 €) y se cancela la deuda (pasivo −500 €). El patrimonio neto no se ve afectado."
    },
    {
      id: 45, cat: "practica", diff: "Fácil",
      q: "La empresa obtiene un préstamo bancario de 5.000 €. ¿Qué efecto tiene?",
      options: [
        "Activos +5.000 € y pasivo +5.000 €",
        "Activos +5.000 € y patrimonio neto +5.000 €",
        "Activos −5.000 € y pasivo −5.000 €",
        "El total de activos no cambia"
      ],
      answer: 0,
      explain: "Entra dinero en el banco (activo) y aumenta la deuda con la entidad financiera (pasivo). No es un ingreso."
    },
    {
      id: 46, cat: "practica", diff: "Fácil",
      q: "La empresa presta servicios por 1.200 € y cobra en efectivo. ¿Cuál es el efecto?",
      options: [
        "Activos +1.200 € y patrimonio neto +1.200 €",
        "Activos +1.200 € y pasivo +1.200 €",
        "Activos −1.200 € y patrimonio neto −1.200 €",
        "El total de activos no cambia"
      ],
      answer: 0,
      explain: "Se reconoce un ingreso por servicios (aumenta el patrimonio neto) y entra efectivo (aumenta el activo)."
    },
    {
      id: 47, cat: "practica", diff: "Media",
      q: "La empresa factura 800 € de servicios a crédito. ¿Cuál es el efecto?",
      options: [
        "Activos +800 € y patrimonio neto +800 €",
        "Activos +800 € y pasivo +800 €",
        "Activos −800 € y patrimonio neto −800 €",
        "El total de activos no cambia"
      ],
      answer: 0,
      explain: "Nace un derecho de cobro (activo) y se reconoce el ingreso por devengo (patrimonio neto), aunque el cliente todavía no haya pagado."
    },
    {
      id: 48, cat: "practica", diff: "Fácil",
      q: "La empresa cobra 600 € de un cliente. ¿Qué ocurre con el total de activos?",
      options: [
        "No cambia: aumenta la caja y disminuye la cuenta a cobrar",
        "Aumenta 600 € y el patrimonio neto aumenta 600 €",
        "Disminuye 600 € y el pasivo disminuye 600 €",
        "Aumenta 600 € y el pasivo aumenta 600 €"
      ],
      answer: 0,
      explain: "El cobro no genera un nuevo ingreso: solo convierte un derecho de cobro en efectivo. El total de activos permanece igual."
    },
    {
      id: 49, cat: "practica", diff: "Fácil",
      q: "La empresa paga 400 € de alquiler. ¿Cuál es el efecto?",
      options: [
        "Activos −400 € y patrimonio neto −400 €",
        "Activos +400 € y patrimonio neto +400 €",
        "Activos +400 € y pasivo +400 €",
        "El total de activos no cambia"
      ],
      answer: 0,
      explain: "Sale efectivo (activo −400 €) y se reconoce un gasto (patrimonio neto −400 €)."
    },
    {
      id: 50, cat: "practica", diff: "Fácil",
      q: "La empresa paga 1.000 € de salarios. ¿Cuál es el efecto?",
      options: [
        "Activos −1.000 € y patrimonio neto −1.000 €",
        "Activos +1.000 € y patrimonio neto +1.000 €",
        "Activos +1.000 € y pasivo +1.000 €",
        "El total de activos no cambia"
      ],
      answer: 0,
      explain: "El pago de nóminas reduce el banco (activo) y genera un gasto de personal (menor patrimonio neto)."
    },
    {
      id: 51, cat: "practica", diff: "Media",
      q: "El propietario retira 700 € del negocio para uso personal. ¿Cuál es el efecto?",
      options: [
        "Activos −700 € y patrimonio neto −700 €",
        "Activos +700 € y patrimonio neto +700 €",
        "Activos +700 € y pasivo +700 €",
        "El total de activos no cambia"
      ],
      answer: 0,
      explain: "La retirada reduce la caja (activo) y disminuye el patrimonio neto, porque el propietario se lleva recursos de la empresa."
    },
    {
      id: 52, cat: "practica", diff: "Media",
      q: "La empresa compra un terreno de 20.000 € financiado con una hipoteca. ¿Cuál es el efecto?",
      options: [
        "Activos +20.000 € y pasivo +20.000 €",
        "Activos +20.000 € y patrimonio neto +20.000 €",
        "Activos −20.000 € y pasivo −20.000 €",
        "El total de activos no cambia"
      ],
      answer: 0,
      explain: "Aumenta el terreno (activo) y aumenta la deuda hipotecaria (pasivo). No hay aportación de los propietarios."
    },
    {
      id: 53, cat: "practica", diff: "Media",
      q: "La empresa devuelve 1.000 € del principal de un préstamo. ¿Cuál es el efecto?",
      options: [
        "Activos −1.000 € y pasivo −1.000 €",
        "Activos +1.000 € y pasivo +1.000 €",
        "Activos −1.000 € y patrimonio neto −1.000 €",
        "El total de activos no cambia"
      ],
      answer: 0,
      explain: "Sale efectivo (activo) y se reduce la deuda (pasivo). Los intereses serían un gasto aparte; el principal no afecta al resultado."
    },
    {
      id: 54, cat: "practica", diff: "Media",
      q: "La empresa registra 300 € de amortización. ¿Cuál es el efecto?",
      options: [
        "Activos −300 € y patrimonio neto −300 €",
        "Activos +300 € y patrimonio neto +300 €",
        "Activos +300 € y pasivo +300 €",
        "El total de activos no cambia"
      ],
      answer: 0,
      explain: "La amortización acumulada reduce el valor neto del activo y el gasto reduce el patrimonio neto. No implica salida de caja."
    },
    {
      id: 55, cat: "practica", diff: "Alta",
      q: "La empresa devenga 500 € de salarios pendientes de pago. ¿Cuál es el efecto?",
      options: [
        "El pasivo aumenta 500 € y el patrimonio neto disminuye 500 €; los activos no cambian",
        "Los activos aumentan 500 € y el pasivo aumenta 500 €",
        "Los activos disminuyen 500 € y el patrimonio neto disminuye 500 €",
        "El total de activos no cambia y el patrimonio neto tampoco"
      ],
      answer: 0,
      explain: "Se reconoce el gasto de personal (patrimonio neto −500 €) y una deuda con los trabajadores (pasivo +500 €), sin movimiento de caja."
    },
    {
      id: 56, cat: "practica", diff: "Alta",
      q: "La empresa recibe 900 € por adelantado por un servicio que prestará el próximo mes. ¿Cuál es el efecto?",
      options: [
        "Activos +900 € y pasivo +900 €",
        "Activos +900 € y patrimonio neto +900 €",
        "Activos −900 € y pasivo −900 €",
        "El total de activos no cambia"
      ],
      answer: 0,
      explain: "Entra efectivo (activo), pero todavía no se ha prestado el servicio: se registra un ingreso anticipado como pasivo. El ingreso se reconocerá cuando se preste."
    },
    {
      id: 57, cat: "practica", diff: "Media",
      q: "La empresa paga 1.200 € de seguro anual por adelantado. ¿Qué ocurre con el total de activos?",
      options: [
        "No cambia: disminuye la caja y aumenta un gasto anticipado",
        "Aumenta 1.200 € y el patrimonio neto aumenta 1.200 €",
        "Disminuye 1.200 € y el patrimonio neto disminuye 1.200 €",
        "Aumenta 1.200 € y el pasivo aumenta 1.200 €"
      ],
      answer: 0,
      explain: "El pago no es un gasto completo del periodo: se convierte en un activo (gasto anticipado). El total de activos no cambia."
    },
    {
      id: 58, cat: "practica", diff: "Fácil",
      q: "La empresa recibe 150 € de intereses en efectivo. ¿Cuál es el efecto?",
      options: [
        "Activos +150 € y patrimonio neto +150 €",
        "Activos +150 € y pasivo +150 €",
        "Activos −150 € y patrimonio neto −150 €",
        "El total de activos no cambia"
      ],
      answer: 0,
      explain: "Entra efectivo (activo) y se reconoce un ingreso financiero (patrimonio neto)."
    },
    {
      id: 59, cat: "practica", diff: "Fácil",
      q: "La empresa paga 300 € de publicidad. ¿Cuál es el efecto?",
      options: [
        "Activos −300 € y patrimonio neto −300 €",
        "Activos +300 € y patrimonio neto +300 €",
        "Activos +300 € y pasivo +300 €",
        "El total de activos no cambia"
      ],
      answer: 0,
      explain: "Sale caja (activo) y se reconoce un gasto de publicidad (menor patrimonio neto)."
    },
    {
      id: 60, cat: "practica", diff: "Alta",
      q: "La empresa convierte un préstamo de 5.000 € en capital social. ¿Cuál es el efecto?",
      options: [
        "El pasivo disminuye 5.000 € y el patrimonio neto aumenta 5.000 €; el total de activos no cambia",
        "Los activos aumentan 5.000 € y el pasivo aumenta 5.000 €",
        "Los activos disminuyen 5.000 € y el patrimonio neto disminuye 5.000 €",
        "El total de activos no cambia y el patrimonio neto tampoco"
      ],
      answer: 0,
      explain: "La deuda se sustituye por capital: baja el pasivo y sube el patrimonio neto por el mismo importe. No entra ni sale efectivo."
    }
  ];

  const EN_QUESTIONS = {
    1: {
      q: "Which royal decree approves the Spanish General Accounting Plan currently in force?",
      options: ["Royal Decree 1514/2007", "Royal Decree 1643/1990", "Law 43/1995 on Corporate Income Tax", "Royal Decree 1515/2007"],
      explain: "The current PGC was approved by Royal Decree 1514/2007. Royal Decree 1515/2007 approves the PGC for SMEs."
    },
    2: {
      q: "What is the fundamental equation of the balance sheet?",
      options: ["Assets = Equity + Liabilities", "Assets = Income − Expenses", "Equity = Assets + Liabilities", "Current assets = Current liabilities"],
      explain: "The balance sheet always balances: everything the company owns (assets) is financed by equity or liabilities."
    },
    3: {
      q: "Which of the following is NOT an accounting principle in the PGC?",
      options: ["Accrual (devengo)", "Prudence (prudencia)", "Going concern (empresa en funcionamiento)", "Stock market capitalisation"],
      explain: "The PGC includes going concern, accrual, consistency, prudence, non-offsetting and materiality. Stock market capitalisation is not an accounting principle."
    },
    4: {
      q: "Under the accrual principle, when should revenue be recognised?",
      options: ["When cash is received", "When the economic event generating it occurs, even if cash has not been received", "Only at year-end", "When Form 303 is filed"],
      explain: "Accrual focuses on when the right or obligation arises, not on when cash is collected or paid."
    },
    5: {
      q: "In which PGC group are inventories classified?",
      options: ["Group 2", "Group 3", "Group 4", "Group 5"],
      explain: "Inventories are in Group 3: goods for resale, raw materials, finished products and other supplies."
    },
    6: {
      q: "How long do directors have to prepare the annual accounts after the year-end?",
      options: ["One month", "Two months", "Three months", "Six months"],
      explain: "Directors must prepare the annual accounts within three months of the year-end. The general meeting approves them within six months."
    },
    7: {
      q: "Which of these documents is NOT part of the annual accounts?",
      options: ["Balance sheet", "Profit and loss account", "Notes to the accounts", "Journal book"],
      explain: "The annual accounts generally include the balance sheet, profit and loss account, statement of changes in equity, cash flow statement and notes. The journal is an accounting book, not an annual account."
    },
    8: {
      q: "The prudence principle requires, among other things...",
      options: ["Recognising potential profits before they are realised", "Always choosing the option that overstates assets", "Being cautious in estimates, without overstating assets or income or understating expenses or liabilities", "Ignoring risks that are not documented"],
      explain: "Prudence introduces caution under uncertainty, but it does not allow hidden reserves or systematic understatement of equity."
    },
    9: {
      q: "Goods are purchased on credit for €1,000 plus 21% VAT. What is the correct entry?",
      options: ["Debit 600 for €1,210 / Credit 400 for €1,210", "Debit 600 for €1,000 and 472 for €210 / Credit 400 for €1,210", "Debit 400 for €1,210 / Credit 700 for €1,000 and 477 for €210", "Debit 600 for €1,000 / Credit 400 for €1,000"],
      explain: "The purchase is recorded at its net amount in account 600 and input VAT in 472. The total payable, €1,210, is credited to 400."
    },
    10: {
      q: "Goods are sold on credit for €2,000 plus 21% VAT. What is the correct entry?",
      options: ["Debit 430 Trade receivables €2,420 / Credit 700 Sales €2,000 and 477 Output VAT €420", "Debit 430 Trade receivables €2,000 / Credit 700 Sales €2,000", "Debit 700 Sales €2,420 / Credit 430 Trade receivables €2,420", "Debit 430 Trade receivables €2,420 / Credit 700 Sales €2,420"],
      explain: "The customer owes €2,420; the company recognises €2,000 of sales and €420 of output VAT, a liability to the tax authority."
    },
    11: {
      q: "€1,210 is collected from a customer by bank transfer. What is the entry?",
      options: ["Debit 430 Trade receivables / Credit 572 Bank", "Debit 572 Bank / Credit 430 Trade receivables", "Debit 570 Cash / Credit 700 Sales", "Debit 572 Bank / Credit 400 Suppliers"],
      explain: "Cash enters the bank (debit 572) and the receivable from the customer is cancelled (credit 430)."
    },
    12: {
      q: "A computer is purchased for €1,500 plus €315 VAT, paid by bank. Where is the equipment recorded?",
      options: ["Debit 600 Purchases €1,815 / Credit 572 Bank €1,815", "Debit 217 Computer equipment €1,500 and 472 Input VAT €315 / Credit 572 Bank €1,815", "Debit 572 Bank €1,815 / Credit 217 Equipment €1,500 and 477 Output VAT €315", "Debit 217 Equipment €1,815 / Credit 572 Bank €1,815"],
      explain: "The computer is property, plant and equipment recorded in account 217. Input VAT is separated into 472 and the payment leaves the bank."
    },
    13: {
      q: "Which account records input VAT on purchases?",
      options: ["477 Output VAT", "472 Input VAT", "400 Suppliers", "430 Trade receivables"],
      explain: "Account 472 records deductible input VAT. Account 477 records output VAT on sales."
    },
    14: {
      q: "What is the normal balance of account 400 Suppliers?",
      options: ["Debit", "Credit", "Zero", "Either"],
      explain: "Suppliers is a liability account, so it normally has a credit balance."
    },
    15: {
      q: "A €300 utilities invoice is paid by bank transfer. What is the entry?",
      options: ["Debit 628 Utilities €300 / Credit 572 Bank €300", "Debit 572 Bank €300 / Credit 628 Utilities €300", "Debit 628 Utilities €300 / Credit 430 Trade receivables €300", "Debit 400 Suppliers €300 / Credit 628 Utilities €300"],
      explain: "Utilities consumed are an expense (debit 628) and cash leaving the bank reduces an asset (credit 572)."
    },
    16: {
      q: "A gross payroll of €2,000 is recorded as unpaid. What is the entry?",
      options: ["Debit 640 Wages and salaries €2,000 / Credit 465 Accrued payroll €2,000", "Debit 465 Accrued payroll €2,000 / Credit 640 Wages and salaries €2,000", "Debit 572 Bank €2,000 / Credit 640 Wages and salaries €2,000", "Debit 640 Wages and salaries €2,000 / Credit 570 Cash €2,000"],
      explain: "The staff cost is recognised in 640 and the amount owed to employees in 465. A complete entry would also separate withholdings and Social Security."
    },
    17: {
      q: "What is the standard VAT rate in Spain?",
      options: ["4%", "10%", "21%", "25%"],
      explain: "The standard rate is 21%. There are reduced rates of 10% and 4%, and some operations are exempt."
    },
    18: {
      q: "For the company, input VAT on a purchase is...",
      options: ["An expense", "Income", "An asset (tax credit)", "A liability"],
      explain: "If deductible, input VAT is recorded as a right against the tax authority (472), not as an expense. If not deductible, it is added to cost or expense."
    },
    19: {
      q: "Output VAT on sales represents, for the company...",
      options: ["An asset", "A liability", "An expense", "Equity"],
      explain: "The company collects VAT on behalf of the tax authority: it is a liability (477) until the VAT return is settled."
    },
    20: {
      q: "In the quarter, output VAT is €5,000 and input VAT is €3,500. What is the VAT settlement result?",
      options: ["€1,500 payable", "€1,500 refundable", "€8,500 payable", "€0"],
      explain: "Deductible input VAT is subtracted from output VAT: 5,000 − 3,500 = €1,500. A negative result may be carried forward or refunded depending on the case."
    },
    21: {
      q: "Which form is used for the quarterly VAT return?",
      options: ["Form 111", "Form 130", "Form 303", "Form 200"],
      explain: "Form 303 is the periodic VAT return. Form 111 covers payroll withholdings, 130 is the corporate income tax instalment and 200 is Corporate Income Tax."
    },
    22: {
      q: "Which of these operations is usually VAT-exempt?",
      options: ["Sale of computers", "Medical services", "Tax advisory services", "Restaurant service"],
      explain: "Medical, healthcare, educational, financial and insurance services are generally VAT-exempt under Spanish VAT law. Advisory and hospitality services are taxable."
    },
    23: {
      q: "A professional issues an invoice with withholding of personal income tax (IRPF). What is the effect?",
      options: ["It increases output VAT", "It reduces the amount the professional receives and is paid to the tax authority", "It is a deductible expense for the client", "It is added to the invoice price"],
      explain: "The client withholds part of the fee and pays it to the tax authority using Form 111. The professional receives less but gets credit against their personal income tax."
    },
    24: {
      q: "When is the VAT pro-rata rule applied?",
      options: ["Whenever the company sells on credit", "When it carries out both taxable operations with a right to deduct and exempt operations", "Only if the company is a public limited company", "When input VAT exceeds output VAT"],
      explain: "Pro-rata limits input VAT deduction when a business simultaneously carries out activities that give a right to deduct and exempt activities that do not."
    },
    25: {
      q: "What is the straight-line depreciation formula?",
      options: ["Acquisition cost / useful life", "(Acquisition cost − residual value) / useful life", "(Acquisition cost + residual value) × useful life", "Acquisition cost × VAT rate"],
      explain: "The straight-line method spreads the depreciable amount — cost less residual value — evenly over the useful life."
    },
    26: {
      q: "What is the entry for annual depreciation of property, plant and equipment?",
      options: ["Debit 281 Accumulated depreciation / Credit 681 Depreciation", "Debit 681 Depreciation / Credit 281 Accumulated depreciation", "Debit 217 Equipment / Credit 572 Bank", "Debit 681 Depreciation / Credit 572 Bank"],
      explain: "Depreciation is an expense (debit 681) and is accumulated as a reduction of the asset (credit 281). It does not involve cash."
    },
    27: {
      q: "Which item of property, plant and equipment is generally not depreciated?",
      options: ["Machinery", "Land", "Buildings", "Vehicles"],
      explain: "Land generally has an indefinite useful life and is not depreciated. Buildings are depreciated unless they are investment property measured at fair value."
    },
    28: {
      q: "A company has income of €100,000 and expenses of €80,000. What is profit before tax?",
      options: ["€20,000 profit", "€20,000 loss", "€180,000 profit", "€80,000 profit"],
      explain: "Profit = income − expenses = 100,000 − 80,000 = €20,000 profit before tax."
    },
    29: {
      q: "To which account are income and expenses transferred at the end of the year?",
      options: ["100 Share capital", "129 Profit or loss for the year", "113 Voluntary reserves", "570 Cash"],
      explain: "Account 129 holds the result for the year. Groups 6 and 7 are closed against it in the closing entries."
    },
    30: {
      q: "Accumulated depreciation of property, plant and equipment (account 281) is...",
      options: ["An expense account", "A contra-asset account with a credit balance", "A current liability account", "An equity account"],
      explain: "Account 281 appears in assets with a negative sign, reducing the carrying amount of the asset. Its normal balance is credit."
    },
    31: {
      q: "Which account is used to adjust inventories at year-end?",
      options: ["610 Change in inventories", "700 Sales", "400 Suppliers", "129 Profit or loss for the year"],
      explain: "At year-end, inventories are adjusted through account 610: opening inventories are removed and closing inventories are recognised, moving the change to profit or loss."
    },
    32: {
      q: "What does the closing entry do?",
      options: ["Closes income and expense accounts", "Balances the balance sheet accounts ready for the next year", "Calculates depreciation for the year", "Records payment of Corporate Income Tax"],
      explain: "The closing entry clears the balance sheet accounts. Income and expenses are closed earlier in the regularisation entry against account 129."
    },
    33: {
      q: "How is working capital calculated?",
      options: ["Current assets − Current liabilities", "Total assets − Total liabilities", "Equity − Current liabilities", "Income − Expenses"],
      explain: "Working capital is the part of current assets financed with long-term funds. It also equals Equity + Non-current liabilities − Non-current assets."
    },
    34: {
      q: "What does the current ratio measure?",
      options: ["Current assets / Current liabilities", "Liabilities / Equity", "Profit / Sales", "Non-current assets / Total assets"],
      explain: "The current ratio compares short-term assets with short-term liabilities. A value below 1 may indicate liquidity pressure."
    },
    35: {
      q: "Negative working capital usually indicates...",
      options: ["Greater ability to pay short-term debts", "Possible short-term liquidity pressure", "That the company has no debt", "That profit is definitely negative"],
      explain: "Negative working capital means current liabilities exceed current assets. It can be normal in some businesses but often signals liquidity pressure."
    },
    36: {
      q: "Which of these is a non-current asset?",
      options: ["Trade receivables", "Inventories", "Machinery", "Cash"],
      explain: "Machinery is property, plant and equipment and belongs to non-current assets. Receivables, inventories and cash are current assets."
    },
    37: {
      q: "Which of these is part of equity?",
      options: ["Suppliers", "Reserves", "Trade receivables", "Short-term debt"],
      explain: "Equity includes share capital, reserves, accumulated results and valuation adjustments. Suppliers and debt are liabilities; receivables are assets."
    },
    38: {
      q: "What does the profit and loss account show?",
      options: ["The financial position at a specific date", "Income and expenses for the period and the result", "Cash receipts and payments for the period", "Changes in equity"],
      explain: "The profit and loss account is dynamic: it records income and expenses for the year and determines the result. The balance sheet shows financial position at a date."
    },
    39: {
      q: "The debt ratio is Liabilities / Total assets. If it is 0.60, it means...",
      options: ["60% of assets are financed with debt", "60% of profits are paid as dividends", "The company has 60% liquidity", "Equity is 60% of assets"],
      explain: "The ratio measures the weight of debt financing over total assets. At 0.60, 60% of assets are financed by liabilities and 40% by equity."
    },
    40: {
      q: "An asset is classified as current when...",
      options: ["It is expected to be realised, sold or consumed in the normal operating cycle", "It always remains in the company for more than 12 months", "It is land or a building", "It cannot be converted into cash"],
      explain: "An asset is current if it is expected to be realised in the normal operating cycle, held for trading, expected to be realised within 12 months, or is cash or a cash equivalent."
    },
    41: {
      q: "The owner invests €10,000 cash in the business. What is the effect on the accounting equation?",
      options: ["Assets increase by €10,000 and equity increases by €10,000", "Assets increase by €10,000 and liabilities increase by €10,000", "Assets decrease by €10,000 and equity decreases by €10,000", "Total assets do not change"],
      explain: "Cash comes in (assets +€10,000) and an owner contribution arises (equity +€10,000). The equation still balances."
    },
    42: {
      q: "The business buys equipment for €3,000 cash. What happens to total assets?",
      options: ["Assets increase and equity increases", "Assets increase and liabilities increase", "Total assets do not change: the composition of assets changes", "Assets and equity decrease"],
      explain: "Equipment increases by €3,000 and cash decreases by €3,000. Total assets are unchanged; cash has simply become a non-current asset."
    },
    43: {
      q: "The business buys €2,000 of inventory on credit. What is the effect?",
      options: ["Assets +€2,000 and equity +€2,000", "Assets +€2,000 and liabilities +€2,000", "Assets −€2,000 and liabilities −€2,000", "Total assets do not change"],
      explain: "Inventory (asset) and the payable to suppliers (liability) both increase. No expense or income is recognised yet."
    },
    44: {
      q: "The business pays €500 to a supplier. What is the effect on the accounting equation?",
      options: ["Assets −€500 and liabilities −€500", "Assets +€500 and liabilities +€500", "Assets −€500 and equity −€500", "Total assets do not change"],
      explain: "Cash leaves (assets −€500) and the payable is cancelled (liabilities −€500). Equity is unaffected."
    },
    45: {
      q: "The business obtains a €5,000 bank loan. What is the effect?",
      options: ["Assets +€5,000 and liabilities +€5,000", "Assets +€5,000 and equity +€5,000", "Assets −€5,000 and liabilities −€5,000", "Total assets do not change"],
      explain: "Cash enters the bank (asset) and the debt to the bank increases (liability). It is not income."
    },
    46: {
      q: "The business provides services for €1,200 and is paid in cash. What is the effect?",
      options: ["Assets +€1,200 and equity +€1,200", "Assets +€1,200 and liabilities +€1,200", "Assets −€1,200 and equity −€1,200", "Total assets do not change"],
      explain: "Service revenue increases equity and cash increases assets."
    },
    47: {
      q: "The business invoices €800 of services on credit. What is the effect?",
      options: ["Assets +€800 and equity +€800", "Assets +€800 and liabilities +€800", "Assets −€800 and equity −€800", "Total assets do not change"],
      explain: "A receivable arises (asset) and revenue is recognised on an accrual basis (equity), even though the customer has not paid yet."
    },
    48: {
      q: "The business collects €600 from a customer. What happens to total assets?",
      options: ["No change: cash increases and the receivable decreases", "Assets increase by €600 and equity increases by €600", "Assets decrease by €600 and liabilities decrease by €600", "Assets increase by €600 and liabilities increase by €600"],
      explain: "Collection does not create new revenue: it converts a receivable into cash. Total assets remain the same."
    },
    49: {
      q: "The business pays €400 rent. What is the effect?",
      options: ["Assets −€400 and equity −€400", "Assets +€400 and equity +€400", "Assets +€400 and liabilities +€400", "Total assets do not change"],
      explain: "Cash leaves (assets −€400) and rent expense reduces equity."
    },
    50: {
      q: "The business pays €1,000 of wages. What is the effect?",
      options: ["Assets −€1,000 and equity −€1,000", "Assets +€1,000 and equity +€1,000", "Assets +€1,000 and liabilities +€1,000", "Total assets do not change"],
      explain: "Paying payroll reduces the bank (asset) and creates a staff expense (lower equity)."
    },
    51: {
      q: "The owner withdraws €700 from the business for personal use. What is the effect?",
      options: ["Assets −€700 and equity −€700", "Assets +€700 and equity +€700", "Assets +€700 and liabilities +€700", "Total assets do not change"],
      explain: "The withdrawal reduces cash (asset) and equity, because the owner is taking resources out of the business."
    },
    52: {
      q: "The business buys land for €20,000 financed by a mortgage. What is the effect?",
      options: ["Assets +€20,000 and liabilities +€20,000", "Assets +€20,000 and equity +€20,000", "Assets −€20,000 and liabilities −€20,000", "Total assets do not change"],
      explain: "Land increases (asset) and the mortgage payable increases (liability). There is no owner contribution."
    },
    53: {
      q: "The business repays €1,000 of loan principal. What is the effect?",
      options: ["Assets −€1,000 and liabilities −€1,000", "Assets +€1,000 and liabilities +€1,000", "Assets −€1,000 and equity −€1,000", "Total assets do not change"],
      explain: "Cash leaves (asset) and the loan liability falls. Interest would be a separate expense; principal repayment does not affect profit."
    },
    54: {
      q: "The business records €300 of depreciation. What is the effect?",
      options: ["Assets −€300 and equity −€300", "Assets +€300 and equity +€300", "Assets +€300 and liabilities +€300", "Total assets do not change"],
      explain: "Accumulated depreciation reduces the net asset value and the expense reduces equity. There is no cash outflow."
    },
    55: {
      q: "The business accrues €500 of unpaid wages. What is the effect?",
      options: ["Liabilities +€500 and equity −€500; assets do not change", "Assets +€500 and liabilities +€500", "Assets −€500 and equity −€500", "Total assets and equity do not change"],
      explain: "A staff expense is recognised (equity −€500) and a payable to employees arises (liability +€500), with no cash movement."
    },
    56: {
      q: "The business receives €900 in advance for a service next month. What is the effect?",
      options: ["Assets +€900 and liabilities +€900", "Assets +€900 and equity +€900", "Assets −€900 and liabilities −€900", "Total assets do not change"],
      explain: "Cash enters (asset), but the service has not been provided: deferred income is recorded as a liability. Revenue is recognised when the service is delivered."
    },
    57: {
      q: "The business pays €1,200 for one year of insurance in advance. What happens to total assets?",
      options: ["No change: cash decreases and a prepaid expense increases", "Assets increase by €1,200 and equity increases by €1,200", "Assets decrease by €1,200 and equity decreases by €1,200", "Assets increase by €1,200 and liabilities increase by €1,200"],
      explain: "The payment is not a full expense of the period: it becomes a prepaid asset. Total assets are unchanged."
    },
    58: {
      q: "The business receives €150 of interest in cash. What is the effect?",
      options: ["Assets +€150 and equity +€150", "Assets +€150 and liabilities +€150", "Assets −€150 and equity −€150", "Total assets do not change"],
      explain: "Cash enters (asset) and financial income is recognised (equity)."
    },
    59: {
      q: "The business pays €300 for advertising. What is the effect?",
      options: ["Assets −€300 and equity −€300", "Assets +€300 and equity +€300", "Assets +€300 and liabilities +€300", "Total assets do not change"],
      explain: "Cash leaves (asset) and advertising expense reduces equity."
    },
    60: {
      q: "The business converts a €5,000 loan into share capital. What is the effect?",
      options: ["Liabilities −€5,000 and equity +€5,000; total assets do not change", "Assets +€5,000 and liabilities +€5,000", "Assets −€5,000 and equity −€5,000", "Total assets and equity do not change"],
      explain: "Debt is replaced by capital: liabilities fall and equity rises by the same amount. No cash enters or leaves."
    }
  };

  QUESTIONS.forEach((question) => {
    question.key = "q" + question.id;
  });

  const GROUP_LABELS = {
    1: "Financiación básica",
    2: "Activo no corriente",
    3: "Existencias",
    4: "Acreedores y deudores",
    5: "Cuentas financieras",
    6: "Compras y gastos",
    7: "Ventas e ingresos"
  };

  function randomInt(min, max, step) {
    const increment = step || 1;
    const count = Math.floor((max - min) / increment) + 1;
    return min + Math.floor(Math.random() * count) * increment;
  }

  function pickOne(items) {
    return items[Math.floor(Math.random() * items.length)];
  }

  function euro(value) {
    return formatScore(Math.round(value)) + " €";
  }

  function decimal(value, digits) {
    const places = digits === undefined ? 2 : digits;
    return new Intl.NumberFormat("es-ES", {
      minimumFractionDigits: places,
      maximumFractionDigits: places
    }).format(value);
  }

  function amountOptions(correct, candidates) {
    const values = [Math.round(correct)];
    candidates.forEach((candidate) => {
      const value = Math.round(candidate);
      if (!values.includes(value)) values.push(value);
    });
    let offset = 10;
    while (values.length < 4) {
      const fallback = Math.round(correct) + offset;
      if (!values.includes(fallback)) values.push(fallback);
      offset += 10;
    }
    return values.slice(0, 4).map(euro);
  }

  function textOptions(correct, candidates) {
    const values = [correct];
    candidates.forEach((candidate) => {
      if (!values.includes(candidate)) values.push(candidate);
    });
    let offset = 1;
    while (values.length < 4) {
      const fallback = correct + " · " + offset;
      if (!values.includes(fallback)) values.push(fallback);
      offset += 1;
    }
    return values.slice(0, 4);
  }

  const GENERATOR_SPECS = [
    {
      key: "gen-ecuacion",
      cat: "marco",
      diff: "Fácil",
      create() {
        const patrimonio = randomInt(50000, 150000, 5000);
        const pasivo = randomInt(30000, 120000, 5000);
        const activo = patrimonio + pasivo;
        return {
          q: "Una empresa tiene un patrimonio neto de " + euro(patrimonio) + " y un pasivo de " + euro(pasivo) + ". ¿Cuál es el total de su activo?",
          options: amountOptions(activo, [patrimonio, pasivo, activo + 10000]),
          answer: 0,
          explain: "Activo = Patrimonio Neto + Pasivo = " + euro(patrimonio) + " + " + euro(pasivo) + " = " + euro(activo) + "."
        };
      }
    },
    {
      key: "gen-grupo-pgc",
      cat: "marco",
      diff: "Fácil",
      create() {
        const accounts = [
          { name: "100 Capital social", group: 1 },
          { name: "217 Equipos para procesos de información", group: 2 },
          { name: "300 Mercaderías", group: 3 },
          { name: "430 Clientes", group: 4 },
          { name: "570 Caja", group: 5 },
          { name: "600 Compras de mercaderías", group: 6 },
          { name: "700 Ventas de mercaderías", group: 7 }
        ];
        const account = pickOne(accounts);
        const otherGroups = shuffle([1, 2, 3, 4, 5, 6, 7].filter((group) => group !== account.group)).slice(0, 3);
        return {
          q: "¿A qué grupo del PGC pertenece la cuenta " + account.name + "?",
          options: textOptions("Grupo " + account.group, otherGroups.map((group) => "Grupo " + group)),
          answer: 0,
          explain: "La cuenta " + account.name + " pertenece al grupo " + account.group + ", " + GROUP_LABELS[account.group] + "."
        };
      }
    },
    {
      key: "gen-compra-iva",
      cat: "asientos",
      diff: "Media",
      create() {
        const base = randomInt(600, 2400, 50);
        const iva = Math.round(base * 0.21);
        const total = base + iva;
        return {
          q: "Compra mercaderías a crédito por " + euro(base) + " más IVA general del 21%. ¿Cuál es el importe total de la deuda con Proveedores?",
          options: amountOptions(total, [base, iva, total + 150]),
          answer: 0,
          explain: "IVA soportado = " + euro(base) + " × 21% = " + euro(iva) + ". Deuda total = " + euro(base) + " + " + euro(iva) + " = " + euro(total) + ". El asiento carga 600 y 472 y abona 400."
        };
      }
    },
    {
      key: "gen-venta-iva",
      cat: "asientos",
      diff: "Media",
      create() {
        const base = randomInt(800, 3200, 100);
        const iva = Math.round(base * 0.21);
        const total = base + iva;
        return {
          q: "Vende mercaderías a crédito por " + euro(base) + " más IVA del 21%. ¿Cuánto debe cobrar al cliente?",
          options: amountOptions(total, [base, iva, total - 100]),
          answer: 0,
          explain: "El cliente debe la base más el IVA repercutido: " + euro(base) + " + " + euro(iva) + " = " + euro(total) + ". Se abona 700 por la venta y 477 por el IVA."
        };
      }
    },
    {
      key: "gen-liquidacion-iva",
      cat: "iva",
      diff: "Media",
      create() {
        const repercutido = randomInt(4000, 9000, 100);
        const soportado = randomInt(1000, repercutido - 500, 100);
        const resultado = repercutido - soportado;
        return {
          q: "En el trimestre, el IVA repercutido es " + euro(repercutido) + " y el IVA soportado deducible es " + euro(soportado) + ". ¿Cuál es el resultado de la liquidación?",
          options: amountOptions(resultado, [repercutido + soportado, repercutido, soportado]),
          answer: 0,
          explain: "Se resta el IVA soportado del repercutido: " + euro(repercutido) + " − " + euro(soportado) + " = " + euro(resultado) + " a ingresar."
        };
      }
    },
    {
      key: "gen-amortizacion",
      cat: "cierre",
      diff: "Media",
      create() {
        const years = pickOne([4, 5, 8, 10]);
        const annual = randomInt(1200, 3000, 100);
        const cost = annual * years;
        return {
          q: "Un equipo adquirido por " + euro(cost) + " se amortiza linealmente en " + years + " años sin valor residual. ¿Cuál es la cuota anual de amortización?",
          options: amountOptions(annual, [annual * 2, Math.round(annual / 2), cost]),
          answer: 0,
          explain: "Amortización lineal = (valor de adquisición − valor residual) / vida útil = " + euro(cost) + " / " + years + " = " + euro(annual) + " al año."
        };
      }
    },
    {
      key: "gen-resultado",
      cat: "cierre",
      diff: "Fácil",
      create() {
        const ingresos = randomInt(80000, 200000, 5000);
        const gastos = randomInt(50000, ingresos - 10000, 5000);
        const resultado = ingresos - gastos;
        return {
          q: "Una empresa obtiene unos ingresos de " + euro(ingresos) + " y unos gastos de " + euro(gastos) + ". ¿Cuál es su resultado antes de impuestos?",
          options: amountOptions(resultado, [ingresos + gastos, gastos, resultado + 10000]),
          answer: 0,
          explain: "Resultado = ingresos − gastos = " + euro(ingresos) + " − " + euro(gastos) + " = " + euro(resultado) + " de beneficio."
        };
      }
    },
    {
      key: "gen-fondo-maniobra",
      cat: "analisis",
      diff: "Media",
      create() {
        const activoCorriente = randomInt(50000, 150000, 5000);
        const pasivoCorriente = randomInt(30000, 170000, 5000);
        const fondo = activoCorriente - pasivoCorriente;
        return {
          q: "El activo corriente es " + euro(activoCorriente) + " y el pasivo corriente es " + euro(pasivoCorriente) + ". ¿Cuál es el fondo de maniobra?",
          options: amountOptions(fondo, [activoCorriente + pasivoCorriente, activoCorriente, pasivoCorriente]),
          answer: 0,
          explain: "Fondo de maniobra = activo corriente − pasivo corriente = " + euro(activoCorriente) + " − " + euro(pasivoCorriente) + " = " + euro(fondo) + "."
        };
      }
    },
    {
      key: "gen-ratio-liquidez",
      cat: "analisis",
      diff: "Media",
      create() {
        const pasivoCorriente = randomInt(20000, 80000, 5000);
        const objetivo = pickOne([0.8, 1.2, 1.5, 1.8, 2]);
        const activoCorriente = Math.round((pasivoCorriente * objetivo) / 1000) * 1000;
        const ratio = activoCorriente / pasivoCorriente;
        return {
          q: "Una empresa tiene un activo corriente de " + euro(activoCorriente) + " y un pasivo corriente de " + euro(pasivoCorriente) + ". ¿Cuál es su ratio de liquidez corriente?",
          options: textOptions(decimal(ratio, 2), [decimal(ratio + 0.3, 2), decimal(Math.max(0.2, ratio - 0.3), 2), decimal(ratio + 0.8, 2)]),
          answer: 0,
          explain: "Ratio de liquidez = activo corriente / pasivo corriente = " + euro(activoCorriente) + " / " + euro(pasivoCorriente) + " = " + decimal(ratio, 2) + "."
        };
      }
    },
    {
      key: "gen-endeudamiento",
      cat: "analisis",
      diff: "Alta",
      create() {
        const activo = randomInt(100000, 500000, 10000);
        const objetivo = pickOne([0.35, 0.45, 0.55, 0.65]);
        const pasivo = Math.round((activo * objetivo) / 1000) * 1000;
        const ratio = (pasivo / activo) * 100;
        return {
          q: "El pasivo de una empresa asciende a " + euro(pasivo) + " y su activo total a " + euro(activo) + ". ¿Cuál es su ratio de endeudamiento?",
          options: textOptions(decimal(ratio, 1) + "%", [decimal(ratio + 10, 1) + "%", decimal(Math.max(1, ratio - 10), 1) + "%", decimal(100 - ratio, 1) + "%"]),
          answer: 0,
          explain: "Ratio de endeudamiento = pasivo / activo total = " + euro(pasivo) + " / " + euro(activo) + " = " + decimal(ratio, 1) + "%."
        };
      }
    }
  ];

  const GENERATED_BY_KEY = {};
  GENERATOR_SPECS.forEach((spec) => {
    GENERATED_BY_KEY[spec.key] = {
      key: spec.key,
      cat: spec.cat,
      diff: spec.diff,
      build() {
        return Object.assign({ key: spec.key, cat: spec.cat, diff: spec.diff }, spec.create());
      }
    };
  });
  const GENERATORS = Object.values(GENERATED_BY_KEY);

  const LETTERS = ["A", "B", "C", "D"];
  const DIFFICULTY_FACTOR = { "Fácil": 1, "Media": 1.25, "Alta": 1.5 };
  const REDUCED_MOTION = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const el = {
    startView: document.getElementById("startView"),
    gameView: document.getElementById("gameView"),
    resultView: document.getElementById("resultView"),
    modes: document.getElementById("modes"),
    startBtn: document.getElementById("startBtn"),
    startBtnLabel: document.getElementById("startBtnLabel"),
    bestModeLabel: document.getElementById("bestModeLabel"),
    bestValue: document.getElementById("bestValue"),
    levelNumber: document.getElementById("levelNumber"),
    levelName: document.getElementById("levelName"),
    levelFill: document.getElementById("levelFill"),
    levelXp: document.getElementById("levelXp"),
    langBtn: document.getElementById("langBtn"),
    leagueBtn: document.getElementById("leagueBtn"),
    todayCard: document.getElementById("todayCard"),
    dailyCard: document.getElementById("dailyCard"),
    dailyTitle: document.getElementById("dailyTitle"),
    dailyCta: document.getElementById("dailyCta"),
    progressBtn: document.getElementById("progressBtn"),
    progressBadge: document.getElementById("progressBadge"),
    lifelines: document.querySelector(".lifelines"),
    soundBtn: document.getElementById("soundBtn"),
    soundLabel: document.getElementById("soundLabel"),
    backBtn: document.getElementById("backBtn"),
    modeBadge: document.getElementById("modeBadge"),
    streakChip: document.getElementById("streakChip"),
    streakValue: document.getElementById("streakValue"),
    counter: document.getElementById("counter"),
    scoreValue: document.getElementById("scoreValue"),
    progressFill: document.getElementById("progressFill"),
    categoryPill: document.getElementById("categoryPill"),
    diffPill: document.getElementById("diffPill"),
    questionText: document.getElementById("questionText"),
    timerFill: document.getElementById("timerFill"),
    timerText: document.getElementById("timerText"),
    options: document.getElementById("options"),
    fiftyBtn: document.getElementById("fiftyBtn"),
    timeBtn: document.getElementById("timeBtn"),
    skipBtn: document.getElementById("skipBtn"),
    feedback: document.getElementById("feedback"),
    feedbackIcon: document.getElementById("feedbackIcon"),
    feedbackTitle: document.getElementById("feedbackTitle"),
    pointsEarned: document.getElementById("pointsEarned"),
    feedbackCopy: document.getElementById("feedbackCopy"),
    explainText: document.getElementById("explainText"),
    nextBtn: document.getElementById("nextBtn"),
    resultRing: document.getElementById("resultRing"),
    resultPct: document.getElementById("resultPct"),
    resultRank: document.getElementById("resultRank"),
    resultMsg: document.getElementById("resultMsg"),
    newRecord: document.getElementById("newRecord"),
    xpEarned: document.getElementById("xpEarned"),
    quizCard: document.getElementById("quizCard"),
    bossPill: document.getElementById("bossPill"),
    resultStats: document.getElementById("resultStats"),
    replayBtn: document.getElementById("replayBtn"),
    changeModeBtn: document.getElementById("changeModeBtn"),
    shareBtn: document.getElementById("shareBtn"),
    submitScoreBtn: document.getElementById("submitScoreBtn"),
    createChallengeBtn: document.getElementById("createChallengeBtn"),
    resultProgressBtn: document.getElementById("resultProgressBtn"),
    remoteSummary: document.getElementById("remoteSummary"),
    newAchievements: document.getElementById("newAchievements"),
    newAchievementsCount: document.getElementById("newAchievementsCount"),
    newAchievementsGrid: document.getElementById("newAchievementsGrid"),
    reviewCount: document.getElementById("reviewCount"),
    reviewList: document.getElementById("reviewList"),
    progressModal: document.getElementById("progressModal"),
    progressContent: document.getElementById("progressContent"),
    shareModal: document.getElementById("shareModal"),
    shareImage: document.getElementById("shareImage"),
    downloadCard: document.getElementById("downloadCard"),
    copyResultBtn: document.getElementById("copyResultBtn"),
    leagueModal: document.getElementById("leagueModal"),
    leagueKicker: document.getElementById("leagueKicker"),
    leagueTitle: document.getElementById("leagueTitle"),
    leagueToolbar: document.getElementById("leagueToolbar"),
    leaguePeriods: document.getElementById("leaguePeriods"),
    leagueModes: document.getElementById("leagueModes"),
    leagueContent: document.getElementById("leagueContent"),
    createChallengeBtnModal: document.getElementById("createChallengeBtnModal"),
    playerModal: document.getElementById("playerModal"),
    playerForm: document.getElementById("playerForm"),
    playerTitle: document.getElementById("playerTitle"),
    playerCopy: document.getElementById("playerCopy"),
    nicknameInput: document.getElementById("nicknameInput"),
    playerError: document.getElementById("playerError"),
    playerSubmitBtn: document.getElementById("playerSubmitBtn"),
    challengeModal: document.getElementById("challengeModal"),
    challengeContent: document.getElementById("challengeContent"),
    acceptChallengeBtn: document.getElementById("acceptChallengeBtn"),
    inviteModal: document.getElementById("inviteModal"),
    inviteLink: document.getElementById("inviteLink"),
    copyInviteBtn: document.getElementById("copyInviteBtn"),
    toast: document.getElementById("toast"),
    confetti: document.getElementById("confetti")
  };

  const state = {
    mode: "sprint",
    questions: [],
    index: 0,
    score: 0,
    correct: 0,
    wrong: 0,
    skipped: 0,
    streak: 0,
    maxStreak: 0,
    answered: false,
    answers: [],
    timeLeft: 0,
    timerDuration: 0,
    timerStartedAt: 0,
    timerId: null,
    soundOn: true,
    startedAt: 0,
    finished: false,
    lifelines: { fifty: false, time: false, skip: false },
    player: null,
    remote: null,
    dailyStatus: null,
    scoreSubmitted: false,
    lastPlayMode: "sprint",
    league: { kind: "normal", period: "week", mode: "sprint" }
  };

  let audioCtx = null;
  let toastTimer = null;
  let confettiToken = 0;
  let shareBlob = null;
  let shareObjectUrl = null;
  let shareTextValue = "";
  let lastFocusedElement = null;
  let playerResolver = null;
  let playerEditing = false;
  let currentChallenge = null;

  function storageGet(key, fallback) {
    try {
      const value = window.localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch (error) {
      return fallback;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch (error) {
      /* El juego sigue funcionando sin almacenamiento local. */
    }
  }

  function storageRemove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (error) {
      /* Sin almacenamiento local. */
    }
  }

  class ApiError extends Error {
    constructor(status, message, data) {
      super(message || "Error de conexión");
      this.name = "ApiError";
      this.status = status;
      this.data = data;
    }
  }

  function loadPlayer() {
    const raw = storageGet(PLAYER_KEY, "");
    if (!raw) return null;
    try {
      const player = JSON.parse(raw);
      if (player && player.id && player.nickname && player.token) return player;
    } catch (error) {
      return null;
    }
    return null;
  }

  function savePlayer(player) {
    state.player = player;
    if (player) storageSet(PLAYER_KEY, JSON.stringify(player));
    else storageRemove(PLAYER_KEY);
  }

  async function apiFetch(path, options, auth) {
    if (!API_ENABLED) {
      throw new ApiError(0, t("La liga no está configurada.", "The league is not configured."));
    }

    const requestOptions = options || {};
    const headers = Object.assign({ "Content-Type": "application/json" }, requestOptions.headers || {});
    if (auth !== false && state.player && state.player.token) {
      headers.Authorization = "Bearer " + state.player.token;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch(API_BASE + path, Object.assign({}, requestOptions, {
        headers: headers,
        signal: controller.signal
      }));
      const contentType = response.headers.get("content-type") || "";
      const hasBody = response.status !== 204 && response.status !== 205;
      const data = hasBody && contentType.indexOf("application/json") !== -1 ? await response.json() : null;

      if (!response.ok) {
        if (response.status === 401 && auth !== false) {
          savePlayer(null);
        }
        const detail = data && data.detail;
        const message = typeof detail === "string"
          ? detail
          : (detail && detail.message) || t("No se pudo completar la operación.", "The operation could not be completed.");
        throw new ApiError(response.status, message, data);
      }
      return data;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (error && error.name === "AbortError") {
        throw new ApiError(0, t("La liga tardó demasiado en responder.", "The league took too long to respond."));
      }
      throw new ApiError(0, t("No se pudo conectar con la liga.", "Could not connect to the league."));
    } finally {
      window.clearTimeout(timeout);
    }
  }

  function openPlayerModal(editing) {
    if (!API_ENABLED) return Promise.resolve(null);
    const edit = Boolean(editing && state.player && state.player.token);
    if (!edit && state.player && state.player.token) return Promise.resolve(state.player);

    return new Promise((resolve) => {
      playerEditing = edit;
      playerResolver = resolve;
      el.playerError.hidden = true;
      el.playerError.textContent = "";
      el.nicknameInput.value = edit ? state.player.nickname : "";
      el.playerTitle.textContent = edit
        ? t("Editar nombre", "Edit name")
        : t("Elige tu nombre", "Choose your name");
      el.playerCopy.textContent = edit
        ? t("Cambia el nombre que aparece en la liga y los retos.", "Change the name shown in the league and challenges.")
        : t("Tu nombre aparecerá en la liga y en los retos. No necesitas contraseña: este navegador guarda tu identidad.",
            "Your name will appear in the league and challenges. No password needed: this browser stores your identity.");
      el.playerSubmitBtn.textContent = edit
        ? t("Guardar cambios", "Save changes")
        : t("Guardar nombre", "Save name");
      el.playerSubmitBtn.disabled = false;
      openModal("playerModal");
      window.setTimeout(() => el.nicknameInput.focus(), 80);
    });
  }

  async function ensurePlayer() {
    if (!API_ENABLED) {
      showToast(t("La liga no está configurada", "The league is not configured"));
      return null;
    }
    if (state.player && state.player.token) return state.player;
    return openPlayerModal(false);
  }

  async function handlePlayerSubmit(event) {
    event.preventDefault();
    const nickname = el.nicknameInput.value.trim();
    if (nickname.length < 2) {
      el.playerError.textContent = t("Escribe un nombre de al menos 2 caracteres.", "Enter a name with at least 2 characters.");
      el.playerError.hidden = false;
      return;
    }

    el.playerSubmitBtn.disabled = true;
    el.playerError.hidden = true;
    const editing = playerEditing && state.player;
    try {
      const data = await apiFetch(editing ? "/api/players/me" : "/api/players", {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify({ nickname: nickname })
      }, editing);
      let player;
      if (editing) {
        player = Object.assign({}, state.player, { nickname: data.player.nickname });
      } else {
        player = {
          id: data.player.id,
          nickname: data.player.nickname,
          token: data.token
        };
      }
      savePlayer(player);
      playerEditing = false;
      const resolve = playerResolver;
      playerResolver = null;
      closeModal("playerModal");
      if (resolve) resolve(player);
      showToast(editing
        ? t("Nombre actualizado", "Name updated")
        : t("Hola, " + player.nickname, "Hi, " + player.nickname));
      if (editing && !el.progressModal.hidden) renderProgressModal();
      refreshDailyStatus();
    } catch (error) {
      el.playerError.textContent = error.status === 409
        ? t("Ese nombre ya está en uso. Elige otro.", "That name is already taken. Choose another.")
        : error.message;
      el.playerError.hidden = false;
    } finally {
      el.playerSubmitBtn.disabled = false;
    }
  }

  async function deletePlayerAccount() {
    if (!state.player) return;
    const confirmed = window.confirm(t(
      "¿Borrar tu nombre y todos tus resultados de la liga? Esta acción no se puede deshacer.",
      "Delete your name and all league results? This cannot be undone."
    ));
    if (!confirmed) return;
    try {
      await apiFetch("/api/players/me", { method: "DELETE" });
    } catch (error) {
      if (error.status !== 401) {
        showToast(error.message);
        return;
      }
    }
    savePlayer(null);
    state.dailyStatus = null;
    closeModal("progressModal");
    updateApiUi();
    renderDailyCard();
    updateProgressUI();
    showToast(t("Perfil borrado", "Profile deleted"));
  }

  function updateApiUi() {
    el.leagueBtn.hidden = !API_ENABLED;
    el.todayCard.hidden = !API_ENABLED;
    el.dailyCard.hidden = !API_ENABLED;
    if (!API_ENABLED) {
      el.submitScoreBtn.hidden = true;
      el.createChallengeBtn.hidden = true;
    } else if (!el.resultView.hidden) {
      updateResultApiButtons();
    }
  }

  function renderDailyCard() {
    if (!API_ENABLED) return;
    if (!state.player) {
      el.dailyTitle.textContent = t("Elige tu nombre", "Choose your name");
      el.dailyCta.textContent = t("Entrar", "Join");
      return;
    }
    const status = state.dailyStatus;
    if (status && status.completed) {
      el.dailyTitle.textContent = t(
        "Mejor: " + status.score + " pts · " + status.attempts + (status.attempts === 1 ? " intento" : " intentos"),
        "Best: " + status.score + " pts · " + status.attempts + (status.attempts === 1 ? " try" : " tries")
      );
      el.dailyCta.textContent = t("Jugar otra vez", "Play again");
    } else {
      el.dailyTitle.textContent = t("10 preguntas · intentos ilimitados", "10 questions · unlimited tries");
      el.dailyCta.textContent = t("Jugar", "Play");
    }
  }

  async function refreshDailyStatus() {
    if (!API_ENABLED) return;
    if (!state.player || !state.player.token) {
      state.dailyStatus = null;
      renderDailyCard();
      return;
    }
    try {
      state.dailyStatus = await apiFetch("/api/daily/status");
      renderDailyCard();
    } catch (error) {
      if (error.status === 401) {
        state.dailyStatus = null;
        renderDailyCard();
      }
    }
  }

  async function startDaily() {
    if (!API_ENABLED) return;
    const player = await ensurePlayer();
    if (!player) return;
    try {
      const data = await apiFetch("/api/daily/start", {
        method: "POST",
        body: JSON.stringify({ lang: currentLang })
      });
      closeModal("playerModal");
      startRemoteSession("daily", data);
    } catch (error) {
      if (error.status === 409) {
        await refreshDailyStatus();
        openLeagueModal("daily");
        showToast(t("Ya has completado el reto de hoy", "You have already completed today's challenge"));
      } else {
        showToast(error.message);
      }
    }
  }

  function updateResultApiButtons() {
    const isSpecial = SPECIAL_MODES.indexOf(state.mode) !== -1;
    el.submitScoreBtn.hidden = !API_ENABLED || isSpecial || state.scoreSubmitted;
    el.createChallengeBtn.hidden = !API_ENABLED;
    el.submitScoreBtn.disabled = state.scoreSubmitted;
    el.submitScoreBtn.textContent = state.scoreSubmitted
      ? t("Publicado en la liga", "Published to league")
      : t("Publicar en la liga", "Publish to league");
  }

  function defaultProgress() {
    return {
      version: 1,
      questions: {},
      sessions: 0,
      totalAnswered: 0,
      totalCorrect: 0,
      maxStreak: 0,
      xp: 0,
      reviewSessions: 0,
      modes: {},
      achievements: {},
      lastPlayed: null
    };
  }

  function loadProgress() {
    const fallback = defaultProgress();
    const raw = storageGet(PROGRESS_KEY, "");
    if (!raw) return fallback;
    try {
      const parsed = JSON.parse(raw);
      return Object.assign(fallback, parsed, {
        questions: parsed && parsed.questions && typeof parsed.questions === "object" ? parsed.questions : {},
        modes: parsed && parsed.modes && typeof parsed.modes === "object" ? parsed.modes : {},
        achievements: parsed && parsed.achievements && typeof parsed.achievements === "object" ? parsed.achievements : {}
      });
    } catch (error) {
      return fallback;
    }
  }

  let progress = loadProgress();

  function saveProgress() {
    storageSet(PROGRESS_KEY, JSON.stringify(progress));
  }

  const LEVELS = [
    { xp: 0, es: "Aprendiz", en: "Apprentice" },
    { xp: 300, es: "Auxiliar", en: "Assistant" },
    { xp: 800, es: "Técnico", en: "Technician" },
    { xp: 1600, es: "Controller", en: "Controller" },
    { xp: 3000, es: "Maestro", en: "Master" },
    { xp: 6000, es: "Leyenda", en: "Legend" }
  ];

  function levelInfo(xp) {
    const value = Math.max(0, Number(xp) || 0);
    let index = 0;
    LEVELS.forEach((level, levelIndex) => {
      if (value >= level.xp) index = levelIndex;
    });
    const current = LEVELS[index];
    const next = LEVELS[index + 1] || null;
    const floor = current.xp;
    const ceiling = next ? next.xp : current.xp;
    const percentage = next
      ? Math.round(((value - floor) / (ceiling - floor)) * 100)
      : 100;
    return {
      level: index + 1,
      name: isEnglish() ? current.en : current.es,
      xp: value,
      next: next ? next.xp : null,
      percentage: Math.max(0, Math.min(100, percentage))
    };
  }

  function renderLevel() {
    const info = levelInfo(progress.xp || 0);
    el.levelNumber.textContent = t("Nv. " + info.level, "Lv. " + info.level);
    el.levelName.textContent = info.name;
    el.levelFill.style.width = info.percentage + "%";
    el.levelXp.textContent = info.next
      ? formatScore(info.xp) + " / " + formatScore(info.next) + " XP"
      : t("Nivel máximo", "Max level");
  }

  const ACHIEVEMENTS = [
    {
      id: "first-game",
      icon: "Σ",
      name: "Primer asiento",
      desc: "Completa tu primera partida.",
      check: () => progress.sessions >= 1
    },
    {
      id: "perfect",
      icon: "★",
      name: "Cuadre perfecto",
      desc: "Acierta todas las preguntas de una partida.",
      check: (context) => context.total >= 8 && context.percentage === 100
    },
    {
      id: "streak-5",
      icon: "▲",
      name: "Racha de cinco",
      desc: "Encadena cinco respuestas correctas.",
      check: (context) => context.maxStreak >= 5
    },
    {
      id: "streak-10",
      icon: "⚡",
      name: "Racha de diez",
      desc: "Encadena diez respuestas correctas.",
      check: (context) => context.maxStreak >= 10
    },
    {
      id: "no-lifelines",
      icon: "½",
      name: "Sin red",
      desc: "Termina con 80% o más sin usar comodines.",
      check: (context) => context.percentage >= 80 && !context.usedAnyLifeline
    },
    {
      id: "reviewer",
      icon: "↻",
      name: "Repaso al día",
      desc: "Completa una sesión de repaso.",
      check: (context) => context.mode === "repaso"
    },
    {
      id: "iva-master",
      icon: "%",
      name: "Maestro de IVA",
      desc: "Alcanza un 80% en IVA con cinco respuestas o más.",
      check: () => masteryFor("iva").attempts >= 5 && masteryFor("iva").percentage >= 80
    },
    {
      id: "asientos-master",
      icon: "↔",
      name: "Partida doble",
      desc: "Alcanza un 80% en asientos con cinco respuestas o más.",
      check: () => masteryFor("asientos").attempts >= 5 && masteryFor("asientos").percentage >= 80
    },
    {
      id: "century",
      icon: "100",
      name: "Cien aciertos",
      desc: "Acumula 100 respuestas correctas.",
      check: () => progress.totalCorrect >= 100
    },
    {
      id: "explorer",
      icon: "◎",
      name: "Tres ritmos",
      desc: "Juega los modos Sprint, Examen y Experto.",
      check: () => PLAY_MODES.every((mode) => progress.modes[mode])
    }
  ];

  const ACHIEVEMENT_EN = {
    "first-game": ["First entry", "Complete your first game."],
    "perfect": ["Perfect balance", "Answer every question correctly in a game."],
    "streak-5": ["Five in a row", "Build a five-answer streak."],
    "streak-10": ["Ten in a row", "Build a ten-answer streak."],
    "no-lifelines": ["No safety net", "Finish with 80%+ without using lifelines."],
    "reviewer": ["Review done", "Complete a review session."],
    "iva-master": ["VAT master", "Reach 80% in VAT with five or more answers."],
    "asientos-master": ["Double-entry", "Reach 80% in journal entries with five or more answers."],
    "century": ["Century", "Reach 100 correct answers."],
    "explorer": ["Three paces", "Play Sprint, Exam and Expert modes."]
  };

  function achievementText(achievement, english) {
    const translated = ACHIEVEMENT_EN[achievement.id];
    return english && translated ? translated : [achievement.name, achievement.desc];
  }

  function formatScore(value) {
    return new Intl.NumberFormat("es-ES").format(value);
  }

  function getBest(mode) {
    const parsed = parseInt(storageGet("cuadra-best-" + mode, "0"), 10);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function setBest(mode, score) {
    storageSet("cuadra-best-" + mode, score);
  }

  function shuffle(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  }

  function buildQuestionPool() {
    if (isEnglish()) return QUESTIONS.slice();
    return QUESTIONS.concat(GENERATORS.map((generator) => generator.build()));
  }

  function pickQuestions(count, pool) {
    const source = pool || buildQuestionPool();
    const buckets = Object.keys(CATEGORIES).map((category) =>
      shuffle(source.filter((question) => question.cat === category))
    );
    const selected = [];

    while (selected.length < count) {
      let addedInPass = false;
      for (const bucket of buckets) {
        if (selected.length >= count) break;
        if (bucket.length) {
          selected.push(bucket.pop());
          addedInPass = true;
        }
      }
      if (!addedInPass) break;
    }

    return shuffle(selected);
  }

  function prepareQuestion(question) {
    const translated = isEnglish() && question.id && EN_QUESTIONS[question.id]
      ? Object.assign({}, question, EN_QUESTIONS[question.id])
      : question;
    const choices = shuffle(translated.options.map((text, index) => ({
      text: text,
      correct: index === translated.answer
    })));
    return Object.assign({}, translated, {
      options: choices.map((choice) => choice.text),
      answer: choices.findIndex((choice) => choice.correct)
    });
  }

  function buildQuestionFromKey(key) {
    if (!key) return null;
    if (key.indexOf("q") === 0) {
      return QUESTIONS.find((question) => question.key === key) || null;
    }
    const generator = GENERATED_BY_KEY[key];
    return generator ? generator.build() : null;
  }

  function getDueQuestionKeys(limit) {
    const now = Date.now();
    const maximum = limit || 10;
    return Object.keys(progress.questions)
      .filter((key) => progress.questions[key] && Number(progress.questions[key].due) <= now)
      .sort((a, b) => (progress.questions[a].due || 0) - (progress.questions[b].due || 0))
      .slice(0, maximum);
  }

  function getDueQuestions(limit) {
    return getDueQuestionKeys(limit)
      .map((key) => buildQuestionFromKey(key))
      .filter((question) => question && (!isEnglish() || question.id));
  }

  function dueCount() {
    const now = Date.now();
    return Object.keys(progress.questions).filter((key) =>
      progress.questions[key] &&
      Number(progress.questions[key].due) <= now &&
      (!isEnglish() || key.indexOf("q") === 0)
    ).length;
  }

  function recordAnswer(question, isCorrect) {
    const key = question.key || ("q" + question.id);
    const now = Date.now();
    const previous = progress.questions[key] || {
      seen: 0,
      correct: 0,
      wrong: 0,
      streak: 0,
      interval: 0,
      due: 0,
      cat: question.cat,
      lastSeen: 0
    };

    previous.seen += 1;
    previous.cat = question.cat;
    previous.lastSeen = now;

    if (isCorrect) {
      previous.correct += 1;
      previous.streak += 1;
      const days = REVIEW_INTERVALS[Math.min(previous.streak - 1, REVIEW_INTERVALS.length - 1)];
      previous.interval = days;
      previous.due = now + days * 24 * 60 * 60 * 1000;
    } else {
      previous.wrong += 1;
      previous.streak = 0;
      previous.interval = 0;
      previous.due = now;
    }

    progress.questions[key] = previous;
    progress.totalAnswered += 1;
    if (isCorrect) progress.totalCorrect += 1;
    progress.maxStreak = Math.max(progress.maxStreak, state.maxStreak);
    progress.lastPlayed = now;
    saveProgress();
  }

  function masteryFor(category) {
    let correct = 0;
    let wrong = 0;
    Object.values(progress.questions).forEach((stat) => {
      if (!stat || stat.cat !== category) return;
      correct += Number(stat.correct) || 0;
      wrong += Number(stat.wrong) || 0;
    });
    const attempts = correct + wrong;
    return {
      correct: correct,
      wrong: wrong,
      attempts: attempts,
      percentage: attempts > 0 ? Math.round((correct / attempts) * 100) : 0
    };
  }

  function overallAccuracy() {
    return progress.totalAnswered > 0
      ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100)
      : 0;
  }

  function updateProgressUI() {
    el.progressBadge.hidden = true;
    el.progressBtn.setAttribute("aria-label", t("Progreso", "Progress"));
    renderLevel();
  }

  function achievementCardHTML(achievement, earned) {
    const text = achievementText(achievement, isEnglish());
    return (
      '<div class="achievement' + (earned ? ' is-earned' : '') + '">' +
        '<div class="achievement-icon" aria-hidden="true">' + escapeHTML(achievement.icon) + '</div>' +
        '<div><strong>' + escapeHTML(text[0]) + '</strong><span>' + escapeHTML(text[1]) + '</span></div>' +
      '</div>'
    );
  }

  function renderNewAchievements(unlocked) {
    if (!unlocked || unlocked.length === 0) {
      el.newAchievements.hidden = true;
      el.newAchievementsGrid.innerHTML = "";
      return;
    }

    el.newAchievements.hidden = false;
    el.newAchievementsCount.textContent = isEnglish()
      ? (unlocked.length === 1 ? "1 new" : unlocked.length + " new")
      : (unlocked.length === 1 ? "1 nuevo" : unlocked.length + " nuevos");
    el.newAchievementsGrid.innerHTML = unlocked
      .map((achievement) => achievementCardHTML(achievement, true))
      .join("");
  }

  function evaluateAchievements(context) {
    const unlocked = [];
    ACHIEVEMENTS.forEach((achievement) => {
      if (progress.achievements[achievement.id]) return;
      let earned = false;
      try {
        earned = Boolean(achievement.check(context));
      } catch (error) {
        earned = false;
      }
      if (earned) {
        progress.achievements[achievement.id] = Date.now();
        unlocked.push(achievement);
      }
    });
    if (unlocked.length) saveProgress();
    return unlocked;
  }

  function renderProgressModal() {
    const accuracy = overallAccuracy();
    const level = levelInfo(progress.xp || 0);
    const earnedAchievements = ACHIEVEMENTS.filter((achievement) => progress.achievements[achievement.id]);

    const masteryRows = Object.keys(CATEGORIES).map((key) => {
      const category = CATEGORIES[key];
      const mastery = masteryFor(key);
      return (
        '<div class="mastery-row">' +
          '<div class="mastery-label"><span>' + escapeHTML(categoryLabel(key)) + '</span><span>' +
            (mastery.attempts > 0
              ? mastery.percentage + "% · " + mastery.attempts + t(" resp.", " answers")
              : t("Sin datos", "No data")) +
          '</span></div>' +
          '<div class="mastery-track"><div class="mastery-fill" style="width:' + mastery.percentage + '%; background:' + category.color + '"></div></div>' +
        '</div>'
      );
    }).join("");

    const achievementCards = ACHIEVEMENTS.map((achievement) =>
      achievementCardHTML(achievement, Boolean(progress.achievements[achievement.id]))
    ).join("");

    const playerCard = state.player ? (
      '<div class="player-card">' +
        '<div><span>' + t("Jugador", "Player") + '</span><strong>' + escapeHTML(state.player.nickname) + '</strong></div>' +
        '<div class="player-card-actions">' +
          '<button class="btn-secondary" type="button" id="editPlayerBtn">' + t("Editar", "Edit") + '</button>' +
          '<button class="btn-secondary danger" type="button" id="deletePlayerBtn">' + t("Borrar", "Delete") + '</button>' +
        '</div>' +
      '</div>'
    ) : "";

    el.progressContent.innerHTML = playerCard + (
      '<div class="progress-stats">' +
        '<div class="progress-stat"><strong>' + formatScore(progress.totalAnswered) + '</strong><span>' + t("Respuestas", "Answers") + '</span></div>' +
        '<div class="progress-stat"><strong>' + accuracy + '%</strong><span>' + t("Acierto global", "Overall accuracy") + '</span></div>' +
        '<div class="progress-stat"><strong>' + progress.maxStreak + '</strong><span>' + t("Mejor racha", "Best streak") + '</span></div>' +
        '<div class="progress-stat"><strong>' + level.level + '</strong><span>' + t("Nivel", "Level") + '</span></div>' +
      '</div>' +
      '<div class="mastery-heading"><strong>' + t("Cuadre por área", "Accuracy by area") + '</strong><span>' +
        earnedAchievements.length + t(" de ", " of ") + ACHIEVEMENTS.length + t(" logros", " achievements") + '</span></div>' +
      '<div class="mastery-list">' + masteryRows + '</div>' +
      '<div class="progress-actions">' +
        '<button class="btn-secondary" type="button" data-close-modal="progressModal">' + t("Cerrar", "Close") + '</button>' +
      '</div>' +
      '<div class="mastery-heading"><strong>' + t("Logros", "Achievements") + '</strong><span>' +
        earnedAchievements.length + ' / ' + ACHIEVEMENTS.length + '</span></div>' +
      '<div class="achievement-grid">' + achievementCards + '</div>'
    );

    const editPlayerBtn = el.progressContent.querySelector("#editPlayerBtn");
    if (editPlayerBtn) editPlayerBtn.addEventListener("click", () => openPlayerModal(true));
    const deletePlayerBtn = el.progressContent.querySelector("#deletePlayerBtn");
    if (deletePlayerBtn) deletePlayerBtn.addEventListener("click", deletePlayerAccount);
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    lastFocusedElement = document.activeElement;
    modal.hidden = false;
    document.body.classList.add("modal-open");
    const closeButton = modal.querySelector(".modal-close");
    if (closeButton) closeButton.focus();
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.hidden = true;
    if (id === "playerModal") {
      playerEditing = false;
      if (playerResolver) {
        const resolve = playerResolver;
        playerResolver = null;
        resolve(null);
      }
    }
    if (!document.querySelector(".modal:not([hidden])")) {
      document.body.classList.remove("modal-open");
    }
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus({ preventScroll: true });
    }
  }

  function setLeagueControls() {
    el.leagueToolbar.hidden = state.league.kind === "daily";
    document.querySelectorAll("[data-league-period]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.leaguePeriod === state.league.period);
    });
    document.querySelectorAll("[data-league-mode]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.leagueMode === state.league.mode);
    });
  }

  function renderLeague(data) {
    const entries = (data && data.entries) || [];
    if (entries.length === 0) {
      el.leagueContent.innerHTML = (
        '<div class="league-empty">' +
        t("Todavía no hay partidas en esta liga.<br>Juega una partida y publícala para estrenar el ranking.",
          "No games in this league yet.<br>Play a game and publish it to start the ranking.") +
        '</div>'
      );
      return;
    }

    const rows = entries.map((entry) => (
      '<div class="league-row' + (entry.is_me ? " is-me" : "") + '">' +
        '<span class="league-rank">#' + entry.rank + '</span>' +
        '<span class="league-name">' + escapeHTML(entry.nickname) + (entry.is_me ? t(" · tú", " · you") : "") + '</span>' +
        '<span class="league-score">' + formatScore(entry.score) + ' pts</span>' +
        '<span class="league-correct">' + entry.correct + "/" + entry.total + '</span>' +
      '</div>'
    )).join("");

    let meNote = "";
    if (data.me && data.me.rank > entries.length) {
      meNote = '<p class="modal-copy">' + t("Tu puesto actual: ", "Your current rank: ") +
        '<strong>#' + data.me.rank + '</strong> ' + t("con ", "with ") +
        formatScore(data.me.score) + ' pts.</p>';
    }

    el.leagueContent.innerHTML = '<div class="league-table">' + rows + '</div>' + meNote;
  }

  async function loadLeague() {
    el.leagueContent.innerHTML = '<div class="league-loading">' + t("Cargando ranking…", "Loading ranking…") + '</div>';
    try {
      const data = state.league.kind === "daily"
        ? await apiFetch("/api/leaderboard/daily")
        : await apiFetch(
          "/api/leaderboard?period=" + encodeURIComponent(state.league.period) +
          "&mode=" + encodeURIComponent(state.league.mode)
        );
      renderLeague(data);
    } catch (error) {
      el.leagueContent.innerHTML = '<div class="league-empty">' + escapeHTML(error.message) + '</div>';
    }
  }

  function openLeagueModal(kind) {
    if (!API_ENABLED) return;
    state.league.kind = kind === "daily" ? "daily" : "normal";
    state.league.period = "week";
    state.league.mode = PLAY_MODES.indexOf(state.mode) !== -1 ? state.mode : "sprint";

    el.leagueKicker.textContent = state.league.kind === "daily"
      ? t("Reto diario", "Daily challenge")
      : t("Liga CUADRA", "CUADRA League");
    el.leagueTitle.textContent = state.league.kind === "daily"
      ? t("Ranking de hoy", "Today's ranking")
      : t("Liga semanal", "Weekly league");
    setLeagueControls();
    openModal("leagueModal");
    loadLeague();
  }

  function renderChallengeInfo(info) {
    currentChallenge = info;
    const challengeMode = MODES[info.mode] ? (isEnglish() ? MODES[info.mode].labelEn : MODES[info.mode].label).toLowerCase() : "challenge";
    el.challengeContent.innerHTML = (
      '<p class="modal-copy"><strong>' + escapeHTML(info.creator) + '</strong> ' +
      (isEnglish()
        ? "challenged you to a " + escapeHTML(challengeMode) + " of " + info.total + " questions."
        : "te ha retado a un " + escapeHTML(challengeMode) + " de " + info.total + " preguntas.") +
      '</p>' +
      '<div class="remote-summary">' +
        '<div class="remote-summary-head"><strong>' + t("Reto ", "Challenge ") + escapeHTML(info.code) + '</strong>' +
        '<span>' + info.attempts + t(info.attempts === 1 ? " intento" : " intentos", info.attempts === 1 ? " attempt" : " attempts") + '</span></div>' +
        (info.leaderboard && info.leaderboard.length
          ? '<div class="remote-summary-list">' + info.leaderboard.map((entry) => (
            '<div class="remote-summary-row"><span>#' + entry.rank + '</span><span>' +
            escapeHTML(entry.nickname) + '</span><span>' + formatScore(entry.score) + ' pts</span></div>'
          )).join("") + '</div>'
          : '<p class="share-hint">' + t("Todavía no hay resultados. Puedes ser el primero.", "No results yet. You can be the first.") + '</p>') +
      '</div>'
    );
  }

  async function openChallengeFromUrl() {
    if (!API_ENABLED) return;
    const code = new URLSearchParams(window.location.search).get("reto");
    if (!code) return;
    try {
      const info = await apiFetch("/api/challenges/" + encodeURIComponent(code), {}, false);
      renderChallengeInfo(info);
      openModal("challengeModal");
    } catch (error) {
      showToast(error.message);
    }
  }

  async function acceptChallenge() {
    if (!currentChallenge) return;
    const player = await ensurePlayer();
    if (!player) return;
    el.acceptChallengeBtn.disabled = true;
    try {
      const data = await apiFetch(
        "/api/challenges/" + encodeURIComponent(currentChallenge.code) + "/start",
        { method: "POST", body: "{}" }
      );
      closeModal("challengeModal");
      startRemoteSession("challenge", data, currentChallenge);
    } catch (error) {
      if (error.status === 409) {
        showToast(t("Ya has completado este reto", "You have already completed this challenge"));
        closeModal("challengeModal");
        openLeagueModal("normal");
      } else {
        showToast(error.message);
      }
    } finally {
      el.acceptChallengeBtn.disabled = false;
    }
  }

  async function createChallenge() {
    if (!API_ENABLED) return;
    const player = await ensurePlayer();
    if (!player) return;
    const mode = PLAY_MODES.indexOf(state.mode) !== -1 ? state.mode : "sprint";
    try {
      const data = await apiFetch("/api/challenges", {
        method: "POST",
        body: JSON.stringify({ mode: mode, lang: currentLang })
      });
      el.inviteLink.value = data.url;
      openModal("inviteModal");
    } catch (error) {
      showToast(error.message);
    }
  }

  function copyInvite() {
    const value = el.inviteLink.value;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value)
        .then(() => showToast(t("Enlace copiado. Ya puedes pegarlo en Slack.", "Link copied. You can now paste it into Slack.")))
        .catch(() => fallbackCopy(value));
    } else {
      fallbackCopy(value);
    }
  }

  async function submitScore() {
    if (!API_ENABLED || state.scoreSubmitted) return;
    const player = await ensurePlayer();
    if (!player) return;
    const mode = PLAY_MODES.indexOf(state.mode) !== -1 ? state.mode : "sprint";
    const duration = Math.max(1000, Date.now() - state.startedAt);
    el.submitScoreBtn.disabled = true;
    el.submitScoreBtn.textContent = t("Publicando…", "Publishing…");
    try {
      const data = await apiFetch("/api/scores", {
        method: "POST",
        body: JSON.stringify({
          mode: mode,
          score: state.score,
          correct: state.correct,
          total: state.questions.length,
          duration_ms: duration
        })
      });
      state.scoreSubmitted = true;
      updateResultApiButtons();
      showToast(data.weekly_rank
        ? t("Guardado · puesto #" + data.weekly_rank + " esta semana", "Saved · rank #" + data.weekly_rank + " this week")
        : t("Partida publicada en la liga", "Game published to the league"));
    } catch (error) {
      el.submitScoreBtn.disabled = false;
      el.submitScoreBtn.textContent = t("Publicar en la liga", "Publish to league");
      showToast(error.message);
    }
  }

  function startRemoteSession(type, data, challengeInfo) {
    const config = MODES[type] || MODES.sprint;
    state.mode = type;
    state.remote = {
      type: type,
      sessionId: data.session_id,
      code: data.code || null,
      answers: [],
      submitted: false,
      submitting: false,
      result: null,
      challenge: challengeInfo || null
    };
    state.questions = data.questions.map((question) => Object.assign({}, question));
    state.index = 0;
    state.score = 0;
    state.correct = 0;
    state.wrong = 0;
    state.skipped = 0;
    state.streak = 0;
    state.maxStreak = 0;
    state.answered = false;
    state.answers = [];
    state.finished = false;
    state.startedAt = Date.now();
    state.lifelines = { fifty: true, time: true, skip: true };
    state.scoreSubmitted = false;

    el.newAchievements.hidden = true;
    el.modeBadge.textContent = type === "daily" ? t("Reto diario", "Daily challenge") : t("Reto", "Challenge");
    updateScore();
    updateStreak();
    showView("game");
    renderQuestion();
    playTone("start");
  }

  function handleRemoteAnswer(selectedIndex, reason) {
    if (state.answered || !state.remote) return;
    state.answered = true;
    stopTimer();
    const question = state.questions[state.index];
    const isTimeout = reason === "timeout";
    state.remote.answers[state.index] = isTimeout ? null : selectedIndex;
    state.answers[state.index] = {
      question: question,
      selected: isTimeout ? null : selectedIndex,
      correct: false,
      skipped: false,
      timedOut: isTimeout,
      earned: 0
    };

    const buttons = Array.from(el.options.querySelectorAll(".option"));
    buttons.forEach((button, index) => {
      button.disabled = true;
      if (index === selectedIndex) {
        button.classList.add("selected");
        button.querySelector(".option-state").textContent = "•";
      }
    });

    el.quizCard.classList.add("is-answered");
    el.feedback.hidden = false;
    el.feedback.className = "feedback pending";
    el.feedbackIcon.textContent = isTimeout ? "!" : "…";
    el.feedbackTitle.textContent = isTimeout
      ? t("Sin respuesta", "No answer")
      : t("Respuesta guardada", "Answer saved");
    el.pointsEarned.hidden = true;
    el.feedbackCopy.textContent = t(
      "La corrección y la explicación llegarán al enviar el reto.",
      "The correction and explanation will arrive when you submit the challenge."
    );
    el.explainText.textContent = t(
      "En este modo las respuestas se corrigen al final para no revelar el resultado.",
      "In this mode answers are marked at the end so the result is not revealed."
    );
    el.nextBtn.innerHTML = state.index === state.questions.length - 1
      ? t('Enviar respuestas <span aria-hidden="true">→</span>', 'Submit answers <span aria-hidden="true">→</span>')
      : t('Siguiente <span aria-hidden="true">→</span>', 'Next <span aria-hidden="true">→</span>');
    updateScore();
    updateStreak();
    updateLifelines();
    el.nextBtn.focus({ preventScroll: true });
  }

  async function submitRemoteSession() {
    if (!state.remote || state.remote.submitting || state.remote.submitted) return;
    const remote = state.remote;
    remote.submitting = true;
    el.nextBtn.disabled = true;
    el.nextBtn.textContent = t("Enviando…", "Sending…");

    const endpoint = remote.type === "daily"
      ? "/api/daily/submit"
      : "/api/challenges/" + encodeURIComponent(remote.code) + "/submit";
    const answers = state.questions.map((question, index) =>
      Object.prototype.hasOwnProperty.call(remote.answers, index) ? remote.answers[index] : null
    );
    const duration = Math.max(1000, Date.now() - state.startedAt);

    try {
      const data = await apiFetch(endpoint, {
        method: "POST",
        body: JSON.stringify({
          session_id: remote.sessionId,
          answers: answers,
          duration_ms: duration
        })
      });

      remote.submitted = true;
      remote.submitting = false;
      remote.result = data;
      for (let index = 0; index < state.questions.length; index += 1) {
        const question = state.questions[index];
        const review = data.review[index];
        question.answer = review.answer;
        question.explain = review.explanation;
        const answer = state.answers[index] || {
          question: question,
          selected: null,
          correct: false,
          skipped: false,
          timedOut: true,
          earned: 0
        };
        answer.correct = review.correct;
        answer.selected = review.selected;
        answer.timedOut = review.selected === null;
        state.answers[index] = answer;
      }
      state.correct = data.correct;
      state.wrong = data.total - data.correct;
      state.skipped = 0;
      state.maxStreak = data.max_streak;
      state.score = data.score;
      finishGame();
    } catch (error) {
      remote.submitting = false;
      el.nextBtn.disabled = false;
      el.nextBtn.textContent = t("Reintentar envío", "Retry submission");
      el.feedbackCopy.textContent = error.message + " Puedes reintentar el envío.";
      showToast(error.message);
    }
  }

  function renderRemoteSummary() {
    if (!state.remote || !state.remote.result) {
      el.remoteSummary.hidden = true;
      return;
    }
    const result = state.remote.result;
    const isDaily = state.remote.type === "daily";
    const title = isDaily
      ? t("Reto diario", "Daily challenge")
      : t(
        "Reto de " + (state.remote.challenge ? state.remote.challenge.creator : "un compañero"),
        "Challenge from " + (state.remote.challenge ? state.remote.challenge.creator : "a colleague")
      );
    const rankText = result.rank
      ? t("Puesto #" + result.rank + " de " + (result.attempts || "?"),
          "Rank #" + result.rank + " of " + (result.attempts || "?"))
      : "";
    const rows = (result.leaderboard || []).slice(0, 3).map((entry) => (
      '<div class="remote-summary-row' + (entry.is_me ? " is-me" : "") + '">' +
        '<span>#' + entry.rank + '</span>' +
        '<span>' + escapeHTML(entry.nickname) + (entry.is_me ? t(" · tú", " · you") : "") + '</span>' +
        '<span>' + formatScore(entry.score) + ' pts</span>' +
      '</div>'
    )).join("");

    el.remoteSummary.hidden = false;
    el.remoteSummary.innerHTML = (
      '<div class="remote-summary-head"><strong>' + escapeHTML(title) + '</strong><span>' +
      escapeHTML(rankText) + '</span></div>' +
      (rows ? '<div class="remote-summary-list">' + rows + '</div>' : "")
    );
  }

  function showToast(message) {
    window.clearTimeout(toastTimer);
    el.toast.textContent = message;
    el.toast.classList.add("is-visible");
    toastTimer = window.setTimeout(() => {
      el.toast.classList.remove("is-visible");
    }, 1900);
  }

  function ensureAudio() {
    if (!state.soundOn) return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioCtx) {
      try {
        audioCtx = new AudioContextClass();
      } catch (error) {
        return null;
      }
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function tone(frequency, duration, type, volume, delay) {
    if (!state.soundOn) return;
    const context = ensureAudio();
    if (!context) return;
    try {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = context.currentTime + (delay || 0);
      oscillator.type = type || "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume || 0.03, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.03);
    } catch (error) {
      /* El audio es opcional. */
    }
  }

  function playTone(kind) {
    if (!state.soundOn) return;
    if (kind === "start") {
      tone(392, 0.09, "sine", 0.025, 0);
      tone(523.25, 0.14, "sine", 0.025, 0.08);
    } else if (kind === "correct") {
      tone(523.25, 0.09, "sine", 0.03, 0);
      tone(659.25, 0.09, "sine", 0.03, 0.075);
      tone(783.99, 0.16, "sine", 0.025, 0.15);
    } else if (kind === "wrong") {
      tone(196, 0.12, "triangle", 0.028, 0);
      tone(164.81, 0.18, "triangle", 0.024, 0.1);
    } else if (kind === "pop") {
      tone(659.25, 0.05, "sine", 0.02, 0);
    } else if (kind === "win") {
      [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
        tone(frequency, 0.18, "sine", 0.026, index * 0.09);
      });
    } else if (kind === "lose") {
      tone(329.63, 0.15, "triangle", 0.02, 0);
      tone(261.63, 0.24, "triangle", 0.02, 0.12);
    }
  }

  function renderSound() {
    el.soundBtn.classList.toggle("is-muted", !state.soundOn);
    el.soundBtn.setAttribute("aria-pressed", String(state.soundOn));
    el.soundBtn.setAttribute("aria-label", state.soundOn
      ? t("Sonido: desactivar", "Sound: mute")
      : t("Silencio: activar sonido", "Muted: enable sound"));
    el.soundLabel.textContent = state.soundOn ? t("Sonido", "Sound") : t("Silencio", "Muted");
  }

  function selectMode(mode) {
    if (!MODES[mode] || PLAY_MODES.indexOf(mode) === -1) return;
    state.mode = mode;
    document.querySelectorAll(".mode-option").forEach((button) => {
      const isSelected = button.dataset.mode === mode;
      button.classList.toggle("is-selected", isSelected);
      button.setAttribute("aria-checked", String(isSelected));
    });

    const config = MODES[mode];
    el.startBtnLabel.textContent = isEnglish()
      ? "Start " + config.labelEn.toLowerCase()
      : "Empezar " + config.label.toLowerCase();
    el.bestModeLabel.textContent = isEnglish()
      ? "Best in " + config.labelEn
      : "Récord en " + config.label;
    const best = getBest(mode);
    el.bestValue.textContent = best > 0 ? formatScore(best) + " pts" : "—";
  }

  function showView(name) {
    el.startView.hidden = name !== "start";
    el.gameView.hidden = name !== "game";
    el.resultView.hidden = name !== "result";
    el.progressBtn.hidden = name === "game";
    el.leagueBtn.hidden = !API_ENABLED || name === "game";
    el.langBtn.hidden = name !== "start";
    window.scrollTo({ top: 0, behavior: REDUCED_MOTION ? "auto" : "smooth" });
  }

  function startGame(mode) {
    const config = MODES[mode];
    if (!config || SPECIAL_MODES.indexOf(mode) !== -1 && mode !== "repaso") return false;

    let questions = [];
    if (mode === "repaso") {
      questions = getDueQuestions(config.count);
      if (questions.length === 0) {
        showToast(t("No hay repasos pendientes", "Nothing to review right now"));
        updateProgressUI();
        return false;
      }
    } else {
      questions = pickQuestions(config.count, buildQuestionPool());
      progress.modes[mode] = true;
      saveProgress();
    }

    stopTimer();
    hideConfetti();
    state.mode = mode;
    state.remote = null;
    state.questions = questions.map(prepareQuestion);
    state.index = 0;
    state.score = 0;
    state.correct = 0;
    state.wrong = 0;
    state.skipped = 0;
    state.streak = 0;
    state.maxStreak = 0;
    state.answered = false;
    state.answers = [];
    state.finished = false;
    state.scoreSubmitted = false;
    state.startedAt = Date.now();
    state.lifelines = { fifty: false, time: false, skip: false };
    if (PLAY_MODES.indexOf(mode) !== -1) state.lastPlayMode = mode;

    el.newAchievements.hidden = true;
    el.remoteSummary.hidden = true;
    el.modeBadge.textContent = isEnglish() ? config.labelEn : config.label;
    updateScore();
    updateStreak();
    updateProgressUI();
    showView("game");
    renderQuestion();
    playTone("start");
    return true;
  }

  function startReview() {
    closeModal("progressModal");
    const started = startGame("repaso");
    if (!started) {
      if (!el.resultView.hidden) {
        exitToStart();
      } else {
        updateProgressUI();
      }
    }
  }

  function renderQuestion() {
    const question = state.questions[state.index];
    if (!question) {
      finishGame();
      return;
    }

    const config = MODES[state.mode] || MODES.sprint;
    const category = CATEGORIES[question.cat];
    const isRemote = Boolean(state.remote && !state.remote.submitted);

    state.answered = false;
    state.timerDuration = config.seconds;
    state.timeLeft = config.seconds;

    el.feedback.hidden = true;
    el.feedback.className = "feedback";
    el.feedbackIcon.textContent = "✓";
    el.feedbackTitle.textContent = "";
    el.pointsEarned.textContent = "";
    el.pointsEarned.hidden = true;
    el.feedbackCopy.textContent = "";
    el.explainText.textContent = "";
    el.nextBtn.disabled = false;
    el.lifelines.hidden = isRemote;
    el.quizCard.classList.remove("is-answered");

    el.counter.textContent = (state.index + 1) + " / " + state.questions.length;
    el.progressFill.style.width = ((state.index / state.questions.length) * 100) + "%";

    const boss = isBossQuestion();
    el.quizCard.classList.toggle("is-boss", boss);
    el.bossPill.hidden = !boss;

    el.categoryPill.textContent = categoryLabel(question.cat);
    el.categoryPill.style.setProperty("--cat-color", category.color);
    el.categoryPill.style.setProperty("--cat-tint", category.tint);
    el.diffPill.textContent = t("Dificultad · ", "Difficulty · ") + diffLabel(question.diff);

    el.questionText.textContent = question.q;
    el.options.innerHTML = question.options.map((option, index) => (
      '<button class="option" type="button" data-index="' + index + '">' +
        '<span class="option-letter" aria-hidden="true">' + LETTERS[index] + '</span>' +
        '<span class="option-text">' + escapeHTML(option) + '</span>' +
        '<span class="option-state" aria-hidden="true"></span>' +
      '</button>'
    )).join("");

    updateLifelines();
    updateScore();
    updateStreak();
    renderTimer();
    startTimer(config.seconds);

    if (boss) {
      showToast(t("Pregunta final: puntos dobles", "Final question: double points"));
    }

    window.requestAnimationFrame(() => {
      el.questionText.focus({ preventScroll: true });
    });
  }

  function startTimer(seconds) {
    stopTimer();
    state.timerDuration = seconds;
    state.timeLeft = seconds;
    state.timerStartedAt = performance.now();
    renderTimer();

    state.timerId = window.setInterval(() => {
      if (state.answered) return;
      const elapsed = (performance.now() - state.timerStartedAt) / 1000;
      state.timeLeft = Math.max(0, state.timerDuration - elapsed);
      renderTimer();
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        handleTimeout();
      }
    }, 100);
  }

  function stopTimer() {
    if (state.timerId !== null) {
      window.clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function renderTimer() {
    const ratio = state.timerDuration > 0 ? state.timeLeft / state.timerDuration : 0;
    const percentage = Math.max(0, Math.min(100, ratio * 100));
    el.timerFill.style.width = percentage + "%";

    const seconds = Math.max(0, Math.ceil(state.timeLeft));
    el.timerText.textContent = seconds + "s";

    const low = state.timeLeft <= 5;
    el.timerFill.classList.toggle("is-low", low);
    el.timerText.classList.toggle("is-low", low);
  }

  function updateScore() {
    if (state.remote && !state.remote.submitted) {
      el.scoreValue.textContent = "—";
      return;
    }
    el.scoreValue.textContent = formatScore(state.score);
  }

  function updateStreak() {
    el.streakValue.textContent = state.streak;
    el.streakChip.classList.toggle("is-hot", state.streak >= 2);
    el.streakChip.setAttribute("aria-label", t("Racha actual: " + state.streak, "Current streak: " + state.streak));
  }

  function updateLifelines() {
    el.fiftyBtn.disabled = state.lifelines.fifty || state.answered;
    el.timeBtn.disabled = state.lifelines.time || state.answered;
    el.skipBtn.disabled = state.lifelines.skip || state.answered;
  }

  function isBossQuestion() {
    return !state.remote &&
      state.mode !== "repaso" &&
      state.questions.length > 0 &&
      state.index === state.questions.length - 1;
  }

  function calculatePoints(question, remaining) {
    const base = 100;
    const timeRatio = state.timerDuration > 0 ? Math.max(0, Math.min(1, remaining / state.timerDuration)) : 0;
    const timeBonus = Math.round(timeRatio * 60);
    const streakBonus = Math.min(state.streak, 5) * 20;
    const difficulty = DIFFICULTY_FACTOR[question.diff] || 1;
    const modeMultiplier = MODES[state.mode].multiplier || 1;
    const bossMultiplier = isBossQuestion() ? 2 : 1;
    return Math.round((base + timeBonus + streakBonus) * difficulty * modeMultiplier * bossMultiplier);
  }

  function bumpScore() {
    el.scoreValue.classList.remove("is-bumping");
    void el.scoreValue.offsetWidth;
    el.scoreValue.classList.add("is-bumping");
  }

  function handleTimeout() {
    if (state.answered) return;
    selectAnswer(null, "timeout");
  }

  function selectAnswer(selectedIndex, reason) {
    if (state.answered) return;
    if (state.remote && !state.remote.submitted) {
      handleRemoteAnswer(selectedIndex, reason);
      return;
    }
    state.answered = true;
    stopTimer();

    const question = state.questions[state.index];
    const isTimeout = reason === "timeout";
    const isSkip = reason === "skip";
    const isCorrect = selectedIndex === question.answer;
    let earned = 0;

    if (isCorrect) {
      state.correct += 1;
      state.streak += 1;
      state.maxStreak = Math.max(state.maxStreak, state.streak);
      earned = calculatePoints(question, state.timeLeft);
      state.score += earned;
    } else {
      state.streak = 0;
      if (isSkip) {
        state.skipped += 1;
      } else {
        state.wrong += 1;
      }
    }

    state.answers[state.index] = {
      question: question,
      selected: selectedIndex,
      correct: isCorrect,
      skipped: isSkip,
      timedOut: isTimeout,
      earned: earned
    };

    recordAnswer(question, isCorrect);
    markOptions(question, selectedIndex, isCorrect);
    el.quizCard.classList.add("is-answered");
    renderFeedback(question, selectedIndex, isCorrect, isTimeout, isSkip, earned);
    updateScore();
    updateStreak();
    updateLifelines();
    updateProgressUI();

    if (isCorrect) {
      bumpScore();
      playTone("correct");
    } else if (isSkip || isTimeout) {
      playTone("pop");
    } else {
      playTone("wrong");
    }

    el.nextBtn.focus({ preventScroll: true });

    if (window.innerWidth < 760) {
      window.setTimeout(() => {
        el.feedback.scrollIntoView({ behavior: REDUCED_MOTION ? "auto" : "smooth", block: "nearest" });
      }, 50);
    }
  }

  function markOptions(question, selectedIndex, isCorrect) {
    const buttons = Array.from(el.options.querySelectorAll(".option"));
    buttons.forEach((button, index) => {
      button.disabled = true;
      const stateLabel = button.querySelector(".option-state");

      if (index === question.answer) {
        button.classList.add("correct");
        stateLabel.textContent = "✓";
      } else if (index === selectedIndex && !isCorrect) {
        button.classList.add("wrong");
        stateLabel.textContent = "×";
      }
    });
  }

  function renderFeedback(question, selectedIndex, isCorrect, isTimeout, isSkip, earned) {
    el.feedback.hidden = false;
    el.feedbackTitle.textContent = "";
    el.pointsEarned.textContent = "";
    el.pointsEarned.hidden = true;

    if (isSkip) {
      el.feedback.className = "feedback skip";
      el.feedbackIcon.textContent = "↷";
      el.feedbackTitle.textContent = t("Pregunta saltada", "Question skipped");
      el.feedbackCopy.textContent = t("No suma puntos, pero te llevas la explicación para la próxima.", "No points, but you get the explanation for next time.");
    } else if (isTimeout) {
      el.feedback.className = "feedback wrong";
      el.feedbackIcon.textContent = "!";
      el.feedbackTitle.textContent = t("Se acabó el tiempo", "Time's up");
      el.feedbackCopy.textContent = t("La respuesta correcta era la " + LETTERS[question.answer] + ".", "The correct answer was " + LETTERS[question.answer] + ".");
    } else if (isCorrect) {
      el.feedback.className = "feedback correct";
      el.feedbackIcon.textContent = "✓";
      el.feedbackTitle.textContent = t("¡Correcto!", "Correct!");
      el.feedbackCopy.textContent = t("Buen criterio. Sumas puntos y mantienes la racha.", "Good judgment. You score points and keep the streak.");
      el.pointsEarned.hidden = false;
      el.pointsEarned.textContent = "+" + formatScore(earned) + " pts";
    } else {
      el.feedback.className = "feedback wrong";
      el.feedbackIcon.textContent = "×";
      el.feedbackTitle.textContent = t("No era esa", "Not quite");
      el.feedbackCopy.textContent = t("La respuesta correcta era la " + LETTERS[question.answer] + ".", "The correct answer was " + LETTERS[question.answer] + ".");
      if (selectedIndex === null) {
        el.feedbackCopy.textContent = t("No respondiste a tiempo. La respuesta correcta era la " + LETTERS[question.answer] + ".", "You did not answer in time. The correct answer was " + LETTERS[question.answer] + ".");
      }
    }

    el.explainText.textContent = question.explain;
    el.nextBtn.innerHTML = state.index === state.questions.length - 1
      ? t('Ver resultados <span aria-hidden="true">→</span>', 'View results <span aria-hidden="true">→</span>')
      : t('Siguiente <span aria-hidden="true">→</span>', 'Next <span aria-hidden="true">→</span>');
  }

  function nextQuestion() {
    if (!state.answered || state.finished) return;
    if (state.index >= state.questions.length - 1) {
      if (state.remote && !state.remote.submitted) {
        submitRemoteSession();
      } else {
        finishGame();
      }
      return;
    }
    state.index += 1;
    renderQuestion();
  }

  function useFifty() {
    if (state.answered || state.lifelines.fifty) return;
    const question = state.questions[state.index];
    const buttons = Array.from(el.options.querySelectorAll(".option"));
    const candidates = buttons.filter((button, index) => index !== question.answer && !button.disabled);
    const remove = shuffle(candidates).slice(0, Math.min(2, Math.max(0, candidates.length - 1)));

    remove.forEach((button) => {
      button.classList.add("eliminated");
      button.disabled = true;
    });

    state.lifelines.fifty = true;
    updateLifelines();
    showToast(t("50:50 · dos opciones descartadas", "50:50 · two options removed"));
    playTone("pop");
  }

  function useTime() {
    if (state.answered || state.lifelines.time) return;
    state.lifelines.time = true;
    state.timerDuration += 10;
    state.timeLeft += 10;
    renderTimer();
    updateLifelines();
    showToast(t("+10 segundos añadidos", "+10 seconds added"));
    playTone("pop");
  }

  function useSkip() {
    if (state.answered || state.lifelines.skip) return;
    state.lifelines.skip = true;
    selectAnswer(null, "skip");
  }

  function rankFor(percentage) {
    if (percentage === 100) {
      return {
        title: "Cuadre perfecto",
        titleEn: "Perfect balance",
        message: "Debe y haber en perfecta armonía. Tienes el PGC en la cabeza y no se te escapa un asiento.",
        messageEn: "Debits and credits in perfect harmony. You know the PGC inside out and no entry escapes you."
      };
    }
    if (percentage >= 90) {
      return {
        title: "Maestro del PGC",
        titleEn: "PGC master",
        message: "Nivel de controller. Te mueves por la contabilidad española con soltura y criterio.",
        messageEn: "Controller level. You move through Spanish accounting with confidence and good judgment."
      };
    }
    if (percentage >= 75) {
      return {
        title: "Técnico contable",
        titleEn: "Accounting technician",
        message: "Base sólida. Repasa los detalles que se te han escapado y el siguiente cuadre es tuyo.",
        messageEn: "Solid foundation. Review the details you missed and the next balance is yours."
      };
    }
    if (percentage >= 60) {
      return {
        title: "Auxiliar prometedor",
        titleEn: "Promising assistant",
        message: "Vas por buen camino. Las explicaciones de esta partida son tu mejor asiento de ajuste.",
        messageEn: "You are on the right track. The explanations in this game are your best adjusting entry."
      };
    }
    if (percentage >= 40) {
      return {
        title: "Aprendiz de asientos",
        titleEn: "Entry apprentice",
        message: "Ya distingues el debe del haber. Toca repasar los fundamentos y volver a intentarlo.",
        messageEn: "You can tell debits from credits. Time to review the basics and try again."
      };
    }
    return {
      title: "Primera toma de contacto",
      titleEn: "First contact",
      message: "Todo gran balance empieza con un primer asiento. Lee las explicaciones y dale otra vuelta.",
      messageEn: "Every great balance sheet starts with a first entry. Read the explanations and go again."
    };
  }

  function finishGame() {
    stopTimer();
    state.finished = true;

    const isReview = state.mode === "repaso";
    const isRemote = Boolean(state.remote && state.remote.submitted);
    const isSpecial = isReview || isRemote;
    const total = state.questions.length;
    const percentage = total > 0 ? Math.round((state.correct / total) * 100) : 0;
    const rank = rankFor(percentage);
    const elapsed = Math.max(1, Math.round((Date.now() - state.startedAt) / 1000));
    const minutes = Math.floor(elapsed / 60);
    const seconds = String(elapsed % 60).padStart(2, "0");

    progress.sessions += 1;
    if (isReview) progress.reviewSessions += 1;
    progress.maxStreak = Math.max(progress.maxStreak, state.maxStreak);
    progress.lastPlayed = Date.now();
    const xpGain = Math.max(10, Math.round(state.correct * 10 + percentage * 1.5 + (percentage === 100 ? 50 : 0)));
    progress.xp = (Number(progress.xp) || 0) + xpGain;
    saveProgress();

    el.resultPct.textContent = percentage + "%";
    el.resultRing.style.setProperty("--pct", percentage);
    el.resultRank.textContent = isEnglish() ? rank.titleEn : rank.title;
    el.resultMsg.textContent = isEnglish() ? rank.messageEn : rank.message;

    let isRecord = false;
    if (!isSpecial) {
      const previousBest = getBest(state.mode);
      isRecord = state.score > previousBest;
      if (isRecord) setBest(state.mode, state.score);
    }
    el.newRecord.hidden = !isRecord;

    const level = levelInfo(progress.xp);
    el.xpEarned.hidden = false;
    el.xpEarned.textContent = "+" + formatScore(xpGain) + " XP · " +
      (level.next ? t("Nv. " + level.level, "Lv. " + level.level) : t("Nivel máximo", "Max level"));

    const stats = [
      [t("Puntos", "Points"), formatScore(state.score)],
      [t("Aciertos", "Correct"), state.correct + "/" + total],
      [t("Fallos", "Wrong"), String(state.wrong)],
      [t("Saltadas", "Skipped"), String(state.skipped)],
      [t("Racha máx.", "Best streak"), String(state.maxStreak)],
      [t("Tiempo", "Time"), minutes + ":" + seconds]
    ];
    el.resultStats.innerHTML = stats.map((stat) => (
      '<div class="stat"><strong>' + stat[1] + '</strong><span>' + stat[0] + '</span></div>'
    )).join("");

    const unlocked = evaluateAchievements({
      mode: state.mode,
      total: total,
      percentage: percentage,
      maxStreak: state.maxStreak,
      usedAnyLifeline: Object.values(state.lifelines).some(Boolean)
    });

    el.replayBtn.textContent = isReview
      ? t("Repasar otra vez", "Review again")
      : (isRemote ? t("Volver al inicio", "Back to start") : t("Jugar otra vez", "Play again"));
    renderRemoteSummary();
    renderNewAchievements(unlocked);
    updateResultApiButtons();
    updateProgressUI();
    renderLevel();
    if (!isSpecial) selectMode(state.mode);
    showView("result");

    if (isRemote && state.remote.type === "daily") {
      refreshDailyStatus();
    }

    if (percentage >= 70 && !REDUCED_MOTION) {
      launchConfetti();
    }
    playTone(percentage >= 70 ? "win" : "lose");
  }

  function renderReview() {
    const failed = state.answers.filter((answer) => answer && !answer.correct);
    const total = state.questions.length;

    el.reviewCount.textContent = failed.length === 0
      ? t("Sin fallos", "No mistakes")
      : t(failed.length + " de " + total, failed.length + " of " + total);

    if (failed.length === 0) {
      el.reviewList.innerHTML = (
        '<div class="review-perfect"><span aria-hidden="true">✓</span>' +
        '<div>' + t(
          "Pleno al " + (total > 0 ? "100" : "0") + "%. No hay nada que repasar: esta partida ha cuadrado a la primera.",
          "Perfect " + (total > 0 ? "100" : "0") + "%. Nothing to review: this game balanced first time."
        ) + '</div></div>'
      );
      return;
    }

    el.reviewList.innerHTML = failed.map((answer) => {
      let yourAnswer = t("Sin responder", "No answer");
      if (answer.skipped) {
        yourAnswer = t("Saltada", "Skipped");
      } else if (!answer.timedOut && answer.selected !== null) {
        yourAnswer = LETTERS[answer.selected] + ". " + answer.question.options[answer.selected];
      }

      return (
        '<details class="review-item">' +
          '<summary>' +
            '<span class="review-status" aria-hidden="true">×</span>' +
            '<span>' + escapeHTML(answer.question.q) + '</span>' +
            '<span class="review-cat">' + escapeHTML(categoryLabel(answer.question.cat, true)) + '</span>' +
          '</summary>' +
          '<div class="review-body">' +
            '<div class="review-answer"><span>' + t("Tu respuesta", "Your answer") + '</span><div>' + escapeHTML(yourAnswer) + '</div></div>' +
            '<div class="review-answer correct"><span>' + t("Correcta", "Correct") + '</span><div>' +
              escapeHTML(LETTERS[answer.question.answer] + ". " + answer.question.options[answer.question.answer]) +
            '</div></div>' +
            '<p>' + escapeHTML(answer.question.explain) + '</p>' +
          '</div>' +
        '</details>'
      );
    }).join("");
  }

  function shareMessage() {
    const total = state.questions.length;
    const percentage = total > 0 ? Math.round((state.correct / total) * 100) : 0;
    if (isEnglish()) {
      return "I scored " + formatScore(state.score) + " points (" + percentage +
        "% correct) in CUADRA, the Spanish accounting game. Can you beat me? " + GAME_URL;
    }
    return "He sacado " + formatScore(state.score) + " puntos (" + percentage +
      "% de aciertos) en CUADRA, el juego de contabilidad española. ¿Puedes superarme? " + GAME_URL;
  }

  function roundedRect(context, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + width, y, x + width, y + height, r);
    context.arcTo(x + width, y + height, x, y + height, r);
    context.arcTo(x, y + height, x, y, r);
    context.arcTo(x, y, x + width, y, r);
    context.closePath();
  }

  function drawFittedText(context, text, x, y, maxWidth, maxSize, minSize, weight, family) {
    let size = maxSize;
    do {
      context.font = weight + " " + size + "px " + family;
      size -= 2;
    } while (context.measureText(text).width > maxWidth && size >= minSize);
    context.fillText(text, x, y);
  }

  function createShareCard() {
    return new Promise((resolve, reject) => {
      try {
        const width = 1200;
        const height = 630;
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Canvas no disponible"));
          return;
        }

        const total = state.questions.length;
        const percentage = total > 0 ? Math.round((state.correct / total) * 100) : 0;
        const rank = rankFor(percentage);
        const display = "Georgia, 'Iowan Old Style', 'Palatino Linotype', serif";
        const sans = "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
        const mono = "'SFMono-Regular', Consolas, 'Liberation Mono', monospace";

        context.fillStyle = "#f7f3e9";
        context.fillRect(0, 0, width, height);
        context.strokeStyle = "rgba(12, 59, 50, .055)";
        context.lineWidth = 1;
        for (let y = 132; y < height; y += 42) {
          context.beginPath();
          context.moveTo(0, y + 0.5);
          context.lineTo(width, y + 0.5);
          context.stroke();
        }

        context.fillStyle = "#0c3b32";
        context.fillRect(0, 0, width, 100);
        context.fillStyle = "#bd1f35";
        context.fillRect(0, 100, 400, 5);
        context.fillStyle = "#9c6208";
        context.fillRect(400, 100, 400, 5);
        context.fillStyle = "#f7f3e9";
        context.fillRect(800, 100, 400, 5);

        context.textAlign = "left";
        context.fillStyle = "#ffffff";
        context.font = "800 31px " + sans;
        context.fillText("CUADRA.", 64, 56);
        context.fillStyle = "rgba(255,255,255,.62)";
        context.font = "700 11px " + sans;
        context.fillText("CONTABILIDAD ESPAÑOLA", 64, 78);
        context.textAlign = "right";
        context.fillStyle = "rgba(255,255,255,.72)";
        context.font = "700 12px " + mono;
        context.fillText("PGC 2007", 1136, 58);

        context.textAlign = "left";
        context.fillStyle = "#5f6c65";
        context.font = "800 14px " + sans;
        context.fillText(t("RESULTADO DE LA PARTIDA", "GAME RESULT"), 64, 164);

        context.fillStyle = "#15221e";
        context.font = "600 105px " + display;
        context.fillText(formatScore(state.score), 62, 284);
        context.fillStyle = "#5f6c65";
        context.font = "800 14px " + sans;
        context.fillText(t("PUNTOS", "POINTS"), 66, 310);

        context.fillStyle = "#bd1f35";
        drawFittedText(context, isEnglish() ? rank.titleEn : rank.title, 64, 382, 650, 44, 24, "600", display);

        context.fillStyle = "#35443e";
        context.font = "700 15px " + sans;
        const date = new Date().toLocaleDateString(isEnglish() ? "en-GB" : "es-ES", { day: "2-digit", month: "long", year: "numeric" });
        context.fillText(modeLabel(state.mode).toUpperCase() + " · " + date.toUpperCase(), 64, 442);

        context.strokeStyle = "rgba(21, 34, 30, .16)";
        context.beginPath();
        context.moveTo(64, 474);
        context.lineTo(714, 474);
        context.stroke();

        context.fillStyle = "#5f6c65";
        context.font = "700 12px " + sans;
        context.fillText(t("ACIERTOS", "CORRECT"), 64, 504);
        context.fillText(t("RACHA MÁX.", "BEST STREAK"), 244, 504);
        context.fillText(t("LOGROS", "BADGES"), 444, 504);
        context.fillStyle = "#15221e";
        context.font = "700 22px " + mono;
        context.fillText(state.correct + "/" + total, 64, 532);
        context.fillText(String(state.maxStreak), 244, 532);
        context.fillText(String(Object.keys(progress.achievements).length), 444, 532);

        const cx = 936;
        const cy = 292;
        const radius = 132;
        context.lineWidth = 24;
        context.strokeStyle = "#e9e0d0";
        context.beginPath();
        context.arc(cx, cy, radius, 0, Math.PI * 2);
        context.stroke();
        context.strokeStyle = "#0c3b32";
        context.lineCap = "round";
        context.beginPath();
        context.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * percentage) / 100);
        context.stroke();
        context.lineCap = "butt";

        context.textAlign = "center";
        context.fillStyle = "#15221e";
        context.font = "600 64px " + display;
        context.fillText(percentage + "%", cx, cy + 18);
        context.fillStyle = "#5f6c65";
        context.font = "800 11px " + sans;
        context.fillText(t("ACIERTOS", "CORRECT"), cx, cy + 46);

        context.fillStyle = "#0c3b32";
        context.fillRect(0, 560, width, 70);
        context.textAlign = "left";
        context.fillStyle = "#ffffff";
        context.font = "800 12px " + sans;
        context.fillText(t("JUEGA TÚ TAMBIÉN", "PLAY TOO"), 64, 588);
        context.fillStyle = "rgba(255,255,255,.72)";
        context.font = "600 16px " + sans;
        context.fillText(GAME_URL.replace("https://", ""), 64, 612);
        context.textAlign = "right";
        context.fillStyle = "rgba(255,255,255,.58)";
        context.font = "700 11px " + mono;
        context.fillText(t("CUADRA · CONTABILIDAD ESPAÑOLA", "CUADRA · SPANISH ACCOUNTING"), 1136, 608);

        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("No se pudo crear la imagen"));
        }, "image/png");
      } catch (error) {
        reject(error);
      }
    });
  }

  function openSharePreview(blob, text) {
    if (shareObjectUrl) URL.revokeObjectURL(shareObjectUrl);
    shareBlob = blob;
    shareTextValue = text;
    shareObjectUrl = URL.createObjectURL(blob);
    el.shareImage.src = shareObjectUrl;
    el.downloadCard.href = shareObjectUrl;
    openModal("shareModal");
  }

  async function shareResult() {
    if (!state.finished) return;
    const originalLabel = el.shareBtn.textContent;
    el.shareBtn.disabled = true;
    el.shareBtn.textContent = "Generando…";

    try {
      const blob = await createShareCard();
      const text = shareMessage();
      const file = typeof File !== "undefined"
        ? new File([blob], "cuadra-resultado.png", { type: "image/png" })
        : null;

      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ title: "CUADRA", text: text, files: [file] });
          return;
        } catch (error) {
          if (error && error.name === "AbortError") return;
        }
      }

      openSharePreview(blob, text);
    } catch (error) {
      showToast(t("No se pudo generar la tarjeta", "Could not generate the card"));
    } finally {
      el.shareBtn.disabled = false;
      el.shareBtn.textContent = originalLabel;
    }
  }

  function copyShareText() {
    const text = shareTextValue || shareMessage();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => showToast(t("Texto copiado. Ya puedes pegarlo en Slack.", "Text copied. You can now paste it into Slack.")))
        .catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand("copy");
      showToast(t("Texto copiado. Ya puedes pegarlo en Slack.", "Text copied. You can now paste it into Slack."));
    } catch (error) {
      showToast(t("No se pudo copiar automáticamente", "Could not copy automatically"));
    }
    textarea.remove();
  }

  function openProgressModal() {
    renderProgressModal();
    openModal("progressModal");
  }

  function exitToStart() {
    stopTimer();
    hideConfetti();
    state.finished = true;
    state.answered = false;
    state.questions = [];
    state.remote = null;
    state.scoreSubmitted = false;
    el.remoteSummary.hidden = true;
    const fallbackMode = SPECIAL_MODES.indexOf(state.mode) !== -1
      ? state.lastPlayMode
      : state.mode;
    state.mode = fallbackMode;
    showView("start");
    selectMode(fallbackMode);
    updateProgressUI();
    updateApiUi();
    if (API_ENABLED) refreshDailyStatus();
  }

  function launchConfetti() {
    const canvas = el.confetti;
    const context = canvas.getContext("2d");
    if (!context) return;

    confettiToken += 1;
    const token = confettiToken;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    canvas.hidden = false;

    const colors = ["#bd1f35", "#c88a1a", "#0c3b32", "#1b6b57", "#f4e2b6", "#265d8a"];
    const particles = Array.from({ length: 130 }, () => ({
      x: Math.random() * width,
      y: -20 - Math.random() * height * 0.4,
      vx: (Math.random() - 0.5) * 2.6,
      vy: 2 + Math.random() * 3.8,
      size: 5 + Math.random() * 8,
      rotation: Math.random() * Math.PI,
      rotationSpeed: (Math.random() - 0.5) * 0.22,
      color: colors[Math.floor(Math.random() * colors.length)],
      round: Math.random() > 0.7
    }));

    const started = performance.now();

    function frame(now) {
      if (token !== confettiToken) return;
      const elapsed = now - started;
      context.clearRect(0, 0, width, height);

      particles.forEach((particle) => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.vy += 0.025;
        particle.rotation += particle.rotationSpeed;

        context.save();
        context.translate(particle.x, particle.y);
        context.rotate(particle.rotation);
        context.fillStyle = particle.color;
        if (particle.round) {
          context.beginPath();
          context.arc(0, 0, particle.size / 2, 0, Math.PI * 2);
          context.fill();
        } else {
          context.fillRect(-particle.size / 2, -particle.size / 3, particle.size, particle.size / 1.7);
        }
        context.restore();
      });

      if (elapsed < 4600) {
        window.requestAnimationFrame(frame);
      } else {
        hideConfetti();
      }
    }

    window.requestAnimationFrame(frame);
  }

  function hideConfetti() {
    confettiToken += 1;
    el.confetti.hidden = true;
    const context = el.confetti.getContext("2d");
    if (context) context.clearRect(0, 0, el.confetti.width, el.confetti.height);
  }

  function bindEvents() {
    document.querySelectorAll(".mode-option").forEach((button) => {
      button.addEventListener("click", () => selectMode(button.dataset.mode));
    });

    el.modes.addEventListener("keydown", (event) => {
      if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const current = PLAY_MODES.indexOf(state.mode);
      const direction = (event.key === "ArrowDown" || event.key === "ArrowRight") ? 1 : -1;
      const next = PLAY_MODES[(current + direction + PLAY_MODES.length) % PLAY_MODES.length];
      selectMode(next);
      const nextButton = document.querySelector('.mode-option[data-mode="' + next + '"]');
      if (nextButton) nextButton.focus();
    });

    el.startBtn.addEventListener("click", () => startGame(state.mode));
    el.backBtn.addEventListener("click", exitToStart);
    el.nextBtn.addEventListener("click", nextQuestion);
    el.fiftyBtn.addEventListener("click", useFifty);
    el.timeBtn.addEventListener("click", useTime);
    el.skipBtn.addEventListener("click", useSkip);
    el.replayBtn.addEventListener("click", () => {
      if (state.mode === "repaso") startReview();
      else if (SPECIAL_MODES.indexOf(state.mode) !== -1) exitToStart();
      else startGame(state.mode);
    });
    el.changeModeBtn.addEventListener("click", exitToStart);
    el.progressBtn.addEventListener("click", openProgressModal);
    el.resultProgressBtn.addEventListener("click", openProgressModal);
    el.shareBtn.addEventListener("click", shareResult);
    el.copyResultBtn.addEventListener("click", copyShareText);
    el.langBtn.addEventListener("click", () => setLanguage(isEnglish() ? "es" : "en"));
    el.leagueBtn.addEventListener("click", () => openLeagueModal("normal"));
    el.dailyCard.addEventListener("click", startDaily);
    el.submitScoreBtn.addEventListener("click", submitScore);
    el.createChallengeBtn.addEventListener("click", createChallenge);
    el.createChallengeBtnModal.addEventListener("click", createChallenge);
    el.acceptChallengeBtn.addEventListener("click", acceptChallenge);
    el.copyInviteBtn.addEventListener("click", copyInvite);
    el.playerForm.addEventListener("submit", handlePlayerSubmit);

    el.leaguePeriods.addEventListener("click", (event) => {
      const button = event.target.closest("[data-league-period]");
      if (!button) return;
      state.league.period = button.dataset.leaguePeriod;
      setLeagueControls();
      loadLeague();
    });

    el.leagueModes.addEventListener("click", (event) => {
      const button = event.target.closest("[data-league-mode]");
      if (!button) return;
      state.league.mode = button.dataset.leagueMode;
      setLeagueControls();
      loadLeague();
    });

    document.addEventListener("click", (event) => {
      const closer = event.target.closest("[data-close-modal]");
      if (!closer) return;
      closeModal(closer.getAttribute("data-close-modal"));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      document.querySelectorAll(".modal:not([hidden])").forEach((modal) => {
        closeModal(modal.id);
      });
    });

    el.soundBtn.addEventListener("click", () => {
      state.soundOn = !state.soundOn;
      storageSet("cuadra-sound", state.soundOn ? "on" : "off");
      renderSound();
      if (state.soundOn) playTone("pop");
    });

    el.options.addEventListener("click", (event) => {
      const button = event.target.closest(".option");
      if (!button || button.disabled || state.answered) return;
      selectAnswer(Number(button.dataset.index), "click");
    });

    document.addEventListener("keydown", (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (el.gameView.hidden || state.answered) return;

      const number = Number(event.key);
      if (number >= 1 && number <= 4) {
        const button = el.options.querySelector('.option[data-index="' + (number - 1) + '"]');
        if (button && !button.disabled) {
          event.preventDefault();
          selectAnswer(number - 1, "key");
        }
      }
    });
  }

  state.soundOn = storageGet("cuadra-sound", "on") !== "off";
  const initialParams = new URLSearchParams(window.location.search);
  const requestedLang = initialParams.get("lang");
  currentLang = requestedLang === "en" || requestedLang === "es"
    ? requestedLang
    : (storageGet(LANG_KEY, "es") === "en" ? "en" : "es");
  if (requestedLang === "en" || requestedLang === "es") storageSet(LANG_KEY, currentLang);
  state.player = loadPlayer();
  applyStaticLanguage();
  bindEvents();
  renderSound();
  selectMode("sprint");
  updateProgressUI();
  updateApiUi();
  if (API_ENABLED) {
    refreshDailyStatus();
    openChallengeFromUrl();
    if (new URLSearchParams(window.location.search).get("daily") === "1") {
      window.setTimeout(startDaily, 350);
    }
  }
})();
