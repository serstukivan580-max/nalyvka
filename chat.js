/* Чат на сайте. После формы заказ сам появляется в переписке вместе с реквизитами, покупатель прикрепляет скриншот оплаты.
   Продавец видит всё в кабинете: owner.html → «Сообщения». Реквизиты он вписывает там же, в коде их нет. */
(() => {
  const API = 'https://igvjouhmdtecbwtjdnqq.supabase.co/rest/v1/rpc/';
  const KEY = 'sb_publishable_X4lm7LCX5fnpnQOPwSEUAA_E2LhunHJ';

  const css = `
.ch [hidden]{display:none!important}
.ch{position:fixed;right:max(22px,calc((100vw - 1360px) / 2 + 22px));top:92px;z-index:70;width:410px;height:min(660px,calc(100vh - 112px));display:flex;flex-direction:column;background:var(--milk);color:var(--ink);border-radius:26px;overflow:hidden;box-shadow:0 30px 80px rgba(20,10,11,.4);animation:ch-in .3s var(--ease)}
.ch[hidden]{display:none}
@keyframes ch-in{from{opacity:0;transform:translateY(-14px)}}
.ch-top{display:flex;align-items:center;gap:12px;background:var(--wine);color:var(--milk);padding:14px 10px 14px 20px}
.ch-top div{flex:1;min-width:0}
.ch-top b{display:block;font:500 23px/1.15 var(--serif)}
.ch-top span{display:block;margin-top:3px;font-size:15px;line-height:1.3}
.ch-x{width:46px;height:46px;flex:none;border:0;background:none;color:inherit;cursor:pointer;display:grid;place-items:center;border-radius:50%}
.ch-x svg{width:22px;height:22px}
.ch-top :focus-visible{outline-color:var(--milk)}
.ch-log{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:18px 16px 8px;display:flex;flex-direction:column;gap:10px}
.ch-log>*{flex:none}
.ch-log>:first-child{margin-top:auto}
.ch-m{max-width:84%;padding:11px 15px;border-radius:18px;font-size:17px;line-height:1.42;white-space:pre-wrap;overflow-wrap:anywhere}
.ch-m.in{align-self:flex-start;background:#e4d5bc;border-bottom-left-radius:5px}
.ch-m.out{align-self:flex-end;background:var(--wine);color:var(--milk);border-bottom-right-radius:5px}
.ch-m small{display:block;margin-bottom:2px;font:700 14px/1.3 var(--sans);color:var(--wine)}
.ch-note{align-self:center;text-align:center;font-size:15px;line-height:1.4;max-width:92%}
.ch-log button{min-height:48px;padding:0 18px;border-radius:999px;border:1.5px solid var(--wine);background:var(--wine);color:var(--milk);font:700 16px/1.2 var(--sans);cursor:pointer;align-self:flex-start}
.ch-log button.line{background:transparent;color:var(--wine)}
.ch-log button:disabled{opacity:.5}
.ch-pay{align-self:stretch;background:#fbf6ee;border:1.5px solid var(--wine);border-radius:20px;padding:16px 18px;display:flex;flex-direction:column;gap:10px}
.ch-pay b{font:800 30px/1 var(--sans);letter-spacing:-.02em;color:var(--wine)}
.ch-pay .d{font-size:19px;line-height:1.4;font-weight:700;white-space:pre-wrap;overflow-wrap:anywhere;user-select:all}
.ch-pay p{font-size:16px;line-height:1.45}
.ch-pay button{align-self:stretch}
.ch-m.pic{padding:6px;min-height:80px;min-width:150px}
.ch-m.pic img{display:block;max-width:100%;max-height:260px;border-radius:13px}
.ch .ch-att{width:48px;height:48px;flex:none;border:1.5px solid var(--wine);border-radius:50%;background:none;color:var(--wine);cursor:pointer;display:grid;place-items:center}
.ch-att svg{width:24px;height:24px}
.ch-att:disabled{opacity:.45}
.ch form{display:flex;flex-direction:row;gap:8px;align-items:flex-end;padding:10px 12px 8px 16px;border-top:1px solid var(--line)}
.ch textarea,.ch .ch-c input{flex:1;min-width:0;border:1.5px solid var(--line);border-radius:22px;background:#fbf6ee;color:var(--ink);padding:11px 16px;font:500 17px/1.35 var(--sans);resize:none;max-height:120px}
.ch textarea:focus,.ch .ch-c input:focus{outline:none;border-color:var(--wine)}
.ch textarea::placeholder,.ch .ch-c input::placeholder{color:#75664f}
.ch .ch-send{width:48px;height:48px;min-height:0;margin:0;flex:none;border:0;border-radius:50%;background:var(--wine);color:var(--milk);cursor:pointer;display:grid;place-items:center;align-self:flex-end}
.ch .ch-send:disabled{opacity:.45;cursor:default}
.ch-send svg{width:22px;height:22px}
.ch .ch-c{border-top:1px solid var(--line);flex-wrap:wrap;background:#e9dcc6}
.ch-c label{width:100%;font-size:16px;line-height:1.4;font-weight:600}
.ch-p{padding:0 16px calc(12px + env(safe-area-inset-bottom));font-size:14px;line-height:1.4}
.ch-p a{color:var(--wine);text-underline-offset:2px}
@media (max-width:640px){
  .ch{left:0;right:0;top:0;bottom:auto;width:auto;height:100vh;height:100dvh;border-radius:0;padding-top:env(safe-area-inset-top);background:var(--milk)}
  .ch-lock{overflow:hidden}
}
@media (prefers-reduced-motion:reduce){.ch{animation:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
  const SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/></svg>';
  const CLIP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="M4 17l5-4 3.5 2.8L16 12l4.5 4"/></svg>';
  const btn = document.getElementById('chat-btn');
  const box = document.createElement('section');
  box.className = 'ch'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Чат с продавцом');
  box.innerHTML = '<div class="ch-top"><div><b>Чат с продавцом</b><span>Ответ продавца появится здесь</span></div><button class="ch-x" type="button" aria-label="Закрыть чат">' + X + '</button></div>' +
    '<div class="ch-log" role="log" aria-live="polite" tabindex="0" aria-label="Переписка"></div>' +
    '<form class="ch-c" hidden><label for="ch-contact">Телефон или Telegram, чтобы продавец нашёл вас, если вы закроете сайт</label><input id="ch-contact" maxlength="100" autocomplete="tel" placeholder="+380 или @имя"><button class="ch-send" aria-label="Отправить контакт">' + SEND + '</button></form>' +
    '<form class="ch-f"><button class="ch-att" type="button" aria-label="Прикрепить скриншот" title="Прикрепить скриншот" hidden>' + CLIP + '</button><input class="ch-file" type="file" accept="image/*" hidden><textarea rows="1" maxlength="1000" aria-label="Ваше сообщение" placeholder="Ваше сообщение"></textarea><button class="ch-send" aria-label="Отправить сообщение">' + SEND + '</button></form>' +
    '<p class="ch-p">Переписка с продавцом сохраняется. <a href="privacy.html">Политика конфиденциальности</a></p>';
  document.body.append(box);

  const $ = (s) => box.querySelector(s);
  const log = $('.ch-log'), form = $('.ch-f'), att = $('.ch-att'), file = $('.ch-file'), go = form.querySelector('.ch-send'), ta = $('textarea'), cForm = $('.ch-c'), cInp = $('#ch-contact'), badge = btn.querySelector('.n');
  const mem = { get: (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (_) {} } };
  let token = mem.get('chatToken'), seen = +mem.get('chatSeen') || 0, last = 0, unread = 0, sending = false, timer = 0, fetching = null;
  const shown = new Set();

  const rpc = async (fn, body) => {
    const r = await fetch(API + fn, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('http ' + r.status);
    return r.json();
  };
  const down = () => { log.scrollTop = log.scrollHeight; };
  function bubble(text, out, who) {
    const d = document.createElement('div'); d.className = 'ch-m ' + (out ? 'out' : 'in');
    if (who) { const s = document.createElement('small'); s.textContent = who; d.append(s); }
    d.append(text); log.append(d); down(); return d;
  }
  function note(text) { const d = document.createElement('p'); d.className = 'ch-note'; d.textContent = text; log.append(d); down(); return d; }
  function action(text, fn) { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = () => fn(b); log.append(b); down(); return b; }
  function greet() {
    bubble('Здравствуйте! Здесь можно задать вопрос продавцу. Чтобы купить наливку, заполните форму: заказ и реквизиты для оплаты появятся в этом чате.', false);
    action('Выбрать бутылку', () => { close(); const l = document.querySelector('[data-go="choose"]'); if (l) l.click(); });
  }
  const money = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ') + ' ₴';

  // карточка с реквизитами: сайт показывает её сам сразу после заказа
  function payCard(m) {
    const d = document.createElement('div'); d.className = 'ch-pay';
    const add = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; d.append(e); return e; };
    add('p', '', 'К оплате за заказ №' + m.order); add('b', '', money(m.total)); add('div', 'd', m.details);
    const c = add('button', 'line', 'Скопировать реквизиты'); c.type = 'button';
    c.onclick = async () => { try { await navigator.clipboard.writeText(m.details); c.textContent = 'Скопировано'; } catch (_) { c.textContent = 'Выделите и скопируйте вручную'; } setTimeout(() => { c.textContent = 'Скопировать реквизиты'; }, 2500); };
    add('p', '', 'Переведите сумму и прикрепите скриншот оплаты.');
    const u = add('button', 'up', 'Прикрепить скриншот'); u.type = 'button'; u.onclick = () => file.click();
    log.append(d); down();
  }
  function picture(id, out, src) {
    const d = document.createElement('div'); d.className = 'ch-m pic ' + (out ? 'out' : 'in');
    const im = new Image(); im.alt = 'Скриншот оплаты'; im.onload = down; d.append(im); log.append(d); down();
    if (src) im.src = src;
    else rpc('chat_image', { p_token: token, p_id: id }).then((b) => { if (b) im.src = 'data:image/jpeg;base64,' + b; }).catch(() => { d.textContent = 'Скриншот отправлен'; });
    return d;
  }
  function add(m) {
    if (m.kind === 'pay' && m.meta) payCard(m.meta);
    else if (m.kind === 'image') picture(m.id, !m.own);
    else bubble(m.body, !m.own, m.own && m.kind === 'text' ? 'Продавец' : '');
  }

  // скриншот уменьшаем и сжимаем в браузере: уходит лёгкий JPEG без данных о телефоне и месте съёмки
  async function shrink(f) {
    const url = URL.createObjectURL(f);
    try {
      const im = new Image(); im.src = url; await im.decode();
      for (const [side, q] of [[1600, .8], [1300, .7], [1000, .6]]) {
        const k = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight));
        const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
        const data = c.toDataURL('image/jpeg', q); if (data.length < 780000) return data;
      }
      throw new Error('too_big');
    } finally { URL.revokeObjectURL(url); }
  }
  async function upload(f) {
    if (!f || sending) return;
    if (!token) { note('Сначала оформите заказ, потом прикрепите скриншот.'); return; }
    sending = true; go.disabled = att.disabled = true;
    const n = note('Отправляем скриншот…');
    try {
      if (fetching) await fetching;
      let data; try { data = await shrink(f); } catch (_) { throw new Error('invalid'); }
      const d = await rpc('chat_upload', { p_token: token, p_image: data.split(',')[1] });
      if (!d.ok) throw new Error(d.error);
      n.remove(); shown.add(d.id); picture(d.id, true, data);
    } catch (e) {
      n.textContent = e.message === 'invalid' || e.message === 'too_big' ? 'Этот файл не подошёл. Выберите скриншот в формате JPG или PNG.' : e.message === 'no_order' || e.message === 'no_chat' ? 'Сначала оформите заказ, потом прикрепите скриншот.' : e.message === 'busy' ? 'Слишком много файлов. Напишите продавцу сообщением.' : 'Скриншот не отправился. Проверьте интернет и попробуйте ещё раз.';
      down();
    } finally { sending = false; go.disabled = att.disabled = false; await pull(); plan(); }
  }
  att.onclick = () => file.click();
  file.addEventListener('change', () => { const f = file.files[0]; file.value = ''; upload(f); });

  async function send(text, contact, el) {
    if (sending) return false;
    sending = true; go.disabled = true;
    el = el || bubble(text, true);
    let ok = false;
    try {
      if (fetching) await fetching;
      let d = await rpc('chat_send', { p_token: token, p_text: text, p_contact: contact || null });
      if (d.error === 'no_chat') { token = null; last = 0; d = await rpc('chat_send', { p_token: null, p_text: text, p_contact: contact || null }); }
      if (!d.ok) throw new Error(d.error);
      ok = true;
      const first = !token;
      token = d.token; mem.set('chatToken', token); shown.add(d.id);
      att.hidden = false;
      if (first) { note('Отправлено продавцу. Ответ появится здесь, даже если вы закроете сайт и вернётесь.'); cForm.hidden = false; down(); }
    } catch (e) {
      const n = note(e.message === 'slow' ? 'Слишком много сообщений подряд. Подождите минуту.' : e.message === 'busy' ? 'Слишком много сообщений. Попробуйте через 10 минут.' : 'Сообщение не отправилось. Проверьте интернет.');
      const b = action('Отправить ещё раз', () => { n.remove(); b.remove(); send(text, contact, el); });
    } finally { sending = false; go.disabled = false; plan(); }
    return ok;
  }

  function pull() {
    if (!token || sending) return Promise.resolve();
    if (fetching) return fetching;
    return fetching = (async () => {
      try {
        const d = await rpc('chat_fetch', { p_token: token, p_after: last });
        if (!d.ok) { if (d.error === 'no_chat') { token = null; mem.set('chatToken', null); } return; }
        for (const m of d.messages) {
          last = Math.max(last, m.id);
          if (shown.has(m.id)) continue;
          shown.add(m.id); add(m);
          if (m.own && m.id > seen) unread++;
        }
        att.hidden = false; mark();
      } catch (_) {} finally { fetching = null; }
    })();
  }
  function mark() {
    if (!box.hidden && !document.hidden) { unread = 0; if (last > seen) { seen = last; mem.set('chatSeen', seen); } }
    badge.hidden = !unread; badge.textContent = unread;
    btn.setAttribute('aria-label', unread ? 'Открыть чат, новых ответов: ' + unread : 'Открыть чат');
  }
  // открыт — проверяем каждые 4 с, закрыт — раз в 20 с, вкладка спрятана или диалога нет — не проверяем
  function plan() { clearTimeout(timer); if (token && !document.hidden) timer = setTimeout(async () => { await pull(); plan(); }, box.hidden ? 20000 : 4000); }

  const phone = matchMedia('(max-width:640px)');
  const vv = window.visualViewport;
  const fit = () => { const on = !box.hidden && phone.matches && vv; box.style.height = on ? vv.height + 'px' : ''; box.style.transform = on && vv.offsetTop ? 'translateY(' + vv.offsetTop + 'px)' : ''; if (on) down(); };
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }

  function open() {
    box.hidden = false; btn.setAttribute('aria-expanded', 'true'); document.documentElement.classList.add('ch-lock');
    if (!log.childElementCount && !token) greet();
    fit(); down(); mark(); pull().then(plan);
    if (phone.matches) { $('.ch-x').focus(); if (!(history.state && history.state.ch)) history.pushState({ ch: 1 }, ''); } else ta.focus();
  }
  function close(fromBack) { if (box.hidden) return; if (fromBack !== true && history.state && history.state.ch) { history.back(); return; } box.hidden = true; document.documentElement.classList.remove('ch-lock'); btn.setAttribute('aria-expanded', 'false'); btn.focus({ preventScroll: true }); fit(); plan(); }
  btn.onclick = () => (box.hidden ? open() : close()); $('.ch-x').onclick = () => close();
  addEventListener('popstate', () => { if (!box.hidden && !(history.state && history.state.ch)) close(true); });
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 3, 120) + 'px'; };
  ta.addEventListener('input', grow);
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !phone.matches) { e.preventDefault(); form.requestSubmit(); } });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const t = ta.value.trim(); if (!t || sending) return;
    ta.value = ''; grow();
    send(t); ta.focus();
  });
  cForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const c = cInp.value.trim(); if (c.length < 3 || sending) { cInp.focus(); return; }
    cForm.hidden = true; cInp.value = '';
    await send('Мой контакт: ' + c, c); ta.focus();
  });

  phone.addEventListener('change', fit);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { mark(); pull().then(plan); } else clearTimeout(timer); });

  mark();
  if (token) pull().then(plan); // вернувшемуся покупателю сразу показываем, есть ли ответ

  // форма заказа вызывает это: заказ сохраняется и сразу открывается чат с заказом и реквизитами
  window.NalyvkaChat = {
    async order(o) {
      if (fetching) await fetching;
      const d = await rpc('order_to_chat', { p_token: token, ...o });
      if (!d.ok) throw new Error(d.error);
      if (d.token !== token) { last = 0; token = d.token; mem.set('chatToken', token); log.textContent = ''; }
      cForm.hidden = true; open();
      return d;
    },
    open,
  };
})();
