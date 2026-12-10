// 묶음 534 (✏️ 정기 개선 2026-12-11 03:35 KST)
// 기능 · 근무자 문의 목록: 오늘 일하는 회사·단체방을 맨 위에 (지금 근무 중 → 오늘 근무 날 → 나머지 · 그 안에서는 최근 대화 순)
//   · 다른 회사가 더 최근에 말을 걸어도 오늘 일하는 곳이 위 (현장에서 연락할 곳을 잘못 누르지 않게)
//   · 지금 근무 중: 내 출근 기록만 (오늘 출근 · 아직 종료 안 함) — 남의 근무·어제 기록·출근 안 한 줄은 아님
//   · 오늘 근무 날: 내 확정 지원만 · 취소된 행사·지원만·고른 근무일이 오늘이 아닌 여러 날 공고는 아님
//   · 단체방 줄 '오늘' 칩 (끝난 방은 아래 '종료된 행사' 그대로)
// 디자인 · 맨 위 줄은 왼쪽 얇은 초록 띠 · 지금 근무 중이면 초록 점이 퍼짐(ping) · 칩 톡(pop 0.25s) · 움직임 줄이기면 없음
//   · 안 읽은 글이 없으면 제목 아래 '오늘 근무하는 곳을 맨 위에 두었어요.' · 360px 한 줄 · 옆으로 안 밀림
// 자료 분리: 다른 근무자(남)의 목록에는 남의 근무만 (W가 일하는 회사는 남에게 맨 위가 아님)
// node scripts/qa/batch534.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const OTHER = 'bbbbbbbb-0000-4000-8000-000000534099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5340000 + n).toString(16).padStart(12, '0')}`
const [C2, C3, C4, C5, C6, C7] = [2, 3, 4, 5, 6, 7].map((n) => id('99999999', n))
const [JB, JC, JD, JE, JF, JG] = [2, 3, 4, 5, 6, 7].map((n) => id('cccccccc', n))
const [PB, PC, PD, PE, PF, PG] = [2, 3, 4, 5, 6, 7].map((n) => id('11111111', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kHM = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)
const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()

;(async () => {
  // 자정 바로 앞이면 '오늘·내일'이 테스트 중에 바뀜 → 넘어갈 때까지 기다림
  while (kHM() >= '23:55') await new Promise((r) => setTimeout(r, 15000))
  const today = kday(0), tomorrow = kday(1), yesterday = kday(-1)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const [uw] = await rest(`users?id=eq.${W}`)
  const { attendance: _ua, ratings: _ur, ...wb } = uw
  const [att0] = await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`)
  ok('준비: 기본 자료에서 W가 오늘 우리 회사(C1) 공고에 출근해 있음', !!att0 && att0.work_date === today && !!att0.clock_in && !att0.clock_out, JSON.stringify(att0 && { d: att0.work_date, i: !!att0.clock_in, o: att0.clock_out }))
  ok('준비: 기본 공고 J는 오늘', base.start_date <= today && base.end_date >= today, `${base.start_date}~${base.end_date}`)

  await rest('users', 'POST', { ...wb, id: OTHER, name: '남534', phone: '01053409999' })
  const at = ago(300)
  const cos = [[C2, '둘째534', 'ZZZZ5342'], [C3, '셋째534', 'ZZZZ5343'], [C4, '넷째534', 'ZZZZ5344'], [C5, '다섯째534', 'ZZZZ5345'], [C6, '여섯째534', 'ZZZZ5346'], [C7, '일곱째534', 'ZZZZ5347']]
  for (const [co, name, code] of cos) await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at })
  const fx = [
    // C2: 오늘 확정 · 출근 안 함 → '오늘 근무' (위로 · 근무 중 아님)
    [JB, PB, C2, '둘째534', 'approved', W, { start_date: today, end_date: today, status: 'open' }, null],
    // C3: 내일 확정 → 위로 안 감 (가장 최근 대화)
    [JC, PC, C3, '셋째534', 'approved', W, { start_date: tomorrow, end_date: tomorrow, status: 'open' }, null],
    // C4: 오늘 확정이지만 취소된 행사 → 안 올라감
    [JD, PD, C4, '넷째534', 'approved', W, { start_date: today, end_date: today, status: 'cancelled' }, null],
    // C5: 남이 오늘 확정·근무 중 (W는 문의만) → W 목록에선 안 올라감
    [JE, PE, C5, '다섯째534', 'approved', OTHER, { start_date: today, end_date: today, status: 'open' }, null],
    // C6: 여러 날 공고 (어제~모레) · 고른 근무일이 내일뿐 → 안 올라감
    [JF, PF, C6, '여섯째534', 'approved', W, { start_date: yesterday, end_date: kday(2), status: 'open' }, [tomorrow]],
    // C7: 오늘 공고에 지원만 → 안 올라감
    [JG, PG, C7, '일곱째534', 'applied', W, { start_date: today, end_date: today, status: 'open' }, null],
  ]
  for (const [jid, aid, co, cname, status, uid, extra, days] of fx) {
    await rest('jobs', 'POST', { ...jb, ...extra, id: jid, company_id: co, company: { company_name: cname }, title: `${cname} 행사`, conditions: [], applications: [], attendance: [], created_at: at })
    const [full] = await rest(`jobs?id=eq.${jid}`)
    await rest('applications', 'POST', { id: aid, company_id: co, job_id: jid, user_id: uid, status, available_dates: days, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: { id: uid, name: uid === W ? '근무자' : '남534', phone: '01053409999' } })
  }
  // 출근 기록: 남이 C5에서 지금 근무 중 · W의 C3 어제 기록(종료 안 누름) · W의 C7 오늘 줄(출근 전)
  const attRow = (jid, uid, d, inAt) => ({ ...att0, id: undefined, job_id: jid, user_id: uid, work_date: d, clock_in: inAt, clock_out: null, paid: false, paid_at: null, job: undefined, user: undefined })
  for (const r of [attRow(JE, OTHER, today, ago(30)), attRow(JC, W, yesterday, new Date(Date.now() - 26 * 3600e3).toISOString()), attRow(JG, W, today, null)]) {
    delete r.id
    await rest('attendance', 'POST', r)
  }
  // 문의 글: C3이 가장 최근 (예전 순서라면 맨 위) · C2는 C1보다 오래됨
  let mid = 534000
  const say = (uid, co, body, min) => rest('messages', 'POST', { id: ++mid, thread_user_id: uid, sender_id: uid, from_admin: false, company_id: co, job_id: null, body, read_at: null, created_at: ago(min), job: null, sender: { name: uid === W ? '근무자' : '남534' }, user: { id: uid, name: uid === W ? '근무자' : '남534', phone: '01053409999' } })
  await say(W, C2, '둘째 회사 문의534', 120)
  await say(W, C3, '셋째 회사 문의534 (가장 최근)', 1)
  await say(W, C4, '넷째 회사 문의534', 3)
  await say(W, C5, '다섯째 회사 문의534', 4)
  await say(W, C6, '여섯째 회사 문의534', 5)
  await say(W, C7, '일곱째 회사 문의534', 6)
  await say(OTHER, C1, '남이 우리 회사에 문의534', 2)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['iPhone 12'], viewport: { width: 360, height: 780 }, reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const list = async (p) =>
    p.locator('[data-chat-list] a[data-chat-row]').evaluateAll((as) =>
      as.map((a) => ({
        href: a.getAttribute('href'),
        kind: a.dataset.chatRow,
        pin: a.dataset.chatPin ?? null,
        name: a.querySelector('b')?.textContent?.trim() ?? '',
        shadow: getComputedStyle(a).boxShadow,
        work: a.querySelector('[data-chat-co-work]')?.getAttribute('data-chat-co-work') ?? null,
        live: !!a.querySelector('[data-chat-co-live]'),
        room: a.querySelector('[data-chat-room-today]')?.getAttribute('data-chat-room-today') ?? null,
        roomText: a.querySelector('[data-chat-room-today]')?.textContent?.trim() ?? null,
        dot: a.querySelector('[data-live-dot]')?.getAttribute('data-live-dot') ?? null,
        top: (a.querySelector('[data-lg-wrap-row]')?.getBoundingClientRect().height ?? 0),
      })),
    )
  try {
    // ── 1. W의 문의 목록 ──
    const w = await mk(W)
    await w.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    await w.locator('[data-chat-list]').waitFor({ timeout: 15000 }).catch(() => {})
    const rows = await list(w)
    const co = (cid) => rows.find((r) => r.kind === 'company' && r.href?.startsWith(`/me/chat?co=${cid}`))
    const room = (jid) => rows.find((r) => r.kind === 'room' && r.href === `/me/chat/room/${jid}`)
    const idx = (r) => rows.indexOf(r)
    const r1 = co(C1), r2 = co(C2), r3 = co(C3), r4 = co(C4), r5 = co(C5), r6 = co(C6), r7 = co(C7)
    const rmJ = room(J), rmB = room(JB), rmF = room(JF)
    ok('목록에 회사 7곳 · 단체방(J·둘째·여섯째)이 보임', [r1, r2, r3, r4, r5, r6, r7, rmJ, rmB, rmF].every(Boolean), JSON.stringify(rows.map((r) => [r.kind, r.name, r.pin])))
    // 맨 위로 올라온 줄은 앞에 모여 있음 (위로 올라온 줄 사이에 다른 줄이 없음)
    const pins = rows.map((r) => r.pin)
    const firstPlain = pins.findIndex((x) => !x)
    ok('오늘 일하는 줄이 모두 맨 앞에 모여 있음', firstPlain > 0 && pins.slice(firstPlain).every((x) => !x), JSON.stringify(pins))
    ok("지금 근무 중(C1 회사 · J 단체방) = 'live'", r1?.pin === 'live' && rmJ?.pin === 'live', JSON.stringify([r1?.pin, rmJ?.pin]))
    ok("오늘 근무 날(C2 회사 · 둘째 단체방) = 'work'", r2?.pin === 'work' && rmB?.pin === 'work', JSON.stringify([r2?.pin, rmB?.pin]))
    ok('근무 중 줄이 오늘 근무 날 줄보다 위', Math.max(idx(r1), idx(rmJ)) < Math.min(idx(r2), idx(rmB)), JSON.stringify([idx(r1), idx(rmJ), idx(r2), idx(rmB)]))
    ok('같은 묶음 안에서는 최근 대화 순 (C1 회사 대화가 J 단체방(대화 없음)보다 위)', idx(r1) < idx(rmJ) && idx(r2) < idx(rmB))
    ok('가장 최근 대화(셋째 · 내일 근무)는 위로 안 감 · 나머지 중 맨 앞 (예전 순서 그대로)', !r3?.pin && idx(r3) === firstPlain, JSON.stringify([idx(r3), firstPlain]))
    ok('취소된 행사(넷째) · 남의 근무(다섯째) · 고른 날이 내일인 여러 날(여섯째) · 지원만(일곱째) → 안 올라감', [r4, r5, r6, r7].every((r) => r && !r.pin), JSON.stringify([r4, r5, r6, r7].map((r) => r?.pin)))
    ok('여섯째 단체방(오늘이 내 근무 날 아님) → 안 올라감 · 오늘 칩 없음', !!rmF && !rmF.pin && rmF.room === null)
    ok('남은 순서도 최근 대화 순 (셋째 → 넷째 → 다섯째 → 여섯째 → 일곱째)', idx(r3) < idx(r4) && idx(r4) < idx(r5) && idx(r5) < idx(r6) && idx(r6) < idx(r7), JSON.stringify([r3, r4, r5, r6, r7].map(idx)))
    ok('취소된 행사 단체방은 아래 종료된 행사로 (예전 그대로)', (await w.locator(`[data-chat-list-ended] a[href="/me/chat/room/${JD}"]`).count()) === 1)

    // 칩
    ok("C1 칩: '오늘 근무' 그대로 + 근무 중 표시 (data-chat-co-live · 퍼지는 점)", r1?.work === 'today' && r1.live && r1.dot === 'live', JSON.stringify(r1))
    ok("C2 칩: '오늘 근무' · 근무 중 아님 (점만)", r2?.work === 'today' && !r2.live && r2.dot === 'today', JSON.stringify(r2))
    ok("셋째 칩: 내일 근무 (예전 그대로)", r3?.work === tomorrow && !r3.live)
    ok('어제 종료 안 누른 기록(셋째) · 출근 전 줄(일곱째) → 근무 중 아님', !r3?.live && !r7?.live && r7?.work === null)
    ok("J 단체방 '오늘' 칩 (근무 중)", rmJ?.room === 'live' && rmJ.roomText === '오늘' && rmJ.dot === 'live', JSON.stringify(rmJ))
    ok("둘째 단체방 '오늘' 칩 (오늘 근무 날)", rmB?.room === 'work' && rmB.roomText === '오늘' && rmB.dot === 'today', JSON.stringify(rmB))
    const c1chip = await w.locator(`a[href^="/me/chat?co=${C1}"] [data-chat-co-work]`).innerText().catch(() => '')
    ok("C1 칩 글자는 '오늘 근무' (길게 누르면 '지금 근무 중')", one(c1chip) === '오늘 근무' && (await w.locator(`a[href^="/me/chat?co=${C1}"] [data-chat-co-work]`).getAttribute('title')) === '지금 근무 중', c1chip)

    // 초록 띠 · 퍼지는 점 · 톡
    const ref = await w.evaluate(() => { const s = document.createElement('span'); s.className = 'bg-emerald-500'; document.body.append(s); const v = getComputedStyle(s).backgroundColor; s.remove(); return v })
    ok('맨 위 줄: 왼쪽 3px 초록 띠 (inset)', [r1, rmJ, r2, rmB].every((r) => r && /inset/.test(r.shadow) && r.shadow.includes(ref) && /3px 0px 0px/.test(r.shadow)), JSON.stringify([r1?.shadow, ref]))
    ok('나머지 줄: 띠 없음', [r3, r4, r5, r6, r7, rmF].every((r) => r && r.shadow === 'none'), JSON.stringify(r3?.shadow))
    const ping = await w.locator(`a[href^="/me/chat?co=${C1}"] [data-live-dot=live] > span`).evaluate((el) => ({ n: getComputedStyle(el).animationName, d: getComputedStyle(el).display })).catch(() => null)
    ok('근무 중: 점이 퍼짐 (ping)', ping?.n === 'ping' && ping.d !== 'none', JSON.stringify(ping))
    ok('오늘 근무 날(C2): 퍼지는 점 없음', (await w.locator(`a[href^="/me/chat?co=${C2}"] [data-live-dot] > span`).count()) === 0)
    const pop = await w.locator(`a[href="/me/chat/room/${J}"] [data-chat-room-today]`).evaluate((el) => ({ n: getComputedStyle(el).animationName, d: getComputedStyle(el).animationDuration })).catch(() => null)
    ok("단체방 '오늘' 칩 톡 (pop 0.25s)", pop?.n === 'pop' && pop.d === '0.25s', JSON.stringify(pop))
    // 기존 '오늘 근무' 점 견본 검사(batch499)와 같은 모양: 칩 안 첫 aria-hidden 점이 초록
    const dotColor = await w.locator(`a[href^="/me/chat?co=${C1}"] [data-chat-co-work]`).evaluate((el) => getComputedStyle(el.querySelector('span[aria-hidden]')).backgroundColor).catch(() => '')
    ok('칩 안 첫 점은 예전과 같은 초록 점', dotColor === ref, dotColor)

    // 화면 맞춤
    ok('360px 옆으로 안 밀림', await noSide(w))
    ok('모든 줄 윗줄이 한 줄 (단체방 이름 + 단체방 + 오늘 칩도)', rows.every((r) => r.top > 0 && r.top <= 24), JSON.stringify(rows.filter((r) => r.top > 24).map((r) => [r.name, r.top])))
    const sub = one(await w.locator('h1 + p').innerText().catch(() => ''))
    ok('안 읽은 글이 있으면 제목 아래는 안 읽은 안내 (예전 그대로)', sub.startsWith('안 읽은 메시지') && (await w.locator('[data-chat-pin-note]').count()) === 0, sub)
    if (SHOTS) await w.screenshot({ path: `${SHOTS}/534-chat-pin.png` })

    // 누르면 그 회사 문의함 (예전 그대로)
    await w.locator(`a[href^="/me/chat?co=${C2}"]`).click()
    await w.waitForURL(/co=/, { timeout: 15000 }).catch(() => {})
    ok('오늘 근무 줄을 누르면 그 회사 문의함', w.url().includes(`co=${C2}`), w.url())
    ok('  회사를 골라 들어간 대화 화면엔 목록 없음', (await w.locator('[data-chat-list]').count()) === 0)
    await w.context().close()

    // ── 2. 안 읽은 글이 없으면 '오늘 근무하는 곳을 맨 위에 두었어요.' ──
    for (const m of (await rest(`messages?thread_user_id=eq.${W}`)) ?? []) if (m.from_admin && !m.read_at) await rest(`messages?id=eq.${m.id}`, 'PATCH', { read_at: new Date().toISOString() })
    const w2 = await mk(W)
    await w2.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    await w2.locator('[data-chat-list]').waitFor({ timeout: 15000 }).catch(() => {})
    const note = one(await w2.locator('[data-chat-pin-note]').innerText().catch(() => ''))
    ok("안 읽은 글이 없으면 '오늘 근무하는 곳을 맨 위에 두었어요.'", note === '오늘 근무하는 곳을 맨 위에 두었어요.', note)
    const noteH = await w2.locator('[data-chat-pin-note]').evaluate((el) => el.parentElement.getBoundingClientRect().height).catch(() => 99)
    ok('  안내는 한 줄 (360px)', noteH <= 24, String(noteH))
    if (SHOTS) await w2.screenshot({ path: `${SHOTS}/534-chat-pin-note.png`, clip: { x: 0, y: 0, width: 360, height: 520 } })
    await w2.context().close()

    // ── 3. 움직임 줄이기 ──
    const rm = await mk(W, { reduce: true })
    await rm.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    await rm.locator('[data-chat-list]').waitFor({ timeout: 15000 }).catch(() => {})
    const rp = await rm.locator(`a[href^="/me/chat?co=${C1}"] [data-live-dot=live] > span`).evaluate((el) => getComputedStyle(el).display).catch(() => '?')
    ok('움직임 줄이기: 퍼지는 점 숨김 (점만)', rp === 'none', rp)
    const ra = await rm.locator(`a[href="/me/chat/room/${J}"] [data-chat-room-today]`).evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
    ok("움직임 줄이기: '오늘' 칩 톡 없음", ra === 'none', ra)
    ok('움직임 줄이기: 순서·띠는 그대로', ((await list(rm))[0]?.pin ?? null) === 'live')
    await rm.context().close()

    // ── 4. 자료 분리: 남(OTHER)의 목록 ──
    const o = await mk(OTHER)
    await o.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    await o.locator('[data-chat-list]').waitFor({ timeout: 15000 }).catch(() => {})
    const orows = await list(o)
    const o5 = orows.find((r) => r.kind === 'company' && r.href?.startsWith(`/me/chat?co=${C5}`))
    const o1 = orows.find((r) => r.kind === 'company' && r.href?.startsWith(`/me/chat?co=${C1}`))
    const oE = orows.find((r) => r.kind === 'room' && r.href === `/me/chat/room/${JE}`)
    ok("남의 목록: 남이 근무 중인 다섯째 회사·단체방이 맨 위 'live'", o5?.pin === 'live' && oE?.pin === 'live' && orows[0]?.pin === 'live', JSON.stringify(orows.map((r) => [r.name, r.pin])))
    ok('남의 목록: W가 근무 중인 우리 회사(C1)는 위로 안 감 · 근무 칩 없음', !!o1 && !o1.pin && o1.work === null && !o1.live, JSON.stringify(o1))
    ok('남의 목록: W의 단체방·회사(둘째·셋째)는 안 보임', !orows.some((r) => [`/me/chat/room/${J}`, `/me/chat/room/${JB}`].includes(r.href) || r.href?.includes(C2) || r.href?.includes(C3)))
    ok('남의 목록 360px 옆으로 안 밀림', await noSide(o))
    await o.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
