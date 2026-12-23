// кабинет не открывается внутри чужой страницы (защита от подмены кнопок)
if (self !== top) { document.documentElement.hidden = true; throw new Error('framed'); }
(() => {
  const API = 'https://igvjouhmdtecbwtjdnqq.supabase.co/rest/v1/rpc/';
  const KEY = 'sb_publishable_X4lm7LCX5fnpnQOPwSEUAA_E2LhunHJ';
  const NAMES = { dark: 'Чёрная этикетка', light: 'Светлая этикетка' };
  const ST = { new: 'Ждёт оплаты', paid: 'Оплачен', done: 'Отправлен', cancelled: 'Отменён' };
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => n.toLocaleString('ru-RU').replace(/\s/g, ' ') + ' ₴';
  const sum = (n) => fmt(n) + (n > 0 && n % 777 === 0 ? ' = ' + n / 777 * 17 + ' USDT' : ''); // 777 ₴ = 17 USDT; старые заказы — только в гривнах
  const when = (iso) => new Date(iso).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Kyiv' });
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = { get: () => { try { return sessionStorage.getItem('ownerCode') || localStorage.getItem('ownerCode'); } catch (_) { return null; } },
    set: (c, keep) => { try { sessionStorage.setItem('ownerCode', c); if (keep) localStorage.setItem('ownerCode', c); else localStorage.removeItem('ownerCode'); } catch (_) {} },
    clear: () => { try { sessionStorage.removeItem('ownerCode'); localStorage.removeItem('ownerCode'); } catch (_) {} } };

  let code = null, orders = [], filter = 'new', seen = new Set(), firstLoad = true, timer = 0;

  async function rpc(fn, body) {
    const r = await fetch(API + fn, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('http ' + r.status);
    return r.json();
  }
  const toast = (t) => { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2200); };
  const errText = (e) => e === 'too_many' ? 'Слишком много попыток. Подождите 10 минут.' : e === 'bad_code' ? 'Неверный код.' : 'Нет связи. Попробуйте ещё раз.';

  async function load(quiet) {
    let d;
    try { d = await rpc('owner_orders', { p_code: code }); } catch (_) { if (!quiet) toast('Нет связи с базой'); return false; }
    if (!d.ok) { return d.error; }
    const fresh = [];
    for (const o of d.orders) { if (!firstLoad && !seen.has(o.id)) fresh.push(o.id); seen.add(o.id); }
    orders = d.orders; firstLoad = false;
    render(new Set(fresh));
    if (fresh.length) { toast(fresh.length === 1 ? 'Новый заказ!' : 'Новых заказов: ' + fresh.length); beep(); }
    $('upd').textContent = 'Обновлено в ' + new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    return true;
  }
  function beep() {
    try { const a = new (window.AudioContext || window.webkitAudioContext)(); const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; g.gain.value = .08; o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + .18); } catch (_) {}
  }
  // кнопки заказа: одинаковые в списке заказов и в переписке
  function actions(o) {
    const b = (s, text, cls) => '<button class="btn ' + cls + '" type="button" data-id="' + o.id + '" data-s="' + s + '">' + text + '</button>';
    if (o.status === 'new') return b('paid', 'Подтвердить оплату', 'ok') + b('cancelled', 'Отменить', 'line small');
    if (o.status === 'paid') return b('done', 'Отправлен Новой почтой', 'ok') + b('new', 'Вернуть', 'line small');
    return b('new', 'Вернуть в новые', 'line small');
  }
  // перерисовываем только то, что изменилось: список не мигает и кнопка не пропадает из-под пальца
  const put = (id, html) => { const el = $(id); if (el._html !== html) { el._html = html; el.innerHTML = html; } };
  function render(fresh = new Set()) {
    const n = orders.filter((o) => o.status === 'new');
    $('s-new').textContent = n.length;
    const toShip = orders.filter((o) => o.status === 'paid').length;
    $('s-paid').textContent = toShip;
    for (const [id, k] of [['f-new', n.length], ['f-paid', toShip]]) { $(id).hidden = !k; $(id).textContent = k; }
    $('s-sum').textContent = fmt(n.reduce((a, o) => a + o.total, 0));
    title(); talkOrders();
    $('o-n2').hidden = !n.length; $('o-n2').textContent = n.length;
    $('list').dataset.f = filter;
    const list = filter === 'all' ? orders : orders.filter((o) => o.status === filter);
    if (!list.length) {
      put('list', '<div class="empty">' + (filter === 'new' ? 'Новых заказов пока нет. Страница обновляется сама.' : 'Здесь пока пусто.') + '</div>');
      return;
    }
    put('list', list.map((o) => {
      const tel = o.phone.replace(/[^\d+]/g, '');
      const acts = actions(o) + (o.chat_id ? '<button class="btn line small" data-talk="' + o.chat_id + '">Открыть чат</button>' : '');
      return '<article class="card ' + o.status + (fresh.has(o.id) ? ' fresh' : '') + '">' +
        '<div class="head"><span class="no">№' + o.id + '</span><span class="when">' + esc(when(o.created_at)) + '</span><span class="badge">' + ST[o.status] + '</span></div>' +
        '<p class="what">' + esc(NAMES[o.bottle] || o.bottle) + ' × ' + o.qty + ' <span class="dash">— </span><b>' + sum(o.total) + '</b></p>' +
        '<div class="grid">' +
          '<div><span>ФИО</span><p>' + esc(o.name) + '</p></div>' +
          '<div><span>Телефон</span><p><a href="tel:' + esc(tel) + '">' + esc(o.phone) + '</a><button class="copy" type="button" data-copy="' + esc(o.phone) + '">копировать</button></p></div>' +
          '<div><span>Населённый пункт</span><p>' + esc(o.city) + '</p></div>' +
          '<div><span>Новая почта</span><p>Отделение №' + esc(o.branch) + '</p></div>' +
        '</div>' +
        (o.status === 'paid' ? '<button class="copy all only-ph" type="button" data-copy="' + esc([o.name, o.phone, o.city, 'Новая почта №' + o.branch].join('\n')) + '">Скопировать данные для посылки</button>' : '') +
        (o.comment ? '<p class="comment">' + esc(o.comment) + '</p>' : '') +
        (o.status === 'new' && o.proof ? '<p class="comment"><b>Покупатель прислал скриншот оплаты.</b> Проверьте, что деньги пришли.</p>' : '') +
        (o.ttn ? '<p class="comment">Накладная: <b>' + esc(o.ttn) + '</b></p>' : '') +
        (o.done_at ? '<p class="when" style="margin-top:10px">Отправлен ' + esc(when(o.done_at)) + '</p>' : '') +
        '<div class="acts">' + acts + '</div></article>';
    }).join(''));
  }

  /* сообщения покупателей из чата на сайте */
  let chats = [], cur = null, curSig = '', chatTimer = 0, firstChats = true;
  const unreadAll = () => chats.reduce((a, c) => a + c.unread, 0);
  function title() {
    const n = orders.filter((o) => o.status === 'new').length + unreadAll();
    document.title = (n ? '(' + n + ') ' : '') + 'Кабинет владельца — Наливка';
  }
  const chatName = (c) => c.contact || 'Покупатель №' + c.id;
  async function loadChats() {
    const mine = code; let d;
    try { d = await rpc('owner_chats', { p_code: mine }); } catch (_) { return; }
    if (!d.ok || code !== mine) return;
    const before = unreadAll(); chats = d.chats;
    if (!firstChats && unreadAll() > before) { toast('Новое сообщение'); beep(); }
    firstChats = false; renderChats();
    if (cur && !$('v-chats').hidden) await loadTalk();
  }
  function renderChats() {
    const n = unreadAll(); for (const x of ['c-n', 'c-n2']) { $(x).hidden = !n; $(x).textContent = n; } title();
    put('people', chats.length ? chats.map((c) => '<button class="person" type="button" data-c="' + c.id + '" aria-current="' + (c.id === cur) + '"><b>' + esc(chatName(c)) + (c.unread ? '<i>' + c.unread + '</i>' : '') + '</b><span>' + (c.last_own ? 'Вы: ' : '') + esc(c.last) + '</span><small>' + esc(when(c.last_at)) + '</small></button>').join('')
      : '<div class="empty">Сообщений пока нет. Они появятся, когда покупатель напишет в чат на сайте.</div>');
    const c = chats.find((x) => x.id === cur); if (c) $('t-name').textContent = chatName(c);
  }
  async function loadTalk() {
    const id = cur, mine = code; let d;
    try { d = await rpc('owner_chat_messages', { p_code: mine, p_chat: id }); } catch (_) { return; }
    if (!d.ok || id !== cur || code !== mine) return;
    const c = chats.find((x) => x.id === id); if (c && c.unread) { c.unread = 0; renderChats(); }
    const sig = id + ':' + (d.messages.length ? d.messages[d.messages.length - 1].id : 0);
    if (sig === curSig) return; curSig = sig;
    $('msgs').innerHTML = d.messages.map((m) => '<p class="' + (m.kind === 'system' || m.kind === 'pay' ? 'own auto' : m.own ? 'own' : '') + '">' + (m.kind === 'image' ? '<button type="button" class="shot" data-img="' + m.id + '">Загружаем скриншот…</button>' : esc(m.body)) + '<small>' + esc(when(m.at)) + '</small></p>').join('');
    $('msgs').scrollTop = $('msgs').scrollHeight;
    document.querySelectorAll('#msgs [data-img]').forEach((b) => picture(b));
  }
  const pics = new Map();
  async function picture(b) {
    const id = +b.dataset.img;
    try {
      if (!pics.has(id)) { const d = await rpc('owner_chat_image', { p_code: code, p_id: id }); if (!d.ok || !d.image) throw 0; pics.set(id, 'data:image/jpeg;base64,' + d.image); }
      const im = new Image(); im.alt = 'Скриншот оплаты, нажмите, чтобы увеличить'; im.onload = () => { $('msgs').scrollTop = $('msgs').scrollHeight; }; im.src = pics.get(id); b.replaceChildren(im);
    } catch (_) { b.textContent = 'Скриншот не загрузился. Нажмите, чтобы повторить'; }
  }
  $('msgs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-img]'); if (!b) return;
    const im = b.querySelector('img'); if (!im) { picture(b); return; }
    $('big').querySelector('img').src = im.src; $('big').showModal();
  });
  $('big').addEventListener('click', () => $('big').close());
  // заказы этого покупателя прямо над перепиской
  function talkOrders() {
    const list = cur ? orders.filter((o) => o.chat_id === cur && (o.status === 'new' || o.status === 'paid')) : [];
    $('t-orders').hidden = !list.length;
    put('t-orders', list.map((o) => '<div><p><b>№' + o.id + ' · ' + sum(o.total) + '</b> ' + ST[o.status] + '</p><div class="acts">' + actions(o) + '</div></div>').join(''));
  }
  function openTalk(id) {
    if (id !== cur) { $('t-text').value = ''; grow(); $('msgs').innerHTML = ''; curSig = ''; }
    cur = id; const on = !!id;
    $('v-chats').classList.toggle('open', on); $('pickone').hidden = on;
    ['t-head', 'msgs', 't-form'].forEach((x) => { $(x).hidden = !on; });
    document.documentElement.classList.toggle('in-talk', on && phone.matches); fit();
    renderChats(); talkOrders(); if (on) loadTalk();
    else if (from !== null) { const y = from; from = null; show('orders'); scrollTo(0, y); } // чат открыли из заказа — возвращаемся к нему
  }
  $('people').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) goTalk(+b.dataset.c); });
  $('t-back').addEventListener('click', () => backTalk());
  $('t-text').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); $('t-form').requestSubmit(); } });
  $('t-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const t = $('t-text').value.trim(), b = e.target.querySelector('button'), id = cur; if (!t || b.disabled) return;
    b.disabled = true;
    try {
      const d = await rpc('owner_chat_send', { p_code: code, p_chat: id, p_text: t });
      if (!d.ok) throw new Error(d.error);
      if (cur === id) { $('t-text').value = ''; grow(); }
      await loadChats();
    } catch (_) { toast('Ответ не отправился, попробуйте ещё раз'); }
    b.disabled = false;
  });
  function show(v) {
    document.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.v === v));
    if (phone.matches) scrollTo(0, 0);
    $('v-orders').hidden = v !== 'orders'; $('v-chats').hidden = v !== 'chats';
    if (v === 'chats') loadChats();
  }
  document.querySelectorAll('[data-v]').forEach((x) => x.addEventListener('click', () => show(x.dataset.v)));

  /* телефон: переписка на весь экран, системная кнопка «назад» её закрывает, клавиатура не закрывает поле ответа */
  const phone = matchMedia('(max-width:640px)'), vv = window.visualViewport, talkEl = document.querySelector('.talk');
  let from = null, lastH = 0;
  history.scrollRestoration = 'manual'; // место в списке после «назад» возвращаем сами
  const fit = () => { const on = phone.matches && cur && vv; talkEl.style.height = on ? vv.height + 'px' : ''; talkEl.style.bottom = on ? 'auto' : ''; talkEl.style.transform = on && vv.offsetTop ? 'translateY(' + vv.offsetTop + 'px)' : ''; if (on && vv.height !== lastH) $('msgs').scrollTop = $('msgs').scrollHeight; lastH = on ? vv.height : 0; };
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
  phone.addEventListener('change', () => { fit(); grow(); });
  // поле ответа растёт вместе с текстом; пока пишут, заказы над перепиской не занимают место
  function grow() { const t = $('t-text'); t.rows = phone.matches ? 1 : 2; t.style.height = ''; if (phone.matches && t.value) t.style.height = Math.min(t.scrollHeight + 3, 140) + 'px'; }
  grow();
  $('t-text').addEventListener('input', grow);
  $('t-text').addEventListener('focus', () => { if (phone.matches) { talkEl.classList.add('typing'); $('msgs').scrollTop = $('msgs').scrollHeight; } });
  $('t-text').addEventListener('blur', () => talkEl.classList.remove('typing'));
  $('t-form').querySelector('button').addEventListener('mousedown', (e) => { if (phone.matches) e.preventDefault(); }); // клавиатура не прячется после отправки
  $('eye').addEventListener('click', () => { const on = $('code').type === 'password'; $('code').type = on ? 'text' : 'password'; $('eye').setAttribute('aria-pressed', on); $('eye').textContent = on ? 'Скрыть код' : 'Показать код'; });
  function goTalk(id) { if (phone.matches && !cur && id) history.pushState({ talk: 1 }, ''); openTalk(id); }
  function backTalk() { if (history.state && history.state.talk) history.back(); else openTalk(null); }
  addEventListener('popstate', () => { if (cur) openTalk(null); });
  $('more').addEventListener('click', () => $('sheet').showModal());
  $('sheet').addEventListener('click', (e) => { if (e.target === $('sheet')) { $('sheet').close(); return; } const b = e.target.closest('[data-do]'); if (!b) return; $('sheet').close(); if (b.dataset.do === 'logout' && !confirm('Выйти из кабинета?')) return; $(b.dataset.do).click(); });
  function chatLoop() {
    clearTimeout(chatTimer);
    if (code && !document.hidden) loadChats().then(() => { clearTimeout(chatTimer); chatTimer = setTimeout(chatLoop, $('v-chats').hidden ? 15000 : 5000); });
  }

  // номер накладной спрашиваем в окне, отмену переспрашиваем: покупатель сразу получает сообщение в чат
  function askTtn(id) {
    return new Promise((ok) => {
      const d = $('ship'); $('ship-t').textContent = 'Заказ №' + id + ' отправлен?'; $('ttn').value = ''; d.returnValue = '';
      d.addEventListener('close', () => ok(d.returnValue === 'ok' ? $('ttn').value.trim() : null), { once: true }); d.showModal();
    });
  }
  async function onAct(e) {
    const t = e.target.closest('[data-talk]'); if (t) { const y = scrollY; show('chats'); goTalk(+t.dataset.talk); from = phone.matches ? y : null; return; }
    const c = e.target.closest('[data-copy]');
    if (c) { try { await navigator.clipboard.writeText(c.dataset.copy); toast(c.classList.contains('all') ? 'Данные скопированы' : 'Номер скопирован'); } catch (_) {} return; }
    const b = e.target.closest('[data-s]'); if (!b) return;
    const s = b.dataset.s; let ttn = null;
    if (s === 'done') { ttn = await askTtn(b.dataset.id); if (ttn === null) return; }
    if (s === 'cancelled' && !confirm('Отменить заказ №' + b.dataset.id + '? Покупатель получит сообщение об этом.')) return;
    b.disabled = true;
    try {
      const d = await rpc('owner_set_status', { p_code: code, p_id: +b.dataset.id, p_status: s, p_ttn: ttn || null });
      if (!d.ok) throw new Error(d.error);
      const i = orders.findIndex((o) => o.id === d.order.id); if (i > -1) orders[i] = d.order;
      render(); loadChats(); toast({ paid: 'Оплата заказа №' + d.order.id + ' подтверждена', done: 'Заказ №' + d.order.id + ' отправлен', new: 'Заказ вернули в новые', cancelled: 'Заказ отменён' }[s]);
    } catch (_) { b.disabled = false; toast('Не получилось, попробуйте ещё раз'); }
  }
  $('list').addEventListener('click', onAct); $('t-orders').addEventListener('click', onAct);

  /* реквизиты для оплаты */
  let details = '';
  async function loadPay() {
    try { const d = await rpc('owner_pay_details', { p_code: code }); if (d.ok) { details = d.details || ''; $('warn').hidden = !!details; } } catch (_) {}
  }
  const openPay = () => { $('pay-text').value = details; $('pay-msg').textContent = ''; $('pay-dlg').showModal(); };
  $('pay').addEventListener('click', openPay); $('warn-b').addEventListener('click', openPay);
  $('pay-cancel').addEventListener('click', () => $('pay-dlg').close());
  $('pay-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const d = await rpc('owner_pay_details', { p_code: code, p_new: $('pay-text').value.trim() }); if (!d.ok) throw 0;
      details = d.details || ''; $('warn').hidden = !!details; $('pay-dlg').close(); toast('Реквизиты сохранены');
    } catch (_) { $('pay-msg').textContent = 'Не получилось сохранить. Попробуйте ещё раз.'; }
  });
  document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => {
    filter = t.dataset.f; document.querySelectorAll('.tab').forEach((x) => x.setAttribute('aria-pressed', x === t)); render();
    if (phone.matches) { t.scrollIntoView({ inline: 'center', block: 'nearest' }); scrollTo(0, 0); }
  }));
  $('refresh').addEventListener('click', async () => { const r = await load(); loadChats(); if (r === true) toast('Обновлено'); });

  function enter() {
    $('login').hidden = true; $('app').hidden = false; loadPay();
    clearInterval(timer); timer = setInterval(() => { if (!document.hidden) load(true); }, 30000); chatLoop();
  }
  function leave(msg) {
    clearInterval(timer); clearTimeout(chatTimer); openTalk(null); chats = []; firstChats = true; put('people', ''); put('list', ''); show('orders'); store.clear(); code = null; orders = []; details = ''; pics.clear(); seen = new Set(); firstLoad = true;
    $('app').hidden = true; $('login').hidden = false; $('login-err').textContent = msg || ''; $('code').value = ''; $('code').focus();
  }
  $('logout').addEventListener('click', () => leave());
  document.addEventListener('visibilitychange', () => { if (!document.hidden && code) { load(true); chatLoop(); } });

  $('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button'); btn.disabled = true; $('login-err').textContent = '';
    code = $('code').value.trim().toUpperCase();
    const r = await load();
    btn.disabled = false;
    if (r === true) { store.set(code, $('remember').checked); enter(); }
    else { $('login-err').textContent = errText(r); code = null; }
  });

  const dlg = $('dlg');
  $('change').addEventListener('click', () => { $('dlg-msg').textContent = ''; $('new1').value = ''; $('new2').value = ''; dlg.showModal(); });
  $('cancel-code').addEventListener('click', () => dlg.close());
  $('code-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const a = $('new1').value.trim().toUpperCase(), b = $('new2').value.trim().toUpperCase();
    if (a.length < 10) { $('dlg-msg').textContent = 'Минимум 10 символов.'; return; }
    if (a !== b) { $('dlg-msg').textContent = 'Коды не совпадают.'; return; }
    try {
      const d = await rpc('owner_change_code', { p_code: code, p_new: a });
      if (!d.ok) throw new Error(d.error);
      code = a; store.set(code, !!localStorage.getItem('ownerCode')); dlg.close(); toast('Код изменён. Запомните новый код.');
    } catch (_) { $('dlg-msg').textContent = 'Не получилось сменить код.'; }
  });

  // автовход, если код запомнен
  const saved = store.get();
  if (saved) { code = saved; load(true).then((r) => { if (r === true) enter(); else leave(r === false ? '' : errText(r)); }); }
  else $('code').focus();
})();
