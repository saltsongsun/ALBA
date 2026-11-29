// 묶음 438 (정기 개선 2026-11-29 16:36 KST)
// 기능 · 공고 정산 탭: 지금 근무 중(오늘 출근 · 퇴근 전)인 사람 줄 이름 아래 '● 근무 중 · 퇴근하면 계산'
//   (0분·0원 줄을 잘못된 기록으로 알거나 먼저 지급하지 않게 · 위 '오늘 근무 중 n명은 …' 안내는 그대로 · 계산은 그대로)
//   · 퇴근하면 사라지고 금액이 들어감 · 지난날 퇴근 기록이 없는 근무는 '근무 중'이 아님 (원래의 고치기 안내로)
// 디자인 · 정산 표의 0일·0분·0원 칸은 흐리게 (숫자가 있는 칸은 그대로) · 출퇴근 탭 숫자 칸도 0명이면 흐리게
//   · '근무 중' 표시 톡 0.25초 (움직임 줄이기면 없음) · 360px 옆으로 안 밀림
// node scripts/qa/batch438.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

;(async () => {
  // ✏️ 정기 개선 2026-11-29 22:36: 자정 뒤 3시간 동안 기다리던 것을 → 출근 시각을 오늘 안으로 줄임 (전체 테스트의 10분 제한에 걸리지 않게)
  //   (자정 바로 뒤 10분만 기다림 · 출근은 최대 3시간 전, 오늘 0시 5분보다 앞으로 가지 않게)
  const kMin = () => { const t = new Date(Date.now() + 9 * 3600e3); return t.getUTCHours() * 60 + t.getUTCMinutes() }
  while (kMin() < 10) await new Promise((r) => setTimeout(r, 20000))
  const backMin = Math.min(180, kMin() - 5)
  const today = kday(0)
  // 오늘 00:00~23:59 공고 · 근무자 W는 3시간 전 출근, 아직 퇴근 전
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: kday(-1), end_date: today, start_time: '00:00:00', end_time: '23:59:00', status: 'open' })
  const [att] = await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`)
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { work_date: today, clock_in: new Date(Date.now() - backMin * 60e3).toISOString(), clock_out: null, adj_in: null, adj_out: null, sched_start: null, sched_end: null, paid: false, paid_at: null })

  const b = await chromium.launch()
  const errs = []
  const mk = async ({ reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'alba_roster', value: roster(A), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const a = await mk()
  const go = async (tab) => { await a.goto(`${D}/admin/jobs/${J}?tab=${tab}`, { waitUntil: 'networkidle' }); await a.waitForTimeout(300) }
  const row = () => a.locator('[data-pay-row]', { has: a.locator(`a[href="/admin/workers/${W}"]`) })
  const cells = () => row().locator('td').evaluateAll((tds) => tds.slice(1, 9).map((td) => [td.childNodes[0]?.textContent?.trim() ?? '', td.className.includes('text-mute')]))
  const tiles = () => a.locator('[data-att-stat]').evaluateAll((els) => els.map((e) => [e.getAttribute('data-att-stat'), e.querySelector('p + p')?.className.includes('text-mute')]))

  // ── 1. 근무 중: '근무 중 · 퇴근하면 계산' ──
  await go('pay')
  const live = row().locator('[data-pay-live]')
  ok("근무 중인 사람 줄: '근무 중 · 퇴근하면 계산'", one(await live.innerText().catch(() => '')) === '근무 중 · 퇴근하면 계산')
  ok("위 안내 '오늘 근무 중 1명은 퇴근하면 금액에 들어가요.' 그대로", one(await a.locator('[data-live-note]').innerText().catch(() => '')) === '오늘 근무 중 1명은 퇴근하면 금액에 들어가요.')
  const anim = await live.evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDuration]).catch(() => [])
  ok('근무 중 표시 톡 0.25초 (pop)', anim[0] === 'pop' && anim[1] === '0.25s', JSON.stringify(anim))
  const c1 = await cells()
  ok('0일·0분·0원 칸은 모두 흐리게', c1.length === 8 && c1.every(([t, m]) => /^0(분|원)?$/.test(t) && m), JSON.stringify(c1))
  const sumZ = await a.locator('tfoot td, tr:has(> td:text-is("합계 1명")) td').evaluateAll((tds) => tds.filter((td) => /^0(분|원)?$/.test(td.textContent.trim())).every((td) => td.className.includes('text-mute')))
  ok('합계 줄의 0도 흐리게', sumZ)
  ok('360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) await row().screenshot({ path: `${SHOTS}/438-pay-live.png` }).catch(() => {})
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/438-pay-tab.png`, fullPage: true }).catch(() => {})

  await go('att')
  const t1 = await tiles()
  ok('출퇴근 숫자 칸: 근무 중 1은 그대로 · 종료 0·미출근 0은 흐리게', JSON.stringify(t1.slice(0, 3)) === JSON.stringify([['working', false], ['done', true], ['absent', true]]), JSON.stringify(t1))

  // ── 2. 퇴근하면: 표시 사라지고 금액이 들어감 (숫자 칸은 흐리지 않음) ──
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { clock_out: new Date(Date.now() - 60e3).toISOString() })
  await go('pay')
  ok("퇴근하면 '근무 중' 표시 없음", (await row().locator('[data-pay-live]').count()) === 0 && (await a.locator('[data-live-note]').count()) === 0)
  const c2 = await cells()
  const byIdx = (i) => c2[i] ?? ['', false]
  ok('일수·인정시간·지급총액·실지급액은 숫자가 있어 흐리지 않음', [0, 1, 2, 7].every((i) => !/^0(분|원)?$/.test(byIdx(i)[0]) && !byIdx(i)[1]), JSON.stringify(c2))
  ok('0원인 공제 칸만 흐리게', c2.slice(3, 7).every(([t, m]) => (/^0원$/.test(t) ? m : !m)), JSON.stringify(c2.slice(3, 7)))
  await go('att')
  const t2 = await tiles()
  ok('출퇴근 숫자 칸: 근무 중 0은 흐리게 · 종료 1은 그대로', JSON.stringify(t2.slice(0, 2)) === JSON.stringify([['working', true], ['done', false]]), JSON.stringify(t2))

  // ── 3. 지난날 퇴근 기록 없음은 '근무 중'이 아님 ──
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { work_date: kday(-1), clock_in: new Date(Date.now() - 27 * 3600e3).toISOString(), clock_out: null })
  await go('pay')
  ok("지난날 퇴근 기록이 없으면 '근무 중' 표시 없음 (고치기 안내로)", (await row().locator('[data-pay-live]').count()) === 0 && (await a.locator('[data-pay-warn]').count()) === 1)

  // ── 4. 움직임 줄이기 ──
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { work_date: today, clock_in: new Date(Date.now() - backMin * 60e3).toISOString(), clock_out: null })
  const rm = await mk({ reducedMotion: 'reduce' })
  await rm.goto(`${D}/admin/jobs/${J}?tab=pay`, { waitUntil: 'networkidle' })
  const anim2 = await rm.locator('[data-pay-live]').first().evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 애니메이션 없음', anim2 === 'none', anim2)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch438: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
