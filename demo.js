// 체험판 서버: config.js 가 비어 있을 때만 쓰입니다. 새로고침하면 처음으로 돌아갑니다.
window.viaDemo = function (ymd) {
  const ALL = ['songs', 'schedule', 'members', 'board'];
  let seq = 0;
  const id = () => 'x' + ++seq;
  const fail = m => { throw new Error(m); };
  let turn = 3;
  const newest = () => { const d = new Date(); return d.getFullYear() - 2009 - (d.getMonth() + 1 < turn ? 1 : 0); };
  const N = newest();
  const mk = (i, name, part, status, is_owner, perms, gen, message = '') => ({ id: i, name, part, status, is_owner, perms, title: '', gen, message });
  const rank = m => ['', '부동장', '동장'].indexOf(m.title);
  const active = m => m?.status === 'approved' && m.gen >= newest() - 1 && m.gen <= newest();
  const members = [
    mk('u1', '김비아', '보컬', 'approved', true, [], N),
    mk('u2', '박하늘', '기타', 'approved', false, ['songs'], N),
    mk('u3', '이도윤', '베이스', 'approved', false, [], N - 1),
    mk('u4', '최서아', '드럼', 'approved', false, [], N),
    mk('u5', '정유진', '키보드, 보컬', 'approved', false, [], N - 1),
    mk('u6', '한지우', '기타', 'pending', false, [], N, '일렉기타 3년 쳤어요!'),
    mk('u8', '오태윤', '기타', 'approved', false, [], N - 3),
  ];
  const users = [['u1', '대표'], ['u2', '곡 관리자'], ['u3', '일반 멤버'], ['u8', '활동 기수가 아닌 멤버'], ['u6', '승인 대기자'], ['u7', '새 가입자'], ['out', '로그인 전으']];
  let uid = 'u1';
  const day = n => { const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7 + n); return ymd(d); };
  const cells = new Map();
  const put = (m, d, h, ok) => { const k = m + d + h; ok === null ? cells.delete(k) : cells.set(k, { m, d, h, ok }); };
  ['u1', 'u2', 'u3', 'u4', 'u5'].forEach((m, i) => {
    for (let w = 0; w < 14; w++) for (let n = 0; n < (w % 7 > 4 ? 5 : 4); n++) {
      const r = (w % 7 * 5 + n * 3 + i * 4) % 11;
      if (r < 7 || (w % 7 === 3 && n > 1)) put(m, day(w), n, true); else if (r < 10) put(m, day(w), n, false);
    }
  });
  let rehearsals = [{ id: id(), day: day(10), first_slot: 2, last_slot: 3, place: '학생회관 합주실', note: '앰프 케이블 챙기기' }];
  const song = (title, artist, votes, picked = false, note = '') => ({ id: id(), title, artist, link: '', note, picked, votes: new Set(votes) });
  let songs = [
    song('한 페이지가 될 수 있게', 'DAY6', ['u1', 'u2', 'u4', 'u5'], true),
    song('나는 나비', 'YB', ['u2', 'u3', 'u4'], false, '마지막 곡으로 좋을 듯'),
    song('밤이 깊었네', '크라잉넛', ['u3', 'u5']),
    song('Creep', 'Radiohead', ['u1']),
  ];
  const ago = min => new Date(Date.now() - min * 6e4).toISOString();
  const say = (author, body, min) => ({ id: id(), author, body, at: ago(min) });
  let posts = [
    { r: [['u2', 'u5'], ['u3'], [], [], ['u2']], ...say('u4', '다음 합주 끝나고 다 같이 밥 먹을 사람?', 42), comments: [say('u2', '저요', 30), say('u4', '떡볶이 어때요', 21), say('u5', '좋아요!', 8)] },
    { r: [[], ['u1', 'u4'], [], ['u2'], []], ...say('u3', '합주실 앰프 하나 잡음 심한데 저만 그런가요', 1500), comments: [say('u1', '왼쪽 거 맞죠? 관리실에 말해 둘게요', 1430)] },
  ];
  const me = () => members.find(m => m.id === uid);
  const has = p => { const m = me(); return m?.status === 'approved' && (m.is_owner || (m.title || m.perms.includes(p)) && (!['songs', 'schedule'].includes(p) || active(m))); };
  const need = p => {
    if (me()?.status !== 'approved') fail('승인된 멤버만 쓸 수 있어요.');
    if (p === 'view' || p === 'active') { if (!active(me()) && !(p === 'view' && me().is_owner)) fail('활동 기수만 쓸 수 있어요.'); return; }
    if (p === 'owner' ? !me().is_owner : p && !has(p)) fail('이 작업을 할 권한이 없어요.');
  };
  const who = i => members.find(m => m.id === i);
  const inWeek = (d, s) => { const e = new Date(s + 'T00:00'); e.setDate(e.getDate() + 7); return d >= s && d < ymd(e); };
  const byTime = (a, b) => (a.day + String(a.first_slot).padStart(2)).localeCompare(b.day + String(b.first_slot).padStart(2));
  let chat = [], cid = 0; const seen = {};
  const room = (a, b) => b ? [a, b].sort().join(':') : 'all';
  const talk = (from, to, body, min) => chat.push({ id: ++cid, room: room(from, to), sender: from, body, at: ago(min) });
  talk('u4', null, '이번 합주 악보 다들 받았어요?', 190); talk('u2', null, '네! 1절까지 연습했어요', 185); talk('u5', null, '저는 내일까지 볼게요', 180);
  talk('u2', 'u1', '후보곡 하나 더 올려도 될까요?', 50); talk('u1', 'u2', '좋아요, 올려 주세요', 47); talk('u2', 'u1', '올렸어요 🎸', 12);
  const unread = x => chat.filter(c => c.room === x.room && c.sender !== uid && c.id > (seen[uid + x.room] || 0)).length;
  const rooms = () => [{ peer: null, room: 'all' }, ...members.filter(m => m.id !== uid && chat.some(c => c.room === room(uid, m.id))).map(m => ({ peer: m.id, room: room(uid, m.id) }))];
  const T3 = "'''", docs = [];
  const save = (title, body, name, summary, min) => { let d = docs.find(x => x.title === title); if (!d) docs.push(d = { title, locked: false, revs: [] }); d.revs.push({ rev: d.revs.length + 1, body, summary, at: ago(min), name }); };
  const cur = d => d.revs.at(-1);
  save('비아', `${T3}비아(VIA)${T3}는 우리 밴드 동아리다.`, '김비아', '첫 판', 9000);
  save('비아', `[[분류:밴드]]
${T3}비아(VIA)${T3}는 우리 학교 밴드 동아리다. 상징색은 버건디와 검정.[* 앱 색도 여기서 따왔다.]

== 개요 ==
우리의 뿌리는 [[飛我사상]]이고, 연도는 [[VC]]로 센다.
매주 한 번 [[합주실]]에서 모인다. 합주 시간은 앱에서 각자 되는 시간을 칠해서 정한다.

== 기수 ==
|| ${T3}연도${T3} || ${T3}신규 기수${T3} || ${T3}활동 기수${T3} ||
|| 2026 || 17기 || 16기, 17기 ||
|| 2027 || 18기 || 17기, 18기 ||

=== 신규 부원 ===
입부하면 가장 먼저 [[신입 부원 안내]]를 읽자.

== 합주 ==
 * 곡은 투표로 정한다.
 * 악보는 합주 이틀 전까지 올린다. ~~지켜진 적은 드물다~~
 * 장비 문제는 [[합주실|합주실 문서]]에 적어 둔다.

> 틀려도 끝까지 치자.`, '박하늘', '기수 표 추가', 300);
  save('합주실', `[[분류:장소]]
학생회관에 있는 합주실. [[비아]]가 정기적으로 쓴다.

== 장비 ==
 * 기타 앰프 2대. 왼쪽 앰프는 잡음이 난다.[* 관리실에 말해 둔 상태.]
 * 드럼 1세트

== 이용 규칙 ==
나갈 때 ${T3}앰프 전원${T3}을 꼭 끈다.`, '이도윤', '장비 정리', 95);
  save('VC', `[[분류:역사]]
'''VC'''는 비아의 연도를 세는 방법이다. VC는 1년을 한 연도로 하며, 연도의 교체는 3월에 이루어진다.

== 명명법 ==
VC세기는 '''V.(O/A)C + 집권 기수'''로 표기한다. 약식으로 OC, AC로 표기한다.

== 시대 구분 ==
|| '''이름''' || '''뜻''' || '''시기''' ||
|| OC || Original Century || 10기 이전 전대 집권 시기 ||
|| AC || Anno Century || 11~15기 집권 시기 ||
|| NC || New Century || 16기와 그 이후 기수 집권 시기 ||

OC는 기록된 정보가 별로 없다. 많아야 인원 수와 이름 정도이다.`, '김비아', '첫 판', 70);
  save('飛我사상', `[[분류:사상]]
'''飛我사상'''은 비아의 뿌리가 되는 주요한 사상이다.

== 개요 ==
비아의 모든 단원들은 이 사상에 맞게 자신의 연주를 갈고닦아가고 있다.
飛我사상은 각각 '飛'와 '我'로 이루어져 있으며, 비아의 시스템과 연결되어 있을 것으로 추정된다. '飛' 이외에 나머지 '我'에 대해서는 아직 밝혀지지는 않았다.

== 飛 ==
飛는 연주자가 연주 중 무아의 상태에 빠지는 것을 의미한다.
이는 마치 '악기와의 물아일체'의 경지와 비슷하다고 할 수 있는데, 오직 악기에 온전히 몰입하게 되는 물아일체와는 다른, 飛는 모든 형태의 음악적 행위에 통달한 상태를 의미한다.[* 그래서 비아 비하인드 영상을 보면 항상 미친 듯 날뛰고 있다.] 때문에, 하늘을 난다는 뜻의 飛를 이름으로 사용한다.

위 내용을 읽어 보면 얼핏 잘 노는 사람을 뜻하는게 아닌가 하는 생각이 든다. 물론 비아 단원들이 굉장히 잘 놀기는 하지만, 노는 와중에도 각 분야에 통달한 실력자이기 때문에 飛가 성립하는 것.

=== 성립 조건 ===
반드시 飛가 성립하려면 쾌락의 추구와, 자유분방함, 그리고 그에 수반되는 음악적 능력이 필요하다.
 * '''자유''': 飛에서 추구하는 자유는 현대의 제한된 자유와는 약간 다르다. 공동체를 추구하는 비아의 성향을 반영해, 비아의 공동체에 해를 끼치지 않는 선에서는 어떠한 행동도 자유이다. __비아의 공동체에 해를 끼치지 않는 선에서.__
 * '''음악적 능력''': 굉장히 보수적인 편이다.

== 飛我 각성 단계 ==
=== 自我 ===
自我(자아)는 스스로 자신을 깨닫는 과정으로, 연주가가 자신의 적성을 찾고 그 분야에 정진한 상태이다. 이는 평생 자신의 목표를 쫓는 연주가의 입장에서 보면 악기를 처음 잡은 그 순간부터 항상 도달해 있는 상태이다.

=== 飛我 ===
飛我(비아)는 '하늘을 나는 나'라는 의미에 걸맞게 연주자로써는 거의 최종의 형태에 가깝다. 비아 내에서도 이 형태에 도달한 연주가는 거의 없다.
사상의 이름 때문에 飛我(비아)가 연주자의 최종 형태인 것으로 보이지만, 사실 비아의 격을 일시적으로 넘는 능력을 발휘하는 상태가 존재한다.

=== 無我 ===
無我(무아)는 위에서 서술했듯이 飛我(비아)의 격을 일시적으로 넘는 능력을 발휘하는 상태이다. 이 상태에 들어가면 주변의 모든 것이 느껴지지 않고 오롯이 자신의 연주 소리와 연주하는 손의 촉감만이 느껴진다.[* 이름이 '無'我인 이유가 그것.]
무아의 경지에 지속적으로 올라가있는 것은 불가능에 가깝고, 실제로 대부분의 세션이 無我를 잠시 경험하지만 그것이 無我인 것은 인지하지 못하고, 다시 경험하는 경우는 드물다. 아주 드물게 자신의 마음대로 無我를 발동하는 사람도 존재한다.
無我의 상태에 들어가게 되면, 연주자의 경우 손의 감각만으로 악기를 연주할 수 있게 되고, 손이 저절로 움직이는 듯한 느낌을 받게 된다.[* 머슬 메모리의 한 종류.] 이때 연주자는 눈을 감고도 연주할 수 있고, 평소에는 잘 연주가 되지 않는 부분이 쉽게 연주가 되는 등 여러가지 능력을 발휘할 수 있다.`, '김비아', '첫 판', 60);
  const F = {
    react_post: a => { need(); const l = posts.find(p => p.id === a.p_id).r, k = a.p_kind; l[k] = l[k].filter(x => x !== uid); if (a.p_on) l[k].push(uid); },
    wiki_list: () => { need(); return docs.map(d => ({ title: d.title, rev: cur(d).rev, at: cur(d).at, name: cur(d).name })).sort((x, y) => y.at.localeCompare(x.at)); },
    wiki_search: a => { need(); const q = a.p_q.trim().toLowerCase(); return docs.filter(d => q && (d.title + '\n' + cur(d).body).toLowerCase().includes(q)).map(d => ({ title: d.title, bit: cur(d).body.slice(Math.max(0, cur(d).body.toLowerCase().indexOf(q) - 20)).slice(0, 80) })); },
    wiki_read: a => { need(); const d = docs.find(x => x.title === a.p_title), v = d && (d.revs.find(x => x.rev === a.p_rev) || cur(d)); return { doc: d ? { ...v, title: d.title, last: cur(d).rev, locked: d.locked } : null, links: docs.filter(x => x !== d && (cur(x).body.includes(`[[${a.p_title}]]`) || cur(x).body.includes(`[[${a.p_title}|`))).map(x => x.title) }; },
    wiki_history: a => { need(); return docs.find(x => x.title === a.p_title).revs.map((v, i, l) => ({ ...v, diff: v.body.length - (l[i - 1]?.body.length || 0) })).reverse(); },
    wiki_save: a => { need(); const d = docs.find(x => x.title === a.p_title); if (d?.locked && !has('board')) fail('잠긴 문서라 관리자만 고칠 수 있어요.'); if ((d ? cur(d).rev : 0) !== a.p_base) fail('그사이 다른 멤버가 이 문서를 고쳤어요.'); if (d && cur(d).body === a.p_body) fail('바뀐 내용이 없어요.'); save(a.p_title, a.p_body, me().name, a.p_summary, 0); },
    wiki_lock: a => { need('board'); docs.find(x => x.title === a.p_title).locked = a.p_on; },
    wiki_rename: a => { need('board'); if (docs.some(x => x.title === a.p_new)) fail('같은 이름의 문서가 이미 있어요.'); docs.find(x => x.title === a.p_title).title = a.p_new; },
    wiki_delete: a => { need('board'); docs.splice(docs.findIndex(x => x.title === a.p_title), 1); },
    chat_list: () => { need(); return rooms().map(x => { const l = chat.filter(c => c.room === x.room).at(-1), o = who(x.peer); return { peer: x.peer, name: o?.name, gen: o?.gen, open: !o || o.status === 'approved', body: l?.body, at: l?.at, unread: unread(x) }; }).sort((a, b) => !b.peer - !a.peer || (b.at > a.at ? 1 : -1)); },
    chat_read: a => { need(); const rm = room(uid, a.p_peer); if (!a.p_before) seen[uid + rm] = cid; return chat.filter(c => c.room === rm && !a.p_before).map(c => ({ id: c.id, body: c.body, at: c.at, mine: c.sender === uid, who: c.sender, name: who(c.sender).name, gen: who(c.sender).gen })); },
    chat_send: a => { need(); talk(uid, a.p_peer, a.p_body.trim(), 0); },
    chat_delete: a => { need(); chat = chat.filter(c => c.id !== a.p_id || c.sender !== uid); },
    me: () => me() && { ...me(), active: active(me()), newest: newest(), turn_month: turn, unread: me().status === 'approved' ? rooms().reduce((n, x) => n + unread(x), 0) : 0, pending: has('members') ? members.filter(m => m.status === 'pending').length : 0 },
    request_join: a => { if (!me()) members.push(mk(uid, a.p_name.trim(), a.p_part, 'pending', false, [], a.p_gen, a.p_message)); },
    update_profile: a => { need(); me().name = a.p_name.trim(); me().part = a.p_part; },
    list_members: () => { need(); return members.filter(m => m.status === 'approved' || has('members')).map(m => ({ ...m, active: active(m) })).sort((a, b) => b.is_owner - a.is_owner || rank(b) - rank(a)); },
    review_member: a => { need('members'); who(a.p_id).status = a.p_ok ? 'approved' : 'rejected'; },
    set_gen: a => { need('members'); who(a.p_id).gen = a.p_gen; },
    set_turn_month: a => { need('owner'); turn = a.p_month; },
    remove_member: a => { need('owner'); const m = who(a.p_id); m.status = 'rejected'; m.perms = []; m.title = ''; songs.forEach(s => s.votes.delete(m.id)); for (const [k, c] of cells) if (c.m === m.id) cells.delete(k); },
    set_title: a => { need('owner'); who(a.p_id).title = a.p_title; },
    set_perms: a => { need('owner'); who(a.p_id).perms = a.p_perms; },
    transfer_owner: a => { need('owner'); Object.assign(me(), { is_owner: false, perms: [...ALL] }); Object.assign(who(a.p_id), { is_owner: true, perms: [] }); },
    get_week: a => { need('view'); return { cells: [...cells.values()].filter(c => inWeek(c.d, a.p_start) && active(who(c.m))), rehearsals: rehearsals.filter(r => inWeek(r.day, a.p_start)).sort(byTime) }; },
    upcoming: a => { need('view'); return rehearsals.filter(r => r.day >= a.p_from).sort(byTime); },
    set_cells: a => { need('active'); a.p_cells.forEach(c => put(uid, c.d, c.h, c.ok)); },
    save_rehearsal: a => { need('schedule'); const v = { day: a.p_day, first_slot: a.p_start, last_slot: a.p_end, place: a.p_place, note: a.p_note }; a.p_id ? Object.assign(rehearsals.find(r => r.id === a.p_id), v) : rehearsals.push({ id: id(), ...v }); },
    delete_rehearsal: a => { need('schedule'); rehearsals = rehearsals.filter(r => r.id !== a.p_id); },
    list_songs: () => { need('view'); return songs.map(s => ({ ...s, votes: [...s.votes].filter(v => active(who(v))).length, mine: s.votes.has(uid) })); },
    vote_song: a => { need('active'); const s = songs.find(x => x.id === a.p_id); a.p_on ? s.votes.add(uid) : s.votes.delete(uid); },
    save_song: a => { need('songs'); const v = { title: a.p_title, artist: a.p_artist, link: a.p_link, note: a.p_note }; a.p_id ? Object.assign(songs.find(s => s.id === a.p_id), v) : songs.push({ ...song('', '', []), ...v }); },
    pick_song: a => { need('songs'); songs.find(s => s.id === a.p_id).picked = a.p_on; },
    delete_song: a => { need('songs'); songs = songs.filter(s => s.id !== a.p_id); },
    list_posts: a => { need(); return posts.filter(p => !a.p_before || p.at < a.p_before).slice(0, 20).map(p => ({ id: p.id, body: p.body, at: p.at, mine: p.author === uid, comments: p.comments.length, reacts: p.r.map(x => x.length), my: [0, 1, 2, 3, 4].filter(k => p.r[k].includes(uid)) })); },
    list_comments: a => { need(); const p = posts.find(x => x.id === a.p_post), seen = []; return (p?.comments || []).map(c => { if (c.author !== p.author && !seen.includes(c.author)) seen.push(c.author); return { id: c.id, body: c.body, at: c.at, mine: c.author === uid, n: c.author === p.author ? 0 : seen.indexOf(c.author) + 1 }; }); },
    add_post: a => { need(); posts.unshift({ r: [[], [], [], [], []], ...say(uid, a.p_body, 0), comments: [] }); },
    add_comment: a => { need(); posts.find(p => p.id === a.p_post).comments.push(say(uid, a.p_body, 0)); },
    delete_post: a => { need(); posts = posts.filter(p => p.id !== a.p_id || !(p.author === uid || has('board'))); },
    delete_comment: a => { need(); posts.forEach(p => p.comments = p.comments.filter(c => c.id !== a.p_id || !(c.author === uid || has('board')))); },
  };
  return { users, get user() { return uid; }, set user(v) { uid = v; }, call: async (name, args = {}) => JSON.parse(JSON.stringify(F[name](args) ?? null)) };
};
