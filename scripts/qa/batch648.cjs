// 묶음 648 (정기 개선 2026-12-27 04:35 UTC · KST 12/27 13:35)
// 기능(여러 회사 · 관리자) · 공고 쓰기 '같은 날 다른 행사': 날짜마다 시간이 다른 공고는 겹치는 날마다 그날 시간으로 견줌
//   - 그 행사가 그날만 저녁이면 '시간 겹침' 아님 · 겹치는 날 중 일부만이면 '· M/D 겹침' (0.25초 톡) · '날짜별 시간' 칩
//   - 이 공고 '날짜마다 시간 다르게'로 그날 시간을 바꿔 겹침이 풀리면 그 줄에 '✓ 이제 안 겹쳐요' (0.25초 톡 · 2.4초 뒤 사라짐)
//   - 날짜별 시간이 없는 공고는 예전 그대로 '· 시간 겹침'
// 기능(근무자 모바일) · 회사 문의 '공고에 적힌 내 다음 근무': 공고 첫날이 아니라 오늘부터 남은 내 근무 날(고른 날만) · 그날 시작 시각
//   + 테두리 오른쪽 위 '오늘·내일·D-n·오늘 끝남' 칩 (0.25초 톡 · 움직임 줄이기면 그냥 보임) · 빠른 질문 답 카드도 그 날로
// 회사별 자료 분리: 다른 회사 공고는 그 회사 문의 화면에만 · 360px 옆으로 안 밀림
// 가짜 DB 자료만 씀 (실제 DB 안 건드림) · 끝나면 만든 자료 지움
// node scripts/qa/batch648.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const co = (n) => `99999999-0000-4000-8000-00000006480${n}` // 2 = 둘째648 · 3 = 셋째648 · 4 = 넷째648 (모두 관리자 A가 안 맡은 회사)
const jid = (n) => `cccccccc-0000-4000-8000-00000006480${n}`
const aid = (n) => `11111111-0000-4000-8000-00000006480${n}`
const MSG = (n) => 6480000 + n
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
const fmt = (d) => `${md(d)}(${'일월화수목금토'[new Date(d + 'T00:00:00Z').getUTCDay()]})`
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

;(async () => {
  // 자정 근처는 피함 (오늘·내일 날짜 계산 · 00:00~00:01 근무가 끝난 뒤)
  for (;;) { const m = kmin(); if (m >= 10 && m <= 1430) break; await wait(20e3) }
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  for (const [n, name] of [[2, '둘째648'], [3, '셋째648'], [4, '넷째648']]) {
    await rest('companies', 'POST', { ...c1, id: co(n), company_name: name, seal_image: null, business_no: null, join_code: `ZZZZ648${n}`, created_at: at })
  }
  const X0 = day(40), X1 = day(41), X2 = day(42) // 먼 날 (다른 시험 공고와 안 섞이게)
  const mkJob = async (n, title, extra = {}, appStatus = null, cid = C1, dates = null) => {
    const job = { ...base, id: jid(n), company_id: cid, title, start_time: '09:00:00', end_time: '18:00:00', status: 'open', audience: 'worker', event_name: null, conditions: [], day_times: null, created_at: at, ...extra }
    await rest('jobs', 'POST', { ...job, applications: appStatus === 'approved' ? [{ status: 'approved' }] : [] })
    if (appStatus) await rest('applications', 'POST', { ...wa, id: aid(n), job_id: job.id, company_id: cid, status: appStatus, available_dates: dates, position: null, job })
  }
  // ── 관리자 쪽 (C1 · A가 맡은 회사) ──
  // 1 = '행사648 무대' X0~X2 09~18 · X1만 19:00~22:00
  await mkJob(1, '행사648 무대', { start_date: X0, end_date: X2, day_times: { [X1]: { start: '19:00', end: '22:00' } } })
  // 4 = '행사648 음향' X0 하루 09:00~23:30 (날짜별 시간 없음 · 비교용)
  await mkJob(4, '행사648 음향', { start_date: X0, end_date: X0, end_time: '23:30:00' })
  // 6 = 둘째648 공고 X0 (A가 안 맡은 회사 → 같은 날 카드에 안 나와야 함)
  await mkJob(6, '둘째648 무대', { start_date: X0, end_date: X0, day_times: null }, null, co(2))
  // ── 근무자 쪽 ──
  // 2 = 둘째648 '안내' 그저께~3일 뒤 09~18 · 모레만 07:00~12:00 · 고른 날 = 그저께·모레·3일 뒤 (오늘·내일은 안 고름)
  await mkJob(2, '둘째648 안내', { start_date: day(-2), end_date: day(3), meeting_point: '정문 앞648', day_times: { [day(2)]: { start: '07:00', end: '12:00' } } }, 'approved', co(2), [day(-2), day(2), day(3)])
  // 3 = 둘째648 '정리' 5일 뒤 하루 (더 늦은 근무 → 위 카드엔 안 나옴)
  await mkJob(3, '둘째648 정리', { start_date: day(5), end_date: day(5), meeting_point: '뒷문648' }, 'approved', co(2))
  // 5 = 셋째648 내일 하루 · 7 = 넷째648 오늘 00:00~00:01 (이미 끝남)
  await mkJob(5, '셋째648 행사', { start_date: day(1), end_date: day(1), meeting_point: '로비648' }, 'approved', co(3))
  await mkJob(7, '넷째648 새벽', { start_date: day(0), end_date: day(0), start_time: '00:00:00', end_time: '00:01:00', meeting_point: '주차장648' }, 'approved', co(4))
  for (const n of [2, 3, 4]) await rest('messages', 'POST', { id: MSG(n), thread_user_id: W, sender_id: W, from_admin: false, company_id: co(n), job_id: null, body: `안녕하세요648-${n}`, read_at: null, created_at: at, job: null })

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  // 화면 사진: 카드를 가운데로 · clip이면 카드 둘레만 (위아래 여유)
  const shot = async (p, name, loc, clip = false) => {
    if (!SHOTS) return
    try {
      if (loc) await loc.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await p.waitForTimeout(450)
      const bx = clip && loc ? await loc.boundingBox() : null
      await p.screenshot({ path: path.join(SHOTS, `${name}.png`), ...(bx ? { clip: { x: 0, y: Math.max(0, bx.y - 24), width: 360, height: Math.min(740, bx.height + 40) } } : {}) })
    } catch {}
  }
  const row = (p, id) => p.locator(`[data-same-day-job="${id}"]`)
  const dayRow = (p, d) => p.locator(`[data-day-row="${d}"]`)
  const newForm = async (p) => {
    await p.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
    await p.locator('#job-form').waitFor({ timeout: 15000 }).catch(() => {})
    await p.fill('input[name=start_time]', '10:00')
    await p.fill('input[name=end_time]', '15:00')
  }

  try {
    // ── 1. 관리자 A · 새 공고 · 같은 날 다른 행사 (날짜마다 시간) ──
    const a = await page(A, { company: C1 })
    await newForm(a)
    await a.fill('input[name=start_date]', X1)
    await row(a, jid(1)).waitFor({ timeout: 8000 }).catch(() => {})
    await a.waitForTimeout(300)
    ok("X1 하루 10~15: '무대'(그날 19~22)는 안 겹침 (예전: 기본 09~18로 견줘 겹침)", (await row(a, jid(1)).count()) === 1 && (await row(a, jid(1)).getAttribute('data-clash')) === null)
    ok("X1: '무대' 줄에 '날짜별 시간' 칩", one(await row(a, jid(1)).locator('[data-same-day-varied]').textContent().catch(() => '')) === '날짜별 시간')
    ok("X1: '음향'(X0만)은 없음", (await row(a, jid(4)).count()) === 0)

    // X0~X1 (이틀) → '무대'는 X0만 겹침 '· M/D 겹침' · '음향'은 하루 공고라 예전 그대로 '· 시간 겹침'
    await a.fill('input[name=start_date]', X0)
    await a.fill('input[name=end_date]', X1)
    await a.waitForTimeout(500)
    const hit = row(a, jid(1)).locator('[data-same-day-hit]')
    ok("X0~X1: '무대' 겹침 · 겹치는 날 X0만", (await row(a, jid(1)).getAttribute('data-clash')) === '' && (await hit.getAttribute('data-same-day-hit').catch(() => null)) === X0, await hit.getAttribute('data-same-day-hit').catch(() => 'none'))
    ok(`X0~X1: '무대' 글 '· ${md(X0)} 겹침'`, one(await hit.textContent().catch(() => '')) === `· ${md(X0)} 겹침`, one(await hit.textContent().catch(() => '')))
    ok("X0~X1: '· M/D 겹침' 0.25초 톡", /^pop 0.25s/.test(await anim(hit)), await anim(hit))
    ok("X0~X1: '음향' 예전 그대로 '· 시간 겹침' (날 표시 없음)", (await row(a, jid(4)).getAttribute('data-clash')) === '' && one(await row(a, jid(4)).textContent()).includes('· 시간 겹침') && (await row(a, jid(4)).locator('[data-same-day-hit]').count()) === 0)
    ok("X0~X1: 머리 '시간 겹침 2'", one(await a.locator('[data-same-day-clash-badge]').textContent().catch(() => '')) === '시간 겹침 2')
    ok('X0~X1: 안 맡은 회사(둘째648) 공고는 없음', (await row(a, jid(6)).count()) === 0 && !(await a.content()).includes('둘째648 무대'))
    ok('X0~X1: 360px 옆으로 안 밀림', await noSide(a))
    const tight = await row(a, jid(1)).evaluate((e) => { const l = e.children[1]; return l ? l.getBoundingClientRect().height : 99 })
    ok('X0~X1: 날짜·시간 줄이 한 줄 (두 줄로 안 접힘)', tight < 22, String(tight))
    await shot(a, '648-same-day-hit', a.locator('[data-same-day]'))

    // 이 공고도 X0만 19:00~23:00 → '무대'(X0 09~18)와 안 겹침 → '✓ 이제 안 겹쳐요' · '음향'(~23:30)은 그대로 겹침
    await a.locator('[data-day-times-toggle]').click()
    await dayRow(a, X0).waitFor({ timeout: 5000 }).catch(() => {})
    await dayRow(a, X0).locator('input[aria-label$="시작"]').fill('19:00')
    await dayRow(a, X0).locator('input[aria-label$="종료"]').fill('23:00')
    const freed = row(a, jid(1)).locator('[data-same-day-freed]')
    await freed.waitFor({ timeout: 3000 }).catch(() => {})
    ok("X0만 19~23: '무대' 겹침 풀림 + '· ✓ 이제 안 겹쳐요'", (await row(a, jid(1)).getAttribute('data-clash')) === null && one(await freed.textContent().catch(() => '')) === '· ✓ 이제 안 겹쳐요')
    ok("'✓ 이제 안 겹쳐요' 0.25초 톡", /^pop 0.25s/.test(await anim(freed)), await anim(freed))
    ok("'음향'은 X0 19~23과 그대로 겹침 · 머리 '시간 겹침 1'", (await row(a, jid(4)).getAttribute('data-clash')) === '' && one(await a.locator('[data-same-day-clash-badge]').textContent().catch(() => '')) === '시간 겹침 1')
    ok('겹침 풀린 뒤에도 360px 옆으로 안 밀림', await noSide(a))
    await shot(a, '648-same-day-freed', a.locator('[data-same-day]'))
    await a.waitForTimeout(2800)
    ok("'✓ 이제 안 겹쳐요'는 2.4초 뒤 사라짐", (await row(a, jid(1)).locator('[data-same-day-freed]').count()) === 0)
    // 다시 X0 10:00 시작으로 → 다시 겹침 (✓ 글은 안 나옴)
    await dayRow(a, X0).locator('input[aria-label$="시작"]').fill('10:00')
    await dayRow(a, X0).locator('input[aria-label$="종료"]').fill('15:00')
    await a.waitForTimeout(500)
    ok("기본 시간으로 되돌리면 '무대' 다시 X0 겹침 · ✓ 글 없음", (await row(a, jid(1)).locator('[data-same-day-hit]').getAttribute('data-same-day-hit').catch(() => null)) === X0 && (await row(a, jid(1)).locator('[data-same-day-freed]').count()) === 0)

    // 움직임 줄이기: '· M/D 겹침' 톡 없음
    const ar = await page(A, { company: C1, reduce: true })
    await newForm(ar)
    await ar.fill('input[name=start_date]', X0)
    await ar.fill('input[name=end_date]', X1)
    await ar.waitForTimeout(500)
    const hitR = row(ar, jid(1)).locator('[data-same-day-hit]')
    ok("움직임 줄이기: '· M/D 겹침' 그냥 보임 (톡 없음)", (await hitR.count()) === 1 && /^none/.test(await anim(hitR)), await anim(hitR))

    // ── 2. 근무자 W · 회사 대화 '공고에 적힌 내 다음 근무' ──
    const w = await page(W)
    const card = (p) => p.locator('[data-chat-next-facts]')
    const when = (p) => card(p).locator('[data-chat-next-when]')
    await w.goto(`${D}/me/chat?co=${co(2)}`, { waitUntil: 'networkidle' })
    await card(w).waitFor({ timeout: 8000 }).catch(() => {})
    const head2 = one(await card(w).locator('span').first().innerText().catch(() => ''))
    ok(`둘째648: 다음 근무 = 고른 날 중 오늘 뒤 첫날(모레) · 그날 시간 07:00 (예전: 첫날 ${md(day(-2))} 09:00)`, head2 === `공고에 적힌 내 다음 근무 · ${fmt(day(2))} 07:00 공고 →`, head2)
    ok('둘째648: 카드는 그 공고로 (5일 뒤 공고 아님)', (await card(w).getAttribute('href')) === `/jobs/${jid(2)}`)
    ok("둘째648: 모서리 칩 'D-2'", (await when(w).getAttribute('data-chat-next-when').catch(() => null)) === 'later' && one(await when(w).textContent().catch(() => '')) === 'D-2')
    ok("둘째648: 칩 0.25초 톡", /^pop 0.25s/.test(await anim(when(w))), await anim(when(w)))
    const geo = await card(w).evaluate((c) => {
      const k = c.querySelector('[data-chat-next-when]').getBoundingClientRect(), r = c.getBoundingClientRect(), h = c.querySelector('span').getBoundingClientRect()
      return { onEdge: k.top < r.top && k.bottom > r.top, inside: k.right <= r.right && k.left >= r.left, clear: k.bottom <= h.top + 1 }
    }).catch(() => ({}))
    ok('둘째648: 칩은 카드 윗테두리에 얹힘 · 머리 글과 안 겹침', geo.onEdge && geo.inside && geo.clear, JSON.stringify(geo))
    ok('둘째648: 집결 줄은 그 공고 것', one(await card(w).locator('[data-chat-next-fact="집결"]').textContent().catch(() => '')).includes('정문 앞648'))
    ok('둘째648: 360px 옆으로 안 밀림', await noSide(w))
    await shot(w, '648-chat-next', card(w), true)
    // 빠른 질문 '집결 장소' 답 카드 머리도 같은 날
    await w.locator('[data-quick-replies] button, [data-quick-lead]').filter({ hasText: '집결 장소가 어디인가요?' }).first().click({ timeout: 5000 }).catch(() => {})
    await w.locator('[data-quick-answer]').waitFor({ timeout: 4000 }).catch(() => {})
    const qa = one(await w.locator('[data-quick-answer]').innerText().catch(() => ''))
    ok(`둘째648: 빠른 질문 답 '· ${fmt(day(2))} 근무' (예전: 첫날)`, qa.includes(`공고에 적힌 집결 장소 · ${fmt(day(2))} 근무`) && qa.includes('정문 앞648'), qa.slice(0, 80))

    await w.goto(`${D}/me/chat?co=${co(3)}`, { waitUntil: 'networkidle' })
    await card(w).waitFor({ timeout: 8000 }).catch(() => {})
    ok("셋째648: 내일 근무 → 칩 '내일' · 머리 내일 09:00", (await when(w).getAttribute('data-chat-next-when').catch(() => null)) === 'tomorrow' && one(await when(w).textContent().catch(() => '')) === '내일' && one(await card(w).locator('span').first().innerText().catch(() => '')) === `공고에 적힌 내 다음 근무 · ${fmt(day(1))} 09:00 공고 →`)

    await w.goto(`${D}/me/chat?co=${co(4)}`, { waitUntil: 'networkidle' })
    await card(w).waitFor({ timeout: 8000 }).catch(() => {})
    ok("넷째648: 오늘 근무가 이미 끝남 → 칩 '오늘 끝남' (카드는 그대로)", (await when(w).getAttribute('data-chat-next-when').catch(() => null)) === 'over' && one(await when(w).textContent().catch(() => '')) === '오늘 끝남' && one(await card(w).locator('span').first().innerText().catch(() => '')) === `공고에 적힌 내 다음 근무 · ${fmt(day(0))} 00:00 공고 →`)
    ok('넷째648: 360px 옆으로 안 밀림', await noSide(w))

    // 자료 분리: 둘째648 대화에 셋째·넷째 공고 안 보임 · 관리자 A가 같은 주소를 열어도 근무자 카드 없음
    await w.goto(`${D}/me/chat?co=${co(2)}`, { waitUntil: 'networkidle' })
    const html2 = await w.content()
    ok('둘째648 대화: 다른 회사 공고(셋째648·넷째648) 글 없음', !/셋째648 행사|넷째648 새벽|로비648|주차장648/.test(html2))

    // 움직임 줄이기: 칩 톡 없음
    const wr = await page(W, { reduce: true })
    await wr.goto(`${D}/me/chat?co=${co(2)}`, { waitUntil: 'networkidle' })
    await card(wr).waitFor({ timeout: 8000 }).catch(() => {})
    ok('움직임 줄이기: 모서리 칩 그냥 보임', (await when(wr).count()) === 1 && /^none/.test(await anim(when(wr))), await anim(when(wr)))

    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    fails++
    console.log('FAIL  예외', e.message.slice(0, 300))
  } finally {
    await b.close()
    // ── 정리 ──
    for (const n of [2, 3, 4]) await rest(`messages?id=eq.${MSG(n)}`, 'DELETE').catch(() => {})
    for (let n = 1; n <= 7; n++) {
      await rest(`applications?id=eq.${aid(n)}`, 'DELETE').catch(() => {})
      await rest(`jobs?id=eq.${jid(n)}`, 'DELETE').catch(() => {})
    }
    for (const n of [2, 3, 4]) await rest(`companies?id=eq.${co(n)}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch648: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
