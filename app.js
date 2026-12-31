(() => {
  // ---------- 도구 ----------
  // 글자는 언제나 textContent 로만 넣어서, 누가 쓴 글도 코드로 실행되지 않습니다.
  const h = (tag, props = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k in e && !k.startsWith('aria') && typeof v !== 'string') e[k] = v;
      else if (k === 'value') e.value = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    e.append(...kids.flat(3).filter(x => x !== null && x !== undefined && x !== false));
    return e;
  };
  const svg = s => { const t = document.createElement('template'); t.innerHTML = s; return t.content.firstElementChild; };
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const day = s => new Date(s + 'T00:00');
  const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return ymd(d); };
  const today = () => ymd(new Date());
  const monday = s => plus(s, -((day(s).getDay() + 6) % 7));
  const WD = '일월화수목금토';
  const nice = s => { const d = day(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WD[d.getDay()]})`; };
  const ago = t => {
    const m = Math.floor((Date.now() - new Date(t)) / 6e4);
    return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : m < 10080 ? `${Math.floor(m / 1440)}일 전` : nice(ymd(new Date(t)));
  };
  // 합주 타임. 서버에는 그날의 몇 번째 칸인지(0부터)로 저장합니다. 이름은 setup.sql 의 via.slot_name 과 같아야 합니다.
  const SLOTS = [['저녁시간', '0타임', '1타임', '2타임'], ['1타임', '2타임', '저녁시간', '3타임', '4타임']];
  const slots = d => SLOTS[+(day(d).getDay() % 6 === 0)];
  const PERMS = [
    ['songs', '곡 목록 관리', '후보 곡 추가, 수정, 삭제, 확정'],
    ['schedule', '합주 확정', '합주 날짜 잡기, 수정, 취소'],
    ['members', '가입 승인', '새 멤버 승인과 거절'],
    ['board', '익명방과 위키 관리', '글 삭제, 위키 문서 잠금과 삭제'],
  ];
  const root = document.getElementById('app'), toastEl = document.getElementById('toast');
  let toastT;
  const toast = m => { toastEl.textContent = m; clearTimeout(toastT); toastT = setTimeout(() => toastEl.textContent = '', 3200); };
  const LOGO = (fill, extra = '') => svg(`<svg viewBox="0 0 296 104" role="img" aria-label="VIA" ${extra}><g fill="${fill}"><path d="M0 0h36l28 64L92 0h36L80 104H48z"/><path d="M134 0h28v104h-28z"/><path d="M168 104h36l28-64 28 64h36L248 0h-32z"/></g></svg>`);
  const line = d => svg(`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" d="${d}"/></svg>`);
  const BACK = 'M15 4l-8 8 8 8', PLUS = 'M12 4v16M4 12h16', SEND = 'M12 20V5M5.500 11.500L12 5l6.500 6.500', WHO = 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.500 3.500-6.500 8-6.500s8 2 8 6.500';
  const ICON = {
    home: 'M4 10.500L12 4l8 6.500V20h-5.500v-5.500h-5V20H4z', band: 'M5 6h14v14H5zM5 10.500h14M9 3.500V7M15 3.500V7',
    songs: 'M9 17.500V5.500l10-2V15.500M9 17.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 15.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z',
    chat: 'M4 5h16v11.500h-9L6.500 20v-3.500H4z', wiki: 'M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V20',
    board: 'M12 20.500c-5 0-7.500-3.500-7.500-8.500V4.500c5 1.500 10 1.500 15 0V12c0 5-2.500 8.500-7.500 8.500zM8 10h2.500M13.500 10H16M9.500 15c1.500 1 3.500 1 5 0',
    bell: 'M6 17V11a6 6 0 0 1 12 0v6l1.500 1.500h-15zM10 21h4', who: WHO, next: 'M9 5l7 7-7 7', dots: 'M5 12h.01M12 12h.01M19 12h.01',
    all: 'M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-4 2.500-5.500 6.500-5.500s6.500 1.500 6.500 5.500M16 5a3.500 3.500 0 0 1 0 6.500M18 14.800c2.300.6 3.500 2.200 3.500 5.200',
  };
  const icon = k => line(ICON[k]);
  const face = (name, all) => h('span', { class: 'av' + (all ? ' all' : ''), 'aria-hidden': 'true' }, all ? icon('all') : (name || '?').slice(0, 1));
  // 목록 한 줄: 왼쪽 그림, 가운데 글, 오른쪽 덧붙임
  const cellRow = (pic, title, sub, end, onclick, cls = '') => h('button', { class: 'item ' + cls, onclick }, pic, h('span', { class: 'tx' }, h('strong', {}, title), sub && h('small', {}, sub)), end ?? h('span', { class: 'go' }, icon('next')));
  const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  // ---------- 서버 ----------
  const cfg = window.VIA_CONFIG || {};
  const demo = cfg.url && cfg.key ? null : window.viaDemo(ymd);
  if (demo) document.documentElement.classList.add('has-demo');
  const sb = demo ? null : window.supabase.createClient(cfg.url, cfg.key, { auth: { flowType: 'pkce' } });
  const EN = [[/fetch|network|load failed/i, '인터넷 연결을 확인해 주세요.'], [/violates check|invalid input|out of range/i, '입력한 내용을 다시 확인해 주세요.'], [/jwt|not authenticated/i, '로그인이 풀렸어요. 다시 로그인해 주세요.']];
  const call = async (name, args = {}) => {
    if (demo) return demo.call(name, args);
    const { data, error } = await sb.rpc(name, args);
    if (error) throw new Error((EN.find(([re]) => re.test(error.message)) || [0, error.message])[1]);
    return data;
  };
  // 버튼을 잠그고 작업한 뒤, 실패하면 이유를 알려 줍니다.
  const act = async (btn, fn) => {
    if (btn) btn.disabled = true;
    try { await fn(); return true; } catch (e) { toast(e.message); return false; } finally { if (btn) btn.disabled = false; }
  };

  // ---------- 상태 ----------
  let me = null, tab = 'home', page = null, turn = 0;
  const can = p => me && (me.is_owner || ((me.title || me.perms.includes(p)) && (me.active || !['songs', 'schedule'].includes(p))));
  const sees = () => me && (me.active || me.is_owner);   // 합주와 곡은 활동 기수와 대표만 (서버에서도 막습니다)
  const S = { week: monday(today()), mode: 'mine', brush: true, sheetDay: null, sel: null };

  // ---------- 막 (시작 화면, 홈 배너, 밴드 소식) ----------
  const veil = (() => {
    const LETTERS = ['M0 0h36l28.500 64v40H48z', 'M128 0H92L63.500 64v40H80z', 'M134 0h28v104h-28z', 'M168 104h36l28.500-64V0H216z', 'M296 104h-36l-28.500-64V0H248z'];
    const logo = h('div', { class: 'logo draw', role: 'img', 'aria-label': 'VIA' }, LETTERS.map(d => svg(`<svg viewBox="0 0 296 104"><path fill="currentColor" d="${d}"/></svg>`)));
    const news = h('div', { class: 'news', tabindex: '0', role: 'region', 'aria-label': '밴드 소식' }), cloth = h('div', { class: 'sheet' });
    const who = h('button', { class: 'who' }), tip = h('button', { class: 'tip', 'aria-label': '밴드 소식 펼치기' });   // 로고 위의 투명 버튼
    const el = h('div', { id: 'veil' }, cloth, news, logo, who, tip);
    document.body.append(el);
    const mix = (a, b, t) => a + (b - a) * t, clamp = x => Math.max(0, Math.min(1, x));
    const BLACK = [14, 11, 11], WINE = [152, 21, 47];
    let p = 1, splash = true, raf = 0, G = {}, live = false;   // p: 0 은 접힌 배너, 1 은 화면 전체
    const measure = () => {
      const w = el.clientWidth, vh = el.clientHeight, top = parseFloat(getComputedStyle(who).top);
      const hero = Math.round(top + 46 + Math.min(w * .13, 60));   // 접힌 배너의 높이
      G = { w, vh, top, hero };
      cloth.style.height = vh + 2 + 'px';
      logo.style.width = w * .5 + 'px';
      who.style.transform = `translateY(${(hero - top + 4) / 2 - 26}px)`;
      document.documentElement.style.setProperty('--hero', hero + 'px');
      paint();
    };
    const paint = () => {
      const { w, vh, top, hero } = G, lh = w * .5 * 104 / 296, open = p > .5 && !splash;
      cloth.style.transform = `translateY(${mix(hero - vh - 2, 0, p)}px)`;
      // 내릴수록 바탕은 검정에서 버건디로, 로고는 버건디에서 검정으로
      const t = clamp(p * 1.15), tone = (a, b) => `rgb(${a.map((x, i) => Math.round(mix(x, b[i], t)))})`;
      cloth.style.backgroundColor = tone(BLACK, WINE); logo.style.color = tone(WINE, BLACK);
      const y = mix((top - 4 + hero) / 2, splash ? vh * .45 : vh - 66, p), k = mix(Math.min(.74, 150 / (w * .5)), splash ? 1.1 : .6, p);
      logo.style.transform = `translate(${w * .25}px,${y - lh / 2}px) scale(${k})`;
      news.style.opacity = splash ? 0 : clamp((p - .3) / .5);
      news.style.transform = `translateY(${(p - 1) * 160}px)`;
      news.style.visibility = splash || p < .05 ? 'hidden' : 'visible';
      who.style.opacity = clamp(1 - p * 3); who.style.visibility = p > .3 ? 'hidden' : 'visible';
      tip.style.top = y - 36 + 'px';
      tip.style.visibility = splash ? 'hidden' : 'visible';
      tip.setAttribute('aria-label', open ? '밴드 소식 접기' : '밴드 소식 펼치기');
      root.inert = open || (splash && !live);
    };
    const go = (to, ms = 620) => new Promise(done => {
      cancelAnimationFrame(raf);
      const from = p, t0 = performance.now();
      const end = () => { p = to; if (!to) { splash = false; news.scrollTop = 0; } paint(); done(); };
      if (still() || document.hidden) return end();
      const step = now => { const t = clamp((now - t0) / ms); if (t === 1) return end(); p = mix(from, to, 1 - (1 - t) ** 4); paint(); raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    });
    // 끌기: 접힌 배너는 아래로, 펼친 소식은 맨 끝에서 위로
    let g = null, moved = false;
    const start = (y, target) => {
      if (splash) return;
      moved = false;
      g = { y, y0: y, p0: p, last: y, t: performance.now(), v: 0, inNews: news.contains(target), on: false };
    };
    const move = (y, e) => {
      if (!g) return;
      const dy = y - g.y0;
      if (!g.on) {
        if (Math.abs(dy) < 6) return;
        if (g.inNews && !(dy < 0 && news.scrollTop + news.clientHeight >= news.scrollHeight - 2)) { g = null; return; }
        if (p < .5 && dy < 0) { g = null; return; }
        g.on = moved = true; g.y0 = y; g.p0 = p; cancelAnimationFrame(raf); return;
      }
      if (e.cancelable) e.preventDefault();
      const now = performance.now(); g.v = (y - g.last) / Math.max(1, now - g.t); g.last = y; g.t = now;
      p = clamp(g.p0 + dy / (G.vh - G.hero)); paint();
    };
    const stop = () => { if (g?.on) go(Math.abs(g.v) > .35 ? +(g.v > 0) : +(g.p0 < .5 ? p > .22 : p > .78)); g = null; };
    el.addEventListener('touchstart', e => start(e.touches[0].clientY, e.target), { passive: true });
    el.addEventListener('touchmove', e => move(e.touches[0].clientY, e), { passive: false });
    ['touchend', 'touchcancel'].forEach(t => el.addEventListener(t, stop));
    el.addEventListener('mousedown', e => { if (!news.contains(e.target) || p < .5) start(e.clientY, null); });
    addEventListener('mousemove', e => { if (g && e.buttons) move(e.clientY, e); else if (g) stop(); });
    addEventListener('mouseup', stop);
    tip.addEventListener('click', () => { if (!moved) go(p > .5 ? 0 : 1); moved = false; });
    who.addEventListener('click', () => openPage({ type: 'members' }));
    addEventListener('keydown', e => { if (e.key === 'Escape' && p > .5 && !splash && !document.querySelector('dialog[open]')) go(0); });
    addEventListener('resize', measure);
    measure();
    const drawn = new Promise(ok => setTimeout(ok, still() ? 0 : 1500));
    let shown = false;
    return {
      get busy() { return !splash && p > 0; },
      home(on, pending = 0, sections = []) {
        if (!splash) { el.hidden = !on; if (!on) { cancelAnimationFrame(raf); p = 0; } else measure(); }
        live = on;
        who.replaceChildren(pending ? h('span', { class: 'badge' }, String(pending)) : '', line(WHO));
        who.setAttribute('aria-label', '멤버와 내 정보' + (pending ? `, 가입 신청 ${pending}명` : ''));
        if (on) news.replaceChildren(...sections);
        paint();
      },
      // 시작 화면을 걷습니다. 홈이면 막이 올라가면서 검은 배너가 됩니다.
      async reveal() {
        if (shown) return; shown = true;
        await drawn;
        logo.classList.remove('draw');   // 홈으로 돌아올 때마다 다시 그려지지 않게
        if (live) { await go(0, 700); return; }
        const gate = root.querySelector('.gate'); gate?.classList.add('go');
        el.classList.add('out'); await new Promise(ok => setTimeout(ok, still() ? 0 : 300));
        el.classList.remove('out'); splash = false; p = 0; el.hidden = !live; root.inert = false;
        if (live) measure();
      },
    };
  })();

  // ---------- 한 겹 위 화면 (글, 글쓰기, 멤버) ----------
  const trail = []; let pushed = false, dir = '';
  const ys = new Map();   // 뒤로 왔을 때 보던 자리로
  try { history.scrollRestoration = 'manual'; } catch { /* 옛 브라우저 */ }
  const openPage = pg => { ys.set(root.dataset.tab, scrollY); dir = 'push'; trail.push(page); page = pg; try { history.pushState({ via: 1 }, ''); pushed = true; } catch { pushed = false; } render(); };
  const closePage = () => { if (pushed) history.back(); else { dir = 'pop'; page = trail.pop() || null; render(); } };
  addEventListener('popstate', () => { document.querySelector('dialog[open]')?.close(); if (page) { dir = 'pop'; page = trail.pop() || null; pushed = trail.length > 0; if (me) render(); } });

  // ---------- 창 ----------
  const sheet = (title, ...body) => {
    const d = h('dialog', { 'aria-label': title }, h('div', { style: 'display:grid;gap:16px' }, h('div', { class: 'grab' }, h('h2', {}, title)), ...body));
    d.addEventListener('close', () => setTimeout(() => d.remove(), still() ? 0 : 280));
    const grab = d.querySelector('.grab'); let y0 = null, dy = 0;
    grab.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; dy = 0; d.style.transition = 'none'; }, { passive: true });
    grab.addEventListener('touchmove', e => { if (y0 === null) return; e.preventDefault(); dy = Math.max(0, e.touches[0].clientY - y0); d.style.transform = `translateY(${dy}px)`; }, { passive: false });
    ['touchend', 'touchcancel'].forEach(t => grab.addEventListener(t, () => { y0 = null; d.style.transition = d.style.transform = ''; if (dy > 90) d.close(); }));
    d.addEventListener('mousedown', e => { if (e.target === d) d.close(); });
    document.body.append(d); d.showModal();
    return d;
  };
  const ask = (title, text, yes, fn, stay) => {
    const d = sheet(title, h('p', { class: 'dim' }, text), h('div', { class: 'end' },
      h('button', { class: 'plain', onclick: () => d.close() }, '취소'),
      h('button', { class: 'main', onclick: async e => { if (await act(e.target, fn)) { d.close(); if (!stay) render(); } } }, yes)));
  };
  const field = (label, name, value = '', props = {}) => h('label', {}, label, h(props.tag || 'input', { name, value, autocomplete: 'off', ...props, tag: null }));
  const formSheet = (title, fields, save, after) => {
    const f = h('form', { onsubmit: async e => {
      e.preventDefault();
      if (await act(f.querySelector('.main'), async () => save(Object.fromEntries(new FormData(f)), f))) { d.close(); after ? after() : render(); }
    } }, ...fields, h('div', { class: 'end' }, h('button', { type: 'button', class: 'plain', onclick: () => d.close() }, '취소'), h('button', { class: 'main' }, '저장')));
    const d = sheet(title, f);
  };

  // ---------- 로그인, 가입 ----------
  const gate = (short, ...kids) => {
    const art = svg(`<svg viewBox="0 0 296 ${short ? 104 : 300}" preserveAspectRatio="none" aria-hidden="true"><g fill="#0e0b0b">${short
      ? '<path d="M0 0h36l28 64L92 0h36L80 104H48z"/><path d="M134 0h28v104h-28z"/><path d="M168 104h36l28-64 28 64h36L248 0h-32z"/>'
      : '<path d="M0 0h40l24 206L88 0h40L84 300H44z"/><path d="M134 0h28v300h-28z"/><path d="M168 300h40l24-206 24 206h40L252 0h-40z"/>'}</g></svg>`);
    page = null; trail.length = 0; toastEl.textContent = ''; veil.home(false);
    root.replaceChildren(demoBar() || '', h('div', { class: 'gate' + (short ? ' short' : '') }, art, h('div', { class: 'in' }, ...kids)));
  };
  const logout = async () => { if (sb) { await push.off().catch(() => { }); await sb.auth.signOut(); } else demo.user = 'out'; me = null; boot(); };
  const loginView = msg => gate(false,
    h('div', {}, h('h1', {}, '밴드 비아'), msg && h('p', {}, msg)),
    h('button', { class: 'kakao', onclick: e => act(e.currentTarget, async () => {
      if (demo) { demo.user = 'u7'; return boot(); }
      const { error } = await sb.auth.signInWithOAuth({ provider: cfg.provider || 'custom:kakao', options: { redirectTo: location.origin + location.pathname } });
      if (error) throw new Error('카카오 로그인을 열지 못했어요. ' + error.message);
    }) }, svg('<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#191600" d="M12 3C6.500 3 2 6.500 2 10.800c0 2.800 1.900 5.200 4.700 6.600L5.700 21.500l4.600-3c.6.1 1.100.1 1.700.1 5.500 0 10-3.500 10-7.800S17.500 3 12 3z"/></svg>'), '카카오 로그인'));
  const PARTS = ['보컬', '기타', '베이스', '드럼', '키보드'];
  const partField = v => {
    const had = (v || '').split(', ').filter(Boolean), etc = had.filter(x => !PARTS.includes(x)).join(', ');
    return h('fieldset', { class: 'parts' }, h('legend', {}, '세션 (여러 개 고를 수 있어요)'),
      h('div', { class: 'chips' }, PARTS.map(p => h('label', {}, h('input', { type: 'checkbox', name: 'parts', value: p, checked: had.includes(p) }), h('span', {}, p)))),
      field('다른 세션 (직접 쓰기)', 'etc', etc, { maxlength: '15', placeholder: '예: 색소폰' }));
  };
  const partOf = form => {
    const f = new FormData(form), v = [...f.getAll('parts'), f.get('etc').trim()].filter(Boolean).join(', ');
    if (!v) throw new Error('세션을 하나 이상 골라 주세요.');
    return v;
  };
  const genField = (v, max) => field('기수', 'gen', v, { type: 'number', inputmode: 'numeric', min: '1', max: String(max), required: true, placeholder: `예: ${new Date().getFullYear() - 2009}` });
  const maxGen = () => new Date().getFullYear() - 2008;
  const joinView = nick => {
    const f = h('form', { onsubmit: e => {
      e.preventDefault(); const v = Object.fromEntries(new FormData(f));
      act(f.querySelector('.main'), async () => { await call('request_join', { p_name: v.name, p_part: partOf(f), p_message: v.message, p_gen: +v.gen }); await boot(); });
    } }, field('이름', 'name', nick, { required: true, maxlength: '20', pattern: '.*\\S.*', placeholder: '멤버들이 알아볼 이름' }), genField('', maxGen()), h('small', { style: 'color:#ffe1df;margin-top:-8px' }, `${new Date().getFullYear()}년도 신규 부원은 ${new Date().getFullYear() - 2009}기예요.`), partField(''),
      field('대표에게 한마디 (선택)', 'message', '', { maxlength: '200' }), h('button', { class: 'main' }, '가입 신청'));
    gate(true, h('div', {}, h('h1', {}, '가입 신청'), h('p', {}, '대표가 승인하면 앱을 쓸 수 있어요.')), f, h('button', { class: 'plain', onclick: logout }, '로그아웃'));
  };
  let waitT;
  const waitView = () => {
    const no = me.status === 'rejected';
    gate(true, h('div', {}, h('h1', {}, no ? '지금은 이용할 수 없어요' : '승인을 기다리고 있어요'),
      h('p', {}, no ? '가입이 거절되었거나 멤버에서 제외된 계정이에요. 대표에게 문의해 주세요.' : `${me.name} 님의 신청을 대표에게 전했어요. 승인되면 이 화면이 바로 바뀌어요.`)),
      h('button', { class: 'plain', onclick: logout }, '로그아웃'));
    clearTimeout(waitT); waitT = setTimeout(() => { if (me && me.status !== 'approved') boot(true); }, 15000);
  };

  // ---------- 합주 ----------
  // 칠한 칸은 잠시 모았다가 한 번에 저장합니다. 실패하면 지우지 않고 다시 시도할 수 있게 둡니다.
  const dirty = new Map();
  let saveT, saving = null, saveNote = null;
  const flush = () => {
    clearTimeout(saveT);
    if (saving) return saving.then(ok => ok && dirty.size ? flush() : ok);
    if (!dirty.size) return Promise.resolve(true);
    const batch = [...dirty].slice(0, 200), owner = me.id;
    if (saveNote) saveNote.textContent = '저장 중';
    saving = call('set_cells', { p_cells: batch.map(([k, ok]) => ({ d: k.slice(0, 10), h: +k.slice(11), ok })) }).then(() => {
      if (me?.id === owner) batch.forEach(([k, v]) => { if (dirty.get(k) === v) dirty.delete(k); });
      if (saveNote) saveNote.textContent = '저장됨';
      return true;
    }, e => { if (saveNote) saveNote.textContent = '저장 안 됨'; toast(e.message + ' 잠시 뒤 다시 저장할게요.'); saveT = setTimeout(flush, 8000); return false; })
      .finally(() => saving = null);
    return saving.then(ok => ok && dirty.size ? flush() : ok);
  };
  const mark = (k, v) => { dirty.set(k, v); if (saveNote) saveNote.textContent = '저장 중'; clearTimeout(saveT); saveT = setTimeout(flush, 600); };
  const span = r => slots(r.day)[r.first_slot] + (r.last_slot > r.first_slot ? '~' + slots(r.day)[r.last_slot] : '');
  const rehearsalForm = (r, d = today(), n = 0) => {
    const from = h('select', { name: 'start' }), to = h('select', { name: 'end' });
    const fill = (d, a, b) => [[from, a], [to, b]].forEach(([s, v]) => s.replaceChildren(...slots(d).map((l, i) => h('option', { value: String(i), selected: i === v }, l))));
    fill(r?.day || d, r?.first_slot ?? n, r?.last_slot ?? n);
    from.addEventListener('change', () => { if (+to.value < +from.value) to.value = from.value; });
    return formSheet(r ? '합주 수정' : '합주 잡기', [
      // 평일과 주말은 타임이 달라서, 날짜가 바뀌면 고르는 칸도 바뀝니다.
      field('날짜', 'day', r?.day || d, { type: 'date', required: true, onchange: e => { if (e.target.value && slots(e.target.value).length !== from.length) fill(e.target.value, 0, 0); } }),
      h('div', { class: 'two' }, h('label', {}, '시작 타임', from), h('label', {}, '마지막 타임', to)),
      field('장소', 'place', r?.place, { maxlength: '60' }), field('메모', 'note', r?.note, { maxlength: '200' }),
    ], v => {
      if (+v.end < +v.start) throw new Error('마지막 타임이 시작보다 앞이에요.');
      return call('save_rehearsal', { p_id: r?.id || null, p_day: v.day, p_start: +v.start, p_end: +v.end, p_place: v.place, p_note: v.note });
    });
  };

  const bandView = async () => {
    if (dirty.size) await flush();
    const [wk, up, mem] = await Promise.all([call('get_week', { p_start: S.week }), call('upcoming', { p_from: today() }), call('list_members')]);
    const people = mem.filter(m => m.active);
    if (!me.active && S.mode === 'mine') S.mode = 'all';
    const days = Array.from({ length: 7 }, (_, i) => plus(S.week, i));
    const key = (d, hr) => `${d}|${hr}`;
    const by = new Map();   // 칸 -> Map(멤버 -> 가능 여부)
    const cell = (d, hr) => by.get(key(d, hr)) || by.set(key(d, hr), new Map()).get(key(d, hr));
    wk.cells.forEach(c => cell(c.d, c.h).set(c.m, c.ok));
    dirty.forEach((v, k) => { const c = cell(k.slice(0, 10), k.slice(11)); v === null ? c.delete(me.id) : c.set(me.id, v); });
    const booked = (d, n) => wk.rehearsals.find(r => r.day === d && n >= r.first_slot && n <= r.last_slot);
    const count = (d, hr) => people.filter(p => cell(d, hr).get(p.id) === true).length;
    const box = h('div', { style: 'display:grid;gap:14px' });
    const setMode = m => { S.mode = m; draw(); };
    const move = async n => { if (await flush()) { S.week = n === null ? monday(today()) : plus(S.week, n * 7); S.sel = S.sheetDay = null; render(); } };

    // 평일과 주말은 타임이 달라서 표를 둘로 나눕니다.
    const parts = [days.slice(0, 5), days.slice(5)];
    const grid = (ds, cls, click, make) => {
      const g = h('div', { class: 'grid ' + cls, style: `grid-template-columns:62px repeat(${ds.length},minmax(0,1fr))` }, h('span'), headers(ds, click));
      slots(ds[0]).forEach((l, n) => g.append(h('span', { class: 'hr' }, l), ...ds.map(d => make(d, n, l))));
      return g;
    };
    const headers = (ds, click) => ds.map(d => h('button', { class: 'day' + (d === today() ? ' today' : ''), onclick: () => click(d), 'aria-label': nice(d) }, WD[day(d).getDay()], h('b', {}, String(day(d).getDate()))));

    const mine = () => {
      const cells = new Map();
      const show = k => {
        const [d, hr] = k.split('|'), v = cell(d, hr).get(me.id), b = cells.get(k);
        b.className = 'cell' + (v === true ? ' c1' : v === false ? ' c0' : '') + (booked(d, +hr) ? ' set' : '');
        b.textContent = v === true ? '○' : v === false ? '×' : '';
        b.setAttribute('aria-label', `${nice(d)} ${slots(d)[hr]} ${v === true ? '가능' : v === false ? '불가' : '미입력'}${booked(d, +hr) ? ', 합주 있음' : ''}`);
      };
      const put = (k, v) => {
        const [d, hr] = k.split('|'), c = cell(d, hr);
        if ((c.has(me.id) ? c.get(me.id) : null) === v) return;
        v === null ? c.delete(me.id) : c.set(me.id, v);
        show(k); mark(k, v);
      };
      let val, on = false;
      const start = (k, viaKey) => { const cur = cell(...k.split('|')).get(me.id); val = cur === S.brush ? null : S.brush; put(k, val); on = !viaKey; };
      const g = h('div', { class: 'grids' }, parts.map(ds => grid(ds, 'paint', d => { const full = slots(d).every((_, n) => cell(d, n).get(me.id) === S.brush); slots(d).forEach((_, n) => put(key(d, n), full ? null : S.brush)); },
        (d, n) => { const k = key(d, n), b = h('button', { type: 'button' }); b.dataset.k = k; cells.set(k, b); show(k); return b; })));
      g.addEventListener('pointerdown', e => { const k = e.target.dataset?.k; if (k && e.button === 0) { start(k); e.target.releasePointerCapture?.(e.pointerId); } });
      g.addEventListener('pointermove', e => { if (!on) return; if (!e.buttons) { on = false; return; } const k = document.elementFromPoint(e.clientX, e.clientY)?.dataset?.k; if (k && cells.has(k)) put(k, val); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => g.addEventListener(t, () => on = false));
      g.addEventListener('keydown', e => { const k = e.target.dataset?.k; if (k && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); start(k, true); } });
      const brush = h('div', { class: 'row brush' }, [[true, '○ 되는 시간', 'b1'], [false, '× 안 되는 시간', 'b0']].map(([v, l, c]) =>
        h('button', { class: c, 'aria-pressed': String(S.brush === v), onclick: e => { S.brush = v; [...brush.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }, l)));
      saveNote = h('small', { role: 'status' }, dirty.size ? '저장 중' : '');
      return [brush, h('p', { class: 'dim' }, '칸을 누르거나 쭉 문질러 칠하세요. 한 번 더 누르면 지워지고, 날짜를 누르면 하루가 채워져요.'), g,
        h('div', { class: 'row' }, h('button', { onclick: e => act(e.target, async () => {
          const prev = await call('get_week', { p_start: plus(S.week, -7) });
          const old = prev.cells.filter(c => c.m === me.id && !cell(plus(c.d, 7), c.h).has(me.id));
          old.forEach(c => put(key(plus(c.d, 7), c.h), c.ok));
          toast(old.length ? `빈칸 ${old.length}개를 지난주처럼 채웠어요.` : '가져올 시간이 없어요.');
        }) }, '빈칸을 지난주처럼'), h('span', { class: 'grow' }), saveNote)];
    };

    const detail = () => {
      if (!S.sel) return h('p', { class: 'dim' }, '칸을 누르면 누가 되는지 보여요. 숫자는 되는 사람 수예요.');
      const [d, hr] = S.sel.split('|'), c = cell(d, hr), names = v => people.filter(p => c.get(p.id) === v).map(p => p.name).join(', ') || '없음';
      const r = booked(d, +hr);
      return h('div', { class: 'panel' }, h('h3', {}, `${nice(d)} ${slots(d)[hr]}`), r && h('p', {}, `합주 ${span(r)} ${r.place}`),
        h('div', { class: 'names' }, [['가능', true], ['불가', false], ['미입력', undefined]].map(([l, v]) => [h('span', { class: 'dim' }, l), h('span', {}, names(v))])),
        can('schedule') && !r && h('button', { class: 'main', onclick: () => rehearsalForm(null, d, +hr) }, '이 타임으로 합주 잡기'));
    };
    const all = () => {
      const g = h('div', { class: 'grids' }, parts.map(ds => grid(ds, '', d => { S.sheetDay = d; setMode('sheet'); }, (d, n, l) => {
        const c = count(d, n), k = key(d, n);
        return h('button', { class: (booked(d, n) ? 'set ' : '') + (S.sel === k ? 'sel' : ''), style: c ? `background:color-mix(in srgb,#a81a38 ${Math.round(18 + 82 * c / people.length)}%,#1b1616)` : null,
          'aria-label': `${nice(d)} ${l}, ${people.length}명 중 ${c}명 가능`, onclick: () => { S.sel = k; draw(); } }, c ? String(c) : '');
      })));
      const best = days.filter(d => d >= today()).flatMap(d => slots(d).map((l, n) => ({ d, n, l, c: count(d, n) })))
        .filter(x => x.c > 1).sort((a, b) => b.c - a.c || a.d.localeCompare(b.d) || a.n - b.n).slice(0, 3);
      return [best.length > 0 && h('div', {}, h('small', {}, '많이 되는 타임'), h('div', { class: 'row wrap', style: 'margin-top:6px' }, best.map(b =>
        h('button', { onclick: () => { S.sel = key(b.d, b.n); draw(); } }, `${WD[day(b.d).getDay()]} ${b.l}, ${b.c}명`)))), g, detail()];
    };
    const table = () => {
      const d = S.sheetDay && days.includes(S.sheetDay) ? S.sheetDay : days.includes(today()) ? today() : days[0];
      return [h('div', { class: 'grid', style: 'grid-template-columns:repeat(7,minmax(0,1fr))' }, days.map(x => h('button', { class: 'day' + (x === today() ? ' today' : ''), 'aria-pressed': String(x === d), style: x === d ? 'background:#3a2d2d' : null, 'aria-label': nice(x), onclick: () => { S.sheetDay = x; draw(); } }, WD[day(x).getDay()], h('b', {}, String(day(x).getDate()))))),
        h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': `${nice(d)} 시간표` }, h('table', {},
          h('thead', {}, h('tr', {}, h('th', { scope: 'row' }, '멤버'), slots(d).map(l => h('th', { scope: 'col' }, l)))),
          h('tbody', {}, people.map(p => h('tr', {}, h('th', { scope: 'row' }, p.name), slots(d).map((_, n) => { const v = cell(d, n).get(p.id); return h('td', { class: v === true ? 'c1' : v === false ? 'c0' : '', 'aria-label': v === true ? '가능' : v === false ? '불가' : '미입력' }, v === true ? '○' : v === false ? '×' : ''); })))),
          h('tfoot', {}, h('tr', {}, h('th', { scope: 'row' }, '가능'), slots(d).map((_, n) => h('th', {}, String(count(d, n))))))))];
    };
    const draw = () => {
      saveNote = null;
      const x = box.querySelector('.scroll')?.scrollLeft;
      box.replaceChildren(h('div', { class: 'seg' }, [me.active && ['mine', '내 시간'], ['all', '모두 합쳐서'], ['sheet', '멤버별 표']].filter(Boolean).map(([k, l]) => h('button', { 'aria-pressed': String(S.mode === k), onclick: () => setMode(k) }, l))),
        ...(S.mode === 'mine' ? mine() : S.mode === 'all' ? all() : table()).filter(Boolean));
      const s = box.querySelector('.scroll'); if (s) s.scrollLeft = x ?? 0;
    };
    draw();
    return [
      ...(up.length ? up.slice(0, 3).map((r, i) => h('div', { class: i ? 'panel' : 'next' }, h('div', { class: 'row' },
        h('div', { class: 'grow' }, h('small', {}, i ? '예정된 합주' : r.day === today() ? '오늘 합주' : '다음 합주'), h('strong', {}, `${nice(r.day)} ${span(r)}`), (r.place || r.note) && h('p', {}, [r.place, r.note].filter(Boolean).join(', '))),
        can('schedule') && h('div', { style: 'display:grid;gap:6px' }, h('button', { onclick: () => rehearsalForm(r) }, '수정'), h('button', { onclick: () => ask('합주를 취소할까요?', `${nice(r.day)} ${span(r)} 합주를 지워요.`, '합주 취소', () => call('delete_rehearsal', { p_id: r.id })) }, '취소')))))
        : [h('div', { class: 'panel' }, h('p', { class: 'dim' }, '아직 잡힌 합주가 없어요.'))]),
      h('div', { class: 'week' }, h('button', { 'aria-label': '지난주', onclick: () => move(-1) }, line(BACK)), h('div', {}, h('h2', {}, `${day(days[0]).getMonth() + 1}월 ${day(days[0]).getDate()}일 주`), S.week === monday(today()) ? h('small', {}, '이번 주') : h('button', { class: 'plain', onclick: () => move(null) }, '이번 주로')), h('button', { 'aria-label': '다음 주', onclick: () => move(1) }, icon('next'))),
      box];
  };

  // ---------- 곡 ----------
  const songForm = s => formSheet(s ? '곡 수정' : '후보 곡 추가', [
    field('곡 제목', 'title', s?.title, { required: true, maxlength: '80', pattern: '.*\\S.*' }), field('아티스트', 'artist', s?.artist, { maxlength: '80' }),
    field('들어 볼 링크', 'link', s?.link, { type: 'url', maxlength: '500', pattern: 'https?://.*', placeholder: 'https://' }), field('메모', 'note', s?.note, { maxlength: '200' }),
  ], v => call('save_song', { p_id: s?.id || null, p_title: v.title, p_artist: v.artist, p_link: v.link, p_note: v.note }));
  const songsView = async () => {
    const [songs, mem] = await Promise.all([call('list_songs'), call('list_members')]);
    const total = mem.filter(m => m.active).length, edit = can('songs');
    songs.sort((a, b) => b.picked - a.picked || b.votes - a.votes);
    return [h('p', { class: 'hint' }, '하고 싶은 곡에 모두 투표하세요. 누가 골랐는지는 보이지 않아요.'),
      songs.length ? h('div', { class: 'cards' }, songs.map(s => h('article', { class: 'song', 'data-id': s.id },
        h('div', {}, h('h3', {}, s.picked && h('span', { class: 'tag' }, '확정'), s.title), h('p', { class: 'dim' }, s.artist), s.note && h('small', {}, s.note),
          /^https?:\/\//i.test(s.link) && h('div', {}, h('a', { href: s.link, target: '_blank', rel: 'noopener noreferrer' }, '들어 보기'))),
        h('button', { class: 'vote', disabled: !me.active, 'aria-pressed': String(s.mine), 'aria-label': `${s.title}, ${s.votes}표, ${s.mine ? '투표 취소' : '투표하기'}`, onclick: e => act(e.currentTarget, async () => { await call('vote_song', { p_id: s.id, p_on: !s.mine }); await render(); }) }, h('b', {}, String(s.votes)), s.mine ? '투표함' : '투표'),
        h('div', { class: 'bar' }, h('i', { style: `width:${total ? Math.min(100, 100 * s.votes / total) : 0}%` })),
        edit && h('div', { class: 'row tools' }, h('button', { class: 'plain', onclick: e => act(e.target, async () => { await call('pick_song', { p_id: s.id, p_on: !s.picked }); await render(); }) }, s.picked ? '확정 풀기' : '확정'),
          h('button', { class: 'plain', onclick: () => songForm(s) }, '수정'), h('button', { class: 'plain', onclick: () => ask('곡을 지울까요?', `"${s.title}"과 받은 표가 함께 사라져요.`, '지우기', () => call('delete_song', { p_id: s.id })) }, '삭제')))))
        : h('p', { class: 'empty' }, edit ? '위의 + 를 눌러 첫 후보 곡을 추가해 보세요.' : '아직 후보 곡이 없어요.')];
  };

  // ---------- 익명방 ----------
  let draft = '';
  const MOODS = [['❤️', '좋아요'], ['👍', '최고예요'], ['😂', '웃겨요'], ['😢', '슬퍼요'], ['🔥', '불타요']];
  const reactBar = p => h('div', { class: 'moods', role: 'group', 'aria-label': '반응' }, MOODS.map(([e, l], k) => {
    const n = h('b'), b = h('button', { onclick: () => act(b, async () => {
      const on = !p.my.includes(k); await call('react_post', { p_id: p.id, p_kind: k, p_on: on });
      p.my = on ? [...p.my, k] : p.my.filter(x => x !== k); p.reacts[k] += on ? 1 : -1; show();
      if (on && !still()) b.firstChild.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.6) rotate(-10deg)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }) }, h('span', { 'aria-hidden': 'true' }, e), n);
    const show = () => { n.textContent = p.reacts[k] || ''; b.setAttribute('aria-pressed', String(p.my.includes(k))); b.setAttribute('aria-label', `${l} ${p.reacts[k]}`); };
    show(); return b;
  }));
  const postPage = async p => {
    const list = h('div', { class: 'list flat' }), inp = h('input', { maxlength: '500', required: true, 'aria-label': '댓글', placeholder: '익명으로 댓글 쓰기', autocomplete: 'off' });
    const load = async () => {
      const cs = await call('list_comments', { p_post: p.id });
      list.replaceChildren(...cs.map(c => h('div', { class: 'cm' }, h('div', { class: 'row' }, h('small', { class: 'grow' }, `${c.n === 0 ? '글쓴이' : c.n ? '익명 ' + c.n : '떠난 멤버'}, ${ago(c.at)}`),
        (c.mine || can('board')) && h('button', { class: 'plain', onclick: e => act(e.target, async () => { await call('delete_comment', { p_id: c.id }); await load(); }) }, '삭제')), h('p', {}, c.body))));
    };
    await load();
    return { title: '익명방', body: [h('div', { class: 'post row', style: 'align-items:start' }, h('div', { class: 'grow' }, h('small', {}, `익명, ${ago(p.at)}`), h('p', { style: 'font-size:18px;font-weight:600;margin-top:6px' }, p.body)),
      (p.mine || can('board')) && h('button', { class: 'plain', onclick: () => ask('글을 지울까요?', '댓글도 함께 사라져요.', '지우기', async () => { await call('delete_post', { p_id: p.id }); closePage(); }) }, '삭제')), reactBar(p),
      list],
      bar: h('form', { class: 'compose', onsubmit: e => { e.preventDefault(); if (inp.value.trim()) act(e.target.querySelector('button'), async () => { await call('add_comment', { p_post: p.id, p_body: inp.value }); inp.value = ''; await load(); scrollTo({ top: document.body.scrollHeight, behavior: still() ? 'auto' : 'smooth' }); }); } }, inp, h('button', { 'aria-label': '댓글 올리기' }, line(SEND))) };
  };
  const writePage = () => {
    const ta = h('textarea', { maxlength: '2000', required: true, 'aria-label': '새 글', placeholder: '하고 싶은 말을 적어 보세요', style: 'min-height:42dvh', value: draft, oninput: e => draft = e.target.value });
    return { title: '익명으로 쓰기', action: h('button', { class: 'do', form: 'write' }, '올리기'), body: [h('p', { class: 'hint' }, '앱에서는 대표와 관리자에게도 글쓴이가 보이지 않아요.'),
      h('form', { id: 'write', onsubmit: e => { e.preventDefault(); if (ta.value.trim()) act(e.submitter, async () => { await call('add_post', { p_body: ta.value }); draft = ''; tab = 'board'; closePage(); }); } }, ta)] };
  };
  const boardView = async () => {
    const list = h('div', { class: 'list' });
    const item = p => h('article', { class: 'post' }, h('button', { class: 'open', onclick: () => openPage({ type: 'post', p }) }, h('p', { class: 'clamp' }, p.body), h('small', {}, `${ago(p.at)}, 댓글 ${p.comments}${p.mine ? ', 내 글' : ''}`, p.reacts.some(Boolean) && h('span', { class: 'got' }, MOODS.map(([e], k) => p.reacts[k] > 0 && `${e} ${p.reacts[k]}  `)))));
    const more = h('button', { hidden: true, onclick: () => act(more, () => load(last)) }, '더 보기');
    let last = null;
    const load = async before => { const ps = await call('list_posts', { p_before: before }); list.append(...ps.map(item)); last = ps.at(-1)?.at; more.hidden = ps.length < 20; return ps; };
    const first = await load(null);
    return [h('p', { class: 'hint' }, '앱에서는 대표와 관리자에게도 글쓴이가 보이지 않아요.'),
      first.length ? list : h('p', { class: 'empty' }, '첫 글을 남겨 보세요.'), more];
  };

  // ---------- 채팅 ----------
  const chatTitle = c => c.peer ? `${c.name} ${c.gen}기` : '전체 채팅';
  const badge = n => n > 0 && h('span', { class: 'badge' }, n > 99 ? '99+' : String(n));
  const chatsView = async () => {
    const cs = await call('chat_list');
    return [h('div', { class: 'list' }, cs.map(c => cellRow(face(c.name, !c.peer), chatTitle(c), c.body || '첫 인사를 건네 보세요',
      h('span', { class: 'end-col' }, c.at && h('time', {}, ago(c.at)), badge(c.unread)), () => openPage({ type: 'chat', peer: c.peer, name: c.name, gen: c.gen })))),
      h('p', { class: 'hint' }, '1:1 채팅은 두 사람에게만 보여요. 새 상대는 위의 + 를 눌러 고르세요.')];
  };
  const pickPeer = async () => {
    const ms = (await call('list_members')).filter(m => m.status === 'approved' && m.id !== me.id);
    const d = sheet('누구와 채팅할까요?', ms.length ? h('div', { class: 'list' }, ms.map(m => cellRow(face(m.name), m.name, `${m.gen}기 / ${m.part}`, null, () => { d.close(); openPage({ type: 'chat', peer: m.id, name: m.name, gen: m.gen }); })))
      : h('p', { class: 'dim' }, '아직 다른 멤버가 없어요.'), h('div', { class: 'end' }, h('button', { class: 'plain', onclick: () => d.close() }, '닫기')));
  };
  const chatPage = async pg => {
    let msgs = [], busy = false;
    const box = h('div', { class: 'talk', role: 'log', 'aria-label': '대화' });
    const inp = h('input', { maxlength: '1000', required: true, 'aria-label': '메시지', placeholder: '메시지 쓰기', autocomplete: 'off', value: pg.draft || '', oninput: e => pg.draft = e.target.value });
    const older = h('button', { hidden: true, class: 'plain', onclick: () => act(older, async () => {
      const from = document.body.scrollHeight - scrollY, got = await call('chat_read', { p_peer: pg.peer, p_after: null, p_before: msgs[0].id });
      msgs = [...got, ...msgs]; older.hidden = got.length < 50; draw(); scrollTo(0, document.body.scrollHeight - from);
    }) }, '이전 대화 보기');
    const known = new Set();
    const draw = fresh => {
      let d = '', w = '';
      box.replaceChildren(...msgs.flatMap(m => {
        const dt = new Date(m.at), k = ymd(dt), out = [];
        if (k !== d) { out.push(h('p', { class: 'date' }, nice(k))); d = k; w = ''; }
        if (!m.mine && !pg.peer && m.who !== w) out.push(h('small', { class: 'from' }, m.name ? `${m.name} ${m.gen}기` : '떠난 멤버'));
        w = m.who;
        const b = m.mine ? h('button', { class: 'say', 'aria-label': `${m.body}, 눌러서 지우기`, onclick: () => ask('이 메시지를 지울까요?', '상대 화면에서도 사라져요.', '지우기', async () => { await call('chat_delete', { p_id: m.id }); await sync(); }, true) }, m.body) : h('p', { class: 'say' }, m.body);
        out.push(h('div', { class: 'line' + (m.mine ? ' me' : '') + (fresh && !known.has(m.id) ? ' fresh' : '') }, b, h('time', {}, `${pad(dt.getHours())}:${pad(dt.getMinutes())}`)));
        return out;
      }));
      if (!msgs.length) box.append(h('p', { class: 'empty' }, '첫 인사를 건네 보세요.'));
      msgs.forEach(m => known.add(m.id));
    };
    const end = () => scrollTo({ top: document.body.scrollHeight, behavior: still() ? 'auto' : 'smooth' });
    const sync = async () => {
      const last = msgs.at(-1)?.id ?? 0, got = await call('chat_read', { p_peer: pg.peer, p_after: last, p_before: null });
      const cut = got[0]?.id ?? Infinity, next = [...(got.length ? msgs.filter(m => m.id < cut) : []), ...got];
      if (next.length === msgs.length && next.every((m, i) => m.id === msgs[i].id)) return;
      const near = innerHeight + scrollY > document.body.scrollHeight - 120, more = (next.at(-1)?.id ?? 0) > last;
      msgs = next; draw(true); if (more && near) end();
    };
    msgs = await call('chat_read', { p_peer: pg.peer, p_after: null, p_before: null });
    older.hidden = msgs.length < 50; draw();
    // 보고 있는 동안 3초마다 새 글을 가져옵니다.
    const tick = () => setTimeout(async () => {
      if (!box.isConnected) return;
      if (!document.hidden && !busy) { busy = true; try { await sync(); } catch { /* 다음 차례에 다시 */ } busy = false; }
      tick();
    }, demo ? 600 : 3000);
    return { title: chatTitle(pg), body: [h('div', { style: 'text-align:center' }, older), box],
      after: () => { scrollTo(0, document.body.scrollHeight); tick(); },
      bar: h('form', { class: 'compose', onsubmit: e => { e.preventDefault(); const v = inp.value.trim(); if (v) act(e.target.querySelector('button'), async () => { await call('chat_send', { p_peer: pg.peer, p_body: v }); inp.value = pg.draft = ''; await sync(); end(); inp.focus(); }); } }, inp, h('button', { 'aria-label': '보내기' }, line(SEND))) };
  };

  // ---------- 위키 ----------
  // 나무마크의 자주 쓰는 문법만 읽습니다. 글자는 모두 텍스트로만 넣습니다.
  const wikiInline = (s, c) => {
    const out = [], re = /'''(.+?)'''|''(.+?)''|~~(.+?)~~|__(.+?)__|\[\[([^\[\]]+)\]\]|\[\*((?:\[\[[^\[\]]+\]\]|[^\[\]])+)\]|(https?:\/\/[^\s\]]+)/g;
    let i = 0, m;
    while ((m = re.exec(s))) {
      if (m.index > i) out.push(s.slice(i, m.index));
      i = re.lastIndex;
      const [, b, em, del, u, link, note, url] = m;
      if (b || em || del || u) out.push(h(b ? 'strong' : em ? 'em' : del ? 'del' : 'u', {}, wikiInline(b || em || del || u, c)));
      else if (note) {
        const n = c.notes.push(null), ref = h('button', { class: 'fn', 'aria-label': `각주 ${n}`, onclick: () => c.notes[n - 1].scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' }) }, `[${n}]`);
        c.notes[n - 1] = h('p', {}, h('button', { class: 'fn', 'aria-label': `본문의 각주 ${n}로`, onclick: () => ref.scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' }) }, `[${n}]`), ' ', wikiInline(note.trim(), c));
        out.push(ref);
      } else if (url || /^https?:\/\//i.test(link)) {
        const [to, text] = url ? [url, url] : [link.split('|')[0], link.split('|')[1] || link.split('|')[0]];
        out.push(h('a', { href: to, target: '_blank', rel: 'noopener noreferrer' }, text));
      } else {
        const [to, text] = link.split('|').map(x => x.trim());
        if (to.startsWith('분류:') && !text) c.cats.push(to); else if (to) out.push(docLink(to, text || to, c.have));
      }
    }
    if (i < s.length) out.push(s.slice(i));
    return out;
  };
  const docLink = (to, text, have) => h('button', { class: 'wl' + (have.has(to) || to.startsWith('분류:') ? '' : ' none'), title: have.has(to) ? to : `${to} (아직 없는 문서)`, onclick: () => openPage({ type: 'doc', title: to }) }, text);
  const wikiBody = (src, have) => {
    const c = { notes: [], cats: [], have }, top = h('div', { class: 'wiki' }), toc = [], num = [0, 0, 0];
    const stack = [[0, top]]; let list = null, table = null, quote = null, para = null;
    const end = () => { list = table = quote = para = null; };
    const put = e => stack.at(-1)[1].append(e);
    for (const raw of src.replace(/\r/g, '').split('\n')) {
      const t = raw.trim(), hd = /^(={2,4})\s*(.+?)\s*\1$/.exec(t);
      if (hd) {
        end();
        const lv = hd[1].length - 1; num[lv - 1]++; num.fill(0, lv);
        const no = num.slice(0, lv).map(x => x || 1).join('.') + '.', inside = h('div'), name = h('span', {}, wikiInline(hd[2], c));
        const sec = h('details', { open: true, class: 'sec l' + lv }, h('summary', {}, h('b', {}, no), ' ', name), inside);
        while (stack.at(-1)[0] >= lv) stack.pop();
        put(sec); stack.push([lv, inside]); toc.push([lv, no, name.textContent, sec]);
      } else if (/^-{4,}$/.test(t)) { end(); put(h('hr')); }
      else if (/^\s*\*\s+/.test(raw)) { if (!list) { end(); put(list = h('ul')); } list.append(h('li', { style: `margin-left:${Math.min(3, Math.max(0, raw.search(/\*/) - 1)) * 16}px` }, wikiInline(raw.replace(/^\s*\*\s+/, ''), c))); }
      else if (/^\|\|.*\|\|$/.test(t)) { if (!table) { end(); table = h('tbody'); put(h('div', { class: 'scroll' }, h('table', {}, table))); } table.append(h('tr', {}, t.slice(2, -2).split('||').map(x => h('td', {}, wikiInline(x.trim(), c))))); }
      else if (t.startsWith('>')) { if (!quote) { end(); put(quote = h('blockquote')); } quote.append(h('p', {}, wikiInline(t.slice(1).trim(), c))); }
      else if (!t) end();
      else { const kids = wikiInline(t, c); if (!kids.length) continue; if (!para) { end(); put(para = h('p')); } else para.append(h('br')); para.append(...kids); }
    }
    const jump = sec => { for (let e = sec; e && e !== top; e = e.parentElement) if (e.tagName === 'DETAILS') e.open = true; sec.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' }); };
    return [c.cats.length > 0 && h('div', { class: 'cats' }, '분류: ', c.cats.map((x, i) => [i > 0 && ' | ', docLink(x, x.slice(3), have)])),
      toc.length > 1 && h('details', { class: 'toc', open: true }, h('summary', {}, '목차'), toc.map(([lv, no, name, sec]) => h('button', { style: `padding-left:${(lv - 1) * 16}px`, onclick: () => jump(sec) }, h('b', {}, no), ' ' + name))),
      top, c.notes.length > 0 && h('div', { class: 'notes' }, c.notes)].filter(Boolean);
  };
  const stamp = t => { const d = new Date(t); return `${ymd(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const drafts = new Map();   // 쓰던 문서는 뒤로 나가도 남겨 둡니다.
  const newDoc = (title = '') => { const f = h('form', { onsubmit: e => {
    e.preventDefault(); const t = new FormData(f).get('title').trim().replace(/\s+/g, ' ');
    if (!t || /[[\]|]/.test(t)) return toast('문서 이름에는 [ ] | 를 쓸 수 없어요.');
    d.close(); openPage({ type: 'doc', title: t });
  } }, field('문서 이름', 'title', title, { maxlength: '60', required: true }), h('small', {}, '이미 있는 이름이면 그 문서로 가요.'), h('div', { class: 'end' }, h('button', { type: 'button', class: 'plain', onclick: () => d.close() }, '취소'), h('button', { class: 'main' }, '열기')));
    const d = sheet('새 문서', f); };
  const wikiView = async () => {
    const all = await call('wiki_list'), front = all.find(d => d.title === '비아');
    const row = (t, sub) => cellRow(null, t, sub, null, () => openPage({ type: 'doc', title: t }));
    const list = h('div', { class: 'list' }), head = h('h2', { class: 'cap' });
    const recent = () => { head.textContent = '최근 바뀐 문서'; list.replaceChildren(...(all.length ? all.slice(0, 30).map(d => row(d.title, `${ago(d.at)}, ${d.name || '떠난 멤버'}`)) : [h('p', { class: 'empty' }, '아직 문서가 없어요. 대문부터 만들어 보세요.')])); };
    let n = 0, wait;
    const q = h('input', { type: 'search', id: 'wiki-q', 'aria-label': '위키 검색', placeholder: `문서 ${all.length}개에서 검색`, autocomplete: 'off', oninput: () => { clearTimeout(wait); wait = setTimeout(find, 250); } });
    const find = () => act(null, async () => {
      const t = ++n, v = q.value.trim(); if (!v) return recent();
      const got = await call('wiki_search', { p_q: v }); if (t !== n) return;
      head.textContent = `검색 결과 ${got.length}개`;
      list.replaceChildren(...got.map(d => row(d.title, d.bit.replace(/\s+/g, ' '))), !got.some(d => d.title === v) && cellRow(null, `"${v}" 문서 만들기`, '', null, () => newDoc(v)) || '');
    });
    recent();
    return [      h('form', { onsubmit: e => { e.preventDefault(); const v = q.value.trim(); if (all.some(d => d.title === v)) openPage({ type: 'doc', title: v }); else find(); } }, q),
      h('div', { class: 'two' }, h('button', { class: 'main', onclick: () => openPage({ type: 'doc', title: '비아' }) }, front ? '대문' : '대문 만들기'), h('button', { disabled: !all.length, onclick: () => openPage({ type: 'doc', title: all[Math.floor(Math.random() * all.length)].title }) }, '아무 문서나')),
      h('section', {}, head, list)];
  };
  const docPage = async pg => {
    const [{ doc, links }, all] = await Promise.all([call('wiki_read', { p_title: pg.title, p_rev: pg.rev || null }), call('wiki_list')]);
    const have = new Set(all.map(d => d.title)), cat = pg.title.startsWith('분류:'), old = doc && doc.rev !== doc.last;
    const edit = () => openPage({ type: 'edit', title: pg.title });
    const back = links.length > 0 && h('section', {}, h('h2', {}, cat ? '이 분류의 문서' : '이 문서를 가리키는 문서'), h('p', {}, links.map((t, i) => [i > 0 && ', ', docLink(t, t, have)])));
    const manage = () => { const d = sheet(`${pg.title} 관리`, h('div', { class: 'list' },
      h('div', { class: 'row' }, h('span', { class: 'grow' }, doc.locked ? '잠겨 있어요' : '문서 잠그기', h('small', { style: 'display:block' }, '잠그면 관리자만 고칠 수 있어요.')), h('button', { onclick: e => act(e.target, async () => { await call('wiki_lock', { p_title: pg.title, p_on: !doc.locked }); d.close(); render(); }) }, doc.locked ? '잠금 풀기' : '잠그기')),
      h('div', { class: 'row' }, h('span', { class: 'grow' }, '이름 바꾸기', h('small', { style: 'display:block' }, '다른 문서의 링크는 직접 고쳐야 해요.')), h('button', { onclick: () => { d.close(); formSheet('이름 바꾸기', [field('새 이름', 'title', pg.title, { required: true, maxlength: '60', pattern: '[^\\[\\]\\|]*\\S[^\\[\\]\\|]*' })], async v => { const t = v.title.trim(); if (t !== pg.title) { await call('wiki_rename', { p_title: pg.title, p_new: t }); pg.title = t; } }); } }, '바꾸기')),
      h('div', { class: 'row' }, h('span', { class: 'grow' }, '문서 삭제', h('small', { style: 'display:block' }, '역사까지 모두 사라져요.')), h('button', { onclick: () => { d.close(); ask('문서를 지울까요?', `"${pg.title}" 문서와 고친 기록이 모두 사라지고 되돌릴 수 없어요.`, '지우기', async () => { await call('wiki_delete', { p_title: pg.title }); closePage(); }); } }, '삭제'))),
      h('div', { class: 'end' }, h('button', { class: 'plain', onclick: () => d.close() }, '닫기'))); };
    if (!doc) return [h('h2', { class: 'big' }, pg.title), !cat && h('p', { class: 'dim' }, '아직 없는 문서예요. 아는 내용이 있다면 첫 줄을 써 주세요.'), back, h('button', { class: 'main', onclick: edit }, cat ? '분류 설명 쓰기' : '이 문서 만들기')];
    return [h('div', {}, h('h2', { class: 'big' }, pg.title), h('small', {}, `${old ? '이 판을 쓴 때' : '마지막으로 고친 때'} ${stamp(doc.at)}, ${doc.name || '떠난 멤버'}`)),
      h('div', { class: 'acts' }, old ? h('button', { onclick: closePage }, '역사로') : [h('button', { onclick: edit }, doc.locked && !can('board') ? '편집 (잠김)' : '편집'), h('button', { onclick: () => openPage({ type: 'history', title: pg.title }) }, '역사'), can('board') && h('button', { onclick: manage }, '관리')]),
      old && h('p', { class: 'warn' }, `r${doc.rev} 옛 판이에요. 지금 판은 r${doc.last}예요.`), ...wikiBody(doc.body, have), back];
  };
  const HELP = [["'''굵게'''", '굵은 글씨'], ['~~취소~~', '취소선'], ['== 문단 ==', '큰 문단 (목차에 나와요)'], ['=== 문단 ===', '작은 문단'], ['[[문서]]', '다른 문서로 링크'], ['[[문서|글자]]', '다른 글자로 링크'], ['[* 설명]', '각주'], [' * 항목', '목록'], ['|| 칸 || 칸 ||', '표'], ['> 문장', '인용'], ['[[분류:이름]]', '분류에 넣기']];
  const editPage = async pg => {
    let d = drafts.get(pg.title);
    const [{ doc }, all] = await Promise.all([call('wiki_read', { p_title: pg.title, p_rev: null }), call('wiki_list')]);
    if (doc?.locked && !can('board')) return [h('h2', { class: 'big' }, pg.title), h('p', { class: 'dim' }, '잠긴 문서라 관리자만 고칠 수 있어요.')];
    if (d && !pg.seen) toast('쓰던 내용을 불러왔어요.');
    pg.seen = true; d ||= { body: doc?.body || '', base: doc?.rev || 0, note: '' };
    const keep = () => drafts.set(pg.title, d);
    const ta = h('textarea', { id: 'wiki-body', maxlength: '30000', 'aria-label': '문서 내용', spellcheck: 'false', style: 'min-height:46dvh', value: d.body, oninput: () => { d.body = ta.value; keep(); } });
    const view = h('div', { hidden: true, class: 'shown' }), clash = h('div', { hidden: true });
    const wrap = (a, b, hint) => { const { selectionStart: x, selectionEnd: y } = ta, mid = ta.value.slice(x, y) || hint; ta.setRangeText(a + mid + b, x, y); ta.focus(); ta.setSelectionRange(x + a.length, x + a.length + mid.length); d.body = ta.value; keep(); };
    const tools = h('div', { class: 'tools scroll' }, [['문단', '\n== ', ' ==\n', '문단 이름'], ['굵게', "'''", "'''", '굵은 글씨'], ['링크', '[[', ']]', '문서 이름'], ['목록', '\n * ', '', '항목'], ['표', '\n|| ', ' || 칸 ||\n|| 칸 || 칸 ||\n', '칸'], ['각주', '[* ', ']', '설명'], ['취소선', '~~', '~~', '지운 말'], ['분류', '[[분류:', ']]', '이름']].map(([l, ...w]) => h('button', { type: 'button', onclick: () => wrap(...w) }, l)));
    const seg = h('div', { class: 'seg' }, ['쓰기', '미리보기'].map((l, i) => h('button', { type: 'button', 'aria-pressed': String(!i), onclick: () => { [...seg.children].forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); ta.hidden = tools.hidden = !!i; view.hidden = !i; if (i) view.replaceChildren(...wikiBody(ta.value, new Set(all.map(x => x.title)))); } }, l)));
    const f = h('form', { id: 'edit', onsubmit: async e => {
      e.preventDefault(); const btn = e.submitter || root.querySelector('.do'); btn.disabled = true;
      try {
        await call('wiki_save', { p_title: pg.title, p_body: ta.value, p_summary: d.note, p_base: d.base });
        drafts.delete(pg.title); toast('저장했어요.'); closePage();
      } catch (err) {
        toast(err.message); btn.disabled = false;
        if (/그사이/.test(err.message)) await act(null, async () => {
          const now = (await call('wiki_read', { p_title: pg.title, p_rev: null })).doc; if (!now) return;
          d.base = now.rev; keep(); clash.hidden = false;
          clash.replaceChildren(h('p', { class: 'warn' }, `${now.name || '다른 멤버'} 님이 먼저 고쳤어요. 아래 최신 내용에서 필요한 부분을 내 글에 옮긴 뒤 다시 저장하세요. 그대로 저장하면 내 글이 최신 판이 돼요.`), h('textarea', { readonly: true, 'aria-label': '최신 내용', value: now.body }));
        });
      }
    } }, seg, tools, ta, view, clash, field('고친 내용 한 줄 요약 (선택)', 'note', d.note, { maxlength: '100', oninput: e => { d.note = e.target.value; keep(); } }),
      h('details', {}, h('summary', {}, '문법 도움말'), h('div', { class: 'help' }, HELP.map(([a, b]) => [h('code', {}, a), h('span', {}, b)]))));
    return { title: doc ? '문서 편집' : '새 문서', action: h('button', { class: 'do', form: 'edit' }, '저장'), body: [h('div', {}, h('h2', { class: 'big' }, pg.title), h('small', {}, '누가 고쳤는지 역사에 이름이 남아요.')), f] };
  };
  const historyPage = async pg => {
    const [hs, { doc }] = await Promise.all([call('wiki_history', { p_title: pg.title }), call('wiki_read', { p_title: pg.title, p_rev: null })]);
    const may = doc && (!doc.locked || can('board'));
    return [h('div', {}, h('h2', { class: 'big' }, `${pg.title} 역사`), h('small', {}, '언제든 옛 판으로 되돌릴 수 있어요.')),
      h('div', { class: 'list' }, hs.map((v, i) => h('div', { class: 'row' }, h('div', { class: 'grow' }, h('strong', {}, `r${v.rev} `), h('span', { style: `color:${v.diff < 0 ? 'var(--pink)' : 'var(--dim)'}` }, `(${v.diff > 0 ? '+' : ''}${v.diff})`), h('small', { style: 'display:block' }, `${stamp(v.at)}, ${v.name || '떠난 멤버'}`), v.summary && h('p', {}, v.summary)),
        i > 0 && h('button', { class: 'plain', onclick: () => openPage({ type: 'doc', title: pg.title, rev: v.rev }) }, '보기'),
        i > 0 && may && h('button', { onclick: () => ask('이 판으로 되돌릴까요?', `지금 내용은 역사에 남고, r${v.rev} 내용이 새 판으로 저장돼요.`, '되돌리기', async () => { const o = (await call('wiki_read', { p_title: pg.title, p_rev: v.rev })).doc; await call('wiki_save', { p_title: pg.title, p_body: o.body, p_summary: `r${v.rev}로 되돌림`, p_base: doc.rev }); }) }, '되돌리기'))))];
  };

  // ---------- 휴대폰 알림 ----------
  const KINDS = [['dm', '1:1 채팅', '누가 보냈는지만 알려 주고 내용은 안 보여요'], ['all', '전체 채팅', '새 글이 올라오면'], ['band', '합주', '잡히거나 바뀌거나 취소되면'], ['join', '가입 신청', '승인할 수 있는 사람에게만']];
  const push = {
    ok: !demo && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
    // 아이폰은 홈 화면에 추가한 앱에서만 알림을 쓸 수 있습니다.
    apple: !demo && /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone,
    sub: async () => push.ok ? (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()) || null : null,
    save: (s, kinds) => { const j = s.toJSON(); return call('push_save', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_kinds: kinds }); },
    on: async () => {
      if (await Notification.requestPermission() !== 'granted') throw new Error('알림이 막혀 있어요. 휴대폰이나 브라우저 설정에서 이 앱의 알림을 허용해 주세요.');
      const { key } = await call('push_info', { p_endpoint: '' });
      if (!key) throw new Error('알림 서버가 아직 준비되지 않았어요.');
      await navigator.serviceWorker.register('sw.js'); const reg = await navigator.serviceWorker.ready;
      const bytes = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      await push.save(await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes }), KINDS.map(k => k[0]));
    },
    off: async () => { const s = await push.sub(); if (s) { await call('push_off', { p_endpoint: s.endpoint }); await s.unsubscribe(); } },
  };
  const pushPanel = async () => {
    if (demo) return null;
    const box = (...kids) => h('section', { class: 'panel', id: 'push' }, h('h2', {}, '알림'), ...kids);
    if (!push.ok) return box(h('p', { class: 'dim' }, push.apple ? '아이폰에서는 홈 화면에 추가한 앱에서만 알림을 받을 수 있어요. 사파리 아래쪽 공유 버튼에서 "홈 화면에 추가"를 누르고, 홈 화면의 비아를 열어 다시 와 주세요.' : '이 브라우저는 알림을 지원하지 않아요.'));
    const s = await push.sub(), kinds = s && (await call('push_info', { p_endpoint: s.endpoint })).kinds;
    if (!kinds) return box(h('p', { class: 'dim' }, `새 채팅${sees() ? '과 합주' : ''} 소식을 이 기기로 받아요. 익명방 글은 알리지 않아요.`),
      h('button', { class: 'main', onclick: async e => { if (await act(e.currentTarget, push.on)) { toast('이 기기에서 알림을 켰어요.'); render(); } } }, '알림 켜기'));
    const f = h('form', { onchange: () => act(null, () => push.save(s, new FormData(f).getAll('k'))) },
      KINDS.filter(([k]) => k !== 'join' || can('members')).filter(([k]) => k !== 'band' || sees()).map(([k, l, t]) => h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'k', value: k, checked: kinds.includes(k) }), h('span', {}, l, h('small', {}, t)))),
      KINDS.filter(([k]) => (k === 'join' && !can('members')) || (k === 'band' && !sees())).filter(([k]) => kinds.includes(k)).map(([k]) => h('input', { type: 'hidden', name: 'k', value: k })));
    return box(f, h('button', { onclick: async e => { if (await act(e.currentTarget, push.off)) { toast('이 기기에서 알림을 껐어요.'); render(); } } }, '이 기기에서 알림 끄기'));
  };
  // 알림을 눌러 들어왔을 때 그 화면으로
  const goTo = g => {
    if (!g || me?.status !== 'approved' || document.querySelector('dialog[open]') || (g.tab === 'band' && !sees())) return;
    if (g.tab) { page = null; trail.length = 0; tab = g.tab; render(); }
    else if (g.type === 'members' || (g.type === 'chat' && !(page?.type === 'chat' && page.peer === g.peer))) openPage(g);
  };
  if (push.ok) navigator.serviceWorker.addEventListener('message', e => goTo(e.data?.go));

  // ---------- 멤버 ----------
  const permSheet = m => {
    // 등급이 있으면 권한 네 가지를 모두 가지므로 따로 고르지 않습니다. 대표는 등급만 표시용으로 고릅니다.
    const list = h('div', {}, PERMS.map(([k, l, t]) => h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'p', value: k, checked: m.perms.includes(k) }), h('span', {}, l, h('small', {}, t))))),
      note = h('small', {}, m.is_owner ? '대표는 등급과 상관없이 모든 권한을 가져요.' : '곡 관리, 합주 확정, 가입 승인, 익명방과 위키 관리를 모두 할 수 있어요.'),
      pick = h('select', { name: 'title', id: 'title', onchange: () => show() }, [['', '없음'], ['동장', '동장'], ['부동장', '부동장']].map(([v, l]) => h('option', { value: v, selected: v === m.title }, l))),
      show = () => { list.hidden = m.is_owner || !!pick.value; note.hidden = !list.hidden; };
    show();
    const f = h('form', { onsubmit: async e => { e.preventDefault(); if (await act(f.querySelector('.main'), async () => {
      if (!list.hidden) await call('set_perms', { p_id: m.id, p_perms: new FormData(f).getAll('p') });
      if (pick.value !== m.title) await call('set_title', { p_id: m.id, p_title: pick.value });
      if (m.id === me.id) await refreshMe();
    })) { d.close(); toast(`${m.name} 님의 ${m.is_owner ? '등급' : '등급과 권한'}을 저장했어요.`); render(); } } },
      h('label', {}, '등급', pick), note, list,
      h('div', { class: 'end' }, h('button', { type: 'button', class: 'plain', onclick: () => d.close() }, '취소'), h('button', { class: 'main' }, '저장')));
    const d = sheet(`${m.name} 님 ${m.is_owner ? '등급' : '등급과 권한'}`, f, !m.is_owner && h('div', { class: 'list' },
      h('div', { class: 'row' }, h('span', { class: 'grow' }, '대표 넘기기', h('small', { style: 'display:block' }, '이 멤버가 새 대표가 돼요.')), h('button', { onclick: () => { d.close(); ask('대표를 넘길까요?', `${m.name} 님이 대표가 되고, 나는 관리자 권한을 가진 멤버로 남아요. 되돌리려면 새 대표가 다시 넘겨줘야 해요.`, '대표 넘기기', async () => { await call('transfer_owner', { p_id: m.id }); await refreshMe(); }); } }, '넘기기')),
      h('div', { class: 'row' }, h('span', { class: 'grow' }, '멤버에서 내보내기', h('small', { style: 'display:block' }, '이 멤버의 투표와 시간표가 지워져요.')), h('button', { onclick: () => { d.close(); ask('내보낼까요?', `${m.name} 님은 앱을 쓸 수 없게 돼요. 거절한 신청 목록에서 다시 승인할 수 있어요.`, '내보내기', () => call('remove_member', { p_id: m.id })); } }, '내보내기'))));
  };
  const membersView = async () => {
    const ms = await call('list_members'), pick = s => ms.filter(m => m.status === s);
    const review = (m, ok) => e => act(e.target, async () => { await call('review_member', { p_id: m.id, p_ok: ok }); toast(ok ? `${m.name} 님을 승인했어요.` : '신청을 거절했어요.'); await refreshMe(); await render(); });
    const genForm = m => formSheet(`${m.name} 님 기수`, [genField(m.gen, maxGen())], v => call('set_gen', { p_id: m.id, p_gen: +v.gen }), async () => { await act(null, refreshMe); render(); });
    const genBtn = m => can('members') && (!m.is_owner || m.id === me.id) && h('button', { class: 'plain', onclick: () => genForm(m) }, '기수 수정');
    const wait = pick('pending'), no = pick('rejected'), alarm = await pushPanel().catch(() => null);
    const myForm = m => formSheet('내 정보', [field('이름', 'name', m.name, { required: true, maxlength: '20', pattern: '.*\\S.*' }), partField(m.part)], (v, f) => call('update_profile', { p_name: v.name, p_part: partOf(f) }), async () => { await act(null, refreshMe); render(); });
    const row = m => {
      const mine = m.id === me.id, info = [`${m.gen}기${m.active ? ' 활동' : ''}`, m.part, m.is_owner ? '대표' : m.title ? '관리 권한 전체' : PERMS.filter(([k]) => m.perms.includes(k)).map(x => x[1]).join(', ')].filter(Boolean).join(' / ');
      // 할 수 있는 일이 하나면 바로, 여럿이면 아래에서 메뉴가 올라옵니다.
      const acts = [mine ? ['내 정보 수정', () => myForm(m)] : ['채팅하기', () => openPage({ type: 'chat', peer: m.id, name: m.name, gen: m.gen })],
        me.is_owner && [mine ? '내 등급' : '등급과 권한', () => permSheet(m)], can('members') && (!m.is_owner || mine) && ['기수 수정', () => genForm(m)]].filter(Boolean);
      const open = () => { if (acts.length === 1) return acts[0][1](); const d = sheet(m.name, h('p', { class: 'dim' }, info), h('div', { class: 'list' }, acts.map(([l, fn]) => cellRow(null, l, '', null, () => { d.close(); fn(); })))); };
      return h('button', { class: 'item member', onclick: open }, face(m.name), h('span', { class: 'tx' }, h('strong', {}, m.name, m.title && h('span', { class: 'tag' }, m.title), mine && h('small', {}, ' 나')), h('small', {}, info)), h('span', { class: 'go' }, icon(acts.length === 1 ? (mine ? 'next' : 'chat') : 'dots')));
    };
    return [wait.length > 0 && h('section', {}, h('h2', { class: 'cap' }, `가입 신청 ${wait.length}명`), h('div', { class: 'cards' }, wait.map(m => h('div', { style: 'display:grid;gap:12px' }, h('div', { class: 'row' }, face(m.name), h('div', { class: 'grow' }, h('h3', {}, m.name), h('small', {}, [`${m.gen}기`, m.part].filter(Boolean).join(' / ')))), m.message && h('p', {}, m.message), h('div', { class: 'row' }, h('button', { class: 'main grow', onclick: review(m, true) }, '승인'), h('button', { onclick: review(m, false) }, '거절'), genBtn(m)))))),
      alarm,
      h('section', {}, h('h2', { class: 'cap' }, `멤버 ${pick('approved').length}명`), h('div', { class: 'list' }, pick('approved').map(row)),
        h('p', { class: 'hint' }, `지금 활동 기수는 ${me.newest - 1}기와 ${me.newest}기예요. 합주와 곡 투표는 활동 기수만 볼 수 있어요.`)),
      me.is_owner && h('section', {}, h('h2', { class: 'cap' }, '설정'), h('label', { class: 'panel' }, '기수가 바뀌는 날', h('select', { id: 'turn-month', onchange: e => act(e.target, async () => { await call('set_turn_month', { p_month: +e.target.value }); await refreshMe(); await render(); toast('기수가 바뀌는 날을 바꿨어요.'); }) }, Array.from({ length: 12 }, (_, i) => h('option', { value: String(i + 1), selected: me.turn_month === i + 1 }, `해마다 ${i + 1}월 1일`))))),
      no.length > 0 && h('details', {}, h('summary', { class: 'dim' }, `거절하거나 내보낸 계정 ${no.length}`), h('div', { class: 'list' }, no.map(m => h('div', { class: 'row' }, h('span', { class: 'grow' }, `${m.name}, ${m.gen}기`), h('button', { onclick: review(m, true) }, '승인'))))),
      h('button', { onclick: logout }, '로그아웃')];
  };

  // ---------- 틀 ----------
  // 홈에는 가장 가까운 합주 하나만 크게 보여 줍니다. 합주를 못 보는 기수에게는 최근 채팅 하나를 보여 줍니다.
  const homeView = async () => {
    const ok = sees();
    const [mem, up, songs, chats] = await Promise.all([call('list_members'), ok ? call('upcoming', { p_from: today() }) : [], ok ? call('list_songs') : [], ok ? [] : call('chat_list')]);
    const people = mem.filter(m => m.active), picked = songs.filter(s => s.picked), r = up[0];
    const partsOf = p => (p.part || '세션 미정').split(', ');
    const parts = [...new Set(people.flatMap(partsOf))].sort((a, b) => (PARTS.indexOf(a) + 1 || 99) - (PARTS.indexOf(b) + 1 || 99));
    const sec = (title, rows, none) => h('section', {}, h('h2', {}, title), rows.length ? rows.map(([a, b]) => h('div', { class: 'row' }, h('strong', {}, a), h('span', {}, b))) : h('span', {}, none));
    const one = (label, big, sub, note, onclick) => h('button', { class: 'one', onclick }, h('small', {}, label), h('strong', { class: /^\d+월/.test(big) && sub ? '' : 'long' }, big), sub && h('span', {}, sub), note && h('small', {}, note));
    const left = r && Math.round((day(r.day) - day(today())) / 864e5), talk = [...chats].sort((a, b) => (b.at || '').localeCompare(a.at || ''))[0];
    return { news: [ok && sec('다가오는 합주', up.map(r => [`${nice(r.day)} ${span(r)}`, r.place]), '아직 잡힌 합주가 없어요.'),
      ok && sec('확정한 곡', picked.map(s => [s.title, s.artist]), '아직 확정한 곡이 없어요.'),
      sec(`활동 기수 ${me.newest - 1}기, ${me.newest}기`, parts.map(k => [k, people.filter(p => partsOf(p).includes(k)).map(p => p.name).join(', ')]), '아직 활동 기수 멤버가 없어요.')].filter(Boolean),
    body: [r ? one(['오늘 합주', '내일 합주'][left] || `${left}일 뒤 합주`, `${day(r.day).getMonth() + 1}월 ${day(r.day).getDate()}일`, `${WD[day(r.day).getDay()]}요일 ${span(r)}`, r.place, () => toTab('band'))
      : ok ? one('다음 합주', '아직 없어요', '되는 시간을 칠해 주세요', '', () => toTab('band'))
      : one(chatTitle(talk), talk.body || '첫 인사를 건네 보세요', '', '', () => openPage({ type: 'chat', peer: talk.peer, name: talk.name, gen: talk.gen }))] };
  };
  const TABS = [['home', '홈', homeView], ['band', '합주', bandView], ['songs', '곡', songsView], ['chat', '채팅', chatsView], ['wiki', '위키', wikiView], ['board', '익명방', boardView]];
  const tabs = () => TABS.filter(([k]) => sees() || !['band', 'songs'].includes(k));
  const TITLES = { band: '합주', songs: '합주곡 투표', chat: '채팅', wiki: '비아위키', board: '익명방', post: '익명방', doc: '비아위키', edit: '문서 편집', history: '비아위키', write: '익명으로 쓰기', members: '멤버' };
  const PAGES = { post: pg => postPage(pg.p), doc: docPage, edit: editPage, history: historyPage, chat: chatPage, write: writePage, members: membersView };
  // 오른쪽 위 + 버튼: 화면마다 만드는 것이 다르고, 권한이 없으면 누가 할 수 있는지 알려 줍니다.
  const adder = () => {
    if (tab === 'home') return null;
    const [label, ok, fn, why] = tab === 'band' ? ['합주 잡기', can('schedule'), () => rehearsalForm(null, today() > S.week ? today() : S.week), '합주는 대표와 권한을 받은 멤버가 잡아요']
      : tab === 'chat' ? ['새 채팅', true, () => act(null, pickPeer)]
      : tab === 'wiki' ? ['새 문서', true, () => newDoc()]
      : tab === 'songs' ? ['곡 추가', can('songs'), () => songForm(), '곡은 대표와 권한을 받은 멤버가 올려요'] : ['익명 글쓰기', true, () => openPage({ type: 'write' })];
    return h('button', { class: 'add' + (ok ? '' : ' off'), 'aria-label': label, onclick: () => ok ? fn() : toast(why) }, line(PLUS));
  };
  const demoBar = () => demo && h('div', { class: 'demo' }, h('label', { for: 'demo-user', style: 'color:inherit' }, '체험판'), h('select', { id: 'demo-user', onchange: async e => { await flush(); dirty.clear(); demo.user = e.target.value; S.sel = null; draft = ''; tab = 'home'; page = null; trail.length = 0; root.dataset.tab = ''; boot(); } }, demo.users.map(([k, l]) => h('option', { value: k, selected: k === demo.user }, `${l}로 보기`))));
  const refreshMe = async () => { me = await call('me'); };
  // 위 막대, 본문, 아래 탭을 한 번에 바꿉니다. 한 겹 들어가거나 나올 때는 화면이 옆으로 밀립니다.
  const paint = async (view, { title, action, body, bar, news, after }, kind, y, cls = '') => {
    const home = view === 'home', name = page ? title || (page.type === 'chat' ? chatTitle(page) : TITLES[page.type]) : TITLES[tab];
    const put = () => {
      root.dataset.tab = view;
      root.replaceChildren(...[demoBar(),
        !home && h('header', { class: 'top' + (page ? ' sub' : '') }, page && h('button', { class: 'back', 'aria-label': '뒤로', onclick: closePage }, line(BACK)), h('h1', {}, name), h('div', { class: 'side' }, action || (!page && adder()))),
        h('main', { class: (home ? 'home ' : '') + (page?.type === 'chat' ? 'chat ' : '') + cls }, ...body.flat().filter(Boolean)),
        bar || (!page && h('nav', { 'aria-label': '메뉴' }, tabs().map(([k, l]) => h('button', { 'data-k': k, 'aria-current': k === tab ? 'page' : null, onclick: () => toTab(k) }, icon(k), h('span', {}, l), k === 'chat' && badge(me.unread)))))].filter(Boolean));
      veil.home(home, me.pending, news);
      scrollTo(0, y); after?.();
    };
    if (!kind || still() || document.hidden || !document.startViewTransition || innerWidth > 700) return put();
    document.documentElement.dataset.go = kind;
    const v = document.startViewTransition(put), off = () => { delete document.documentElement.dataset.go; };
    v.ready.catch(() => { }); v.finished.then(off, off);
    await v.updateCallbackDone;
  };
  const toTab = async k => {
    if (tab === 'band' && !await flush()) return;
    if (k === tab && scrollY > 0) return scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' });   // 보던 탭을 다시 누르면 맨 위로
    tab = k;
    root.querySelectorAll('nav button').forEach(b => b.dataset.k === k ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    await act(null, refreshMe); me?.status === 'approved' ? render() : boot();
  };
  const bones = () => [h('div', { class: 'bones', role: 'status', 'aria-label': '불러오는 중' }, [1, 2, 3, 4].map(() => h('i')))];
  const render = async () => {
    const t = ++turn, was = root.dataset.tab, kind = dir; dir = '';
    if (!tabs().some(x => x[0] === tab)) tab = 'home';
    const view = page ? `page-${page.type}${page.title ? ':' + page.title + (page.rev || '') : ''}` : tab, same = was === view;
    let out, early = false;
    // 서버가 느리면 화면부터 넘기고 내용은 오는 대로 채웁니다.
    const slow = !same && was && view !== 'home' && setTimeout(() => { if (t === turn && me) { early = true; paint(view, { body: bones() }, kind, 0); } }, 180);
    try { out = await (page ? PAGES[page.type](page) : TABS.find(x => x[0] === tab)[2]()); }
    catch (e) { out = [h('div', { class: 'empty' }, h('p', {}, e.message), h('button', { onclick: () => boot() }, '다시 시도'))]; }
    clearTimeout(slow);
    if (t !== turn || !me) return;
    // 투표 뒤 순서가 바뀌면 곡이 제자리에서 새 자리로 미끄러집니다.
    const old = new Map(same ? [...root.querySelectorAll('.song')].map(e => [e.dataset.id, [e.getBoundingClientRect().top, e.querySelector('.bar i').style.width]]) : []);
    await paint(view, Array.isArray(out) ? { body: out } : out, early ? '' : kind, same ? scrollY : kind === 'pop' ? ys.get(view) || 0 : 0, same || !was || kind ? '' : 'enter');
    if (!still()) for (const e of root.querySelectorAll('.song')) {
      const o = old.get(e.dataset.id), i = e.querySelector('.bar i'); if (!o) continue;
      const d = o[0] - e.getBoundingClientRect().top;
      if (d) e.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
      if (o[1] !== i.style.width) i.animate([{ width: o[1] }, { width: i.style.width }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
  };
  addEventListener('scroll', () => root.classList.toggle('scrolled', scrollY > 6), { passive: true });
  // 채팅이 왔는지, 권한이나 기수가 바뀌었는지 가끔 확인합니다.
  setInterval(async () => {
    if (document.hidden || me?.status !== 'approved' || page) return;
    const old = me, t = turn;
    try {
      const now = await call('me'); if (t !== turn || page) return;
      if (now?.status !== 'approved') return boot(true);
      me = now;
      const b = root.querySelector('nav [data-k=chat]'); b?.querySelector('.badge')?.remove(); if (me.unread) b?.append(badge(me.unread));
      if (old.active !== me.active || old.is_owner !== me.is_owner || old.title !== me.title || old.perms.join() !== me.perms.join()) { if (!document.querySelector('dialog[open]')) render(); }
    } catch { /* 다음 차례에 다시 */ }
  }, 20000);
  const boot = async quiet => { await load(quiet); veil.reveal(); };
  const load = async quiet => {
    turn++;
    try {
      let nick = '';
      if (demo?.user === 'out') { me = null; return loginView(); }
      if (sb) {
        const { data: { session } } = await sb.auth.getSession();
        if (!session) { root.dataset.tab = ''; me = null; return loginView(new URLSearchParams(location.search).has('error') && '로그인이 끝나지 않았어요. 다시 시도해 주세요.'); }
        nick = session.user.user_metadata?.name || session.user.user_metadata?.nickname || '';
      }
      await refreshMe();
      if (!me) return joinView(nick);
      if (me.status !== 'approved') return waitView();
      await render();
      const go = location.hash.match(/^#go=(.+)/);
      if (go) { history.replaceState(null, '', location.pathname); try { goTo(JSON.parse(decodeURIComponent(go[1]))); } catch { /* 잘못된 주소 */ } }
    } catch (e) {
      if (quiet === true) { waitT = setTimeout(() => boot(true), 15000); return; }
      gate(true, h('h1', {}, '연결하지 못했어요'), h('p', {}, e.message), h('button', { class: 'main', onclick: () => boot() }, '다시 시도'));
    }
  };
  // 앱으로 돌아오면 최신 내용으로 바꿉니다. 글을 쓰거나 창이 열려 있으면 건드리지 않습니다.
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) { if (dirty.size) flush(); return; }
    if (!me || veil.busy || document.querySelector('dialog[open]') || document.activeElement?.matches('input,textarea')) return;
    boot(true);
  });
  addEventListener('beforeunload', e => { if (dirty.size) { flush(); e.preventDefault(); } });
  boot();
})();
