/* أنا المدينة: منيو، سلة، وفروع. بدون مكتبات. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const SECS = ANA_MENU.sections, SHOP = ANA_SHOP, ITEM = {};
  SECS.forEach(s => s.items.forEach(x => { x.sec = s; ITEM[x.id] = x; }));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = n => Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, '');
  const sar = n => `<bdi>${num(n)} ر.س</bdi>`;
  const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I = { plus: ic('<path d="M12 5.5v13M5.5 12h13"/>'), minus: ic('<path d="M5.5 12h13"/>'), x: ic('<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>'),
    call: ic('<path d="M8.2 4H5.6A1.6 1.6 0 0 0 4 5.7C4.5 13.6 10.4 19.5 18.3 20a1.6 1.6 0 0 0 1.7-1.6v-2.6l-4.2-1.6-1.9 2a13 13 0 0 1-6.1-6.1l2-1.9z"/>'),
    pin: ic('<path d="M12 21s7-6.4 7-11.5a7 7 0 0 0-14 0C5 14.600 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.400"/>') };
  const SIZE = ['صغير', 'وسط', 'كبير'];
  const ALLERGEN = { g: 'جلوتين', m: 'ألبان', n: 'مكسرات', p: 'فول سوداني', s: 'سمسم', e: 'بيض', y: 'فول الصويا' };
  const count = n => n === 1 ? 'صنف واحد' : n === 2 ? 'صنفين' : n < 11 ? `<bdi>${n}</bdi> أصناف` : `<bdi>${n}</bdi> صنف`;

  /* ---------- hours, Riyadh time (UTC+3, no daylight saving) ---------- */
  const clock = m => { const h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`; };
  function status(b, now = Date.now()) {
    const t = new Date(now + 3 * 36e5), day = t.getUTCDay(), m = t.getUTCHours() * 60 + t.getUTCMinutes();
    const h = d => (d + 7) % 7 === 5 ? b.f : b.h, today = h(day), prev = h(day - 1);
    if (m < prev[1] - 1440) return { open: true, text: `مفتوح، يقفل <bdi>${clock(prev[1] - 1440)}</bdi>` };
    if (m >= today[0] && m < today[1]) return { open: true, text: `مفتوح، يقفل <bdi>${clock(today[1])}</bdi>` };
    if (m < today[0]) return { open: false, text: `مقفل، يفتح <bdi>${clock(today[0])}</bdi>` };
    return { open: false, text: `مقفل، يفتح بكرة <bdi>${clock(h(day + 1)[0])}</bdi>` };
  }

  /* ---------- order ---------- */
  const KEY = 'ana-order', store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode: order lives in memory */ } } };
  const saved = store.get(), cart = {}, who = { branch: SHOP.branches.some(b => b.id === saved.branch) ? saved.branch : 'awali', name: String(saved.name || ''), note: String(saved.note || '') };
  Object.entries(saved.cart || {}).forEach(([k, q]) => { if (line(k) && q > 0 && q < 200) cart[k] = Math.round(q); });
  // a cart key is the item id, plus the cup size for drinks: "hot-1:0". Kilo items count in half kilos.
  function line(k) {
    const [id, z] = k.split(':'), x = ITEM[id]; if (!x) return null;
    const kilo = x.sec.unit === 'kg' && !x.piece, unit = Array.isArray(x.p) ? x.p[+z || 0] : x.p;
    return unit == null ? null : { x, kilo, unit, size: Array.isArray(x.p) && x.p.length > 1 ? SIZE[+z] : '' };
  }
  const kilos = q => q === 1 ? 'نصف كيلو' : q === 2 ? 'كيلو' : q === 3 ? 'كيلو ونص' : q === 4 ? '2 كيلو' : `${q / 2} كيلو`;
  const qtyText = (l, q) => l.kilo ? kilos(q) : String(q);
  const cost = (l, q) => l.kilo ? l.unit * q / 2 : l.unit * q;
  const total = () => Object.entries(cart).reduce((a, [k, q]) => a + cost(line(k), q), 0);
  const label = x => x.n + (x.note ? `، ${x.note}` : '');
  function change(k, d) {
    const q = Math.min(199, Math.max(0, (cart[k] || 0) + d)), l = line(k);
    if (q) cart[k] = q; else delete cart[k];
    $('#live').textContent = q ? `${label(l.x)} ${l.size}، ${qtyText(l, q)} في طلبك` : `انشال ${label(l.x)} من طلبك`;
    sync(); save();
  }
  const save = () => store.set({ cart, ...who });
  const ctl = (k, big) => { const l = line(k), q = cart[k], n = esc(label(l.x) + (l.size ? ' ' + l.size : ''));
    return q ? `<span class="step"><button type="button" data-less="${k}" aria-label="نقص ${n}">${I.minus}</button><span>${qtyText(l, q)}</span><button type="button" data-more="${k}" aria-label="زود ${n}">${I.plus}</button></span>`
      : `<button type="button" class="add" data-more="${k}" aria-label="أضف ${n} لطلبك">${I.plus}${big ? `أضف ${l.kilo ? 'نصف كيلو' : 'لطلبك'}` : ''}</button>`; };
  function sync() {
    const act = document.activeElement, was = act && (act.dataset.more || act.dataset.less), less = act && act.dataset.less, host = act && act.closest('[data-ctl]');
    $$('[data-ctl]').forEach(e => { e.innerHTML = ctl(e.dataset.ctl, e.dataset.big); });
    $$('[data-size]').forEach(e => { const q = cart[e.dataset.size]; e.classList.toggle('in', !!q); $('small', e).textContent = SIZE[e.dataset.size.split(':')[1]] + (q ? ` × ${q}` : ''); });
    if (was && host && host.isConnected) ($(`[data-${less && cart[was] ? 'less' : 'more'}="${was}"]`, host) || host).focus();
    const n = Object.keys(cart).length;
    $$('[data-count]').forEach(e => { e.hidden = !n; e.textContent = n; });
    $$('[data-total]').forEach(e => { e.hidden = !n; e.innerHTML = sar(total()); });
    if ($('#order').open) drawOrder(); dock();
  }
  function message() {
    const b = SHOP.branches.find(b => b.id === who.branch), L = ['السلام عليكم، أبغى أطلب:'];
    Object.entries(cart).forEach(([k, q]) => { const l = line(k); L.push(`- ${label(l.x)}${l.size ? ` (${l.size})` : ''}: ${l.kilo ? kilos(q) : `عدد ${q}`}، ${num(cost(l, q))} ر.س${l.x.pre ? ' (طلب مسبق)' : ''}`); });
    L.push('', `المجموع التقريبي: ${num(total())} ر.س`, `الاستلام من فرع ${b.name}`);
    if (who.name.trim()) L.push(`الاسم: ${who.name.trim()}`);
    if (who.note.trim()) L.push(`ملاحظة: ${who.note.trim()}`);
    return L.join('\n');
  }
  const wa = t => `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(t)}`;
  const close = '<button type="button" class="x" data-close aria-label="إغلاق">' + I.x + '</button>';
  function drawOrder() {
    const box = $('#order .in'), keys = Object.keys(cart), top = `<div class="top"><h2 id="order-h">طلبك</h2>${close}</div>`;
    if (!keys.length) { box.innerHTML = `${top}<p>طلبك فاضي للحين. افتح المنيو واختر اللي يعجبك، وبعدها يوصل طلبك مرتب للواتساب.</p><form><button type="button" class="btn" data-close data-go="menu">افتح المنيو</button></form>`; return; }
    const lines = keys.map(k => { const l = line(k), q = cart[k]; return `<div class="line"><div><b>${esc(label(l.x))}</b><small>${l.size ? l.size + '، ' : ''}${sar(l.unit)}${l.kilo ? ' للكيلو' : ''}</small></div><span data-ctl="${k}">${ctl(k)}</span><span class="p">${sar(cost(l, q))}</span></div>`; }).join('');
    const pre = keys.some(k => line(k).x.pre) ? '<p class="note">في طلبك صنف بطلب مسبق، والفرع يأكد لك موعده.</p>' : '';
    const old = $('form', box);
    if (old && $('select', old)) { $('.lines', box).innerHTML = lines; $('.tot span:last-child', box).innerHTML = sar(total()); $('.pre', box).innerHTML = pre; $('.send', box).href = wa(message()); return; }
    box.innerHTML = `${top}<div class="lines">${lines}</div><form><div class="pre">${pre}</div>
      <label>فرع الاستلام<select name="branch">${SHOP.branches.map(b => `<option value="${b.id}"${b.id === who.branch ? ' selected' : ''}>${b.name}، ${status(b).open ? 'مفتوح' : 'مقفل'}</option>`).join('')}</select></label>
      <label>اسمك<input name="name" maxlength="40" autocomplete="name" value="${esc(who.name)}" placeholder="اختياري"></label>
      <label>ملاحظة<textarea name="note" maxlength="240" rows="2" placeholder="مثال: أستلمه بكرة العصر">${esc(who.note)}</textarea></label>
      <p class="fine">المجموع تقريبي، والوزن الفعلي يتحدد وقت التعبئة.</p></form>
      <div class="foot"><div class="tot"><span>المجموع</span><span>${sar(total())}</span></div>
      <a class="btn send" target="_blank" rel="noopener" href="${wa(message())}">أرسل الطلب بالواتساب</a></div>`;
  }
  function openOrder() { drawOrder(); $('#order').showModal(); }

  /* ---------- menu ---------- */
  const kcal = x => x.c == null ? '' : `<span><bdi>${x.c}</bdi> سعرة</span>`;
  const pre = x => x.pre ? '<span class="pre">طلب مسبق</span>' : '';
  const name = x => `<button type="button" class="nm" data-item="${x.id}"><b>${esc(x.n)}</b><small>${x.note && x.sec.id !== 'diet' ? `<span>${esc(x.note)}</span>` : ''}${kcal(x)}${pre(x)}</small></button>`;
  const card = (x, lead) => `<div class="card${/^x-/.test(x.photo) ? ' wide' : ''}"><button type="button" class="im${lead ? ' lead-pic' : ''}" data-item="${x.id}" tabindex="-1" aria-hidden="true"><img src="assets/img/${x.photo}.webp" alt="" loading="${lead ? 'eager' : 'lazy'}" decoding="async"></button>${name(x)}<div class="buy"><span class="p">${sar(x.p)}</span><span class="ctl" data-ctl="${x.id}">${ctl(x.id)}</span></div></div>`;
  function row(x, tiles) {
    if (Array.isArray(x.p) && x.p.length > 1) return `<div class="row cup">${name(x)}<div class="sizes">${x.p.map((p, i) => `<button type="button" data-size="${x.id}:${i}" aria-label="أضف ${esc(x.n)} ${SIZE[i]}، ${p} ريال"><small>${SIZE[i]}</small><b><bdi>${num(p)}</bdi></b></button>`).join('')}</div></div>`;
    const pic = x.photo ? `<img style="mix-blend-mode:normal" src="assets/img/${x.photo}.webp" alt="" loading="lazy">` : x.thumb ? `<img src="assets/img/items/${x.thumb}.webp" width="176" height="176" alt="" loading="lazy">` : '<i class="mark"></i>';
    return `<div class="row${tiles ? '' : ' bare'}">${tiles ? `<span class="th">${pic}</span>` : ''}${name(x)}<span class="p">${sar(Array.isArray(x.p) ? x.p[0] : x.p)}${x.piece ? ' <small>للحبة</small>' : ''}</span><span class="ctl" data-ctl="${x.id}">${ctl(x.id)}</span></div>`;
  }
  const UNIT = { kg: 'السعر للكيلو، والسعرات لكل 100 جرام', cup: 'الأسعار بالريال حسب حجم الكوب، والسعرات لكل 100 مل', piece: 'السعر للحبة' };
  function section(s, items, compact) {
    const pics = compact ? [] : items.filter(x => x.photo), rest = compact ? items : items.filter(x => !x.photo);
    const tiles = rest.some(x => x.thumb || x.photo), kind = pics.length === 1 ? ' one' : pics.length < 4 ? ' few' : '';
    return `<section class="sec" aria-label="${s.title}"><div class="hd"><h2>${s.title}</h2><p>${s.note && !compact ? s.note + '. ' : ''}${UNIT[s.unit]}</p></div>
      ${s.banner && !compact ? `<div class="banner lead-pic"><img src="assets/img/${s.banner}.webp" width="1080" height="480" alt=""></div>` : ''}
      ${pics.length ? `<div class="cards${kind}">${pics.map((x, i) => card(x, !i)).join('')}</div>` : ''}
      ${rest.length ? `<div class="rows">${rest.map(x => row(x, tiles)).join('')}</div>` : ''}</section>`;
  }
  const flat = t => t.replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).toLowerCase().replace(/\s+/g, ' ').trim();
  const free = x => x.sec.id === 'diet' || /خالي من السكر/.test(x.n + (x.note || ''));
  const st = { cur: 'date', q: '', free: false };
  function render() {
    const words = flat(st.q).split(' ').filter(Boolean), list = $('#list'), find = words.length || st.free;
    if (find) {
      const hit = SECS.map(s => [s, s.items.filter(x => (!st.free || free(x)) && words.every(w => flat(`${x.n} ${x.note || ''} ${s.title}`).includes(w)))]).filter(([, a]) => a.length);
      list.innerHTML = hit.length ? hit.map(([s, a]) => section(s, a, true)).join('') : `<div class="none"><h2>ما لقينا «${esc(st.q.trim())}»</h2><p>جرب كلمة أقصر مثل «فستق» أو «دخن»، أو اسألنا بالواتساب.</p><a class="btn" target="_blank" rel="noopener" href="${wa(`السلام عليكم، عندكم ${st.q.trim()}؟`)}">اسأل بالواتساب</a></div>`;
    } else list.innerHTML = SECS.filter(s => st.cur === 'all' || s.id === st.cur).map(s => section(s, s.items)).join('');
    $$('#tabs button').forEach(b => b.setAttribute('aria-pressed', !find && b.dataset.tab === st.cur));
    $$('.win [data-open]').forEach(a => a.classList.toggle('on', a.dataset.open === st.cur));
    $('#free').setAttribute('aria-pressed', st.free);
    const on = $('#tabs [aria-pressed=true]'), T = $('#tabs');
    if (on) { const a = on.getBoundingClientRect(), t = T.getBoundingClientRect(); T.scrollBy({ left: a.left + a.width / 2 - t.left - t.width / 2, behavior: calm.matches ? 'auto' : 'smooth' }); }
    sync();
  }
  function show(id, from) {
    const go = () => { Object.assign(st, { cur: id, q: '', free: false }); $('#q').value = ''; render(); $('#menu').scrollIntoView({ behavior: 'instant' }); };
    history.replaceState(null, '', '#' + id);
    const pane = from && $('i', from);
    if (!pane || !document.startViewTransition || calm.matches) { go(); return; }
    pane.style.viewTransitionName = 'pane'; let el;
    document.startViewTransition(async () => { pane.style.viewTransitionName = ''; go(); el = $('#list .lead-pic'); if (el) { el.style.viewTransitionName = 'pane'; const im = $('img', el); await Promise.race([im.decode().catch(() => {}), new Promise(r => setTimeout(r, 400))]); } })
      .finished.finally(() => { if (el) el.style.viewTransitionName = ''; });
  }
  function openItem(id) {
    const x = ITEM[id], cup = Array.isArray(x.p) && x.p.length > 1, a = [...(x.a || '')].map(c => ALLERGEN[c]).join('، ') + (x.an ? '، ' + x.an : '');
    $('#item .in').innerHTML = `<div class="top"><h2 id="item-h">${esc(x.n)}</h2>${close}</div>
      ${x.photo ? `<div class="big-im"><img src="assets/img/${x.photo}.webp" alt="${esc(x.n)}"></div>` : x.thumb ? `<div class="big-im t"><img src="assets/img/items/${x.thumb}.webp" alt="${esc(x.n)}"></div>` : ''}
      ${x.note || x.pre ? `<p>${[x.note, x.pre && 'هذا الصنف بطلب مسبق، والفرع يأكد لك موعده'].filter(Boolean).join('. ')}.</p>` : ''}
      <dl class="facts">${x.c == null ? '' : `<div><dt>لكل 100 ${x.sec.unit === 'kg' ? 'جرام' : 'مل'}</dt><dd><bdi>${x.c}</bdi> سعرة</dd></div>`}${x.w ? `<div><dt>مدة حرقها، لوزن 70 كيلو</dt><dd><bdi>${x.w}</bdi> دقيقة مشي</dd></div>` : ''}
      <div class="f"><dt>مسببات الحساسية</dt><dd>${a || (x.ask || x.sec.unit === 'kg' ? 'اسأل الفرع قبل الطلب' : 'ما انذكر لها شي في منيو المحل')}</dd></div></dl>
      ${cup ? row(x).replace(/<button type="button" class="nm".*?<\/button>/s, '').replace('row cup', 'row cup solo') : `<div class="buy"><span class="p">${sar(Array.isArray(x.p) ? x.p[0] : x.p)}${line(id).kilo ? ' <small>للكيلو</small>' : x.piece ? ' <small>للحبة</small>' : ''}</span><span class="ctl" data-ctl="${id}" data-big="1">${ctl(id, 1)}</span></div>`}`;
    sync(); $('#item').showModal();
  }

  /* ---------- branches ---------- */
  let here = '';
  function branches() {
    $('#brs').innerHTML = SHOP.branches.map(b => { const s = status(b); return `<article class="br" data-br="${b.id}"><button type="button" class="pick" data-pick="${b.id}"><h3>${b.name}</h3>${b.tag ? `<span class="tag">${b.tag}</span>` : ''}</button>
      <div class="inf"><p class="open st${s.open ? '' : ' shut'}">${s.text}</p><p class="rt"><bdi>${b.rating}</bdi> في خرائط قوقل${b.count ? `، من <bdi>${b.count}</bdi> تقييم` : ''}</p><p class="rt">${b.addr}</p></div>
      <div class="do"><a href="tel:+966${b.phone.slice(1)}" aria-label="اتصل بفرع ${b.name}">${I.call}اتصال</a><a href="https://www.google.com/maps?cid=${b.cid}" target="_blank" rel="noopener" aria-label="موقع فرع ${b.name} في خرائط قوقل">${I.pin}الموقع</a></div></article>`; }).join('');
    mark();
  }
  const mark = () => $$('.br').forEach(e => { const on = e.dataset.br === here; e.classList.toggle('on', on); $('.pick', e).setAttribute('aria-pressed', on); });
  function pick(id) { if (here === id) return; here = id; mark(); const b = SHOP.branches.find(b => b.id === id); $('#map').innerHTML = `<iframe title="خريطة فرع ${b.name}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${b.lat},${b.lng}&z=16&hl=ar&output=embed"></iframe>`; }
  function heroOpen() { const s = status(SHOP.branches[0]), e = $('#hero-open'); e.innerHTML = 'فرع العوالي ' + s.text; e.classList.toggle('shut', !s.open); }

  /* ---------- wiring ---------- */
  $('#tabs').innerHTML = SECS.map(s => `<button type="button" data-tab="${s.id}">${s.title}</button>`).join('') + '<button type="button" data-tab="all">كل المنيو</button>';
  $$('.win > *').forEach((e, i) => { e.style.setProperty('--i', i); const id = e.dataset.open, em = $('em', e); if (em) em.innerHTML = id === 'all' ? `<bdi>${SECS.length}</bdi> قسم` : count(SECS.find(s => s.id === id).items.length); });
  $('[data-all]').innerHTML = count(Object.keys(ITEM).length);
  $$('[data-wa]').forEach(a => { a.href = wa('السلام عليكم، أبغى أطلب من حلويات أنا المدينة'); });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-open],[data-tab],[data-more],[data-less],[data-size],[data-item],[data-order],[data-close],[data-pick]'); if (!t) { if (e.target.matches('dialog')) e.target.close(); return; }
    const d = t.dataset;
    if (d.open) { e.preventDefault(); show(d.open, t.closest('.win') && t); }
    else if (d.tab) { const y = $('#tabs').getBoundingClientRect().top; Object.assign(st, { cur: d.tab, q: '', free: false }); $('#q').value = ''; history.replaceState(null, '', '#' + d.tab); render(); if (scrollY && y <= (innerWidth > 900 ? 90 : 20)) $('#menu').scrollIntoView({ behavior: 'instant' }); }
    else if (d.more) change(d.more, 1); else if (d.less) change(d.less, -1); else if (d.size) change(d.size, 1);
    else if (d.item) openItem(d.item); else if ('order' in d) openOrder(); else if (d.pick) pick(d.pick);
    else if ('close' in d) { t.closest('dialog').close(); if (d.go) $('#' + d.go).scrollIntoView(); }
  });
  $('#order').addEventListener('input', e => { if (e.target.name in who) { who[e.target.name] = e.target.value; save(); $('#order .send').href = wa(message()); } });
  $('#order').addEventListener('submit', e => e.preventDefault());
  let tm; $('#q').addEventListener('input', e => { clearTimeout(tm); tm = setTimeout(() => { st.q = e.target.value; render(); }, 140); });
  $('#free').addEventListener('click', () => { st.free = !st.free; render(); });

  let past = false; const dock = () => $('#dock').classList.toggle('show', past || !!Object.keys(cart).length);
  new IntersectionObserver(([e]) => { past = !e.isIntersecting; $('#bar').classList.toggle('past', past); dock(); }, { rootMargin: '-90px 0px 0px' }).observe($('.say h1'));
  const rise = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in-view'); rise.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rise').forEach(e => rise.observe(e));
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { pick('awali'); o.disconnect(); } }, { rootMargin: '500px' }).observe($('#branches'));
  const vid = $('#vid'), pb = $('#pause'); let stopped = calm.matches;
  const paint = () => { pb.classList.toggle('off', vid.paused); pb.setAttribute('aria-label', vid.paused ? 'شغل المقطع' : 'وقف المقطع'); };
  vid.addEventListener('play', paint); vid.addEventListener('pause', paint); paint();
  pb.addEventListener('click', () => { stopped = !vid.paused; stopped ? vid.pause() : vid.play(); });
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !stopped) vid.play().catch(() => {}); else vid.pause(); }, { threshold: .25 }).observe(vid);

  const h = location.hash.slice(1); heroOpen(); branches();
  if (h === 'all' || SECS.some(s => s.id === h)) { st.cur = h; render(); $('#menu').scrollIntoView({ behavior: 'instant' }); } else render();
  setInterval(() => { heroOpen(); branches(); }, 60000);
  window.ANA_TEST = { status, message, cart, clock, flat };
})();
