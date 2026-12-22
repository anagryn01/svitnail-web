// Site screen: visits, who came (new or regular client), sources, clicks, forms. Data: site_stats, site_people, lead_set.
(function () {
  const WHO = { regular: "Постоянная", new: "Новая", contact: "Оставила контакт", unknown: "Без имени" };
  const BG = { regular: "#E6F4EC", new: "#FBE9F8", contact: "#FFF0D6", unknown: "#ECE9F3" };
  const DEV = { phone: "телефон", tablet: "планшет", desktop: "компьютер" };
  const ST = { new: "Новая", in_work: "В работе", done: "Ответили", spam: "Спам" };
  const TYPE = { booking_click: "запись", phone_click: "звонок" };
  const when = (v) => new Date(v).toLocaleString("ru-RU", { timeZone: "America/Los_Angeles", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const mins = (s) => (s >= 60 ? Math.round(s / 60) + " мин" : (s || 0) + " сек");
  const page = (p) => String(p || "").replace(/^(www\.)?svitnail\.com/, "") || "/";
  const pct = (a, b) => (b ? Math.round((100 * a) / b) + "%" : "—");
  const td = "padding:8px;text-align:left;border-bottom:1px solid var(--line);vertical-align:top";
  const table = (head, rows, empty) => rows.length
    ? `<div style="overflow:auto"><table style="border-collapse:collapse;width:100%;font-size:13px"><tr>${head.map((h) => `<th style="${td};color:var(--muted);font-weight:500">${h}</th>`).join("")}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td style="${td}">${c}</td>`).join("")}</tr>`).join("")}</table></div>`
    : `<div class="lbl" style="padding-top:8px">${empty}</div>`;
  const num = (l, v, s) => `<div class="card"><div class="lbl">${l}</div><div class="big">${v}</div><div class="lbl">${s || ""}</div></div>`;
  let days = 30;

  reg({ key: "site", title: "Сайт", roles: ["owner", "manager"], async render() {
    const [a, b] = await Promise.all([sb.rpc("site_stats", { p_days: days }), sb.rpc("site_people", { p_days: days })]);
    const error = a.error || b.error;
    if (error) return `<h1>Сайт</h1><div class="card err">${esc(error.message)}</div>`;
    const s = a.data, p = b.data, t = s.total, w = p.who;
    const pick = [1, 7, 30, 90].map((d) => `<button class="btn" data-days="${d}" style="padding:8px 14px;${d === days ? "" : "background:#fff;color:var(--accent);border:1px solid var(--accent)"}">${d === 1 ? "Сегодня" : d + " дней"}</button>`).join("");
    const top = `<h1>Сайт</h1><div style="display:flex;flex-wrap:wrap;gap:8px">${pick}</div>`;
    if (!t.sessions && !s.leads.length) return `${top}<div class="card"><b>Заходов за этот период пока нет</b><div class="lbl" style="margin-top:6px">Счётчик начнёт записывать заходы, когда выйдет новый сайт.</div></div>`;
    return `${top}
      <div class="grid">${num("Заходы", t.sessions, `людей: ${t.visitors}. Первый заход: ${p.device_first}, повторный: ${p.device_again}`)}${num("Нажали «Записаться»", t.booking_clicks, pct(t.booking_clicks, t.sessions) + " заходов")}${num("Записались онлайн", t.booked, pct(t.booked, t.sessions) + " заходов")}${num("Нажали на телефон", t.phone_clicks)}</div>
      <div class="grid">${Object.keys(WHO).map((k) => num(WHO[k], w[k] || 0, "заходов")).join("")}</div>
      <div class="card"><b>Кто заходил</b><div class="lbl">Имя видно, если человек оставил анкету или онлайн-запись. Время салона.</div>${table(["Когда", "Кто", "Откуда", "Первая страница", "Что делал"], p.visits.map((v) => [when(v.at),
        `<span class="pill" style="background:${BG[v.who]}">${WHO[v.who]}</span> ${esc(v.person || "")}<div class="lbl">${v.again ? "повторный заход" : "первый заход"}</div>`,
        `${esc(v.channel)}<div class="lbl">${DEV[v.device] || ""}</div>`, esc(page(v.landing)),
        `страниц: ${v.pages}, ${mins(v.active_sec)}${v.booked ? "<div><b>онлайн-запись</b></div>" : v.clicked_booking ? "<div>нажатие «Записаться»</div>" : ""}${v.clicked_phone ? "<div>нажатие на телефон</div>" : ""}`]), "Пока никого")}</div>
      <div class="card"><b>Анкеты с сайта</b>${table(["Когда", "Кто", "Анкета", "Ответы", "Статус"], s.leads.map((l) => [when(l.at),
        `<b>${esc(l.name || "Без имени")}</b><div class="lbl">${esc([l.phone, l.email].filter(Boolean).join(" · "))}</div>`, `${esc(l.form)}<div class="lbl">${esc(l.page || "")}</div>`,
        Object.entries(l.fields || {}).map(([k, v]) => `<div><span class="lbl">${esc(k)}:</span> ${esc(v)}</div>`).join(""),
        `<select data-lead="${esc(l.id)}" style="padding:7px;border:1px solid var(--line);border-radius:8px;font:inherit">${Object.entries(ST).map(([k, n]) => `<option value="${k}" ${k === l.status ? "selected" : ""}>${n}</option>`).join("")}</select><div class="err"></div>`]), "Анкет пока нет")}</div>
      <div class="card"><b>Откуда приходят</b>${table(["Источник", "Заходы", "Нажали «Записаться»", "Записались"], s.channels.map((c) => [esc(c.channel), c.sessions, c.booking_clicks, c.booked]), "Пока пусто")}</div>
      <div class="card"><b>Страницы</b>${table(["Страница", "Просмотры", "Людей"], s.pages.map((x) => [esc(page(x.page)), x.views, x.visitors]), "Пока пусто")}</div>
      <div class="card"><b>На что нажимают</b>${table(["Кнопка или ссылка", "Где", "Нажатий"], s.clicks.map((c) => [`${esc(c.label)}${TYPE[c.type] ? ` <span class="pill">${TYPE[c.type]}</span>` : ""}`, esc(c.page), c.n]), "Пока пусто")}</div>`;
  }, bind() {
    document.querySelectorAll("[data-days]").forEach((e) => (e.onclick = () => { days = Number(e.dataset.days); APP.rerender(); }));
    document.querySelectorAll("[data-lead]").forEach((e) => (e.onchange = async () => {
      e.disabled = true;
      const { error } = await sb.rpc("lead_set", { p_id: e.dataset.lead, p_status: e.value });
      e.disabled = false;
      e.nextElementSibling.textContent = error ? "Не сохранилось, попробуйте ещё раз" : "";
    }));
  } });
})();
