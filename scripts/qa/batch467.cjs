// 묶음 467 (사용자 요청 2026-12-02 "정산에 통합해서 지금 정산 필요한 내용을 보고 업무 처리 · 대금 시트와 연동 · 끝난 행사는 정산 탭이 기본")
// · 정산 · 신고자료 맨 위 '💰 지금 정산할 일': 끝난 행사 중 아직 지급 완료가 아닌 공고 (이 회사만 · 다 지급한 공고는 없음)
//   공고마다 미지급 n명 · 실수령 · 정산 예정일(지났으면 빨강) · 계좌 미등록 · 장부/입금확인 (대금 시트 기록이 있으면)
//   '1명 모두 지급 완료' (두 번 눌러 확인) → 지급 완료 + 이 화면으로 돌아옴 · 공고 이름 → 그 공고 정산 탭 · 이체 목록 복사
//   대금 시트(장부 회사): '대금 시트 · 연결 전 · 연결하기 →' (연결되면 마지막 연동 + '지금 연동')
// · 공고 화면 기본 탭: 끝난 행사 → 정산 · 행사 날 → 출퇴근 · 그 밖 → 지원자 (주소에 탭이 있으면 그대로)
// · 지난 공고 목록: '미지급 n건 · 정산 화면에서 한 번에 →'
// 디자인 · 줄 0.25초 차례로 올라옴 · 건수 톡 · 움직임 줄이기면 바로 · 360px
// node scripts/qa/batch467.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000046702'
const jid = (n) => `cccccccc-0000-4000-8000-00000004670${n}`
const att = (n) => `eeeeeeee-0000-4000-8000-00000004670${n}`
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

;(async () => {
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j1
  const [a0] = await rest(`attendance?job_id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째467', seal_image: null, created_at: new Date().toISOString() })
  // 끝난 공고 + 퇴근까지 끝난 근무 (지급 전/후)
  const job = async (n, title, d, extra = {}, co = C1) => {
    const j = { ...base, id: jid(n), company_id: co, title, start_date: day(d), end_date: day(d), status: 'done', pay_day: '익월 10일', ...extra }
    await rest('jobs', 'POST', { ...j, applications: [{ status: 'approved' }] })
    return j
  }
  const work = (n, j, paid) => {
    const { job: _j, ...ab } = a0 ?? {}
    return rest('attendance', 'POST', { ...ab, id: att(n), job_id: j.id, company_id: j.company_id, user_id: W, work_date: j.start_date, clock_in: `${j.start_date}T00:00:00Z`, clock_out: `${j.start_date}T09:00:00Z`, paid, paid_at: paid ? new Date().toISOString() : null, job: j })
  }
  const jp1 = await job(1, '주차관리 스태프467', -5)
  const jp2 = await job(2, '제품 검수467', -40, { status: 'closed' })
  const jp3 = await job(3, '다 지급한 행사467', -8)
  const jx = await job(4, '다른 회사 행사467', -6, {}, C2)
  const jf = await job(5, '다음 주 행사467', 7, { status: 'open' })
  await work(1, jp1, false)
  await work(2, jp2, false)
  await work(3, jp3, true)
  await work(4, jx, false)
  // 대금 시트 장부에 올린 기록 (주차관리 · 근무자)
  await rest('audit_logs', 'POST', { id: 946701, actor_id: null, company_id: C1, action: 'ledger.export', target_user_id: W, detail: `장부 줄 · job=${jp1.id} · user=${W}`, ip: null, created_at: new Date().toISOString() })

  const b = await chromium.launch()
  const errs = []
  const page = async (opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'alba_roster', value: roster(A), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const sec = (p) => p.locator('[data-settle-now]')
  const row = (p, id) => p.locator(`[data-settle-row="${id}"]`)

  // ── 1. 정산 화면 맨 위 '지금 정산할 일' ──
  const a = await page()
  await a.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
  const head = one(await sec(a).locator('h2').innerText().catch(() => ''))
  ok("맨 위 '💰 지금 정산할 일' · '2건'", head === '💰 지금 정산할 일' && one(await a.locator('[data-settle-count]').innerText().catch(() => '')) === '2건', head)
  const order = await sec(a).locator('[data-settle-row]').evaluateAll((els) => els.map((e) => e.getAttribute('data-settle-row')))
  ok('정산 예정일이 지난 것부터 (검수 → 주차관리)', JSON.stringify(order) === JSON.stringify([jp2.id, jp1.id]), JSON.stringify(order))
  const r1 = one(await row(a, jp1.id).innerText().catch(() => ''))
  ok("주차관리: 제목 · '끝' · 정산 예정 · 미지급 1명 · 실수령 n원", r1.includes('주차관리 스태프467') && r1.includes(' 끝 · 정산 예정 ') && r1.includes('미지급 1명') && /실수령 [\d,]+원/.test(r1), r1)
  ok("계좌 미등록 1명 칩", one(await row(a, jp1.id).locator('[data-settle-noacc]').innerText().catch(() => '')) === '계좌 미등록 1명')
  const due2 = row(a, jp2.id).locator('[data-settle-due]')
  ok("지난 예정일은 빨강 'n일 지남'", /일 지남$/.test(one(await due2.innerText().catch(() => ''))) && (await due2.evaluate((e) => e.classList.contains('text-rose-600')).catch(() => false)), one(await due2.innerText().catch(() => '')))
  ok('다 지급한 공고 · 다른 회사 · 앞으로의 공고는 없음', (await row(a, jp3.id).count()) === 0 && (await row(a, jx.id).count()) === 0 && (await row(a, jf.id).count()) === 0 && !(await sec(a).innerText()).includes('다른 회사 행사467'))
  ok('공고 이름을 누르면 그 공고 정산 탭', (await row(a, jp1.id).locator('[data-settle-open]').getAttribute('href')) === `/admin/jobs/${jp1.id}?tab=pay`)
  ok("바로 처리: '이체 목록 복사' · '1명 모두 지급 완료'", (await row(a, jp1.id).getByRole('button', { name: /이체 목록 복사/ }).count()) === 1 && one(await row(a, jp1.id).locator('[data-settle-paid] button').innerText().catch(() => '')) === '1명 모두 지급 완료')
  // 대금 시트 (장부 회사면 · 연결 전이면 연결하기)
  const lg = a.locator('[data-settle-ledger]')
  if ((await lg.count()) > 0) {
    ok("대금 시트 줄: '대금 시트 · 연결 전' · '연결하기 →'", one(await lg.innerText()).startsWith('📒 대금 시트 · 연결 전') && (await lg.locator('[data-settle-ledger-setup]').getAttribute('href')) === '/admin/ledger', one(await lg.innerText()))
    ok("장부에 올린 공고: '장부 1/1명'", one(await row(a, jp1.id).locator('[data-settle-ledger-counts]').innerText().catch(() => '')) === '장부 1/1명')
  } else ok('대금 시트 줄 (장부 회사 아님 → 없음)', true)
  const an = await row(a, jp1.id).evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  ok('줄 0.25초 올라옴 · 360px 옆으로 안 밀림', an[0] === 'rise' && an[1] === '0.25s' && (await noSide(a)), JSON.stringify(an))
  if (SHOTS) await sec(a).screenshot({ path: `${SHOTS}/467-settle-now.png` }).catch(() => {})

  // ── 2. 모두 지급 완료 → 이 화면으로 · 그 줄 없어짐 ──
  const btn = row(a, jp1.id).locator('[data-settle-paid] button')
  await btn.click()
  await a.waitForTimeout(300)
  await btn.click()
  await a.waitForURL((u) => u.pathname === '/admin/reports' && u.searchParams.has('m'), { timeout: 15000 }).catch(() => {})
  await a.waitForLoadState('networkidle')
  const [paidRow] = await rest(`attendance?id=eq.${att(1)}`)
  ok("두 번 눌러 지급 완료 → 정산 화면으로 ('1명을 지급 완료로 바꾸고 알렸어요')", paidRow?.paid === true && new URL(a.url()).pathname === '/admin/reports' && (await a.getByText('1명을 지급 완료로 바꾸고 알렸어요.').count()) > 0, a.url())
  ok("그 줄은 없어지고 '1건'", (await row(a, jp1.id).count()) === 0 && one(await a.locator('[data-settle-count]').innerText().catch(() => '')) === '1건')

  // ── 3. 공고 화면 기본 탭 ──
  const active = (p) => p.locator('[data-job-tabs] a.border-ink').first().innerText().then(one).catch(() => '')
  await a.goto(`${D}/admin/jobs/${jp2.id}`, { waitUntil: 'networkidle' })
  ok('끝난 행사 → 정산 탭이 기본', (await active(a)).startsWith('정산') && (await a.locator('[data-pay-rule]').count()) === 1, await active(a))
  await a.goto(`${D}/admin/jobs/${J}`, { waitUntil: 'networkidle' })
  ok('행사 날 → 출퇴근 탭 (예전 그대로)', (await active(a)).startsWith('출퇴근'), await active(a))
  await a.goto(`${D}/admin/jobs/${jf.id}`, { waitUntil: 'networkidle' })
  ok('행사 전 → 지원자 탭 (예전 그대로)', (await active(a)).startsWith('지원자'), await active(a))
  await a.goto(`${D}/admin/jobs/${jp2.id}?tab=apps`, { waitUntil: 'networkidle' })
  ok('주소에 탭이 있으면 그대로 (끝난 행사도 지원자)', (await active(a)).startsWith('지원자'), await active(a))

  // ── 4. 지난 공고 목록 → 정산 화면 ──
  await a.goto(`${D}/admin/jobs?tab=past`, { waitUntil: 'networkidle' })
  const link = a.locator('[data-past-settle]')
  ok("지난 공고: '💰 미지급 1건 · 정산 화면에서 한 번에 →' → 정산 화면", one(await link.innerText().catch(() => '')) === '💰 미지급 1건 · 정산 화면에서 한 번에 →' && (await link.getAttribute('href')) === '/admin/reports', one(await link.innerText().catch(() => '')))
  ok('지난 공고 카드의 미지급 표시는 그대로', (await a.getByText('💰 미지급 1명').count()) > 0)

  // ── 5. 움직임 줄이기 · 다 지급하면 ──
  const r = await page({ reducedMotion: 'reduce' })
  await r.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
  const ra = await r.locator('[data-settle-row]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  ok('움직임 줄이기: 바로 (줄은 그대로)', ra === 'none', ra)
  await rest(`attendance?id=eq.${att(2)}`, 'PATCH', { paid: true, paid_at: new Date().toISOString() })
  await r.reload({ waitUntil: 'networkidle' })
  // (정기 개선 2026-12-02 19:36: 글자 '✓' → 그려지는 체크 그림 — batch468)
  ok("다 지급하면 '끝난 행사는 모두 지급했어요' + 체크", one(await r.locator('[data-settle-none]').innerText().catch(() => '')) === '끝난 행사는 모두 지급했어요' && (await r.locator('[data-settle-none] path.check-draw').count()) === 1 && (await r.locator('[data-settle-row]').count()) === 0)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch467: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
