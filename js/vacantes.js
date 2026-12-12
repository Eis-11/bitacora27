/* Vacantes (rediseño 2026-12): Explorar · Mi seguimiento · Pagos · Habilidades · Fuentes.
 * Datos: window.VACANTES (data/vacantes.js). Estado del usuario en localStorage.
 * Integración con Claude: cada vacante genera prompts listos (claude.ai/new?q=…) y la vista exporta CSV / resumen.
 * Expone window.VAC_APP para extras.js (riel, respaldo) y window.SKILLS para el plan (Mi día). */
(function () {
  "use strict";
  const UI = window.UI, esc = UI.esc, safeUrl = UI.safeUrl, D = UI.d;
  const LS = {
    VAC: "dt2027_vacantes_estado", NOTES: "dt2027_vacantes_notas", SEEN: "dt2027_vacantes_vistas",
    META: "dt2027_vacantes_meta", SKILL: "dt2027_vacantes_skills", PERFIL: "dt2027_vacantes_perfil", VIEW: "dt2027_vacantes_vista"
  };
  const VAC = window.VACANTES || { items: [], searchLog: [], lastUpdated: "—" };
  const PORTALES = window.PORTALES_VACANTES || [];

  const ESTADOS = {
    none: { label: "Sin postular", cls: "" },
    saved: { label: "Me interesa", cls: "chip-warn" },
    applied: { label: "Postulado", cls: "chip-accent" },
    interview: { label: "Entrevista", cls: "chip-accent" },
    offer: { label: "¡Aceptado!", cls: "chip-ok" },
    rejected: { label: "Descartada", cls: "chip-bad" }
  };
  const ENCAJE = { alto: ["Encaje alto", "var(--ok)", 3], medio: ["Encaje medio", "var(--warn)", 2], bajo: ["Encaje bajo", "var(--muted)", 1] };

  /* ───────── Clasificación automática ───────── */
  const CATS = [
    ["dev", "Desarrollo", /desarroll|software|programa|developer|frontend|backend|full ?stack|\bjava\b|\.net|c#|\bweb\b|aplicaciones|\bsde\b|android|\bios\b|swift|salesforce/i],
    ["datos", "Datos y BI", /datos|\bdata\b|power bi|\bbi\b|analytics|anal[ií]tic|\bsql\b|dashboard|kpi|inteligencia de negocios|business intelligence|excel/i],
    ["soporte", "Soporte e infraestructura", /soporte|help ?desk|service desk|mesa de ayuda|infraestructura|redes|\bnoc\b|telecom/i],
    ["qa", "QA y pruebas", /\bqa\b|tester|testing|pruebas|calidad de software/i],
    ["ia", "IA y automatización", /\bia\b|\bai\b|inteligencia artificial|machine learning|automatiz|\brpa\b|power automate|power apps|agentes/i],
    ["cloud", "Cloud y DevOps", /cloud|nube|\baws\b|azure|\bgcp\b|devops|docker|kubernetes/i],
    ["ciber", "Ciberseguridad", /ciber|cyber|seguridad de la informaci|\bsoc\b|pentest/i]
  ];
  // Nombres compartidos con tools/sprint_vacantes.mjs (campo skills de cada día del plan).
  const SKILLS = [
    ["C#/.NET", /c#|\.net|asp\.net/i], ["Java", /\bjava\b|spring/i], ["Python", /python|pandas/i],
    ["JavaScript", /javascript|\bjs\b|react|angular|frontend|typescript/i], ["SQL", /\bsql\b|bases? de datos|base de datos/i],
    ["Excel", /excel/i], ["Power BI", /power bi|\bbi\b|dashboard|tablero|kpi/i], ["Power Platform", /power apps|power automate|power platform/i],
    ["Git", /\bgit\b|github/i], ["Docker", /docker|contenedor/i], ["Cloud (AWS/Azure)", /cloud|nube|\baws\b|azure|\bgcp\b/i],
    ["Testing/QA", /\bqa\b|tester|testing|pruebas/i], ["Soporte/Redes", /soporte|redes|help ?desk|service desk|windows|mesa de ayuda/i],
    ["Ciberseguridad", /ciber|cyber|seguridad/i], ["IA/Automatización", /\bia\b|inteligencia artificial|automatiz|\brpa\b|machine learning|\bai\b/i],
    ["Inglés", /ingl[eé]s|english|biling/i], ["SAP", /\bsap\b/i]
  ];
  window.SKILLS = SKILLS.map(([n]) => n);
  const NIVEL = ["No lo he visto", "Básico", "Lo he practicado", "Sólido"];

  const txt = (v) => [v.titulo, v.requisitos, (v.stack || []).join(" "), v.nota].join(" ");
  const memo = new Map();
  function info(v) {
    if (memo.has(v.id)) return memo.get(v.id);
    const t = txt(v);
    const cats = CATS.filter(([, , r]) => r.test(t)).map(([k]) => k);
    const r = { cats: cats.length ? cats : ["otras"], skills: SKILLS.filter(([, r2]) => r2.test(t)).map(([n]) => n), pago: pagoMes(v) };
    memo.set(v.id, r);
    return r;
  }
  function pagoMes(v) {
    const s = String(v.pago || "");
    const nums = [...s.matchAll(/\$\s?([\d,]+(?:\.\d+)?)/g)].map((m) => parseFloat(m[1].replace(/,/g, ""))).filter((n) => n >= 100);
    if (!nums.length) return null;
    const f = /semana/i.test(s) ? 4.33 : /quincena/i.test(s) ? 2 : 1;
    const min = Math.min(...nums.slice(0, 2)) * f, max = Math.max(...nums.slice(0, 2)) * f;
    return { min, max, mid: (min + max) / 2, semanal: f !== 1 };
  }
  const money = (n) => "$" + Math.round(n).toLocaleString("es-MX");
  const esRemota = (v) => /remot|home office|desde casa|híbrid|hibrid/i.test(`${v.modalidad} ${v.region}`);
  const es100Remota = (v) => /remot|home office|desde casa/i.test(`${v.modalidad} ${v.region}`) && !/h[ií]brid|presencial/i.test(v.modalidad);
  const catName = (k) => (CATS.find((c) => c[0] === k) || [k, "Otras"])[1];

  /* ───────── Estado ───────── */
  let vacState = UI.load(LS.VAC, {});
  let vacNotes = UI.load(LS.NOTES, {});
  let meta = UI.load(LS.META, {}); // { id: { applied: "2026-12-12", fav: true } }
  let nivel = UI.load(LS.SKILL, {}); // { "SQL": 2 }
  let perfil = UI.load(LS.PERFIL, "");
  const seenBefore = new Set(UI.load(LS.SEEN, null) || []);
  const firstVisit = UI.load(LS.SEEN, null) === null;
  const isNew = (v) => !firstVisit && !seenBefore.has(v.id);
  const est = (v) => vacState[v.id] || "none";
  const open = () => VAC.items.filter((v) => v.verificacion !== "cerrada");

  const DEF = { q: "", cat: "all", region: "all", modo: "all", pago: "all", estado: "all", encaje: "all", top: false, cerradas: false, descartadas: false, skill: "all", orden: "match" };
  const vf = { ...DEF };
  let tab = "explorar";
  let vista = UI.load(LS.VIEW, "tarjetas");

  /* Coincidencia: encaje de la vacante (curado a mano) + cuánto de lo que pide ya dominas. */
  function match(v) {
    const sk = info(v).skills.filter((s) => s !== "Inglés");
    const base = (ENCAJE[v.encaje] || ENCAJE.bajo)[2] * 18; // 18 · 36 · 54
    const cov = sk.length ? sk.reduce((a, s) => a + Math.min(3, nivel[s] || 0) / 3, 0) / sk.length : 0.5;
    const ingles = info(v).skills.includes("Inglés") ? ((nivel["Inglés"] || 0) >= 2 ? 4 : -6) : 4;
    return Math.max(5, Math.min(99, Math.round(base + cov * 36 + ingles + (info(v).pago ? 3 : 0))));
  }
  const vence = (v) => (v.vence ? D.diff(D.today(), v.vence) : null);

  function setEstado(id, val) {
    vacState[id] = val; UI.save(LS.VAC, vacState);
    if (["applied", "interview", "offer"].includes(val) && !meta[id]?.applied) { meta[id] = { ...(meta[id] || {}), applied: D.today() }; UI.save(LS.META, meta); }
    window.dispatchEvent(new CustomEvent("dt-data"));
  }

  /* ───────── Integración con Claude ───────── */
  const perfilTexto = () => {
    const sk = SKILLS.map(([n]) => n).filter((n) => nivel[n] != null).map((n) => `${n}: ${NIVEL[nivel[n]]}`).join("; ");
    return `Soy estudiante de Ingeniería en Sistemas Computacionales (ISC) y busco prácticas/residencia profesional de enero a junio de 2027 en México.${perfil ? `\nMi perfil: ${perfil}` : ""}${sk ? `\nMis habilidades (autoevaluación): ${sk}.` : ""}`;
  };
  const vacTexto = (v) => `Vacante: ${v.titulo}\nEmpresa: ${v.empresa}\nUbicación: ${v.ciudad} (${v.modalidad})\nPago: ${v.pago}\nRequisitos: ${v.requisitos}\nStack: ${(v.stack || []).join(", ")}\nLink: ${v.url}${v.nota ? `\nNota: ${v.nota}` : ""}`;
  const PROMPTS = {
    encajo: ["¿Encajo?", (v) => `${perfilTexto()}\n\n${vacTexto(v)}\n\nDime con honestidad qué tan bien encajo (0–100) y por qué, qué me falta, y qué puedo aprender o mostrar en las próximas 2 semanas para subir mis posibilidades. Termina con una recomendación: postular ya, postular después de preparar X, o no postular.`],
    cv: ["Adaptar mi CV", (v) => `${perfilTexto()}\n\n${vacTexto(v)}\n\nAyúdame a adaptar mi CV a esta vacante: qué palabras clave usar, qué proyecto poner primero y cómo redactar 3 viñetas de logros (verbo + qué + resultado). Pregúntame lo que necesites saber de mi CV actual antes de escribir.`],
    mensaje: ["Mensaje al reclutador", (v) => `${perfilTexto()}\n\n${vacTexto(v)}\n\nEscribe dos versiones de un mensaje corto (máx. 90 palabras) para el reclutador: una para LinkedIn y otra para correo. Profesional, cálido, sin exagerar, mencionando un proyecto mío relevante y mi disponibilidad de enero a junio de 2027.`],
    entrevista: ["Preparar entrevista", (v) => `${perfilTexto()}\n\n${vacTexto(v)}\n\nHazme un simulacro de entrevista para esta vacante: una pregunta a la vez (técnicas y de comportamiento), espera mi respuesta, califícala del 1 al 5 y dime cómo mejorarla. Empieza con «Cuéntame de ti».`],
    seguimiento: ["Correo de seguimiento", (v) => `${perfilTexto()}\n\n${vacTexto(v)}\n\nPostulé ${meta[v.id]?.applied ? `el ${meta[v.id].applied}` : "hace unos días"} y no he tenido respuesta. Escribe un correo de seguimiento breve y educado (máx. 80 palabras) para preguntar por el estatus.`]
  };
  function askClaude(prompt) {
    UI.copy(prompt);
    const url = "https://claude.ai/new?q=" + encodeURIComponent(prompt.length > 6000 ? prompt.slice(0, 6000) : prompt);
    window.open(url, "_blank", "noopener");
  }
  window.ASK_CLAUDE = askClaude;

  function resumenBusqueda() {
    const o = open();
    const by = (s) => VAC.items.filter((v) => est(v) === s);
    const linea = (v) => `- ${v.empresa} — ${v.titulo} (${v.ciudad}; ${v.pago})${meta[v.id]?.applied ? `; postulé ${meta[v.id].applied}` : ""}`;
    const top = o.filter((v) => est(v) === "none").sort((a, b) => match(b) - match(a)).slice(0, 10);
    return `${perfilTexto()}\n\nEstado de mi búsqueda de prácticas (${D.today()}):\n- ${o.length} vacantes abiertas en mi lista, ${o.filter((v) => info(v).pago).length} con pago publicado.\n\nMe interesan:\n${by("saved").map(linea).join("\n") || "- (ninguna)"}\n\nPostulado:\n${by("applied").map(linea).join("\n") || "- (ninguna)"}\n\nEn entrevista:\n${by("interview").map(linea).join("\n") || "- (ninguna)"}\n\nCandidatas con mejor coincidencia que aún no postulo:\n${top.map(linea).join("\n")}\n\nCon esto: 1) dime a cuáles 5 debería postular esta semana y por qué, 2) qué seguimientos debo hacer, 3) qué habilidad me conviene reforzar primero.`;
  }

  function csv() {
    const cols = ["id", "empresa", "puesto", "ciudad", "region", "modalidad", "remota", "pago_texto", "pago_mes", "categoria", "habilidades", "encaje", "coincidencia", "estado", "postulado", "fuente", "url", "encontrada", "cerrada"];
    const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
    const rows = VAC.items.map((v) => { const i = info(v); return [v.id, v.empresa, v.titulo, v.ciudad, v.region, v.modalidad, esRemota(v) ? 1 : 0, v.pago, i.pago ? Math.round(i.pago.mid) : "", catName(i.cats[0]), i.skills.join("|"), v.encaje, match(v), ESTADOS[est(v)].label, meta[v.id]?.applied || "", v.fuente, v.url, v.encontrada, v.verificacion === "cerrada" ? 1 : 0].map(q).join(","); });
    UI.download(`vacantes_${D.today()}.csv`, "﻿" + [cols.join(","), ...rows].join("\n"), "text/csv");
    UI.toast("CSV descargado");
  }

  /* ───────── Filtro ───────── */
  function filtered() {
    const q = vf.q.trim().toLowerCase();
    const items = VAC.items.filter((v) => {
      const i = info(v), s = est(v);
      if (!vf.cerradas && v.verificacion === "cerrada") return false;
      if (!vf.descartadas && s === "rejected" && vf.estado !== "rejected") return false;
      if (vf.cat !== "all" && !i.cats.includes(vf.cat)) return false;
      if (vf.region !== "all" && v.region !== vf.region) return false;
      if (vf.modo === "remoto" && !esRemota(v)) return false;
      if (vf.modo === "remoto100" && !es100Remota(v)) return false;
      if (vf.modo === "presencial" && esRemota(v)) return false;
      if (vf.pago === "con" && !i.pago) return false;
      if (/^\d+$/.test(vf.pago) && !(i.pago && i.pago.mid >= Number(vf.pago))) return false;
      if (vf.estado !== "all" && s !== vf.estado) return false;
      if (vf.encaje !== "all" && v.encaje !== vf.encaje) return false;
      if (vf.skill !== "all" && !i.skills.includes(vf.skill)) return false;
      if (vf.top && !v.top) return false;
      if (q && !(txt(v) + " " + [v.empresa, v.ciudad, v.region, v.pago, v.modalidad].join(" ")).toLowerCase().includes(q)) return false;
      return true;
    });
    const pm = (v) => info(v).pago?.mid || 0;
    const cmp = {
      match: (a, b) => (isNew(b) - isNew(a)) || (match(b) - match(a)) || (pm(b) - pm(a)),
      pago: (a, b) => (pm(b) - pm(a)) || (match(b) - match(a)),
      reciente: (a, b) => String(b.encontrada).localeCompare(String(a.encontrada)) || (match(b) - match(a)),
      vence: (a, b) => ((vence(a) ?? 9999) - (vence(b) ?? 9999)) || (match(b) - match(a)),
      empresa: (a, b) => a.empresa.localeCompare(b.empresa, "es")
    }[vf.orden] || (() => 0);
    return items.sort(cmp);
  }

  /* ───────── Render principal ───────── */
  const TABS = [["explorar", "Explorar"], ["seguimiento", "Mi seguimiento"], ["pagos", "Pagos"], ["habilidades", "Habilidades"], ["fuentes", "Fuentes"]];

  function shell() {
    const el = document.getElementById("view-vacantes");
    if (!el) return;
    el.innerHTML = `
      ${UI.head("03", "Vacantes", `Prácticas <em>enero–junio 2027</em>`,
        `Última búsqueda: <span class="mono">${esc(VAC.lastUpdated)}</span> · ${VAC.items.length} vacantes registradas. Claude busca nuevas solo todos los días a las 9:00 y 16:00 (con la app de Claude abierta). Las de agregador cambian a diario: abre la fuente antes de postular.`)}
      <div class="flex flex-wrap gap-2">
          <button type="button" class="btn btn-sm" data-act="csv" title="Descarga todas las vacantes con pago mensual, categoría y habilidades (lo usas en el plan de estudio)">⇩ CSV</button>
          <button type="button" class="btn btn-sm" data-act="resumen" title="Copia el estado de tu búsqueda y lo abre en Claude para que te diga a cuáles postular">✦ Claude: ¿a cuáles postulo?</button>
          <button type="button" class="btn btn-sm" data-act="actualizar" title="Copia el comando para que Claude Code busque vacantes nuevas y actualice esta página">↻ Buscar nuevas con Claude</button>
      </div>
      <section id="vacKpis" class="panel grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"></section>
      <nav class="vac-tabs" role="tablist" aria-label="Secciones de vacantes">
        ${TABS.map(([k, l]) => `<button type="button" role="tab" data-vtab="${k}" aria-selected="${k === tab}"><span>${l}</span><span class="tb" id="vtc-${k}"></span></button>`).join("")}
      </nav>
      <div id="vacBody"></div>`;
    el.querySelectorAll("[data-vtab]").forEach((b) => b.addEventListener("click", () => { tab = b.dataset.vtab; el.querySelectorAll("[data-vtab]").forEach((x) => x.setAttribute("aria-selected", String(x === b))); body(); }));
    el.querySelector('[data-act="csv"]').addEventListener("click", csv);
    el.querySelector('[data-act="resumen"]').addEventListener("click", () => askClaude(resumenBusqueda()));
    el.querySelector('[data-act="actualizar"]').addEventListener("click", () => { UI.copy("/actualizar-vacantes"); UI.toast("Copiado: pégalo en Claude Code dentro de la carpeta 2027"); });
    // Delegación: funciona para todas las sub-vistas.
    el.addEventListener("click", onClick);
    el.addEventListener("change", onChange);
    el.addEventListener("input", onInput);
    body();
  }

  function kpis() {
    const o = open();
    const nuevas = VAC.items.filter(isNew).length;
    const pagos = o.map((v) => info(v).pago?.mid).filter(Boolean).sort((a, b) => a - b);
    const med = pagos.length ? pagos[Math.floor(pagos.length / 2)] : 0;
    const post = VAC.items.filter((v) => ["applied", "interview", "offer"].includes(est(v)));
    const semana = post.filter((v) => (meta[v.id]?.applied || "") >= D.monday(D.today())).length;
    const altas = o.filter((v) => est(v) === "none" && match(v) >= 70).length;
    const k = document.getElementById("vacKpis");
    if (k) k.innerHTML = [
      [o.length, "abiertas", ""], [nuevas, "nuevas desde tu visita", nuevas ? "accent" : ""], [altas, "para ti (≥70 %) sin postular", altas ? "accent" : ""],
      [money(med), "mediana de pago / mes", ""], [`${semana}<span class="text-xl text-slate-400">/10</span>`, "postulaciones esta semana", semana >= 10 ? "text-[color:var(--ok)]" : ""], [post.length, "en proceso", ""]
    ].map(([n, l, c]) => `<div class="p-4 sm:p-5 border-b lg:border-b-0 border-r hair last:border-r-0">${UI.stat(n, l, c)}</div>`).join("");
    const t = document.getElementById("tabVacCount");
    if (t) t.textContent = nuevas ? `${nuevas} nuevas` : o.length;
    const seg = VAC.items.filter((v) => !["none", "rejected"].includes(est(v))).length;
    const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
    set("vtc-explorar", o.length); set("vtc-seguimiento", seg || ""); set("vtc-pagos", o.filter((v) => info(v).pago).length);
    if (typeof window.APP_updateRail === "function") window.APP_updateRail();
  }

  function body() {
    kpis();
    const b = document.getElementById("vacBody");
    if (!b) return;
    if (tab === "explorar") { b.innerHTML = explorarShell(); renderList(); }
    else if (tab === "seguimiento") b.innerHTML = seguimiento();
    else if (tab === "pagos") b.innerHTML = pagosView();
    else if (tab === "habilidades") b.innerHTML = habilidadesView();
    else b.innerHTML = fuentesView();
  }

  /* ───────── Explorar ───────── */
  function explorarShell() {
    const regions = [...new Set(VAC.items.map((v) => v.region))].sort((a, b) => a.localeCompare(b, "es"));
    const sel = (id, k, opts) => `<select data-f="${k}" id="${id}" class="field !py-1.5 text-xs">${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(vf[k]) === String(v) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
    const chk = (k, l) => `<label class="check items-center text-xs"><input type="checkbox" data-f="${k}" ${vf[k] ? "checked" : ""}/> ${l}</label>`;
    return `
      <section class="panel p-3 sm:p-4 space-y-3">
        <div class="flex flex-wrap gap-2 items-center">
          <input id="vacQ" data-f="q" type="search" value="${esc(vf.q)}" placeholder="Buscar empresa, puesto, ciudad, habilidad…" class="field flex-1 min-w-[220px]" />
          <div class="seg" role="group" aria-label="Vista">${[["tarjetas", "▦ Tarjetas"], ["lista", "☰ Lista"]].map(([k, l]) => `<button type="button" data-vista="${k}" aria-pressed="${vista === k}">${l}</button>`).join("")}</div>
        </div>
        <div class="flex flex-wrap gap-1.5" id="vacCats"></div>
        <div class="grid gap-2 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          ${sel("vacRegion", "region", [["all", "Todas las regiones"], ...regions.map((r) => [r, r])])}
          ${sel("vacModo", "modo", [["all", "Cualquier modalidad"], ["remoto100", "100 % remota"], ["remoto", "Remota o híbrida"], ["presencial", "Presencial"]])}
          ${sel("vacPago", "pago", [["all", "Con o sin pago publicado"], ["con", "Con pago publicado"], ["8000", "≥ $8,000 / mes"], ["10000", "≥ $10,000 / mes"], ["12000", "≥ $12,000 / mes"]])}
          ${sel("vacSkill", "skill", [["all", "Cualquier habilidad"], ...SKILLS.map(([n]) => [n, n])])}
          ${sel("vacEstado", "estado", [["all", "Todos mis estados"], ...Object.entries(ESTADOS).map(([k, v]) => [k, v.label])])}
          ${sel("vacOrden", "orden", [["match", "Orden: para ti"], ["pago", "Orden: mayor pago"], ["reciente", "Orden: más recientes"], ["vence", "Orden: vencen pronto"], ["empresa", "Orden: empresa A–Z"]])}
        </div>
        <div class="flex flex-wrap gap-x-5 gap-y-2 items-center text-slate-600 dark:text-slate-300">
          ${chk("top", "Solo empresas grandes ★")}${chk("descartadas", "Mostrar descartadas")}${chk("cerradas", "Mostrar cerradas")}
          ${sel("vacEncaje", "encaje", [["all", "Cualquier encaje"], ["alto", "Encaje alto"], ["medio", "Encaje medio"], ["bajo", "Encaje bajo"]]).replace("field ", "field !w-auto ")}
          <span class="ml-auto flex items-center gap-3"><span id="vacCount" class="mono text-xs text-slate-400"></span><span id="vacClear"></span></span>
        </div>
      </section>
      <div id="vacList" class="mt-4"></div>`;
  }

  function renderCats() {
    const c = document.getElementById("vacCats");
    if (!c) return;
    const base = VAC.items.filter((v) => (vf.cerradas || v.verificacion !== "cerrada"));
    const n = (k) => base.filter((v) => info(v).cats.includes(k)).length;
    c.innerHTML = [["all", "Todas", base.length], ...CATS.map(([k, l]) => [k, l, n(k)]), ["otras", "Otras", n("otras")]]
      .filter(([, , x]) => x).map(([k, l, x]) => `<button type="button" class="pill" data-cat="${k}" aria-pressed="${vf.cat === k}">${esc(l)} <span class="mono opacity-60">${x}</span></button>`).join("");
  }

  function renderList() {
    renderCats();
    const items = filtered();
    const list = document.getElementById("vacList");
    if (!list) return;
    const cnt = document.getElementById("vacCount");
    if (cnt) cnt.textContent = `${items.length} de ${VAC.items.length}`;
    const active = Object.keys(DEF).filter((k) => k !== "orden" && vf[k] !== DEF[k]).length;
    const clr = document.getElementById("vacClear");
    if (clr) clr.innerHTML = active ? `<button type="button" class="btn btn-ghost btn-sm" data-act="limpiar">Limpiar filtros (${active})</button>` : "";
    if (!items.length) { list.innerHTML = `<div class="panel p-10 text-center text-slate-500">No hay vacantes con esos filtros. <button type="button" class="btn btn-sm ml-2" data-act="limpiar">Limpiar filtros</button></div>`; return; }
    list.innerHTML = vista === "lista"
      ? `<div class="panel overflow-x-auto"><table class="w-full text-sm vac-table"><thead><tr>
          <th>Puesto</th><th class="hidden md:table-cell">Ubicación</th><th>Pago / mes</th><th class="hidden lg:table-cell">Categoría</th><th>Para ti</th><th>Estado</th><th></th></tr></thead>
          <tbody>${items.map(row).join("")}</tbody></table></div>`
      : `<div class="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">${items.map(card).join("")}</div>`;
  }

  const pagoHtml = (v, big) => {
    const p = info(v).pago;
    if (!p) return `<span class="text-slate-500">${esc(/convenir|no publicado/i.test(v.pago) ? "No publicado" : v.pago)}</span>`;
    const r = p.min === p.max ? money(p.min) : `${money(p.min)}–${money(p.max).slice(1)}`;
    return `<span class="${big ? "font-display text-2xl" : "font-semibold"} ${p.mid >= 10000 ? "text-[color:var(--ok)]" : ""}">${r}</span>${p.semanal ? ` <span class="text-[10px] text-slate-400">(≈ mensual)</span>` : ""}`;
  };
  const matchHtml = (v) => { const m = match(v); return `<span class="match ${m >= 70 ? "hi" : m >= 50 ? "mid" : ""}" title="Coincidencia: encaje de la vacante + tu nivel en lo que pide (Habilidades)">${m}%</span>`; };
  const venceHtml = (v) => { const d = vence(v); return d == null ? "" : `<span class="chip ${d <= 7 ? "chip-bad" : "chip-warn"}">${d < 0 ? "Venció" : d === 0 ? "Vence hoy" : `Vence en ${d} d`}</span>`; };
  const estadoSel = (v, cls = "") => `<select data-vac="${esc(v.id)}" aria-label="Estado de postulación" class="field !w-auto !py-1 text-xs ${cls}">${Object.entries(ESTADOS).map(([k, e]) => `<option value="${k}" ${k === est(v) ? "selected" : ""}>${e.label}</option>`).join("")}</select>`;
  const claudeMenu = (v) => `<details class="claude-menu"><summary class="btn btn-sm" title="Abre Claude con la vacante y tu perfil (también se copia al portapapeles)">✦ Claude</summary>
      <div class="menu">${Object.entries(PROMPTS).filter(([k]) => k !== "seguimiento" || ["applied", "interview"].includes(est(v))).map(([k, [l]]) => `<button type="button" data-ask="${k}" data-id="${esc(v.id)}">${l}</button>`).join("")}</div></details>`;

  function card(v) {
    const i = info(v), s = est(v), closed = v.verificacion === "cerrada", fav = s === "saved";
    return `
      <article class="panel vac-card min-w-0 ${closed || s === "rejected" ? "opacity-60" : ""}" data-card="${esc(v.id)}">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="mono text-[11px] tracking-[.12em] uppercase accent font-medium truncate">${esc(v.empresa)}${v.top ? ' <span class="text-slate-400" title="Empresa grande">★</span>' : ""}</p>
            <h3 class="text-[16px] font-semibold leading-snug mt-1">${esc(v.titulo)}</h3>
          </div>
          <div class="flex flex-col items-end gap-1 shrink-0">${matchHtml(v)}${isNew(v) ? '<span class="chip chip-solid">NUEVA</span>' : ""}</div>
        </div>
        <div class="flex flex-wrap gap-1 mt-2.5">${venceHtml(v)}${closed ? '<span class="chip">Cerrada</span>' : v.verificacion === "oficial" ? '<span class="chip chip-ok">Fuente oficial</span>' : ""}${i.cats.slice(0, 2).map((c) => `<span class="chip">${esc(catName(c))}</span>`).join("")}${s !== "none" ? `<span class="chip ${ESTADOS[s].cls}">${ESTADOS[s].label}</span>` : ""}</div>
        <dl class="grid grid-cols-3 gap-3 border-y hair py-3 my-3">
          <div class="kv col-span-1"><dt>Pago / mes</dt><dd>${pagoHtml(v)}</dd></div>
          <div class="kv"><dt>Lugar</dt><dd class="truncate" title="${esc(v.ciudad)}">${esc(v.ciudad)}</dd></div>
          <div class="kv"><dt>Modalidad</dt><dd class="truncate" title="${esc(v.modalidad)}">${esc(v.modalidad)}</dd></div>
        </dl>
        <div class="flex flex-wrap gap-1">${i.skills.map((k) => `<button type="button" class="chip skill ${(nivel[k] || 0) >= 2 ? "have" : ""}" data-skill="${esc(k)}" title="${(nivel[k] || 0) >= 2 ? "Ya la dominas" : "Te falta reforzarla: ver en Habilidades"}">${esc(k)}</button>`).join("") || (v.stack || []).map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>
        <details class="mt-3 vac-more"><summary class="text-xs text-slate-500 cursor-pointer">Requisitos, notas y detalles</summary>
          <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-2">${esc(v.requisitos)}</p>
          ${v.nota ? `<p class="text-xs leading-relaxed pl-3 border-l-2 mt-2" style="border-color:var(--accent)">${esc(v.nota)}</p>` : ""}
          <p class="text-xs text-slate-500 mt-2">Inicio: ${esc(v.inicio)} · Duración: ${esc(v.duracion)} · Pago tal como se publicó: ${esc(v.pago)}</p>
          <textarea data-note="${esc(v.id)}" rows="2" placeholder="Tus notas: contacto, fecha, qué te dijeron…" class="field text-xs resize-y mt-2">${esc(vacNotes[v.id] || "")}</textarea>
          <p class="mono text-[10px] text-slate-400 mt-2">${esc(v.fuente)} · encontrada ${esc(v.encontrada)}${meta[v.id]?.applied ? ` · postulaste ${esc(meta[v.id].applied)}` : ""}</p>
        </details>
        <div class="mt-auto pt-3 flex flex-wrap items-center gap-1.5">
          <a href="${esc(safeUrl(v.url))}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Ver vacante ↗</a>
          <button type="button" class="btn btn-sm ${fav ? "btn-accent" : ""}" data-fav="${esc(v.id)}" title="${fav ? "Quitar de Me interesa" : "Guardar en Me interesa"}">${fav ? "★" : "☆"}</button>
          ${claudeMenu(v)}
          <button type="button" class="btn btn-ghost btn-sm" data-tpl="${esc(v.empresa)}" title="Plantilla de correo">✉</button>
          ${estadoSel(v, "ml-auto")}
        </div>
      </article>`;
  }

  function row(v) {
    const i = info(v), s = est(v);
    return `<tr class="${v.verificacion === "cerrada" || s === "rejected" ? "opacity-60" : ""}">
      <td class="min-w-[220px]"><a href="${esc(safeUrl(v.url))}" target="_blank" rel="noopener" class="font-medium hover:underline">${esc(v.titulo)}</a>
        <div class="text-xs text-slate-500">${esc(v.empresa)}${v.top ? " ★" : ""} ${isNew(v) ? '<span class="chip chip-solid !py-0">NUEVA</span>' : ""} ${venceHtml(v)}</div></td>
      <td class="hidden md:table-cell text-xs">${esc(v.ciudad)}<div class="text-slate-500">${esc(v.modalidad)}</div></td>
      <td class="whitespace-nowrap">${pagoHtml(v)}</td>
      <td class="hidden lg:table-cell text-xs">${esc(catName(i.cats[0]))}</td>
      <td>${matchHtml(v)}</td>
      <td>${estadoSel(v)}</td>
      <td class="whitespace-nowrap">${claudeMenu(v)}</td>
    </tr>`;
  }

  /* ───────── Mi seguimiento (kanban) ───────── */
  function seguimiento() {
    const cols = ["saved", "applied", "interview", "offer", "rejected"];
    const hoy = D.today();
    const by = (s) => VAC.items.filter((v) => est(v) === s).sort((a, b) => String(meta[a.id]?.applied || "").localeCompare(String(meta[b.id]?.applied || "")) || match(b) - match(a));
    const pend = VAC.items.filter((v) => est(v) === "applied" && meta[v.id]?.applied && D.diff(meta[v.id].applied, hoy) >= 7);
    const venc = VAC.items.filter((v) => ["none", "saved"].includes(est(v)) && vence(v) != null && vence(v) >= 0 && vence(v) <= 14);
    const mini = (v) => {
      const dias = meta[v.id]?.applied ? D.diff(meta[v.id].applied, hoy) : null;
      return `<div class="kcard">
        <p class="mono text-[10px] uppercase tracking-wider accent truncate">${esc(v.empresa)}</p>
        <a href="${esc(safeUrl(v.url))}" target="_blank" rel="noopener" class="text-sm font-medium leading-snug hover:underline block mt-0.5">${esc(v.titulo)}</a>
        <p class="text-xs text-slate-500 mt-1">${esc(v.ciudad)} · ${pagoHtml(v)}</p>
        ${dias != null ? `<p class="text-[11px] mt-1 ${dias >= 7 && est(v) === "applied" ? "text-[color:var(--warn)]" : "text-slate-400"}">Postulaste ${D.rel(-dias)}${dias >= 7 && est(v) === "applied" ? " · toca seguimiento" : ""}</p>` : ""}
        <div class="flex items-center gap-1.5 mt-2">${estadoSel(v)}${claudeMenu(v)}</div>
      </div>`;
    };
    const total = cols.reduce((a, c) => a + by(c).length, 0);
    return `
      ${pend.length || venc.length ? `<section class="panel p-4 sm:p-5 mb-4 border-l-4" style="border-left-color:var(--accent)">
        <p class="eyebrow accent">Para hoy</p>
        <ul class="mt-2 space-y-1.5 text-sm">
          ${pend.map((v) => `<li class="flex flex-wrap items-center gap-2">Seguimiento a <strong>${esc(v.empresa)}</strong> (postulaste ${D.rel(-D.diff(meta[v.id].applied, hoy))}) <button type="button" class="btn btn-sm" data-ask="seguimiento" data-id="${esc(v.id)}">✦ Redactar con Claude</button></li>`).join("")}
          ${venc.map((v) => `<li class="flex flex-wrap items-center gap-2">${venceHtml(v)} <strong>${esc(v.empresa)}</strong> — ${esc(v.titulo)} <a class="btn btn-sm" target="_blank" rel="noopener" href="${esc(safeUrl(v.url))}">Postular ↗</a></li>`).join("")}
        </ul></section>` : ""}
      ${total ? `<div class="kanban">${cols.map((c) => `<section class="kcol"><header><span>${ESTADOS[c].label}</span><span class="mono text-xs text-slate-400">${by(c).length}</span></header>
          <div class="space-y-2">${by(c).map(mini).join("") || `<p class="text-xs text-slate-400 p-2">${c === "saved" ? "Toca ☆ en una vacante para guardarla aquí." : "—"}</p>`}</div></section>`).join("")}</div>`
        : `<div class="panel p-10 text-center text-slate-500">Aún no sigues ninguna vacante. En <strong>Explorar</strong> toca ☆ para guardar las que te interesan o cambia su estado a «Postulado».</div>`}`;
  }

  /* ───────── Pagos ───────── */
  function pagosView() {
    const items = open();
    const con = items.filter((v) => info(v).pago).sort((a, b) => info(b).pago.mid - info(a).pago.mid);
    const sin = items.filter((v) => !info(v).pago);
    const mids = con.map((v) => info(v).pago.mid).sort((a, b) => a - b);
    const q = (p) => mids.length ? mids[Math.floor((mids.length - 1) * p)] : 0;
    const max = mids.length ? Math.max(...con.map((v) => info(v).pago.max)) : 1;
    const group = (fn) => {
      const m = new Map();
      con.forEach((v) => [].concat(fn(v)).forEach((k) => { if (!m.has(k)) m.set(k, []); m.get(k).push(info(v).pago.mid); }));
      return [...m].map(([k, a]) => [k, a.sort((x, y) => x - y)[Math.floor(a.length / 2)], a.length]).filter(([, , n]) => n >= 2).sort((a, b) => b[1] - a[1]);
    };
    const bars = (rows) => rows.map(([k, med, n]) => `<div class="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 py-1.5 text-sm"><span class="truncate" title="${esc(k)}">${esc(k)}</span>${UI.bar((med / q(1)) * 100, med >= 10000)}<span class="mono text-xs">${money(med)} <span class="text-slate-400">· ${n}</span></span></div>`).join("");
    return `
      <section class="panel grid grid-cols-2 sm:grid-cols-4 mb-4">
        ${[[con.length, "publican monto"], [money(q(0.25)), "percentil 25"], [money(q(0.5)), "mediana"], [money(q(1)), "la que más paga"]].map(([n, l]) => `<div class="p-4 sm:p-5 border-r hair last:border-r-0">${UI.stat(n, l)}</div>`).join("")}
      </section>
      <div class="grid gap-4 lg:grid-cols-2 mb-4">
        <section class="panel p-5"><p class="eyebrow">Mediana por tipo de puesto</p><div class="mt-3">${bars(group((v) => info(v).cats.map(catName)))}</div></section>
        <section class="panel p-5"><p class="eyebrow">Mediana por región</p><div class="mt-3">${bars(group((v) => v.region))}</div></section>
      </div>
      <section class="panel">
        <div class="p-4 sm:p-5 flex flex-wrap justify-between gap-2 border-b hair"><p class="eyebrow">Todas las que publican monto, de mayor a menor</p><span class="text-xs text-slate-500">Semanal y quincenal convertidos a mensual</span></div>
        <div class="max-h-[620px] overflow-auto"><table class="w-full text-sm"><tbody>${con.map((v, i) => { const p = info(v).pago; return `<tr class="border-t hair first:border-t-0 align-top">
          <td class="py-2.5 pl-4 sm:pl-5 pr-2 mono text-[11px] text-slate-400">${i + 1}</td>
          <td class="py-2.5 pr-3 min-w-[200px]"><a href="${esc(safeUrl(v.url))}" target="_blank" rel="noopener" class="font-medium hover:underline">${esc(v.titulo)}</a><p class="text-xs text-slate-500 mt-0.5">${esc(v.empresa)}${v.top ? " ★" : ""} · ${esc(v.ciudad)} · ${esc(v.modalidad)}</p></td>
          <td class="py-2.5 pr-3 hidden md:table-cell">${matchHtml(v)}</td>
          <td class="py-2.5 pr-4 sm:pr-5 w-[36%] min-w-[170px]">${pagoHtml(v)}<span class="text-slate-400 text-xs"> /mes</span>${UI.bar(Math.max(4, (p.mid / max) * 100), p.mid >= 10000)}<p class="text-[11px] text-slate-500 mt-1">${esc(v.pago)}</p></td></tr>`; }).join("")}</tbody></table></div>
        <div class="border-t hair p-4 sm:p-5"><p class="eyebrow">Sin monto publicado (${sin.length})</p><p class="text-xs text-slate-500 mt-1">Casi todas pagan beca, pero no dicen cuánto: pregúntalo en la primera llamada. Referencia: la mediana de las que sí publican es ${money(q(0.5))}.</p></div>
      </section>`;
  }

  /* ───────── Habilidades ───────── */
  function habilidadesView() {
    const o = open();
    const dem = SKILLS.map(([n]) => [n, o.filter((v) => info(v).skills.includes(n)).length]).filter(([, c]) => c).sort((a, b) => b[1] - a[1]);
    const top = dem[0]?.[1] || 1;
    const plan = (window.PLAN_DIARIO?.days || []).filter((d) => d.skills?.length && d.date >= D.today());
    const diasDe = (n) => plan.filter((d) => d.skills.includes(n)).slice(0, 4);
    const cubres = o.filter((v) => { const s = info(v).skills.filter((x) => x !== "Inglés"); return s.length && s.every((x) => (nivel[x] || 0) >= 2); }).length;
    const conNivel = Object.keys(nivel).length;
    return `
      <div class="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px] items-start">
        <section class="panel">
          <div class="p-5 border-b hair flex flex-wrap items-end justify-between gap-3">
            <div><p class="eyebrow">Lo que piden las ${o.length} vacantes abiertas</p>
              <p class="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-xl">Marca tu nivel en cada una: la coincidencia «para ti» se recalcula y verás qué días del plan la entrenan.</p></div>
            <div class="flex gap-6">${UI.stat(cubres, "vacantes que ya cubres", cubres ? "text-[color:var(--ok)]" : "")}${UI.stat(`${conNivel}/${SKILLS.length}`, "autoevaluadas")}</div>
          </div>
          <ol>${dem.map(([n, c]) => `<li class="p-4 sm:px-5 border-t hair first:border-t-0 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div class="min-w-0">
              <div class="flex items-baseline justify-between gap-2"><button type="button" class="font-medium hover:underline text-left" data-skill="${esc(n)}" title="Ver vacantes que la piden">${esc(n)}</button><span class="mono text-xs text-slate-500">${c} vacantes</span></div>
              ${UI.bar((c / top) * 100, (nivel[n] || 0) >= 2)}
              <div class="flex flex-wrap gap-1.5 mt-2 text-[11px]">${diasDe(n).map((d) => `<button type="button" class="chip hover:border-[color:var(--accent)]" data-plan="${d.date}" title="${esc(d.title)}">📅 ${esc(D.short(d.date))} · ${esc(d.title.length > 34 ? d.title.slice(0, 33) + "…" : d.title)}</button>`).join("") || `<span class="text-slate-400">Sin días del plan que la entrenen.</span>`}</div>
            </div>
            <div class="seg seg-sm" role="group" aria-label="Tu nivel en ${esc(n)}">${NIVEL.map((l, i) => `<button type="button" data-nivel="${esc(n)}" data-v="${i}" aria-pressed="${(nivel[n] ?? -1) === i}" title="${l}">${["—", "Básico", "Práctica", "Sólido"][i]}</button>`).join("")}</div>
          </li>`).join("")}</ol>
        </section>
        <aside class="space-y-4 xl:sticky xl:top-8">
          <section class="panel p-5">
            <p class="eyebrow accent">Tu perfil para Claude</p>
            <p class="text-xs text-slate-500 mt-1">Se agrega a cada «✦ Claude» de las vacantes. Pon semestre, promedio, proyectos y links.</p>
            <textarea id="vacPerfil" rows="6" class="field text-sm mt-2" placeholder="Ej.: 8° semestre ISC, promedio 9.1. Proyectos: inventario-api (.NET + EF Core), dashboard Power BI del mercado de prácticas. Inglés B1. GitHub: …">${esc(perfil)}</textarea>
            <div class="flex flex-wrap gap-2 mt-3">
              <button type="button" class="btn btn-sm" data-act="plan-claude">✦ ¿Qué estudio primero?</button>
              <button type="button" class="btn btn-sm" data-act="resumen">✦ ¿A cuáles postulo?</button>
            </div>
          </section>
          <section class="panel p-5">
            <p class="eyebrow">Sprint de estudio</p>
            <p class="text-sm mt-1">${window.PLAN_DIARIO?.sprint ? `Del <span class="mono">${esc(D.short(window.PLAN_DIARIO.sprint.inicio))}</span> al <span class="mono">${esc(D.short(window.PLAN_DIARIO.sprint.fin))}</span>: cada día de <em>Mi día</em> entrena las habilidades más pedidas.` : "Sin sprint activo."}</p>
            <button type="button" class="btn btn-sm mt-3" data-plan="${D.today()}">Abrir Mi día →</button>
          </section>
        </aside>
      </div>`;
  }

  /* ───────── Fuentes ───────── */
  function fuentesView() {
    return `<div class="grid gap-4 lg:grid-cols-2 items-start">
      <section class="panel p-5"><p class="eyebrow">Revisar a mano</p><p class="text-xs text-slate-500 mt-1">Portales que cambian a diario. Dales una vuelta 2 veces por semana, o pídele a Claude Code <span class="mono">/actualizar-vacantes</span>.</p>
        <ul class="mt-3 text-sm columns-1 sm:columns-2 gap-6">${PORTALES.map((p) => `<li class="break-inside-avoid border-t hair"><a class="flex justify-between gap-2 py-2 hover:text-[color:var(--accent-ink)]" target="_blank" rel="noopener" href="${esc(safeUrl(p.url))}"><span>${esc(p.nombre)}</span><span class="mono text-slate-400">↗</span></a></li>`).join("")}</ul></section>
      <section class="panel p-5"><p class="eyebrow">Historial de búsquedas</p>
        <ol class="mt-3 space-y-3 text-sm max-h-[640px] overflow-auto pr-1">${[...(VAC.searchLog || [])].reverse().map((l) => `<li><span class="mono text-[11px] accent">${esc(l.date)}</span><p class="text-slate-600 dark:text-slate-300 text-xs leading-relaxed mt-0.5">${esc(l.summary)}</p></li>`).join("")}</ol></section>
    </div>`;
  }

  /* ───────── Eventos ───────── */
  function onClick(e) {
    const t = e.target.closest("button, summary");
    if (!t) return;
    const d = t.dataset;
    if (d.cat) { vf.cat = d.cat; renderList(); }
    else if (d.vista) { vista = d.vista; UI.save(LS.VIEW, vista); body(); }
    else if (d.act === "limpiar") { Object.assign(vf, DEF); body(); }
    else if (d.act === "plan-claude") askClaude(`${perfilTexto()}\n\nEstas son las habilidades que más piden las vacantes de prácticas de TI que sigo (número de vacantes):\n${SKILLS.map(([n]) => [n, open().filter((v) => info(v).skills.includes(n)).length]).sort((a, b) => b[1] - a[1]).map(([n, c]) => `- ${n}: ${c}`).join("\n")}\n\nTengo hasta el 16 de enero de 2027. Dime en qué orden reforzarlas y un mini proyecto para cada una de las 3 primeras, considerando mi nivel actual.`);
    else if (d.fav) { setEstado(d.fav, est({ id: d.fav }) === "saved" ? "none" : "saved"); UI.toast(est({ id: d.fav }) === "saved" ? "Guardada en Me interesa" : "Quitada de Me interesa"); refresh(); }
    else if (d.ask) { const v = VAC.items.find((x) => x.id === d.id); if (v) { askClaude(PROMPTS[d.ask][1](v)); t.closest("details")?.removeAttribute("open"); } }
    else if (d.skill) { Object.assign(vf, DEF, { skill: d.skill }); tab = "explorar"; shell(); }
    else if (d.nivel) { nivel[d.nivel] = Number(d.v); UI.save(LS.SKILL, nivel); memo.clear(); body(); }
    else if (d.plan) { window.MIDIA?.go(d.plan); document.querySelector('.tab-btn[data-tab="dia"]')?.click(); }
    else if (d.tpl && typeof window.openTemplateModal === "function") {
      window.openTemplateModal();
      const c2 = document.getElementById("tplCompany");
      if (c2) { c2.value = d.tpl; c2.dispatchEvent(new Event("input", { bubbles: true })); }
    }
  }
  function onChange(e) {
    const t = e.target;
    if (t.matches("select[data-vac]")) { setEstado(t.dataset.vac, t.value); setTimeout(refresh, 0); return; } // crm.js escucha el mismo evento en captura
    if (t.matches("textarea[data-note]")) { vacNotes[t.dataset.note] = t.value; UI.save(LS.NOTES, vacNotes); UI.toast("Nota guardada"); return; }
    if (t.id === "vacPerfil") { perfil = t.value.trim(); UI.save(LS.PERFIL, perfil); UI.toast("Perfil guardado"); return; }
    if (t.dataset.f && t.type === "checkbox") { vf[t.dataset.f] = t.checked; renderList(); }
    else if (t.dataset.f && t.tagName === "SELECT") { vf[t.dataset.f] = t.value; renderList(); }
  }
  function onInput(e) {
    const t = e.target;
    if (t.dataset.f === "q") { vf.q = t.value; renderList(); }
  }
  function refresh() { const y = window.scrollY; if (tab === "explorar") { renderList(); kpis(); } else body(); window.scrollTo(0, y); }

  // Cerrar menús de Claude al hacer clic fuera.
  document.addEventListener("click", (e) => document.querySelectorAll(".claude-menu[open]").forEach((m) => { if (!m.contains(e.target)) m.removeAttribute("open"); }));

  window.VAC_APP = {
    init: shell,
    rerender: () => { vacState = UI.load(LS.VAC, {}); vacNotes = UI.load(LS.NOTES, {}); meta = UI.load(LS.META, {}); body(); },
    importData: (d) => {
      if (d.vacantes && typeof d.vacantes === "object") { vacState = Object.assign(vacState, d.vacantes); UI.save(LS.VAC, vacState); }
      if (d.notas && typeof d.notas === "object") { vacNotes = Object.assign(vacNotes, d.notas); UI.save(LS.NOTES, vacNotes); }
      body();
    },
    exportData: () => ({ vacantes: vacState, notas: vacNotes }),
    newCount: () => VAC.items.filter(isNew).length,
    markSeen: () => UI.save(LS.SEEN, VAC.items.map((v) => v.id)),
    search: (q) => { Object.assign(vf, DEF, { q }); tab = "explorar"; shell(); },
    info, match, pagoMes, csv, askClaude
  };
})();
