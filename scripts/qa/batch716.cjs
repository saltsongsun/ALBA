// ✏️ 정기 개선 2026-12-31 11:35 새 파일
// 기능(관리자 현장 운영 · 정산) · 공휴일 표에 해마다 바뀌는 날 더함 — 2026·2027 설·추석·부처님오신날·대체공휴일·지방선거 + 5/1 노동절
//   (관리자 홈 '공휴일 근무' 할 일 · 출퇴근 탭 🎌 줄 · 정산 탭 '공휴일 근무 · 가산 안 넣음'이 모두 이 표를 씀 · 급여 계산은 그대로)
// 디자인 · 근무자 휴대폰 날짜 칸 '빨간 날' — 지원 날짜 칩 요일 빨강 + title · 내 근무일 칩 빨강 · /me 이번 주 칸(빈 칸 빨간 글자 / 색 칸 왼쪽 위 빨간 점 0.25s 톡)
//   + 아래 한 줄 '● 빨간 날 1/1 신정' · 움직임 줄이기면 톡 없음 · 근무자에게 가산·주휴 글자 없음 · 360px 옆으로 넘침 없음
const { chromium } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래 4줄은 batch714와 같은 로그인 도우미
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const sp = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const C1 = '99999999-0000-4000-8000-000000000099'
const J = 'cccccccc-0000-4000-8000-000000000003'

const O = 'aaaaaaaa-0000-4000-8000-000000007151' // 휴일715·쉼715 대표 (남의715는 아님)

const wk = (n) => `bbbbbbbb-0000-4000-8000-00000000716${n}`
const WA = wk(1), WB = wk(2), WC = wk(3)
const C7 = '99999999-0000-4000-8000-000000007161'
const jb = (n) => `cccccccc-0000-4000-8000-00000000716${n}`
const JA = jb(1), JB = jb(2), JC = jb(3), JO = jb(4)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const ymd = (d) => new Date(Date.now() + 9 * 3600e3 + d * 864e5).toISOString().slice(0, 10)
const plus = (s, n) => new Date(Date.parse(s + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10)
const md = (s) => `${Number(s.slice(5, 7))}/${Number(s.slice(8, 10))}`
const wd = (s) => new Date(s + 'T00:00:00Z').getUTCDay()

// 앱의 공휴일 표를 그대로 읽어서 확인 (TypeScript → CommonJS 로 바꿔 실행 · 화면과 같은 코드)
const ROOT = path.join(__dirname, '..', '..')
const ts = require(require.resolve('typescript', { paths: [ROOT] }))
const src = fs.readFileSync(path.join(ROOT, 'src/lib/holidays.ts'), 'utf8')
const mod = { exports: {} }
new Function('module', 'exports', 'require', ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText)(mod, mod.exports, require)
const { holidayName, firstHoliday, holidayExtra } = mod.exports

;(async () => {
  // ── 1. 공휴일 표 (해마다 바뀌는 날)
  const want = {
    '2027-01-01': '신정', '2027-02-06': '설 연휴', '2027-02-07': '설날', '2027-02-08': '설 연휴', '2027-02-09': '대체공휴일',
    '2027-03-01': '삼일절', '2027-05-01': '노동절', '2027-05-05': '어린이날', '2027-05-13': '부처님오신날', '2027-08-16': '대체공휴일',
    '2027-09-14': '추석 연휴', '2027-09-15': '추석', '2027-09-16': '추석 연휴', '2027-10-04': '대체공휴일', '2027-10-11': '대체공휴일',
    '2027-12-25': '성탄절', '2027-12-27': '대체공휴일',
    '2026-02-17': '설날', '2026-03-02': '대체공휴일', '2026-05-25': '대체공휴일', '2026-06-03': '지방선거', '2026-09-25': '추석', '2026-10-05': '대체공휴일',
  }
  const bad = Object.entries(want).filter(([d, n]) => holidayName(d) !== n)
  ok(`2026·2027 공휴일 ${Object.keys(want).length}날 이름이 맞음 (설·추석·부처님오신날·대체공휴일·선거·노동절)`, bad.length === 0, JSON.stringify(bad.map(([d]) => [d, holidayName(d)])))
  const none = ['2026-12-31', '2027-01-04', '2027-07-17', '2027-02-10', '2028-02-07', '2027-02-30x', '']
  ok('공휴일 아닌 날·표에 없는 해·제헌절(넣지 않음)·잘못된 글자는 null', none.every((d) => holidayName(d) === null), JSON.stringify(none.map((d) => holidayName(d))))
  ok("기간 안 첫 공휴일: 2027-02-01~02-10 → 2/6 '설 연휴' (관리자 할 일이 쓰는 함수)", JSON.stringify(firstHoliday('2027-02-01', '2027-02-10')) === JSON.stringify({ date: '2027-02-06', name: '설 연휴' }), JSON.stringify(firstHoliday('2027-02-01', '2027-02-10')))
  ok('가산 어림 계산은 예전과 같음 (8시간 1만원 → 4만원 · 10시간 가산 안 켬 → 6만원)', holidayExtra(480, 10000, true) === 40000 && holidayExtra(600, 10000, false) === 60000, `${holidayExtra(480, 10000, true)} ${holidayExtra(600, 10000, false)}`)

  // ── 2. 화면 준비: 오늘부터 6일 안의 첫 공휴일
  let H = null
  for (let d = 1; d <= 6 && !H; d++) if (holidayName(ymd(d))) H = ymd(d)
  if (!H) { console.log('(이번 주에 공휴일이 없어서 화면 확인은 건너뜀)'); process.exit(fails ? 1 : 0) }
  const HN = holidayName(H)
  console.log(`(오늘 ${ymd(0)} · 이번 주 공휴일 ${H} ${HN})`)
  const at = new Date(Date.now() - 864e5 * 30).toISOString()
  const nowIso = new Date().toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  await rest('companies', 'POST', { ...c1, id: C7, company_name: '빨간날716', verified: true, join_code: 'RD7161ZQ', created_at: at, workplace_5plus: true })
  const UR = {}
  for (const [i, u] of [WA, WB, WC].entries()) {
    UR[u] = { ...uw, id: u, name: ['가빨강716', '나빨강716', '다빨강716'][i], phone: `0107160000${i + 1}`, photo_at: nowIso, emergency_phone: null }
    await rest('users', 'POST', UR[u])
  }
  const JR = {}
  const job = (id, title, s, e, extra = {}) => rest('jobs', 'POST', (JR[id] = { ...base, id, company_id: C7, title, status: 'closed', start_date: s, end_date: e, start_time: '09:00:00', end_time: '18:00:00', day_times: null, applications: [], created_at: at, ...extra }))
  await job(JA, '가빨강 근무', H, plus(H, 2))
  // 다음 근무일이 아닌 평일 공휴일 (앞으로 400일 안 · 월~금) — 예: 2027-02-08 설 연휴
  let FAR = null
  for (let d = 5; d <= 400 && !FAR; d++) { const x = plus(H, d); if (holidayName(x) && wd(x) >= 1 && wd(x) <= 5) FAR = x }
  await job(JB, '나빨강 근무', plus(H, 3), FAR)
  await job(JC, '다빨강 근무', plus(H, 1), plus(H, 1))
  await job(JO, '빨간날 모집', H, plus(H, 3), { status: 'open' })
  let seq = 10
  const app = (job_id, user_id, available_dates) => rest('applications', 'POST', { id: `dddddddd-0000-4000-8000-0000007160${seq++}`, job: JR[job_id], user: UR[user_id], job_id, company_id: C7, user_id, status: 'approved', available_dates, message: null, position: null, admin_memo: null, contract_received_at: null, created_at: at, decided_at: at })
  await app(JA, WA, [H, plus(H, 1), plus(H, 2)])
  await app(JB, WB, [plus(H, 3), plus(H, 4), FAR])
  await app(JC, WC, null)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reduce = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const me = async (p) => { await p.goto(`${D}/me`, { waitUntil: 'networkidle' }); await p.locator('[data-week]').waitFor({ timeout: 15000 }).catch(() => {}); await p.waitForTimeout(500) }

  // ── 3. 가: 공휴일에 근무 (색 칸 → 빨간 점) + 내 근무일 칩
  const pa = await mk(WA)
  await me(pa)
  const cellA = pa.locator(`[data-week-day="${H}"]`)
  ok(`이번 주 ${md(H)} 칸: data-week-holiday='${HN}' · title`, (await cellA.getAttribute('data-week-holiday').catch(() => '')) === HN && (await cellA.getAttribute('title').catch(() => '')) === HN)
  const dotA = cellA.locator('[data-week-holiday-dot]')
  ok('근무 있는 공휴일 칸(파란 칸) → 왼쪽 위 빨간 점 1개', (await dotA.count()) === 1 && ((await dotA.getAttribute('class')) || '').includes('bg-rose-500'))
  ok('빨간 점 0.25초 톡', /pop 0\.25s/.test(await anim(dotA)), await anim(dotA))
  ok('근무 칸 링크·글자는 그대로 (파란 칸 · 날짜 숫자)', ((await cellA.locator('a').getAttribute('class').catch(() => '')) || '').includes('bg-brand-600') && sp(await cellA.innerText()).includes(String(Number(H.slice(8)))))
  const leg = pa.locator('[data-week-holidays]')
  ok(`아래 한 줄 '빨간 날 ${md(H)} ${HN}'`, sp(await leg.innerText().catch(() => '')) === `빨간 날 ${md(H)} ${HN}`, sp(await leg.innerText().catch(() => '')))
  ok('아래 한 줄 0.25초 톡', /pop 0\.25s/.test(await anim(leg)), await anim(leg))
  const chipA = pa.locator(`[data-my-day="${H}"]`).first()
  ok(`내 근무일 칩 ${md(H)}: data-my-day-holiday · title에 '${HN}'`, (await chipA.getAttribute('data-my-day-holiday').catch(() => '')) === HN && ((await chipA.getAttribute('title').catch(() => '')) || '').includes(HN), await chipA.getAttribute('title').catch(() => ''))
  ok('다음 근무일 칩은 예전처럼 파란 테두리가 먼저 (다음 근무일 표시 유지)', ((await chipA.getAttribute('class').catch(() => '')) || '').includes('ring-brand-400'))
  const bodyA = await pa.locator('main').innerText().catch(() => '')
  ok('근무자 화면에 가산·주휴 글자 없음', !/가산|주휴/.test(bodyA))
  ok('360px 옆으로 넘침 없음 (가)', await noSide(pa))
  if (SHOTS) await pa.locator('[data-week]').screenshot({ path: path.join(SHOTS, 'week-a.png') }).catch(() => {})

  // ── 4. 나: 다음 근무일이 아닌 평일 공휴일 칩은 빨강 · 다음 근무일은 파랑 테두리 · 보통 평일은 회색
  const pb = await mk(WB)
  await me(pb)
  const chipB = pb.locator(`[data-my-day="${FAR}"]`).first()
  const clsB = (await chipB.getAttribute('class').catch(() => '')) || ''
  ok(`나: 평일 공휴일 ${md(FAR)} ${holidayName(FAR)} 칩이 빨간 칩 (${['일', '월', '화', '수', '목', '금', '토'][wd(FAR)]}요일 · title에 이름)`, clsB.includes('text-rose-600') && clsB.includes('bg-rose-50/60') && (await chipB.getAttribute('data-my-day-holiday').catch(() => '')) === holidayName(FAR) && ((await chipB.getAttribute('title').catch(() => '')) || '').includes(holidayName(FAR)), clsB.slice(0, 140))
  const nextB = (await pb.locator(`[data-my-day="${plus(H, 3)}"]`).first().getAttribute('class').catch(() => '')) || ''
  ok(`다음 근무일 칩(${md(plus(H, 3))})은 예전처럼 파란 테두리`, nextB.includes('ring-brand-400'), nextB.slice(0, 120))
  const d5 = plus(H, 4), w5 = wd(d5)
  const clsP = (await pb.locator(`[data-my-day="${d5}"]`).first().getAttribute('class').catch(() => '')) || ''
  ok(`공휴일 아닌 날 칩(${md(d5)})은 예전 색 그대로`, holidayName(d5) ? true : w5 === 0 ? clsP.includes('text-rose-600') : w5 === 6 ? clsP.includes('text-sky-700') : clsP.includes('text-sub') && !clsP.includes('rose'), clsP.slice(0, 120))

  // ── 5. 다: 공휴일이 빈 칸 → 빨간 글자 · 점 없음 / 지원 날짜 칩
  const pc = await mk(WC)
  await me(pc)
  const cellC = pc.locator(`[data-week-day="${H}"]`)
  const innerC = (await cellC.locator('span.rounded-xl').first().getAttribute('class').catch(() => '')) || ''
  ok(`빈 공휴일 칸 → 일요일처럼 빨간 글자 · 빨간 점 없음`, innerC.includes('text-rose-500') && (await cellC.locator('[data-week-holiday-dot]').count()) === 0, innerC.slice(0, 120))
  const plainDay = [2, 3, 4, 5, 6].map((n) => plus(H, n)).find((d) => d <= ymd(6) && !holidayName(d) && wd(d) >= 1 && wd(d) <= 5)
  if (plainDay) {
    const pcls = (await pc.locator(`[data-week-day="${plainDay}"] span.rounded-xl`).first().getAttribute('class').catch(() => '')) || ''
    ok(`공휴일 아닌 평일 빈 칸(${md(plainDay)})은 예전 회색 글자`, pcls.includes('text-sub') && !pcls.includes('text-rose-500'), pcls.slice(0, 120))
  }
  ok('360px 옆으로 넘침 없음 (다 · 내 근무)', await noSide(pc))
  await pc.goto(`${D}/jobs/${JO}`, { waitUntil: 'networkidle' })
  await pc.locator('input[name=dates]').first().waitFor({ state: 'attached', timeout: 15000 }).catch(() => {})
  const hchip = pc.locator(`label[data-day="${H}"] [data-holiday]`)
  const hinfo = await hchip.evaluate((el) => `${el.getAttribute('data-holiday')}|${el.className}|${el.textContent}|${el.parentElement?.getAttribute('title')}`).catch(() => '')
  ok(`지원 날짜 칩 ${md(H)}: 요일 '(${['일', '월', '화', '수', '목', '금', '토'][wd(H)]})' 빨강 + title '${HN}'`, hinfo.startsWith(`${HN}|`) && hinfo.includes('text-rose-500') && hinfo.endsWith(`|${HN}`), hinfo)
  const lab = sp(await pc.locator(`label[data-day="${H}"]`).innerText().catch(() => ''))
  ok('칩 글자는 예전 그대로 (M/D(요일))', lab.includes(`${md(H)}(`), lab)
  const sat = [0, 1, 2, 3].map((n) => plus(H, n)).find((d) => wd(d) === 6 && !holidayName(d))
  if (sat) {
    const sinfo = await pc.locator(`label[data-day="${sat}"] [data-weekend]`).evaluate((el) => `${el.getAttribute('data-weekend')}|${el.className}`).catch(() => '')
    ok(`공휴일 아닌 토요일 칩(${md(sat)})은 예전처럼 파랑`, sinfo.startsWith('sat|') && sinfo.includes('text-sky-600'), sinfo)
  }
  const mon = [0, 1, 2, 3].map((n) => plus(H, n)).find((d) => wd(d) >= 1 && wd(d) <= 5 && !holidayName(d))
  if (mon) ok(`공휴일 아닌 평일 칩(${md(mon)})은 색 없음`, (await pc.locator(`label[data-day="${mon}"] [data-weekend], label[data-day="${mon}"] [data-holiday]`).count()) === 0)
  ok('360px 옆으로 넘침 없음 (다 · 공고)', await noSide(pc))
  if (SHOTS) await pc.locator(`label[data-day="${H}"]`).locator('xpath=ancestor::div[1]').screenshot({ path: path.join(SHOTS, 'apply-days.png') }).catch(() => {})

  // ── 6. 움직임 줄이기
  const pr = await mk(WA, { reduce: true })
  await me(pr)
  ok('움직임 줄이기: 빨간 점·아래 줄 톡 없음', (await anim(pr.locator(`[data-week-day="${H}"] [data-week-holiday-dot]`))).startsWith('none') && (await anim(pr.locator('[data-week-holidays]'))).startsWith('none'))

  ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  // 정리: 이 테스트가 만든 줄만 지움
  try {
    for (const j of [JA, JB, JC, JO]) { await rest(`applications?job_id=eq.${j}`, 'DELETE'); await rest(`jobs?id=eq.${j}`, 'DELETE') }
    for (const u of [WA, WB, WC]) await rest(`users?id=eq.${u}`, 'DELETE')
    await rest(`companies?id=eq.${C7}`, 'DELETE')
  } catch {}
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
