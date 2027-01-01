// ✏️ 정기 개선 2027-01-02 06:35 새 파일
// 기능(근무자 휴대폰 · 출퇴근) · '근무 시작'이 '아직 종료하지 않은 근무'로 막히면 그 근무로 바로 가는 버튼 (OpenWorkJump)
//   /me 보통 카드: 이미 있는 '다른 근무가 아직 진행 중이에요' 안내를 반짝임 (두 번째 버튼 없음)
//   /me 시간 지난 카드(접힌 칸): ↑/↓ 'M/D 근무 종료하러 가기' → 그 근무 칸으로 스크롤 + 반짝임
//   채팅 근무 버튼: '… 근무 종료하러 가기 ›' → /me?land=open-work → 그 근무 칸 가운데 + 반짝임
//   다른 결과(성공)에는 버튼 없음 · 움직임 줄이기면 반짝임 없음 · 서버 규칙·글은 그대로
// 디자인 · 막 시작한 근무의 '0분' 경과 시간은 1분 전까지 흐리게 (opacity 0.45, 0.2초 전환, 움직임 줄이기면 전환 없음)
// 360px 옆으로 넘침 없음 · 만든 자료는 끝에 모두 지움
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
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
// ── 이 파일에서만 쓰는 도구 ──
const id758 = (p, n) => `${p}-0000-4000-8000-${(0x7580000 + n).toString(16).padStart(12, '0')}`
const until758 = async (fn, ms = 10000) => { for (let t = 0; t < ms; t += 200) { const v = await fn(); if (v) return v; await new Promise((r) => setTimeout(r, 200)) } return null }
const kday = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const today = kday(0), yday = kday(-1)
const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`
const U1 = id758('bbbbbbbb', 1), U2 = id758('bbbbbbbb', 2)
const JY = id758('cccccccc', 1), JT = id758('cccccccc', 2), JO = id758('cccccccc', 3), J2 = id758('cccccccc', 4)
const AY = id758('eeeeeeee', 1), AT = id758('eeeeeeee', 2), AO = id758('eeeeeeee', 3), A2 = id758('eeeeeeee', 4)
const TY = id758('dddddddd', 1), M1 = id758('abababab', 1)
const TITLE = { [JY]: '어제근무758', [JT]: '오늘근무758', [JO]: '지난시간758', [J2]: '바로시작758' }
const NAME758 = { [U1]: '막힘758', [U2]: '바로758' }

;(async () => {
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const cleanup = async () => {
    const atts = (await rest('attendance')) || []
    for (const t of atts.filter((x) => x.user_id === U1 || x.user_id === U2)) await rest(`attendance?id=eq.${t.id}`, 'DELETE').catch(() => {})
    await rest(`messages?id=eq.${M1}`, 'DELETE').catch(() => {})
    for (const a of [AY, AT, AO, A2]) await rest(`applications?id=eq.${a}`, 'DELETE').catch(() => {})
    for (const j of [JY, JT, JO, J2]) await rest(`jobs?id=eq.${j}`, 'DELETE').catch(() => {})
    for (const u of [U1, U2]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
  }
  await cleanup()
  let n = 0
  for (const uid of [U1, U2]) await rest('users', 'POST', { ...ub, id: uid, name: NAME758[uid], phone: `0107580000${++n}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const pay = { pay_type: 'hourly', hourly_wage: 10700, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 12, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at }
  const mkJob = (jid, day, st, et) =>
    rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: C1, company: { company_name: c1.company_name }, title: TITLE[jid], created_by: A, status: 'open', start_date: day, end_date: day, start_time: st, end_time: et, day_times: null, lat: null, lng: null, gps_required: false, location_name: '행사장758', address: '서울 어딘가 758', manager_name: null, manager_phone: null })
  await mkJob(JY, yday, '09:00:00', '18:00:00')
  await mkJob(JT, today, '00:00:00', '23:59:00')
  await mkJob(JO, today, '00:00:00', '00:30:00')
  await mkJob(J2, today, '00:00:00', '23:59:00')
  const full = {}
  for (const j of [JY, JT, JO, J2]) full[j] = (await rest(`jobs?id=eq.${j}`))[0]
  const appOf = [[AY, U1, JY], [AT, U1, JT], [AO, U1, JO], [A2, U2, J2]]
  for (const [aid, uid, jid] of appOf)
    await rest('applications', 'POST', { id: aid, company_id: C1, job_id: jid, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[jid], user: { id: uid, name: NAME758[uid], photo_at: null, member_type: 'worker' } })
  // 어제 근무: 시작만 누르고 종료 안 함 (내 기록)
  await rest('attendance', 'POST', {
    id: TY, company_id: C1, job_id: JY, user_id: U1, work_date: yday, clock_in: new Date(`${yday}T09:00:00+09:00`).toISOString(), clock_out: null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
    confirmed: false, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null, job: full[JY],
  })
  await rest('messages', 'POST', { id: M1, thread_user_id: U1, sender_id: A, from_admin: true, job_id: JT, company_id: C1, body: `⏰ 근무 시작 확인\n${TITLE[JT]} · 도착했으면 근무 시작을 눌러 주세요\n::b:clock-in::`, read_at: null, created_at: new Date(Date.now() - 5 * 60e3).toISOString() })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); localStorage.setItem('install-later', String(Date.now())) } catch {} })
    // 반짝임(data-filled)이 붙은 칸을 모두 기록 (0.6초 뒤 지워져도 남도록)
    await ctx.addInitScript(() => {
      window.__filled = []
      new MutationObserver((ms) => {
        for (const m of ms) {
          const t = m.target
          if (m.attributeName === 'data-filled' && t.hasAttribute && t.hasAttribute('data-filled')) window.__filled.push(`${t.hasAttribute('data-other-open') ? 'hint' : ''}|${t.id || ''}|${t.getAttribute('data-open-work') || ''}`)
        }
      }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-filled'] })
    })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const filled = (p) => p.evaluate(() => window.__filled.slice())
  const resetFilled = (p) => p.evaluate(() => { window.__filled = [] })
  const inView = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return r.bottom > 40 && r.top < innerHeight - 40 })
  const card = (p, jid) => p.locator('[data-today-card]', { hasText: TITLE[jid] }).first()
  const label = `${md(yday)} 근무 종료하러 가기`

  try {
    // ── 1) /me 보통 카드: 이미 있는 안내가 반짝임 · 두 번째 버튼 없음 ──
    const p = await mk(U1)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const ct = card(p, JT)
    ok('1. /me 오늘근무 카드에 예전 안내(다른 근무 진행 중)가 있음', (await ct.locator('[data-other-open]').count()) === 1)
    ok('1. 어제 안 끝낸 근무 칸에 data-open-work 표시', (await p.locator(`[data-open-work="${JY}"]`).count()) === 1)
    ok('1. 다른 카드에는 data-open-work 없음', (await p.locator('[data-open-work]').count()) === 1)
    await resetFilled(p)
    await ct.locator('button[data-clock-main]').first().click()
    const err1 = await until758(async () => ((await ct.innerText()).includes('종료하지 않은') ? true : null), 12000)
    ok('1. 근무 시작을 누르면 예전 오류 글 그대로 (아직 종료하지 않은 근무)', !!err1)
    await p.waitForTimeout(1200)
    ok('1. 보통 카드에는 새 버튼을 또 만들지 않음', (await p.locator('[data-open-work-jump]').count()) === 0)
    const f1 = await filled(p)
    ok('1. 대신 예전 안내가 반짝임 (data-filled)', f1.some((s) => s.startsWith('hint|')), JSON.stringify(f1))
    ok('1. 360px 옆으로 넘침 없음', await noSide(p))
    if (SHOTS) { await ct.scrollIntoViewIfNeeded(); await ct.screenshot({ path: `${SHOTS}/hint.png` }).catch(() => {}) }

    // ── 2) 시간 지난 카드(접힌 칸): ↑/↓ 버튼 → 그 근무 칸으로 ──
    const co = card(p, JO)
    ok('2. 지난시간 카드는 시간 지남 칸', (await co.locator('[data-shift-over]').count()) === 1)
    await co.locator('details summary').first().click()
    await p.waitForTimeout(400)
    await co.locator('button[data-clock-main]').first().click()
    const jump = co.locator('[data-open-work-jump]')
    await jump.first().waitFor({ timeout: 12000 }).catch(() => {})
    const dir = await jump.first().getAttribute('data-open-work-jump').catch(() => null)
    ok('2. 막히면 그 근무로 가는 버튼이 나옴 (up/down)', dir === 'up' || dir === 'down', String(dir))
    const jt = sp(await jump.first().innerText().catch(() => ''))
    ok('2. 버튼 글: 날짜 + 근무 종료하러 가기', jt.includes(label), jt)
    ok('2. 화살표가 방향과 맞음', jt.startsWith(dir === 'up' ? '↑' : '↓'), jt.slice(0, 2))
    ok('2. 버튼 폭 안에 한 줄 (잘림 없음)', await jump.first().evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().height <= 48))
    const anim = await jump.first().evaluate((el) => getComputedStyle(el).animationDuration)
    ok('2. 나타날 때 0.2초', anim === '0.2s', anim)
    ok('2. 360px 옆으로 넘침 없음', await noSide(p))
    ok('2. 둘레가 안쪽 (접힌 칸에서 안 잘림)', (await jump.first().evaluate((el) => getComputedStyle(el).boxShadow)).includes('inset'))
    if (SHOTS) await co.screenshot({ path: `${SHOTS}/jump-shift.png` }).catch(() => {})
    await resetFilled(p)
    await jump.first().click()
    await p.waitForTimeout(1300)
    const f2 = await filled(p)
    ok('2. 누르면 어제 근무 칸이 반짝임', f2.some((s) => s.endsWith(`|${JY}`)), JSON.stringify(f2))
    ok('2. 어제 근무 칸이 화면 안으로 옴', await inView(p.locator(`[data-open-work="${JY}"]`)))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/jump-landed.png` }).catch(() => {})

    // ── 3) 채팅 근무 버튼: '›' 링크 → /me?land=open-work ──
    await p.goto(`${D}/me/chat?co=${C1}`, { waitUntil: 'networkidle' })
    const box = p.locator('[data-chat-clock]').first()
    ok('3. 채팅에 근무 버튼 칸', (await box.count()) === 1)
    await box.locator('button[data-clock-main]').first().click()
    const link = box.locator('[data-open-work-jump="me"]')
    await link.waitFor({ timeout: 12000 }).catch(() => {})
    ok('3. 채팅에서 막히면 링크가 나옴', (await link.count()) === 1)
    ok('3. 링크 주소 /me?land=open-work', (await link.getAttribute('href').catch(() => '')) === '/me?land=open-work')
    const lt = sp(await link.innerText().catch(() => ''))
    ok('3. 링크 글: 날짜 + 근무 종료하러 가기 ›', lt.includes(label) && lt.endsWith('›'), lt)
    ok('3. 360px 옆으로 넘침 없음', await noSide(p))
    await p.waitForTimeout(800)
    const cov = await link.evaluate((el) => { const r = el.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, ok: !!h && el.contains(h) } })
    ok('3. 링크가 입력칸에 가리지 않음 (보이는 곳으로 옴)', cov.ok && cov.top >= 0 && cov.bottom <= cov.vh, JSON.stringify(cov))
    if (SHOTS) await box.screenshot({ path: `${SHOTS}/jump-chat.png` }).catch(() => {})
    await resetFilled(p)
    await link.click()
    await p.waitForURL(/\/me\?land=open-work/, { timeout: 12000 }).catch(() => {})
    const f3 = await until758(async () => { const f = await filled(p); return f.some((s) => s.endsWith(`|${JY}`)) ? f : null }, 6000)
    ok('3. /me로 와서 어제 근무 칸이 반짝임', !!f3, JSON.stringify(f3 || (await filled(p))))
    ok('3. 어제 근무 칸이 화면 가운데 근처', await inView(p.locator(`[data-open-work="${JY}"]`)))
    ok('3. 360px 옆으로 넘침 없음 (/me)', await noSide(p))
    // land가 없으면 가만히 (다른 이동 없음)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await resetFilled(p)
    await p.waitForTimeout(900)
    ok('3. land 없이 들어오면 반짝임 없음', !(await filled(p)).some((s) => s.endsWith(`|${JY}`)))
    await p.context().close()

    // ── 4) 움직임 줄이기: 안내 반짝임 없음 · 버튼은 그대로 ──
    const r = await mk(U1, { reducedMotion: 'reduce' })
    await r.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const rt = card(r, JT)
    await resetFilled(r)
    await rt.locator('button[data-clock-main]').first().click()
    await until758(async () => ((await rt.innerText()).includes('종료하지 않은') ? true : null), 12000)
    await r.waitForTimeout(1200)
    ok('4. 움직임 줄이기: 안내 반짝임 없음', !(await filled(r)).some((s) => s.startsWith('hint|')))
    const ro = card(r, JO)
    await ro.locator('details summary').first().click()
    await r.waitForTimeout(300)
    await ro.locator('button[data-clock-main]').first().click()
    const rj = ro.locator('[data-open-work-jump]').first()
    await rj.waitFor({ timeout: 12000 }).catch(() => {})
    ok('4. 움직임 줄이기: 버튼은 나옴', (await rj.count()) === 1)
    ok('4. 움직임 줄이기: 나타남 움직임 없음', (await rj.evaluate((el) => getComputedStyle(el).animationName).catch(() => '')) === 'none')
    await resetFilled(r)
    await rj.click().catch(() => {})
    await r.waitForTimeout(900)
    ok('4. 움직임 줄이기: 눌러도 반짝임 없음 · 칸으로는 감', !(await filled(r)).length && (await inView(r.locator(`[data-open-work="${JY}"]`))))
    await r.context().close()

    // ── 5) 성공한 시작: 버튼 없음 · '0분' 흐리게 ──
    const q = await mk(U2)
    await q.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const c2 = card(q, J2)
    ok('5. 대조 · 다른 근무가 없는 사람: 안내·표시 없음', (await q.locator('[data-other-open], [data-open-work]').count()) === 0)
    await c2.locator('button[data-clock-main]').first().click()
    const el = await until758(async () => ((await q.locator('[data-elapsed]').count()) > 0 ? true : null), 15000)
    ok('5. 시작하면 경과 시간이 보임', !!el)
    await q.waitForTimeout(900)
    ok('5. 성공이면 가는 버튼 없음', (await q.locator('[data-open-work-jump]').count()) === 0)
    const op = await q.locator('[data-elapsed]').first().evaluate((e) => ({ o: +getComputedStyle(e).opacity, t: e.innerText, d: getComputedStyle(e).transitionDuration }))
    ok("5. 막 시작한 '0분'은 흐리게 (0.45)", op.o > 0.4 && op.o < 0.5, JSON.stringify(op))
    ok('5. 흐림 바뀔 때 0.2초', op.d.split(',')[0].trim() === '0.2s', op.d)
    ok('5. 360px 옆으로 넘침 없음', await noSide(q))
    if (SHOTS) { const live = q.locator('[data-elapsed]').first().locator('xpath=ancestor::*[@data-today-card][1]'); await live.screenshot({ path: `${SHOTS}/elapsed.png` }).catch(() => {}) }
    // 1분이 지난 것처럼: 시작 시각을 2분 전으로 바꾸면 진하게
    const mine = ((await rest('attendance')) || []).find((x) => x.user_id === U2 && !x.clock_out)
    if (mine) {
      await rest(`attendance?id=eq.${mine.id}`, 'PATCH', { clock_in: new Date(Date.now() - 2 * 60e3).toISOString() })
      await q.goto(`${D}/me`, { waitUntil: 'networkidle' })
      await q.waitForTimeout(600)
      const op2 = await q.locator('[data-elapsed]').first().evaluate((e) => +getComputedStyle(e).opacity).catch(() => 0)
      ok('5. 1분 넘으면 진하게 (1)', op2 === 1, String(op2))
    } else ok('5. 시작 기록을 찾음', false)
    await q.context().close()
    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    await cleanup()
    const left = ((await rest('attendance')) || []).filter((x) => x.user_id === U1 || x.user_id === U2).length + ((await rest(`jobs?id=eq.${JT}`)) || []).length
    console.log(left === 0 ? 'cleanup ok' : `cleanup left ${left}`)
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(String(e).slice(0, 400)); process.exit(1) })
