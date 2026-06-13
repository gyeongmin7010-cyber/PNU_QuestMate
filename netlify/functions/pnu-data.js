const PNU_SOURCES = {
  meals: 'https://m.pusan.ac.kr/ko/meals',
  seats: 'https://m.pusan.ac.kr/ko/seat',
  notices: 'https://m.pusan.ac.kr/ko/notice/cover/list/1?current=notice',
  academic: 'https://m.pusan.ac.kr/ko/notice/cover/list/1?current=haksa'
};

const headers = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, OPTIONS',
  'access-control-allow-headers': 'content-type',
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'public, max-age=60'
};

function decodeEntities(str) {
  return str
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function toLines(html) {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<br\s*\/?\s*>/gi, '\n')
      .replace(/<\/p>|<\/li>|<\/h\d>|<\/tr>|<\/div>|<\/section>/gi, '\n')
      .replace(/<[^>]*>/g, ' ')
  )
    .split(/\n+/)
    .map((line) => decodeEntities(line))
    .filter(Boolean)
    .filter((line) => !['부산대학교', '홈', '로그인', '로그인 후 서비스를 이용하세요 로그인'].includes(line));
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: {
      'user-agent': 'Mozilla/5.0 PNU-QuestMate student prototype',
      'accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
    }
  });
  if (!res.ok) throw new Error(`${url} responded ${res.status}`);
  return await res.text();
}

function parseSeats(html) {
  const lines = toLines(html);
  const rows = [];
  for (const line of lines) {
    if (!/잔여석\s*:/.test(line)) continue;
    const match = line.match(/^(.*?)\s*잔여석\s*:\s*(\d+)\s*(?:(\d+)\s*\/\s*(\d+)\s*\((\d+)%\))?/);
    if (!match) continue;
    const name = match[1].replace(/^\*\s*/, '').trim();
    const available = Number(match[2]);
    const used = match[3] ? Number(match[3]) : null;
    const total = match[4] ? Number(match[4]) : null;
    const occupancy = match[5] ? Number(match[5]) : null;
    rows.push({ name, available, used, total, occupancy });
  }
  return rows.slice(0, 30);
}

function parseMeals(html) {
  const lines = toLines(html);
  const cafeterias = [];
  const cafeteriaName = /(금정회관|샛벌회관|학생회관|편의동|교직원 식당|학생 식당)/;
  for (let i = 0; i < lines.length; i++) {
    const name = lines[i];
    if (!cafeteriaName.test(name) || /식단안내|학생지원|학교공지|좌석현황/.test(name)) continue;
    const meals = [];
    for (let j = i + 1; j < Math.min(i + 12, lines.length); j++) {
      if (j !== i + 1 && cafeteriaName.test(lines[j])) break;
      if (/^(조식|중식|석식)$/.test(lines[j])) {
        const type = lines[j];
        const menu = lines[j + 1] && !/^(조식|중식|석식)$/.test(lines[j + 1]) ? lines[j + 1] : '등록된 식단이 없습니다.';
        meals.push({ type, menu });
      }
    }
    if (meals.length) cafeterias.push({ cafeteria: name, meals });
  }
  return cafeterias.slice(0, 8);
}

function parseNotices(html) {
  const lines = toLines(html);
  const rows = [];
  for (const line of lines) {
    const cleaned = line.replace(/^\*\s*/, '').trim();
    const match = cleaned.match(/^(공지|\d{1,6})\s+(.+?)\s+([가-힣A-Za-z]+\*?[가-힣A-Za-z]*)\s+(20\d{2}-\d{2}-\d{2})\s+(\d+)$/);
    if (!match) continue;
    rows.push({
      no: match[1],
      title: match[2].trim(),
      writer: match[3],
      date: match[4],
      views: Number(match[5])
    });
  }
  return rows.slice(0, 12);
}

function parseAcademic(html) {
  const lines = toLines(html);
  const rows = [];
  for (const line of lines) {
    const match = line.match(/^(.+?)\s+(20\d{2}\.\d{2}\.\d{2})\s*-\s*(20\d{2}\.\d{2}\.\d{2})$/);
    if (!match) continue;
    const title = match[1].replace(/^\*\s*/, '').trim();
    if (/번호 제목 작성자/.test(title)) continue;
    rows.push({ title, start: match[2], end: match[3] });
  }
  return rows.slice(0, 14);
}

function makeFallback(errorMessage) {
  return {
    ok: false,
    mode: 'fallback',
    error: errorMessage,
    updatedAt: new Date().toISOString(),
    sources: PNU_SOURCES,
    meals: [
      { cafeteria: '식단 연동 대기', meals: [{ type: '중식', menu: 'Netlify 배포 후 부산대 공개 식단 페이지에서 불러옵니다.' }] }
    ],
    seats: [
      { name: '좌석현황 연동 대기', available: 0, used: null, total: null, occupancy: null }
    ],
    notices: [
      { no: 'DEMO', title: 'Netlify 서버리스 함수 배포 후 공지사항을 실시간으로 불러옵니다.', writer: 'QuestMate', date: new Date().toISOString().slice(0, 10), views: 0 }
    ],
    academic: [
      { title: '학사일정 연동 대기', start: new Date().toISOString().slice(0, 10).replaceAll('-', '.'), end: new Date().toISOString().slice(0, 10).replaceAll('-', '.') }
    ]
  };
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };

  try {
    const [mealsHtml, seatsHtml, noticeHtml, academicHtml] = await Promise.all([
      fetchText(PNU_SOURCES.meals),
      fetchText(PNU_SOURCES.seats),
      fetchText(PNU_SOURCES.notices),
      fetchText(PNU_SOURCES.academic)
    ]);

    const payload = {
      ok: true,
      mode: 'live-public-pages',
      updatedAt: new Date().toISOString(),
      sources: PNU_SOURCES,
      meals: parseMeals(mealsHtml),
      seats: parseSeats(seatsHtml),
      notices: parseNotices(noticeHtml),
      academic: parseAcademic(academicHtml)
    };

    return { statusCode: 200, headers, body: JSON.stringify(payload) };
  } catch (err) {
    return { statusCode: 200, headers, body: JSON.stringify(makeFallback(err.message)) };
  }
};
