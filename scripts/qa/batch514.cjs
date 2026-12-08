// 묶음 514 (정기 개선 2026-12-08 14:35 KST)
// 기능 · 여러 회사 (근무자 휴대폰 가입): 모집이 끝난 공고 링크로 온 가입·로그인 칸에 '모집이 끝난 공고예요' (취소면 '취소된 공고예요')
//   + 그 회사에 지금 모집 중인 공고가 있으면 '이 회사 모집 중 n개 보기 →' (그 회사 공고 모음 /?co= 로)
//   그 회사 · 아르바이트 · 모집 중 · 안 끝난 공고만 셈 (지금 공고 · 공개 전 · 마감 · 전문가 · 지난 공고 · 다른 회사 공고는 안 셈)
//   0개 · 전문가 공고 · 쉬는 회사면 링크 없음 · 모집 중인 공고면 둘 다 없음 (예전 그대로)
// 디자인 (360px): 회사 공고 모음 위 카드 '✓ 확인된 회사 · 지금 모집 없음' — 예전 '지금은 모집 중인 공고가 없어요'는 360px에서 잘렸음
//   끝난 줄 0.25초 톡 · 움직임 줄이기면 없음 · 옆으로 안 밀림
// node scripts/qa/batch514.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const J = 'cccccccc-0000-4000-8000-000000000003'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5140000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), C3 = id('99999999', 2), C4 = id('99999999', 3), C5 = id('99999999', 4)
const N2 = '주식회사 오일사기획', N3 = '봄날514', N4 = '쉬는514', N5 = '새회사514'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kmin = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes() }
const still = (s) => s && (s.n === 'none' || parseFloat(s.d) < 0.001)
const enc = encodeURIComponent

;(async () => {
  const at = new Date(Date.now() - 30 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${base.company_id}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  for (const [cid, name, code, verified, active] of [[C2, N2, 'ZZZZ5141', true, true], [C3, N3, 'ZZZZ5142', true, true], [C4, N4, 'ZZZZ5143', true, false], [C5, N5, 'ZZZZ5144', false, true]]) {
    await rest('companies', 'POST', { ...c1, id: cid, company_name: name, verified, active, join_code: code, contact_phone: '01051400000', created_at: at })
  }
  const JC = id('cccccccc', 1), JX = id('cccccccc', 2), JD = id('cccccccc', 3), JO = id('cccccccc', 4), JE = id('cccccccc', 10), JT = id('cccccccc', 11), JN = id('cccccccc', 12)
  const J3 = id('cccccccc', 20), J4 = id('cccccccc', 30)
  const jobs = [
    // C2: 마감 · 취소 · 날짜가 지난(모집 중) · 완료 공고 + 셀 공고 2개 + 안 셀 공고 (공개 전 · 전문가 · 지난)
    [JC, C2, N2, '끝칸514 마감된 행사', kday(3), kday(3), 'closed', 'worker'],
    [JX, C2, N2, '끝칸514 취소된 행사', kday(4), kday(4), 'cancelled', 'worker'],
    [JD, C2, N2, '끝칸514 지난 행사', kday(-3), kday(-1), 'open', 'worker'],
    [JN, C2, N2, '끝칸514 완료된 행사', kday(-6), kday(-6), 'done', 'worker'],
    [JO, C2, N2, '끝칸514 모집 중 행사', kday(2), kday(2), 'open', 'worker'],
    [id('cccccccc', 5), C2, N2, '끝칸514 모집 중 둘째', kday(5), kday(6), 'open', 'worker'],
    [id('cccccccc', 6), C2, N2, '끝칸514 공개 전', kday(1), kday(1), 'draft', 'worker'],
    [id('cccccccc', 7), C2, N2, '끝칸514 전문가 모집', kday(1), kday(1), 'open', 'expert'],
    [JE, C2, N2, '끝칸514 전문가 마감', kday(1), kday(1), 'closed', 'expert'],
    // 오늘 00:00~00:01 근무 → 근무 시간이 끝난 오늘 공고 (모집 중이어도 끝남 · 셈에서도 뺌)
    [JT, C2, N2, '끝칸514 오늘 새벽', kday(0), kday(0), 'open', 'worker', '00:00:00', '00:01:00'],
    // C3: 마감 공고뿐 (모집 중 0개) · C4: 쉬는 회사 (모집 중 공고가 있어도 링크 없음)
    [J3, C3, N3, '끝칸514 봄날 마감', kday(2), kday(2), 'closed', 'worker'],
    [J4, C4, N4, '끝칸514 쉬는 회사 마감', kday(2), kday(2), 'closed', 'worker'],
    [id('cccccccc', 31), C4, N4, '끝칸514 쉬는 회사 모집', kday(3), kday(3), 'open', 'worker'],
  ]
  for (const [jid, co, name, title, s, e, status, audience, st = '09:00:00', et = '18:00:00'] of jobs) {
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: name }, title, status, audience, start_date: s, end_date: e, start_time: st, end_time: et, applications: [], attendance: [], created_at: at })
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async ({ reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const chip = async (p, kind, jid, type = 'worker') => {
    await p.goto(`${D}/${kind === 'login' ? 'login?' : `signup?type=${type}&`}next=${enc(`/jobs/${jid}`)}`, { waitUntil: 'networkidle' })
    const c = p.locator(`[data-${kind}-for="${jid}"]`)
    await c.waitFor({ timeout: 15000 }).catch(() => {})
    return c.evaluate((el) => {
      const e = el.querySelector('[data-return-ended]')
      const a = el.querySelector('a[data-return-co-open]')
      const meta = el.querySelector('[data-return-meta]')
      const es = e && getComputedStyle(e)
      return {
        t: el.innerText.replace(/\n+/g, ' / ').trim(),
        ended: e?.getAttribute('data-return-ended') ?? null,
        endedText: e?.innerText ?? null,
        endedFits: e ? e.scrollWidth <= e.clientWidth + 1 : null,
        endedColor: es?.color ?? '',
        metaColor: meta ? getComputedStyle(meta).color : '',
        n: es?.animationName ?? null,
        d: es?.animationDuration ?? null,
        // 누르는 곳(::after)이 잘리지 않게 링크는 넘침 숨김 없이 · 글자가 칩 안에 들어오는지는 칩 너비와 비교
        link: a ? { text: a.innerText, href: a.getAttribute('href'), n: a.getAttribute('data-return-co-open'), h: a.getBoundingClientRect().height, lines: Math.round(a.getBoundingClientRect().height / 16), clip: getComputedStyle(a).overflow, fits: a.getBoundingClientRect().right <= el.getBoundingClientRect().right } : null,
      }
    }).catch(() => null)
  }

  // ── 1. 마감된 공고 링크로 온 가입: '모집이 끝난 공고예요' + '이 회사 모집 중 2개 보기 →'
  const p = await mk()
  let c = await chip(p, 'signup', JC)
  ok("가입 칸: '모집이 끝난 공고예요'", c && c.ended === 'closed' && c.endedText === '모집이 끝난 공고예요', c?.t)
  ok('끝난 줄은 주황 (회사·날짜 줄과 다른 색)', c && c.endedColor && c.endedColor !== c.metaColor, `${c?.endedColor} / ${c?.metaColor}`)
  ok('끝난 줄 0.25초 톡', c && c.n === 'pop' && c.d === '0.25s', `${c?.n} ${c?.d}`)
  ok("'이 회사 모집 중 2개 보기 →' → 그 회사 공고 모음", c?.link && c.link.text === '이 회사 모집 중 2개 보기 →' && c.link.href === `/?co=${C2}` && c.link.n === '2', JSON.stringify(c?.link))
  ok('공고 자신 · 공개 전 · 마감 · 취소 · 완료 · 전문가 · 지난 · 오늘 끝난 공고 · 다른 회사 공고는 안 셈 (2개)', c?.link?.n === '2')
  ok('링크는 누르기 쉬운 높이 (24px 이상) · 한 줄 · 칩 안 · 누르는 곳이 안 잘림 (넘침 숨김 없음)', c?.link && c.link.h >= 24 && c.link.h < 32 && c.link.fits && c.link.clip === 'visible', JSON.stringify(c?.link))
  ok('끝난 줄 안 잘림 (360px)', c?.endedFits === true)
  ok("안내 문구 '가입하면 이 공고로 돌아가요'는 그대로", c && c.t.endsWith('가입하면 이 공고로 돌아가요'), c?.t)
  ok('360px: 옆으로 안 밀림 (가입)', await noSide(p))
  if (SHOTS) await p.waitForTimeout(400)
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/514-signup-closed.png`, clip: { x: 0, y: 0, width: 360, height: 330 } }).catch(() => {})

  // 링크를 누르면 그 회사 공고 모음 (모집 중 공고가 보임)
  await p.locator(`[data-signup-for="${JC}"] a[data-return-co-open]`).click()
  await p.waitForURL((u) => new URL(u).searchParams.get('co') === C2, { timeout: 15000 }).catch(() => {})
  await p.getByText('끝칸514 모집 중 둘째').first().waitFor({ timeout: 15000 }).catch(() => {})
  const main = await p.locator('main').innerText().catch(() => '')
  ok('누르면 그 회사 공고 모음 → 모집 중 공고가 보임', new URL(p.url()).searchParams.get('co') === C2 && main.includes('끝칸514 모집 중 행사') && main.includes('끝칸514 모집 중 둘째'), p.url())

  // ── 2. 로그인 칸도 같음 · 취소된 공고는 '취소된 공고예요'
  c = await chip(p, 'login', JC)
  ok("로그인 칸: '모집이 끝난 공고예요' + '이 회사 모집 중 2개 보기 →'", c && c.ended === 'closed' && c.link?.n === '2' && c.t.endsWith('로그인하면 이 공고로 돌아가요'), c?.t)
  c = await chip(p, 'login', JX)
  ok("취소된 공고: '취소된 공고예요' + 모집 중 2개 보기", c && c.ended === 'cancelled' && c.endedText === '취소된 공고예요' && c.link?.n === '2', c?.t)
  ok('360px: 옆으로 안 밀림 (로그인)', await noSide(p))
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/514-login-cancelled.png`, clip: { x: 0, y: 0, width: 360, height: 360 } }).catch(() => {})

  // ── 3. 날짜가 지난 공고 · 완료 공고 · 오늘 근무가 끝난 공고도 '모집이 끝난 공고예요'
  c = await chip(p, 'signup', JD)
  ok("모집 중이지만 날짜가 지난 공고: '모집이 끝난 공고예요' + 2개", c && c.ended === 'closed' && c.link?.n === '2', c?.t)
  c = await chip(p, 'signup', JN)
  ok("완료된 공고: '모집이 끝난 공고예요'", c && c.ended === 'closed', c?.t)
  if (kmin() > 5) {
    c = await chip(p, 'signup', JT)
    ok("오늘 근무 시간이 끝난 공고: '모집이 끝난 공고예요'", c && c.ended === 'closed' && c.link?.n === '2', c?.t)
  }

  // ── 4. 모집 중인 공고: 끝난 줄 · 링크 없음 (예전 그대로)
  c = await chip(p, 'signup', JO)
  ok('모집 중인 공고: 끝난 줄·링크 없음', c && c.ended === null && c.link === null && c.t.endsWith('가입하면 이 공고로 돌아가요'), c?.t)

  // ── 5. 링크가 안 나오는 경우: 모집 중 0개 · 전문가 공고 · 쉬는 회사
  c = await chip(p, 'signup', J3)
  ok('모집 중 공고가 없는 회사: 끝난 줄만 · 링크 없음', c && c.ended === 'closed' && c.link === null, c?.t)
  c = await chip(p, 'signup', JE, 'expert')
  ok('전문가 공고: 끝난 줄만 · 회사 공고 모음 링크 없음', c && c.ended === 'closed' && c.link === null, c?.t)
  c = await chip(p, 'login', J4)
  ok('쉬는 회사: 끝난 줄만 · 링크 없음 (모집 중 공고가 있어도)', c && c.ended === 'closed' && c.link === null, c?.t)

  // ── 6. 움직임 줄이기: 끝난 줄 톡 없음
  const r = await mk({ reduce: true })
  c = await chip(r, 'signup', JC)
  ok('움직임 줄이기: 끝난 줄 톡 없음 (글은 그대로)', c && c.ended === 'closed' && still(c), `${c?.n} ${c?.d}`)

  // ── 7. 회사 공고 모음 위 카드: '지금 모집 없음' (360px에서 안 잘림)
  // 가짜 DB는 날짜 조건(gte)을 안 걸러서 홈이 지난 공고(JD)도 세므로, 홈 개수를 볼 때는 지난 공고를 먼저 지움 (진짜 DB는 end_date >= 오늘로 거름)
  await rest(`jobs?id=eq.${JD}`, 'DELETE')
  await rest(`jobs?id=eq.${JT}`, 'DELETE')
  const sub = async (co) => {
    await p.goto(`${D}/?co=${co}`, { waitUntil: 'networkidle' })
    return p.locator('[data-company-sub]').evaluate((el) => ({ t: el.innerText.trim(), fits: el.scrollWidth <= el.clientWidth + 1, none: !!el.querySelector('[data-company-none]'), noneColor: el.querySelector('[data-company-none]') ? getComputedStyle(el.querySelector('[data-company-none]')).color : '', color: getComputedStyle(el).color })).catch(() => null)
  }
  let s = await sub(C3)
  ok("확인된 회사 · 마감 공고뿐: '✓ 확인된 회사 · 지금 모집 없음' 안 잘림", s && s.t === '✓ 확인된 회사 · 지금 모집 없음' && s.fits, JSON.stringify(s))
  ok("'지금 모집 없음'은 흐린 글씨", s && s.none && s.noneColor && s.noneColor !== s.color, `${s?.noneColor} / ${s?.color}`)
  ok("예전 긴 문구는 없음 ('지금은 모집 중인 공고가 없어요')", !(await p.locator('main').innerText().catch(() => '')).includes('지금은 모집 중인 공고가 없어요'))
  ok('360px: 옆으로 안 밀림 (회사 공고 모음)', await noSide(p))
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/514-co-none.png`, clip: { x: 0, y: 0, width: 360, height: 420 } }).catch(() => {})
  s = await sub(C5)
  ok("확인 전 회사 · 공고 없음: '지금 모집 없음'", s && s.t === '지금 모집 없음' && s.fits, JSON.stringify(s))
  ok('공고가 하나도 없으면 아래 빈 칸은 그대로 (새 공고가 올라오면 여기에 보여요)', (await p.locator('[data-home-nojobs]').innerText().catch(() => '')).includes('새 공고가 올라오면 여기에 보여요'))
  s = await sub(C2)
  ok("모집 중 공고가 있으면 그대로 '✓ 확인된 회사 · 모집 중 2개'", s && s.t === '✓ 확인된 회사 · 모집 중 2개' && !s.none && s.fits, JSON.stringify(s))

  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  // 정리
  for (const [jid] of jobs) await rest(`jobs?id=eq.${jid}`, 'DELETE')
  for (const co of [C2, C3, C4, C5]) await rest(`companies?id=eq.${co}`, 'DELETE')
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); console.log('1 FAILED'); process.exit(1) })
