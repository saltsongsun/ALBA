// 묶음 441 (정기 개선 2026-11-29 22:36 KST)
// 기능 · 정산·신고자료: 신고 기한까지 남은 날 'D-n' (오늘이면 '오늘까지')
//   · 신고 파일 줄(일용근로소득 지급명세 = 다음 달 말일 · 근로내용확인신고 = 다음 달 15일): 그 파일에 사람이 있고 기한 전일 때만
//   · '원천세 신고·납부: … 10일까지': 그 달에 지급한 돈이 있고 기한 전일 때만 · 기한 글은 그대로
//   · 3일 안이면 빨강 · 7일 안이면 주황 · 그 밖은 회색 · 기한이 지난 줄·0명 줄에는 없음
// 디자인 · 지급총액·세금 칸·근무자별 합계 표의 0분·0원은 흐리게 (값은 그대로) · 칩 톡 0.25초(움직임 줄이기면 없음) · 360px
// node scripts/qa/batch441.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
// 그 달(YYYY-MM)의 신고 기한까지 남은 날 (다음 달 day일 · 'end'는 말일)
const dday = (month, day) => {
  const [y, m] = month.split('-').map(Number)
  const dy = m === 12 ? y + 1 : y, dm = m === 12 ? 1 : m + 1
  const d = day === 'end' ? new Date(Date.UTC(dy, dm, 0)).getUTCDate() : day
  return Math.round((Date.UTC(dy, dm - 1, d) - Date.parse(`${kday(0)}T00:00:00Z`)) / 864e5)
}
const prevMonth = (m) => { const [y, mm] = m.split('-').map(Number); return mm === 1 ? `${y - 1}-12` : `${y}-${String(mm - 1).padStart(2, '0')}` }

;(async () => {
  // 자정 바로 뒤에는 '20분 전 출근'이 어제가 됨 → 잠깐 기다림
  const kHM = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)
  while (kHM() < '00:22') await new Promise((r) => setTimeout(r, 20000))
  const today = kday(0), month = today.slice(0, 7)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, start_time: '00:00:00', end_time: '23:59:00', status: 'open' })
  const [att] = await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`)
  // 처음: 오늘 근무 중(퇴근 전) → 이 달 금액 0원
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { work_date: today, clock_in: new Date(Date.now() - 20 * 60e3).toISOString(), clock_out: null, adj_in: null, adj_out: null, sched_start: null, sched_end: null })

  const b = await chromium.launch()
  const errs = []
  const mk = async ({ reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const a = await mk()
  const go = async (m = month) => { await a.goto(`${D}/admin/reports?month=${m}`, { waitUntil: 'networkidle' }); await a.waitForTimeout(300) }
  const chips = () => a.locator('[data-report-dday]').evaluateAll((els) => els.map((e) => [e.closest('[data-report-file]')?.getAttribute('data-report-file') ?? (e.closest('[data-report-tax-due]') ? 'tax' : '?'), e.textContent.trim()]))
  const summaryMute = () => a.evaluate(() => [document.querySelector('[data-report-gross]')?.className.includes('text-mute'), [...document.querySelectorAll('[data-report-summary] dd')].map((d) => d.className.includes('text-mute'))])

  // ── 1. 이 달 0원(근무 중만): 칩 없음 · 0원 흐리게 ──
  await go()
  ok('지급한 돈이 없으면 D-n 칩 없음 (0명 파일 · 원천세 줄)', (await a.locator('[data-report-dday]').count()) === 0, JSON.stringify(await chips()))
  const s1 = await summaryMute()
  ok('지급총액 0원 · 세금 0원 칸 흐리게', s1[0] === true && s1[1].length === 3 && s1[1].every(Boolean), JSON.stringify(s1))
  const row1 = await a.locator('[data-report-table] tbody tr').first().locator('td').evaluateAll((tds) => tds.slice(2, 8).map((td) => [td.textContent.trim(), td.className.includes('text-mute')]))
  ok('근무자별 합계 표의 0분·0원 칸 흐리게', row1.length === 6 && row1.every(([t, m]) => /^0(분|원)$/.test(t) && m), JSON.stringify(row1))

  // ── 2. 퇴근 → 이 달 지급 있음: D-n 칩 ──
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { clock_out: new Date(Date.now() - 60e3).toISOString() })
  await go()
  const c2 = await chips()
  const want2 = [['daily', dday(month, 'end')], ['employment', dday(month, 15)], ['tax', dday(month, 10)]].filter(([, n]) => n >= 0).map(([k, n]) => [k, n === 0 ? '오늘까지' : `D-${n}`])
  ok(`기한 전 줄마다 남은 날: ${want2.map(([k, t]) => `${k} ${t}`).join(' · ')}`, JSON.stringify(c2) === JSON.stringify(want2), JSON.stringify(c2))
  ok('사업소득·기타소득(0명) 줄에는 없음', (await a.locator('[data-report-file="business"] [data-report-dday], [data-report-file="other"] [data-report-dday]').count()) === 0)
  ok('기한 글은 그대로 (말일까지 · 15일까지 · 10일까지)', (await a.locator('[data-report-file="daily"]').innerText()).includes('말일까지 · 홈택스') && (await a.locator('[data-report-file="employment"]').innerText()).includes('15일까지 · 고용·산재 토탈서비스') && (await a.locator('[data-report-tax-due]').innerText()).includes('원천세 신고·납부:'))
  const tone = await a.locator('[data-report-dday]').evaluateAll((els) => els.map((e) => [Number(e.getAttribute('data-report-dday')), e.className.includes('text-rose-600') ? 'rose' : e.className.includes('text-amber-700') ? 'amber' : 'gray']))
  ok('색: 3일 안 빨강 · 7일 안 주황 · 그 밖 회색', tone.every(([n, c]) => c === (n <= 3 ? 'rose' : n <= 7 ? 'amber' : 'gray')), JSON.stringify(tone))
  const anim = await a.locator('[data-report-dday]').first().evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDuration]).catch(() => [])
  ok('칩 톡 0.25초 (pop)', anim[0] === 'pop' && anim[1] === '0.25s', JSON.stringify(anim))
  const s2 = await summaryMute()
  ok('지급총액은 숫자가 있어 흐리지 않음', s2[0] === false, JSON.stringify(s2))
  ok('파일 줄 높이 그대로 (한 줄) · 360px 옆으로 안 밀림', (await a.locator('[data-report-file]').evaluateAll((els) => els.every((e) => e.getBoundingClientRect().height <= 64))) && (await noSide(a)))
  if (SHOTS) await a.locator('[data-report-downloads]').screenshot({ path: `${SHOTS}/441-report-dday.png` }).catch(() => {})

  // ── 3. 지난 달 기록: 기한이 지난 줄은 칩 없음 ──
  const pm = prevMonth(month)
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { work_date: `${pm}-15`, clock_in: `${pm}-15T01:00:00.000Z`, clock_out: `${pm}-15T05:00:00.000Z` })
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: `${pm}-15`, end_date: `${pm}-15` })
  await go(pm)
  const c3 = await chips()
  const want3 = [['daily', dday(pm, 'end')], ['employment', dday(pm, 15)], ['tax', dday(pm, 10)]].filter(([, n]) => n >= 0).map(([k, n]) => [k, n === 0 ? '오늘까지' : `D-${n}`])
  ok(`지난 달: 기한이 지난 줄은 없음 (남은 것만 ${want3.length}개)`, JSON.stringify(c3) === JSON.stringify(want3), JSON.stringify(c3))

  // ── 4. 움직임 줄이기 ──
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { work_date: today, clock_in: new Date(Date.now() - 20 * 60e3).toISOString(), clock_out: new Date(Date.now() - 60e3).toISOString() })
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today })
  const rm = await mk({ reducedMotion: 'reduce' })
  await rm.goto(`${D}/admin/reports?month=${month}`, { waitUntil: 'networkidle' })
  const anim2 = await rm.locator('[data-report-dday]').first().evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 애니메이션 없음', anim2 === 'none', anim2)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch441: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
