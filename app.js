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
  const VER = document.currentScript?.src.match(/[?]v=(\w+)/)?.[1];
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
  // 홈의 길쭉한 숫자: Pretendard(SIL Open Font License) 의 숫자를 test/digits.py 로 늘인 것. [너비, 모양], 높이 200
  const DIGITS = {"0":[84.9,"M42.5 200.0L46.3 199.9L50.0 199.5L53.6 198.8L57.0 197.8L60.2 196.6L63.2 195.1L66.1 193.3L68.7 191.1L71.2 188.6L73.5 185.5L75.6 181.8L77.5 177.1L79.2 171.4L80.7 164.4L82.0 156.1L83.0 146.6L83.9 136.0L84.5 124.7L84.8 112.7L84.9 100.2L84.8 87.7L84.5 75.8L83.9 64.5L83.0 54.0L82.0 44.4L80.7 36.0L79.2 29.0L77.5 23.2L75.6 18.4L73.5 14.6L71.2 11.5L68.7 8.9L66.1 6.8L63.2 4.9L60.2 3.4L57.0 2.2L53.6 1.2L50.0 0.5L46.3 0.1L42.5 0.0L38.6 0.1L34.9 0.5L31.4 1.2L28.0 2.2L24.8 3.4L21.7 4.9L18.9 6.7L16.2 8.9L13.7 11.5L11.4 14.6L9.3 18.4L7.4 23.1L5.7 28.9L4.2 35.9L3.0 44.3L1.9 53.8L1.1 64.4L0.5 75.7L0.1 87.7L0.0 100.2L0.1 112.7L0.5 124.6L1.1 135.9L1.9 146.4L3.0 155.9L4.2 164.3L5.7 171.3L7.4 177.0L9.3 181.7L11.4 185.5L13.7 188.5L16.2 191.1L18.9 193.3L21.7 195.1L24.8 196.6L28.0 197.8L31.4 198.8L34.9 199.5L38.6 199.9L42.5 200.0zM42.5 173.6L41.1 173.4L39.7 173.0L38.4 172.4L37.2 171.4L36.0 170.2L34.9 168.7L33.8 166.8L32.8 164.5L31.8 161.9L30.9 158.8L30.1 155.2L29.4 151.1L28.7 146.5L28.2 141.3L27.7 135.7L27.2 129.6L26.9 122.9L26.7 115.8L26.5 108.3L26.5 100.2L26.5 92.3L26.7 84.9L27.0 77.9L27.3 71.4L27.7 65.3L28.2 59.6L28.8 54.5L29.5 49.8L30.2 45.6L31.0 41.9L31.9 38.7L32.8 36.0L33.8 33.6L34.9 31.7L36.0 30.1L37.2 28.8L38.5 27.8L39.7 27.2L41.1 26.8L42.5 26.6L43.9 26.8L45.2 27.2L46.5 27.8L47.7 28.8L48.9 30.1L50.1 31.7L51.2 33.6L52.2 36.0L53.1 38.7L54.0 41.9L54.8 45.6L55.5 49.8L56.2 54.5L56.8 59.6L57.3 65.3L57.7 71.4L58.0 77.9L58.3 84.9L58.4 92.3L58.5 100.2L58.4 108.3L58.3 115.8L58.0 122.9L57.7 129.6L57.3 135.7L56.8 141.3L56.2 146.5L55.5 151.1L54.8 155.2L54.0 158.8L53.1 161.9L52.2 164.5L51.2 166.8L50.1 168.7L48.9 170.2L47.7 171.4L46.5 172.4L45.2 173.0L43.9 173.4L42.5 173.6z"],"1":[49.0,"M49.0 0.0L24.7 0.0L0.0 15.3L0.0 51.5L22.1 26.8L22.7 26.8L22.7 200.0L49.0 200.0z"],"2":[76.8,"M1.8 200.0L8.0 200.0L14.3 200.0L20.5 200.0L26.8 200.0L33.0 200.0L39.3 200.0L45.6 200.0L51.8 200.0L58.1 200.0L64.3 200.0L70.6 200.0L76.8 200.0L76.8 192.7L76.8 184.3L76.8 173.1L70.3 173.1L63.9 173.1L57.4 173.1L50.9 173.1L44.4 173.1L37.9 173.1L37.9 172.0L42.8 163.1L47.8 153.0L51.0 146.1L54.0 139.3L56.7 132.8L59.3 126.4L61.6 120.4L63.6 114.5L65.5 108.9L67.2 103.6L68.8 98.4L70.1 93.3L71.3 88.5L72.3 83.7L73.2 79.0L73.9 74.5L74.5 69.9L75.0 65.5L75.3 61.1L75.6 56.7L75.7 52.4L75.7 48.1L75.6 41.5L75.3 35.6L74.8 30.4L74.0 25.7L73.0 21.8L71.9 18.3L70.5 15.4L69.0 12.9L67.3 10.7L65.3 8.8L63.3 7.1L61.0 5.6L58.6 4.3L56.0 3.2L53.3 2.2L50.4 1.4L47.4 0.8L44.2 0.4L40.9 0.1L37.5 0.0L34.1 0.1L30.9 0.4L27.8 0.9L24.9 1.5L22.1 2.3L19.4 3.4L16.9 4.6L14.5 6.0L12.3 7.6L10.3 9.5L8.4 11.6L6.7 14.1L5.2 17.0L3.8 20.4L2.7 24.4L1.7 29.2L1.0 34.7L0.4 41.0L0.1 48.0L0.0 55.7L6.2 55.7L12.3 55.7L18.5 55.7L24.7 55.7L24.7 52.5L24.8 49.5L25.0 46.7L25.3 44.1L25.6 41.7L26.0 39.5L26.4 37.4L27.0 35.6L27.6 33.9L28.2 32.4L28.9 31.1L29.7 29.9L30.5 28.9L31.3 28.0L32.2 27.3L33.2 26.7L34.2 26.2L35.3 25.9L36.3 25.7L37.5 25.6L38.6 25.7L39.7 25.9L40.7 26.2L41.8 26.7L42.7 27.3L43.7 28.0L44.5 28.8L45.4 29.8L46.1 30.9L46.9 32.2L47.5 33.6L48.1 35.2L48.7 36.9L49.2 38.8L49.6 40.9L49.9 43.1L50.2 45.5L50.4 48.0L50.5 50.7L50.5 53.6L50.5 56.3L50.4 58.9L50.2 61.5L50.0 64.0L49.7 66.4L49.3 68.9L48.9 71.2L48.4 73.6L47.9 75.9L47.3 78.1L46.6 80.4L45.9 82.7L45.2 85.0L44.3 87.2L43.5 89.5L42.6 91.9L41.6 94.2L40.6 96.7L39.5 99.1L38.4 101.7L33.2 113.4L27.9 125.2L22.7 136.8L17.5 148.2L12.2 159.0L7.0 168.7L1.8 177.0z"],"3":[79.4,"M39.2 200.0L42.7 199.9L46.1 199.6L49.4 199.2L52.5 198.6L55.5 197.8L58.4 196.8L61.1 195.7L63.6 194.4L66.0 192.9L68.2 191.2L70.2 189.2L72.1 186.9L73.8 184.2L75.2 181.0L76.5 177.3L77.5 172.8L78.4 167.6L78.9 161.5L79.3 154.7L79.4 147.2L79.4 141.9L79.2 136.7L78.9 131.7L78.5 127.1L78.0 122.7L77.3 118.8L76.5 115.3L75.7 112.1L74.7 109.3L73.5 106.8L72.3 104.6L71.0 102.6L69.5 100.9L67.9 99.4L66.2 98.1L64.4 97.0L62.5 96.0L60.5 95.2L58.3 94.5L56.0 94.0L56.0 92.8L57.7 92.4L59.4 91.9L61.0 91.3L62.5 90.5L64.0 89.5L65.4 88.5L66.7 87.2L67.9 85.8L69.1 84.2L70.2 82.4L71.2 80.4L72.1 78.2L73.0 75.6L73.7 72.8L74.3 69.6L74.8 66.2L75.3 62.4L75.6 58.4L75.7 54.1L75.8 49.6L75.7 42.9L75.4 36.8L74.8 31.2L74.1 26.3L73.1 22.1L72.0 18.5L70.7 15.4L69.2 12.8L67.5 10.6L65.7 8.7L63.7 7.0L61.5 5.5L59.2 4.2L56.8 3.1L54.2 2.2L51.5 1.4L48.7 0.8L45.7 0.4L42.7 0.1L39.5 0.0L36.3 0.1L33.2 0.4L30.2 0.8L27.3 1.5L24.5 2.3L21.8 3.3L19.3 4.5L16.9 5.8L14.7 7.4L12.7 9.2L10.7 11.3L9.0 13.7L7.4 16.6L6.1 20.0L4.9 24.1L3.9 28.9L3.1 34.4L2.5 40.7L2.2 47.6L2.0 54.8L8.1 54.8L14.2 54.8L20.4 54.8L26.5 54.8L26.5 52.3L26.7 49.9L26.9 47.6L27.2 45.4L27.5 43.3L27.9 41.3L28.4 39.4L29.0 37.7L29.6 36.1L30.2 34.7L30.9 33.4L31.7 32.2L32.5 31.2L33.4 30.3L34.3 29.6L35.3 29.0L36.3 28.5L37.3 28.1L38.4 27.9L39.5 27.9L40.5 27.9L41.5 28.1L42.5 28.5L43.4 28.9L44.2 29.5L45.1 30.3L45.8 31.1L46.6 32.1L47.3 33.2L47.9 34.5L48.5 35.9L49.0 37.4L49.5 39.1L49.9 40.9L50.3 42.8L50.6 44.9L50.8 47.0L51.0 49.3L51.1 51.7L51.1 54.1L51.1 56.6L50.9 59.1L50.8 61.4L50.5 63.5L50.1 65.6L49.7 67.5L49.2 69.2L48.7 70.8L48.0 72.3L47.3 73.6L46.6 74.8L45.8 75.9L44.9 76.8L44.0 77.6L43.0 78.3L42.0 78.9L40.9 79.3L39.7 79.6L38.6 79.8L37.4 79.9L27.6 79.9L27.6 94.9L27.6 111.4L37.4 111.4L38.7 111.5L40.0 111.7L41.2 112.1L42.4 112.6L43.5 113.3L44.6 114.1L45.6 115.0L46.6 116.1L47.4 117.3L48.3 118.7L49.0 120.3L49.7 121.9L50.3 123.8L50.9 125.8L51.3 128.0L51.7 130.3L52.0 132.7L52.2 135.3L52.4 137.9L52.4 140.7L52.4 143.5L52.3 146.2L52.1 148.8L51.8 151.2L51.5 153.5L51.1 155.7L50.6 157.7L50.0 159.6L49.4 161.3L48.8 162.9L48.1 164.3L47.3 165.5L46.5 166.6L45.6 167.6L44.7 168.4L43.7 169.1L42.7 169.6L41.6 170.0L40.5 170.2L39.4 170.3L38.2 170.2L37.1 170.0L36.0 169.6L35.0 169.2L34.0 168.5L33.0 167.8L32.1 166.9L31.3 165.8L30.5 164.7L29.7 163.4L29.0 161.9L28.4 160.3L27.8 158.6L27.3 156.7L26.9 154.7L26.5 152.5L26.2 150.2L26.0 147.8L25.9 145.3L25.8 142.8L19.4 142.8L12.9 142.8L6.5 142.8L0.0 142.8L0.1 150.7L0.5 158.1L1.1 164.7L1.9 170.5L3.0 175.5L4.2 179.6L5.7 183.1L7.3 186.0L9.1 188.5L11.1 190.6L13.3 192.5L15.6 194.1L18.1 195.5L20.7 196.7L23.5 197.7L26.4 198.5L29.4 199.1L32.6 199.6L35.9 199.9L39.2 200.0z"],"4":[85.4,"M0.0 168.0L48.6 168.0L48.6 200.0L73.8 200.0L73.8 168.0L85.4 168.0L85.4 139.9L73.8 139.9L73.8 0.0L40.5 0.0L0.0 140.2zM26.0 139.9L26.0 138.9L48.3 62.6L49.2 62.6L49.2 139.9z"],"5":[78.1,"M38.7 200.0L42.2 199.9L45.6 199.6L48.8 199.0L51.9 198.3L54.9 197.3L57.7 196.2L60.4 194.8L62.9 193.2L65.2 191.3L67.3 189.1L69.3 186.5L71.1 183.4L72.7 179.7L74.1 175.1L75.3 169.6L76.3 163.1L77.0 155.5L77.6 146.9L77.9 137.5L78.1 127.7L78.0 119.0L77.7 111.0L77.2 103.9L76.6 97.9L75.7 92.7L74.8 88.3L73.6 84.5L72.3 81.2L70.9 78.2L69.3 75.4L67.6 72.8L65.8 70.2L63.8 67.8L61.7 65.6L59.6 63.6L57.3 61.9L54.9 60.5L52.4 59.4L49.9 58.8L47.3 58.6L45.8 58.6L44.4 58.8L43.0 59.2L41.6 59.6L40.3 60.2L39.0 60.9L37.8 61.7L36.6 62.6L35.4 63.5L34.3 64.6L33.2 65.7L32.2 66.8L31.3 68.0L30.4 69.3L29.5 70.5L28.7 71.8L28.0 73.2L27.4 74.5L26.8 75.8L26.3 77.2L25.7 77.2L26.4 64.2L27.1 47.4L27.8 29.7L34.1 29.7L40.4 29.7L46.7 29.7L53.0 29.7L59.3 29.7L65.6 29.7L71.9 29.7L71.9 16.6L71.9 7.4L71.9 0.0L65.4 0.0L58.8 0.0L52.3 0.0L45.7 0.0L39.2 0.0L32.6 0.0L26.1 0.0L19.5 0.0L13.0 0.0L6.4 0.0L5.9 7.0L5.5 15.4L5.0 27.2L4.5 42.4L4.1 58.1L3.6 71.0L3.1 81.5L2.6 93.3L2.2 109.1L9.9 109.1L17.5 109.1L25.2 109.1L25.6 107.1L26.0 105.3L26.4 103.6L26.9 102.0L27.4 100.5L27.9 99.1L28.5 97.9L29.0 96.8L29.7 95.8L30.3 94.8L31.0 94.0L31.7 93.3L32.5 92.7L33.2 92.1L34.1 91.7L34.9 91.3L35.8 91.0L36.7 90.9L37.7 90.8L38.7 90.8L39.9 90.8L41.1 91.1L42.3 91.5L43.4 92.1L44.5 92.8L45.5 93.7L46.5 94.9L47.4 96.1L48.3 97.6L49.1 99.4L49.8 101.3L50.5 103.5L51.0 105.9L51.6 108.6L52.0 111.6L52.4 114.8L52.7 118.3L52.9 122.1L53.0 126.1L53.0 130.3L53.0 134.5L52.9 138.5L52.7 142.3L52.4 145.9L52.0 149.3L51.6 152.5L51.0 155.4L50.5 158.0L49.8 160.5L49.1 162.6L48.3 164.5L47.4 166.2L46.5 167.7L45.5 169.0L44.5 170.0L43.4 170.9L42.3 171.6L41.1 172.0L39.9 172.3L38.7 172.4L37.6 172.3L36.6 172.1L35.5 171.8L34.5 171.3L33.6 170.6L32.6 169.8L31.8 168.9L30.9 167.8L30.1 166.6L29.3 165.1L28.6 163.6L28.0 161.8L27.4 159.8L26.9 157.7L26.4 155.4L26.0 152.8L25.7 150.1L25.5 147.2L25.3 144.1L25.2 140.9L18.9 140.9L12.6 140.9L6.3 140.9L0.0 140.9L0.1 149.3L0.5 157.0L1.1 163.9L1.9 169.9L2.9 175.0L4.2 179.2L5.6 182.8L7.2 185.8L9.0 188.3L11.0 190.5L13.1 192.3L15.4 194.0L17.9 195.4L20.4 196.6L23.2 197.6L26.0 198.5L29.0 199.1L32.1 199.6L35.4 199.9L38.7 200.0z"],"6":[80.5,"M41.8 200.0L45.2 199.9L48.4 199.6L51.6 199.1L54.6 198.4L57.5 197.4L60.2 196.3L62.8 195.0L65.3 193.4L67.6 191.6L69.7 189.5L71.7 187.0L73.5 184.1L75.1 180.5L76.5 176.1L77.7 170.8L78.7 164.5L79.5 157.0L80.0 148.6L80.4 139.4L80.5 129.8L80.4 121.8L80.2 114.5L79.7 108.1L79.1 102.5L78.4 97.8L77.5 93.7L76.4 90.2L75.2 87.1L73.8 84.2L72.3 81.5L70.7 78.8L69.0 76.3L67.1 73.9L65.1 71.6L63.0 69.6L60.8 67.8L58.5 66.4L56.0 65.3L53.5 64.6L50.9 64.4L49.3 64.5L47.6 64.8L46.0 65.2L44.4 65.9L42.9 66.6L41.4 67.6L39.9 68.7L38.4 69.9L37.1 71.2L35.7 72.6L34.4 74.1L33.2 75.7L32.0 77.3L31.0 79.0L29.9 80.7L29.0 82.4L28.1 84.2L27.3 86.1L26.6 88.1L25.9 90.2L25.4 90.2L25.4 86.4L25.6 82.7L25.8 79.1L26.0 75.3L26.4 71.4L26.8 67.3L27.4 63.1L28.0 59.0L28.7 55.0L29.5 51.2L30.3 47.6L31.3 44.4L32.3 41.5L33.4 39.1L34.6 37.0L35.9 35.3L37.3 34.0L38.8 33.1L40.4 32.5L42.1 32.4L42.9 32.4L43.8 32.5L44.7 32.8L45.5 33.1L46.3 33.6L47.0 34.1L47.8 34.8L48.5 35.5L49.2 36.4L49.8 37.3L50.4 38.4L51.0 39.7L51.6 41.0L52.1 42.5L52.5 44.0L53.0 45.8L53.3 47.6L53.7 49.5L53.9 51.6L54.2 53.7L60.5 53.7L66.7 53.7L73.0 53.7L79.3 53.7L79.0 47.3L78.4 41.0L77.7 35.1L76.8 29.7L75.8 25.0L74.6 20.9L73.2 17.4L71.6 14.4L69.9 11.9L68.0 9.7L66.0 7.8L63.9 6.2L61.6 4.7L59.2 3.5L56.6 2.5L53.9 1.6L51.1 0.9L48.2 0.4L45.2 0.1L42.1 0.0L38.3 0.1L34.7 0.6L31.3 1.3L28.0 2.4L24.8 3.7L21.8 5.4L19.0 7.4L16.3 9.8L13.9 12.8L11.6 16.5L9.5 21.3L7.6 27.3L5.8 34.7L4.3 43.5L3.1 53.2L2.0 62.9L1.1 71.8L0.5 79.7L0.1 86.8L0.0 94.5L0.1 105.1L0.5 117.5L1.2 131.0L2.1 144.1L3.3 155.9L4.7 165.7L6.4 173.4L8.2 179.4L10.2 183.9L12.4 187.5L14.8 190.3L17.4 192.6L20.0 194.5L22.8 196.0L25.8 197.3L28.8 198.3L32.0 199.1L35.2 199.6L38.5 199.9L41.8 200.0zM41.7 173.0L40.5 172.9L39.3 172.6L38.2 172.1L37.1 171.5L36.1 170.6L35.1 169.5L34.2 168.3L33.3 166.8L32.4 165.1L31.7 163.2L30.9 161.1L30.3 158.8L29.7 156.2L29.2 153.4L28.7 150.4L28.4 147.2L28.1 143.8L27.9 140.2L27.7 136.5L27.7 132.7L27.7 128.9L27.9 125.2L28.1 121.8L28.4 118.6L28.7 115.6L29.2 112.8L29.7 110.3L30.3 108.0L30.9 105.9L31.7 104.1L32.4 102.5L33.3 101.0L34.2 99.8L35.1 98.7L36.1 97.8L37.1 97.1L38.2 96.5L39.3 96.1L40.5 95.9L41.7 95.8L42.9 95.9L44.1 96.1L45.2 96.5L46.3 97.1L47.3 97.8L48.3 98.7L49.2 99.8L50.1 101.0L51.0 102.5L51.7 104.1L52.4 105.9L53.1 108.0L53.7 110.3L54.2 112.8L54.6 115.6L55.0 118.6L55.3 121.8L55.5 125.2L55.6 128.9L55.6 132.7L55.6 136.5L55.5 140.2L55.3 143.8L55.0 147.2L54.6 150.4L54.1 153.4L53.6 156.2L53.0 158.8L52.4 161.1L51.7 163.2L50.9 165.1L50.1 166.8L49.2 168.3L48.2 169.5L47.3 170.6L46.2 171.5L45.1 172.1L44.0 172.6L42.9 172.9L41.7 173.0z"],"7":[73.8,"M6.8 200.0L33.8 200.0L73.8 26.1L73.8 0.0L0.0 0.0L0.0 25.8L46.4 25.8L46.4 27.0z"],"8":[81.0,"M40.6 200.0L44.1 199.9L47.4 199.6L50.7 199.2L53.8 198.6L56.8 197.8L59.6 196.9L62.4 195.8L64.9 194.5L67.3 193.1L69.6 191.4L71.7 189.6L73.5 187.4L75.2 185.0L76.7 182.1L78.0 178.7L79.1 174.7L79.9 170.1L80.5 164.7L80.9 158.7L81.0 152.1L81.0 146.7L80.8 141.4L80.4 136.2L79.9 131.2L79.3 126.5L78.5 122.1L77.7 118.1L76.7 114.4L75.6 111.1L74.5 108.2L73.2 105.6L71.8 103.3L70.4 101.3L68.9 99.5L67.3 98.0L65.7 96.6L64.0 95.5L62.2 94.6L60.4 93.8L58.6 93.3L58.6 92.0L60.2 91.4L61.7 90.7L63.2 89.9L64.7 88.9L66.1 87.7L67.4 86.4L68.7 84.9L69.9 83.2L71.0 81.3L72.0 79.2L73.0 76.9L73.9 74.2L74.7 71.3L75.4 68.1L76.0 64.7L76.5 60.9L76.9 56.9L77.2 52.7L77.4 48.3L77.4 43.9L77.3 38.0L77.0 32.6L76.4 27.8L75.6 23.5L74.7 19.9L73.5 16.8L72.1 14.1L70.6 11.8L68.9 9.8L67.0 8.0L64.9 6.5L62.7 5.1L60.4 3.9L57.9 2.9L55.3 2.0L52.6 1.3L49.7 0.7L46.8 0.3L43.7 0.1L40.6 0.0L37.4 0.1L34.4 0.3L31.4 0.7L28.6 1.3L25.9 2.0L23.2 2.9L20.8 3.9L18.4 5.1L16.2 6.5L14.1 8.0L12.3 9.8L10.5 11.8L9.0 14.1L7.6 16.8L6.4 19.9L5.4 23.5L4.7 27.8L4.1 32.6L3.7 38.0L3.6 43.9L3.7 48.3L3.9 52.7L4.1 56.9L4.5 60.9L5.0 64.7L5.6 68.1L6.3 71.3L7.1 74.2L8.0 76.9L9.0 79.2L10.0 81.3L11.1 83.2L12.3 84.9L13.6 86.4L14.9 87.7L16.3 88.9L17.8 89.9L19.3 90.7L20.8 91.4L22.4 92.0L22.4 93.3L20.6 93.8L18.8 94.6L17.0 95.5L15.3 96.6L13.7 98.0L12.1 99.5L10.6 101.3L9.1 103.3L7.8 105.6L6.5 108.2L5.4 111.1L4.3 114.4L3.3 118.1L2.5 122.1L1.7 126.5L1.1 131.2L0.6 136.2L0.3 141.4L0.1 146.7L0.0 152.1L0.1 158.7L0.5 164.7L1.1 170.1L2.0 174.7L3.1 178.7L4.3 182.1L5.9 185.0L7.6 187.4L9.4 189.6L11.5 191.4L13.8 193.1L16.2 194.5L18.8 195.8L21.5 196.9L24.4 197.8L27.4 198.6L30.5 199.2L33.8 199.6L37.1 199.9L40.6 200.0zM40.6 175.1L39.4 175.1L38.3 174.8L37.2 174.5L36.2 173.9L35.2 173.2L34.3 172.4L33.3 171.4L32.5 170.3L31.7 169.0L30.9 167.5L30.3 165.8L29.6 164.0L29.1 162.0L28.6 159.8L28.2 157.5L27.8 154.9L27.5 152.2L27.3 149.4L27.2 146.3L27.2 143.2L27.2 140.1L27.3 137.0L27.5 134.1L27.8 131.3L28.2 128.7L28.6 126.2L29.1 123.9L29.6 121.8L30.3 119.9L30.9 118.1L31.7 116.5L32.5 115.1L33.3 113.9L34.3 112.8L35.2 111.9L36.2 111.2L37.2 110.6L38.3 110.2L39.4 109.9L40.6 109.8L41.7 109.9L42.9 110.2L43.9 110.6L45.0 111.2L46.0 111.9L46.9 112.8L47.8 113.9L48.7 115.1L49.5 116.5L50.2 118.1L50.9 119.9L51.5 121.8L52.1 123.9L52.6 126.2L53.0 128.7L53.4 131.3L53.7 134.1L53.9 137.0L54.0 140.1L54.0 143.2L54.0 146.3L53.9 149.4L53.7 152.2L53.4 154.9L53.0 157.5L52.6 159.8L52.1 162.0L51.5 164.0L50.9 165.8L50.2 167.5L49.5 169.0L48.7 170.3L47.8 171.4L46.9 172.4L46.0 173.2L45.0 173.9L43.9 174.5L42.9 174.8L41.7 175.1L40.6 175.1zM40.6 78.9L39.6 78.8L38.6 78.6L37.6 78.3L36.7 77.8L35.9 77.2L35.0 76.5L34.2 75.6L33.5 74.6L32.8 73.5L32.1 72.2L31.5 70.8L31.0 69.3L30.5 67.6L30.0 65.8L29.6 63.8L29.3 61.7L29.1 59.4L28.9 57.1L28.8 54.6L28.8 52.0L28.8 49.5L28.9 47.0L29.1 44.6L29.3 42.4L29.6 40.2L30.0 38.2L30.5 36.4L31.0 34.7L31.5 33.1L32.1 31.7L32.8 30.5L33.5 29.3L34.2 28.3L35.0 27.5L35.9 26.8L36.7 26.2L37.6 25.7L38.6 25.4L39.6 25.2L40.6 25.1L41.6 25.2L42.6 25.4L43.5 25.7L44.5 26.2L45.3 26.8L46.2 27.5L47.0 28.4L47.7 29.4L48.4 30.6L49.1 31.9L49.7 33.3L50.2 34.8L50.7 36.6L51.2 38.4L51.5 40.4L51.8 42.5L52.1 44.7L52.3 47.1L52.4 49.5L52.4 52.0L52.4 54.6L52.3 57.1L52.1 59.4L51.8 61.7L51.5 63.8L51.2 65.8L50.7 67.6L50.2 69.3L49.7 70.8L49.1 72.2L48.4 73.5L47.7 74.6L47.0 75.6L46.2 76.5L45.3 77.2L44.5 77.8L43.5 78.3L42.6 78.6L41.6 78.8L40.6 78.9z"],"9":[80.5,"M38.7 0.0L35.3 0.1L32.0 0.4L28.9 0.9L25.8 1.6L22.9 2.6L20.2 3.7L17.6 5.0L15.1 6.6L12.8 8.4L10.7 10.5L8.7 13.0L6.9 16.0L5.4 19.6L4.0 24.1L2.8 29.4L1.8 35.8L1.0 43.2L0.4 51.6L0.1 60.8L0.0 70.3L0.1 78.2L0.4 85.5L0.8 91.8L1.4 97.3L2.2 102.0L3.1 106.0L4.2 109.5L5.4 112.6L6.7 115.5L8.2 118.2L9.8 120.8L11.6 123.3L13.5 125.7L15.4 127.9L17.5 129.9L19.7 131.6L22.1 133.1L24.5 134.1L27.0 134.8L29.6 135.0L31.2 134.9L32.9 134.6L34.5 134.2L36.1 133.6L37.6 132.8L39.1 131.9L40.6 130.8L42.1 129.6L43.4 128.3L44.8 126.9L46.1 125.5L47.3 123.9L48.4 122.3L49.5 120.6L50.5 118.9L51.5 117.1L52.3 115.3L53.1 113.4L53.8 111.4L54.4 109.3L55.1 109.3L55.0 113.2L54.9 116.9L54.7 120.7L54.4 124.5L54.0 128.5L53.6 132.7L53.0 136.9L52.4 141.2L51.7 145.2L51.0 149.1L50.1 152.7L49.1 156.0L48.1 158.8L47.0 161.3L45.8 163.3L44.5 165.0L43.1 166.3L41.6 167.2L40.1 167.8L38.4 168.0L37.6 167.9L36.7 167.8L35.9 167.5L35.0 167.2L34.2 166.8L33.5 166.2L32.7 165.6L32.0 164.8L31.3 163.9L30.7 162.9L30.1 161.8L29.5 160.5L28.9 159.1L28.4 157.6L28.0 155.9L27.6 154.1L27.2 152.2L26.8 150.1L26.6 147.9L26.3 145.6L20.0 145.6L13.7 145.6L7.4 145.6L1.1 145.6L1.4 152.2L2.0 158.7L2.7 164.7L3.6 170.1L4.6 174.9L5.9 179.1L7.3 182.6L8.8 185.6L10.5 188.1L12.4 190.3L14.4 192.2L16.6 193.8L18.8 195.3L21.3 196.5L23.8 197.5L26.5 198.4L29.3 199.1L32.2 199.6L35.3 199.9L38.4 200.0L42.2 199.9L45.8 199.4L49.3 198.7L52.6 197.6L55.7 196.3L58.7 194.7L61.6 192.6L64.2 190.2L66.7 187.3L69.0 183.5L71.1 178.8L73.0 172.8L74.7 165.3L76.2 156.5L77.5 146.8L78.6 137.0L79.4 127.9L80.0 120.0L80.4 112.7L80.5 104.9L80.3 94.5L79.9 82.1L79.2 68.8L78.3 55.7L77.1 44.1L75.6 34.4L74.0 26.7L72.2 20.7L70.1 16.1L67.9 12.5L65.6 9.7L63.0 7.4L60.4 5.5L57.6 4.0L54.6 2.7L51.6 1.7L48.5 0.9L45.3 0.4L42.0 0.1L38.7 0.0zM38.8 27.3L40.0 27.4L41.2 27.7L42.3 28.2L43.3 28.9L44.4 29.7L45.3 30.8L46.3 32.1L47.2 33.5L48.0 35.2L48.8 37.1L49.5 39.2L50.1 41.6L50.7 44.1L51.2 46.9L51.7 49.9L52.1 53.1L52.4 56.5L52.6 60.0L52.8 63.7L52.8 67.4L52.8 71.0L52.7 74.5L52.5 77.9L52.2 81.0L51.8 83.9L51.4 86.6L50.8 89.1L50.2 91.4L49.6 93.4L48.9 95.3L48.1 96.9L47.2 98.3L46.3 99.6L45.4 100.7L44.4 101.6L43.4 102.3L42.3 102.9L41.2 103.4L40.0 103.6L38.8 103.7L37.6 103.6L36.5 103.4L35.3 102.9L34.3 102.4L33.2 101.6L32.2 100.7L31.3 99.7L30.4 98.4L29.6 97.0L28.8 95.4L28.1 93.5L27.5 91.5L26.9 89.3L26.4 86.8L26.0 84.1L25.6 81.1L25.3 78.0L25.1 74.6L24.9 71.1L24.9 67.4L24.9 63.7L25.0 60.0L25.2 56.5L25.5 53.1L25.8 49.9L26.3 46.9L26.8 44.1L27.4 41.6L28.0 39.2L28.7 37.1L29.5 35.2L30.3 33.5L31.2 32.1L32.2 30.8L33.2 29.7L34.2 28.9L35.3 28.2L36.5 27.7L37.6 27.4L38.8 27.3z"]};
  const tall = (m, d) => {
    let x = 0, shapes = '';
    for (const c of `${m}.${d}`) {
      if (c === '.') { shapes += `<rect x="${x + 2}" y="173" width="27" height="27"/>`; x += 41; continue; }
      shapes += `<path transform="translate(${x} 0)" d="${DIGITS[c][1]}"/>`; x += DIGITS[c][0] + 12;
    }
    return svg(`<svg class="tall" viewBox="0 0 ${Math.round(x - 12)} 200" role="img" aria-label="${m}월 ${d}일" fill="currentColor">${shapes}</svg>`);
  };
  const icon = k => line(ICON[k]);
  const face = (name, all) => h('span', { class: 'av' + (all ? ' all' : ''), 'aria-hidden': 'true' }, all ? icon('all') : (name || '?').slice(0, 1));
  // 목록 한 줄: 왼쪽 그림, 가운데 글, 오른쪽 덧붙임
  const cellRow = (pic, title, sub, end, onclick, cls = '') => h('button', { class: 'item ' + cls, onclick }, pic, h('span', { class: 'tx' }, h('strong', {}, title), sub && h('small', {}, sub)), end ?? h('span', { class: 'chev' }, icon('next')));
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
      return h('button', { class: 'item member', onclick: open }, face(m.name), h('span', { class: 'tx' }, h('strong', {}, m.name, m.title && h('span', { class: 'tag' }, m.title), mine && h('small', {}, ' 나')), h('small', {}, info)), h('span', { class: 'chev' }, icon(acts.length === 1 ? (mine ? 'next' : 'chat') : 'dots')));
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
    const one = (label, big, sub, note, onclick) => h('button', { class: 'one', onclick }, h('small', {}, label), big.nodeType ? big : h('strong', {}, big), sub && h('span', {}, sub), note && h('small', {}, note));
    const left = r && Math.round((day(r.day) - day(today())) / 864e5), talk = [...chats].sort((a, b) => (b.at || '').localeCompare(a.at || ''))[0];
    return { news: [ok && sec('다가오는 합주', up.map(r => [`${nice(r.day)} ${span(r)}`, r.place]), '아직 잡힌 합주가 없어요.'),
      ok && sec('확정한 곡', picked.map(s => [s.title, s.artist]), '아직 확정한 곡이 없어요.'),
      sec(`활동 기수 ${me.newest - 1}기, ${me.newest}기`, parts.map(k => [k, people.filter(p => partsOf(p).includes(k)).map(p => p.name).join(', ')]), '아직 활동 기수 멤버가 없어요.')].filter(Boolean),
    body: [r ? one(['오늘 합주', '내일 합주'][left] || `${left}일 뒤 합주`, tall(day(r.day).getMonth() + 1, day(r.day).getDate()), `${WD[day(r.day).getDay()]}요일 ${span(r)}`, r.place, () => toTab('band'))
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
  // 새 버전이 올라왔으면 스스로 다시 엽니다. 쓰던 글이나 저장 중인 칸이 있으면 다음 기회로 미룹니다.
  const renew = async () => {
    if (demo || !VER) return;
    try {
      const v = (await (await fetch('index.html', { cache: 'no-store' })).text()).match(/app[.]js[?]v=(\w+)/)?.[1];
      const typing = [...document.querySelectorAll('input:not([type=checkbox]),textarea')].some(e => e.value && e.value !== e.defaultValue);
      if (!v || v === VER || sessionStorage.getItem('via-new') === v || dirty.size || typing || document.querySelector('dialog[open]')) return;
      await fetch(location.pathname, { cache: 'reload' });
      sessionStorage.setItem('via-new', v);   // 같은 버전으로는 한 번만 다시 엽니다
      location.reload();
    } catch { /* 다음에 다시 */ }
  };
  // 앱으로 돌아오면 최신 내용으로 바꿉니다. 글을 쓰거나 창이 열려 있으면 건드리지 않습니다.
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) { if (dirty.size) flush(); return; }
    renew();
    if (!me || veil.busy || document.querySelector('dialog[open]') || document.activeElement?.matches('input,textarea')) return;
    boot(true);
  });
  addEventListener('beforeunload', e => { if (dirty.size) { flush(); e.preventDefault(); } });
  boot(); renew();
})();
