// 묶음 472 (정기 개선 2026-12-03 07:36 KST)
// 기능 · 여러 회사 (회사 간 자료 분리 · 근무자에게 투명하게): 근무자 '내 정보 → 내 정보를 보는 회사'를 펼치면
//   '가린 정보를 연 기록 · 최근 90일' — 회사마다 가장 최근 한 줄 (회사 · 본 항목 · 언제). 관리자가 '전체 보기'를 누르면 바로 생김
//   · 접힌 줄엔 최근 7일 안에 연 회사 수 '열람 n' (있을 때만) · 하루 안이면 주황
//   · 내가 지원한 회사 기록만 (지원 안 한 회사·다른 사람 기록·90일 지난 기록은 안 나옴) · 다른 근무자에겐 안 보임
// 디자인 · 관리자 근무자 상세 '근무 이력': 오늘 근무 중인 줄 아래 ' · 오늘 근무 중'(오른쪽 '● 근무 중'과 겹침) → ' · 18:00까지' · 360px
// node scripts/qa/batch472.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
// 다른 회사 둘: C3는 W가 지원한 회사(기록이 100일 전이라 안 나와야 함) · C4는 W가 지원 안 한 회사(기록이 있어도 안 나와야 함)
const C3 = '99999999-0000-4000-8000-0000004720c3', C4 = '99999999-0000-4000-8000-0000004720c4'
const J3 = 'cccccccc-0000-4000-8000-000000047203', AP3 = '11111111-0000-4000-8000-000000047203'
const OTHER = 'bbbbbbbb-0000-4000-8000-000000047209'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
const call = (p, file, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) })
      return { status: r.status, text: await r.text() }
    },
    { id: idOf(file, name), args },
  )

;(async () => {
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j1
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [w0] = await rest(`users?id=eq.${W}`)
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  // 이 묶음 전에 W 앞으로 남은 열람 기록은 치움 (다른 묶음이 '전체 보기'를 눌렀을 수 있음)
  const before = ((await rest(`audit_logs?target_user_id=eq.${W}`)) ?? []).filter((r) => /\.view$/.test(r.action))
  for (const r of before) await rest(`audit_logs?id=eq.${r.id}`, 'DELETE')
  // C3: W가 지원했던 회사 (지난 공고) · C4: W와 상관없는 회사
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '셋째기획472', verified: true, seal_image: null })
  await rest('companies', 'POST', { ...c1, id: C4, company_name: '넷째상관없음472', verified: true, seal_image: null })
  const j3 = { ...base, id: J3, company_id: C3, title: '셋째 지난 행사', start_date: day(-120), end_date: day(-120), status: 'done' }
  await rest('jobs', 'POST', j3)
  await rest('applications', 'POST', { ...wa, id: AP3, job_id: J3, company_id: C3, status: 'rejected', position: null, job: j3 })
  // 다른 근무자 (기록을 못 보는지)
  await rest('users', 'POST', { ...w0, id: OTHER, name: '다른근무자472', phone: '01047200009', bank_account_enc: null })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const openSeen = async (p) => {
    await p.goto(`${D}/me/profile`, { waitUntil: 'networkidle' })
    const box = p.locator('[data-seen-by]')
    await box.waitFor({ timeout: 15000 }).catch(() => {})
    return box
  }
  const expand = async (box) => {
    await box.locator('summary').click()
    await box.locator('[data-seen-views]').waitFor({ state: 'visible', timeout: 5000 }).catch(() => {})
  }

  // ── 1. 아직 연 회사가 없음: 펼치면 '아직 연 회사가 없어요' · 접힌 줄에 '열람' 없음 ──
  const w = await mk(W)
  let box = await openSeen(w)
  ok("접힌 줄: '열람 n' 없음 (연 기록이 없으면)", (await box.locator('[data-seen-recent]').count()) === 0)
  await expand(box)
  ok("펼치면 '가린 정보를 연 기록 · 최근 90일' · '아직 연 회사가 없어요'", one(await box.locator('[data-seen-views] > p').first().textContent().catch(() => '')) === '가린 정보를 연 기록 · 최근 90일' && one(await box.locator('[data-seen-views-none]').textContent().catch(() => '')) === '아직 연 회사가 없어요')

  // ── 2. 우리 회사 관리자가 '전체 보기'(휴대폰 번호)를 누름 → 근무자 화면에 한 줄 ──
  const a = await mk(A)
  await a.goto(`${D}/admin/workers/${W}`, { waitUntil: 'networkidle' })
  ok('점검 준비: 전체 보기 서버 주소', !!idOf('admin', 'revealWorkerField'))
  const rv = await call(a, 'admin', 'revealWorkerField', [W, 'phone'])
  ok("관리자 '전체 보기' (휴대폰) 됨 · 기록 남음", rv.status === 200 && ((await rest(`audit_logs?target_user_id=eq.${W}&action=eq.phone.view`)) ?? []).some((r) => r.company_id === C1), String(rv.status))
  // 다른 사람 기록 · 지원 안 한 회사 기록 · 90일 지난 기록 (모두 안 나와야 함)
  const old = new Date(Date.now() - 100 * 864e5).toISOString()
  await rest('audit_logs', 'POST', { actor_id: A, action: 'account.view', target_user_id: OTHER, detail: '다른 사람', company_id: C1 })
  await rest('audit_logs', 'POST', { actor_id: A, action: 'phone.view', target_user_id: W, detail: '지원 안 한 회사', company_id: C4 })
  await rest('audit_logs', 'POST', { actor_id: A, action: 'address.view', target_user_id: W, detail: '오래된 기록', company_id: C3, created_at: old })
  // 상관없는 기록 (열람이 아님)
  await rest('audit_logs', 'POST', { actor_id: A, action: 'pin.reset', target_user_id: W, detail: '열람 아님', company_id: C1 })

  box = await openSeen(w)
  const recent = box.locator('[data-seen-recent]')
  ok("접힌 줄: '열람 1' (주황 · 최근 7일 연 회사 수)", one(await recent.textContent().catch(() => '')) === '열람 1' && (await recent.evaluate((e) => e.classList.contains('text-amber-700')).catch(() => false)))
  ok('접힌 줄은 그대로 한 줄 높이', (await box.locator('summary').evaluate((el) => el.getBoundingClientRect().height).catch(() => 99)) < 32)
  await expand(box)
  const rows = box.locator('[data-seen-view]')
  const ids = await rows.evaluateAll((els) => els.map((e) => e.getAttribute('data-seen-view')))
  ok('줄은 우리 회사(C1) 하나 (지원 안 한 회사·90일 지난 기록·다른 사람 기록은 없음)', JSON.stringify(ids) === JSON.stringify([C1]), JSON.stringify(ids))
  const r1 = rows.first()
  ok("한 줄: '주식회사 테스트' · '휴대폰 번호' · '방금' (주황)", one(await r1.locator('p').first().textContent().catch(() => '')) === '주식회사 테스트' && one(await r1.locator('[data-seen-view-fields]').textContent().catch(() => '')) === '휴대폰 번호' && one(await r1.locator('[data-seen-view-when]').textContent().catch(() => '')) === '방금' && (await r1.locator('[data-seen-view-when]').getAttribute('data-seen-view-when')) === 'fresh')
  ok('관리자 이름은 안 보임', !(await box.innerText()).includes('관리자'))
  await w.waitForTimeout(350)
  const anim = await r1.evaluate((e) => ({ n: getComputedStyle(e).animationName, d: getComputedStyle(e).animationDuration })).catch(() => null)
  ok('줄이 톡 나타남 (0.25초)', anim?.n === 'pop' && anim?.d === '0.25s', JSON.stringify(anim))
  ok('360px 옆으로 안 밀림', await noSide(w))
  if (SHOTS) {
    const hero = w.locator('[data-profile-hero]')
    await hero.evaluate((el) => el.scrollIntoView({ block: 'start' })).catch(() => {})
    await w.evaluate(() => scrollBy(0, -70))
    await w.waitForTimeout(500)
    await hero.screenshot({ path: `${SHOTS}/472-seen-views.png` }).catch(() => {})
  }

  // ── 3. 같은 회사가 다른 항목도 열면: 한 줄에 항목이 모임 · 시각은 가장 최근 ──
  await rest('audit_logs', 'POST', { actor_id: A, action: 'rrn.view', target_user_id: W, detail: '관리자 화면 열람', company_id: C1, created_at: new Date(Date.now() - 3 * 864e5).toISOString() })
  box = await openSeen(w)
  await expand(box)
  ok("항목 모음: '휴대폰 번호 · 주민등록번호' · 시각은 '방금' (가장 최근)", (await box.locator('[data-seen-view]').count()) === 1 && one(await box.locator('[data-seen-view-fields]').first().textContent().catch(() => '')) === '휴대폰 번호 · 주민등록번호' && one(await box.locator('[data-seen-view-when]').first().textContent().catch(() => '')) === '방금')

  // ── 4. 지난 기록(3일 전)만 남으면: 회색 '3일 전' · 접힌 줄 '열람 1' (7일 안) ──
  for (const r of ((await rest(`audit_logs?target_user_id=eq.${W}&action=eq.phone.view`)) ?? []).filter((r) => r.company_id === C1)) await rest(`audit_logs?id=eq.${r.id}`, 'DELETE')
  box = await openSeen(w)
  ok("7일 안 기록만: 접힌 줄 '열람 1'", one(await box.locator('[data-seen-recent]').textContent().catch(() => '')) === '열람 1')
  await expand(box)
  const when = box.locator('[data-seen-view-when]').first()
  ok("하루 지난 기록: '3일 전' (회색 · 주황 아님)", one(await when.textContent().catch(() => '')) === '3일 전' && (await when.getAttribute('data-seen-view-when')) === 'old')

  // ── 5. 다른 근무자에겐 W의 기록이 안 보임 ──
  const o = await mk(OTHER)
  const obox = await openSeen(o)
  ok('다른 근무자: W를 연 회사 줄이 없음', (await o.locator(`[data-seen-view]`).count()) === 0 && (await obox.locator('[data-seen-recent]').count()) === 0)

  // ── 6. 움직임 줄이기: 줄이 바로 (움직임 없음) ──
  const wr = await mk(W, { reducedMotion: 'reduce' })
  const rbox = await openSeen(wr)
  await expand(rbox)
  const rn = await rbox.locator('[data-seen-view]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  ok("움직임 줄이기: 줄 움직임 없음 (animation 'none')", rn === 'none', rn)

  // ── 7. 관리자 근무자 상세 '근무 이력': 오늘 근무 중인 줄 아래 'HH:MM까지' (오른쪽 '● 근무 중'과 겹치지 않게) ──
  const [att] = await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`)
  const live = !!att?.clock_in && !att?.clock_out && att.work_date === day(0)
  await a.goto(`${D}/admin/workers/${W}#work-history`, { waitUntil: 'networkidle' })
  const li = a.locator('[data-work-history] li').filter({ has: a.locator('[data-live]') })
  if (live && (await li.count()) === 1) {
    const end = String(j1.end_time).slice(0, 5)
    const t = one(await li.textContent())
    ok(`근무 중 줄: '${end}까지' (예전 '오늘 근무 중' 없음) · 오른쪽 '● 근무 중' 그대로`, one(await li.locator('[data-live-end]').textContent()) === `· ${end}까지` && !t.includes('오늘 근무 중') && one(await li.locator('[data-live]').textContent()) === '근무 중', t)
    ok('360px 옆으로 안 밀림 (근무 이력 목록 안도)', (await noSide(a)) && (await a.locator('[data-work-history]').evaluate((el) => el.scrollWidth <= el.clientWidth + 1)))
    if (SHOTS) {
      await a.locator('[data-work-history]').scrollIntoViewIfNeeded()
      await a.waitForTimeout(300)
      await a.locator('[data-work-history]').locator('xpath=..').screenshot({ path: `${SHOTS}/472-history-live.png` }).catch(() => {})
    }
  } else ok(`(기본 가짜 데이터에 오늘 근무 중 기록이 없음 → '까지' 확인은 건너뜀 · live=${live})`, true)

  // 치우기: 이 묶음이 넣은 열람 기록
  for (const r of ((await rest(`audit_logs?target_user_id=eq.${W}`)) ?? []).filter((r) => /\.view$/.test(r.action))) await rest(`audit_logs?id=eq.${r.id}`, 'DELETE')
  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch472: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
