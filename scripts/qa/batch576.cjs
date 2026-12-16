// ✏️ 묶음 576 (정기 개선 2026-12-16 06:35 KST) — 새 파일
// 기능 · 출퇴근 탭 '출근 확인 요청' 상자에 잡힌 거리 판단 한 줄 (lib/coords arriveFar · AttTab)
//   반경 안 / 반경 근처(실내면 흔해요) 초록 · 반경 밖 2km 안 주황 · 2km 넘게 빨강 '멀어요 · 전화로 확인 ›'(tel) · 못 읽음 회색
//   위 줄 '(약 1,234m로 잡힘)'은 예전 그대로 · 공고에 좌표가 없으면 판단 줄 없음 · 출근 처리 규칙·버튼 그대로
// 기능 · '📍 출근 요청 n명 모두 처리' 칩 끝 '먼 곳 n' + 첫 누름 문구 '멀리서 요청한 n명도 있어요 · 그래도 모두 처리할까요?' (첫 누름엔 처리 안 됨)
// 기능 · 관리자 홈 '출근 확인 요청' 줄: 가장 먼저 온 사람이 멀면 빨간 '· 약 12km' (좌표 없는 공고는 없음)
// 디자인 · 막대 (초록 칸 = 반경 · 점 = 잡힌 위치) 0.25초 자람 + 점 톡 0.25초 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// 자료 분리: 다른 회사 대표·다른 회사를 보는 중인 관리자에겐 이 줄·이름이 안 보임
// node scripts/qa/batch576.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5760000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2), C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const [P1, P2, P3, P4, P5, P6] = [1, 2, 3, 4, 5, 6].map((n) => id('bbbbbbbb', n))
const NAME = { [P1]: '근처576', [P2]: '조금먼576', [P3]: '아주먼576', [P4]: '못읽음576', [P5]: '반경안576', [P6]: '좌표없음576' }
const [J1, J0] = [1, 2].map((n) => id('cccccccc', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const midnight = Date.parse(kst(today, '00:00'))
// 오늘 0시 직후에 돌려도 '오늘' 글이 되게
const ago = (min) => new Date(Math.max(Date.now() - min * 60e3, midnight + (60 - min) * 1000 + 60e3)).toISOString()
const hm = (iso) => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(11, 16)

;(async () => {
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const apps = [], msgs = []
  const msgsBefore = new Set(((await rest('messages')) ?? []).map((m) => m.id))

  // ── 준비: 보통 관리자 N (C1·C2) · 다른 회사 대표 O (C3만) ──
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째576', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사576', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자576', phone: '01057600001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표576', phone: '01057600002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const [n, uid] of [P1, P2, P3, P4, P5, P6].entries())
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `0105760001${n}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 8, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at }
  const mkJob = (jid, title, coords) =>
    rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: C1, company: { company_name: c1.company_name }, title, created_by: N, status: 'open', start_date: today, end_date: today, start_time: '00:00:00', end_time: '23:59:00', gps_required: true, gps_radius_m: 300, ...(coords ? { lat: 37.5, lng: 127.0 } : { lat: null, lng: null }) })
  await mkJob(J1, '거리 판단576', true) // 좌표 있음 · 반경 300m
  await mkJob(J0, '좌표 없는 현장576', false)
  const full = {}
  for (const j of [J1, J0]) full[j] = (await rest(`jobs?id=eq.${j}`))[0]
  let an = 0
  for (const [uid, job] of [[P1, J1], [P2, J1], [P3, J1], [P4, J1], [P5, J1], [P6, J0]]) {
    const aid = id('eeeeeeee', ++an)
    await rest('applications', 'POST', { id: aid, company_id: C1, job_id: job, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[job], user: { id: uid, name: NAME[uid], phone: '0105760000', photo_at: null, member_type: 'worker' } })
    apps.push(aid)
  }
  // 출근 확인 요청 글 (requestClockIn과 같은 모양)
  let mn = 0
  const say = async (uid, job, created_at, distance) => {
    const mid = id('ffffffff', ++mn)
    const body = `📍 출근 확인 요청\n${full[job].title} · ${hm(created_at)}에 현장에 도착했는데 위치 확인이 안 돼요${distance != null ? ` (행사장에서 약 ${distance.toLocaleString()}m로 잡힘)` : ' (위치를 못 읽음)'}`
    await rest('messages', 'POST', { id: mid, thread_user_id: uid, sender_id: uid, from_admin: false, company_id: C1, job_id: job, body, read_at: null, created_at, job: null, sender: { name: NAME[uid] }, user: { id: uid, name: NAME[uid], phone: '01057600099' } })
    msgs.push(mid)
  }
  await say(P3, J1, ago(12), 12345) // 가장 먼저 → 홈 줄에 빨간 '약 12km' · 반경 밖 2km 넘게 → far
  await say(P1, J1, ago(9), 450) // 반경 밖 150m → near
  await say(P2, J1, ago(7), 1500) // 반경 밖 1.2km → mid
  await say(P4, J1, ago(5), null) // 못 읽음 → none
  await say(P5, J1, ago(3), 200) // 반경 안 → in
  await say(P6, J0, ago(4), 50000) // 좌표 없는 공고 → 판단 줄 없음 · 예전 글만

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); localStorage.setItem('install-later', String(Date.now())) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const ATT = `${D}/admin/jobs/${J1}?tab=att&date=${today}`
  const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
  const myAtts = async () => ((await rest(`attendance?job_id=eq.${J1}`)) ?? []).filter((x) => x.work_date === today)

  try {
    // ── 1. 자료 분리: 다른 회사 대표 / 다른 회사를 보는 중 ──
    const x = await mk(O, { company: C1 })
    await x.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const xHome = one(await x.locator('body').innerText().catch(() => ''))
    ok('남의 대표 홈: C1 요청 이름·거리 안 보임', !xHome.includes('아주먼576') && !xHome.includes('거리 판단576') && (await x.locator('[data-todo-arrive-far]').count()) === 0)
    await x.goto(ATT, { waitUntil: 'networkidle' }).catch(() => {})
    ok('남의 대표: C1 출퇴근 탭에 판단 줄·이름 안 보임', (await x.locator('[data-arrive-dist]').count()) === 0 && !one(await x.locator('body').innerText().catch(() => '')).includes('아주먼576'))
    await x.context().close()
    const n2 = await mk(N, { company: C2 })
    await n2.goto(ATT, { waitUntil: 'networkidle' }).catch(() => {})
    ok('같은 관리자가 C2를 보는 중: C1 출퇴근 탭 판단 줄 안 보임', (await n2.locator('[data-arrive-dist]').count()) === 0)
    await n2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    ok('C2 홈: C1 거리 줄 안 보임', (await n2.locator('[data-todo-arrive-far]').count()) === 0 && !one(await n2.locator('body').innerText().catch(() => '')).includes('아주먼576'))
    await n2.context().close()

    // ── 2. 관리자 홈: 가장 먼저 온 사람이 멀면 빨간 '· 약 12km' ──
    const a = await mk(N, { company: C1 })
    await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const todo = a.locator(`[data-todo="arrive-${J1}"]`)
    await todo.waitFor({ timeout: 15000 }).catch(() => {})
    const far = todo.locator('[data-todo-arrive-far]')
    ok("홈 줄: '아주먼576 외 4명 · HH:MM 도착 · 약 12km' (빨강)", one(await far.innerText().catch(() => '')) === '· 약 12km' && /text-rose-600/.test((await far.getAttribute('class').catch(() => '')) ?? '') && (await far.getAttribute('data-todo-arrive-far').catch(() => '')) === '12345', one(await todo.innerText().catch(() => '')))
    ok("홈 줄: 이름·도착 시각은 예전 그대로", /아주먼576 외 4명/.test(one(await todo.innerText().catch(() => ''))) && (await todo.locator('[data-todo-arrive-at]').count()) === 1)
    const todo0 = a.locator(`[data-todo="arrive-${J0}"]`)
    ok('좌표 없는 공고 줄: 50km여도 빨간 거리 없음', (await todo0.count()) === 1 && (await todo0.locator('[data-todo-arrive-far]').count()) === 0)
    ok('360px: 홈 옆으로 밀리지 않음', await noSide(a))
    const whoBox = await todo.locator('[data-todo-arrive-who]').evaluate((e) => { const r = e.getBoundingClientRect(); return { h: r.height, right: r.right } }).catch(() => ({ h: 99, right: 999 }))
    ok('360px: 이름 줄이 한 줄 · 화면 안', whoBox.h <= 20 && whoBox.right <= 360, JSON.stringify(whoBox))
    if (SHOTS) {
      await todo.scrollIntoViewIfNeeded()
      await a.waitForTimeout(400)
      await todo.screenshot({ path: `${SHOTS}/576-home.png` }).catch(() => {})
    }

    // ── 3. 출퇴근 탭: 사람마다 판단 줄 ──
    await a.goto(ATT, { waitUntil: 'networkidle' })
    await a.locator(`#att-${P3}`).waitFor({ timeout: 15000 }).catch(() => {})
    await a.waitForTimeout(600)
    const row = async (uid) => {
      const el = a.locator(`#att-${uid} [data-arrive-dist]`)
      return {
        n: await el.count(),
        kind: await el.getAttribute('data-arrive-dist').catch(() => ''),
        text: one(await el.locator('[data-arrive-dist-text]').innerText().catch(() => '')),
        cls: (await el.locator('[data-arrive-dist-text]').getAttribute('class').catch(() => '')) ?? '',
        title: (await el.getAttribute('title').catch(() => '')) ?? '',
        box: one(await a.locator(`#att-${uid}`).innerText().catch(() => '')),
      }
    }
    const r1 = await row(P1), r2 = await row(P2), r3 = await row(P3), r4 = await row(P4), r5 = await row(P5)
    ok("450m(반경 300m): near '반경 근처 · 실내면 흔해요' 초록", r1.kind === 'near' && r1.text === '반경 근처 · 실내면 흔해요' && /text-emerald-700/.test(r1.cls), `${r1.kind} ${r1.text}`)
    ok("1,500m: mid '반경 300m 밖' 주황", r2.kind === 'mid' && r2.text === '반경 300m 밖' && /text-amber-800/.test(r2.cls), `${r2.kind} ${r2.text}`)
    ok("12,345m: far '멀어요 · 전화로 확인 ›' 빨강", r3.kind === 'far' && r3.text === '멀어요 · 전화로 확인 ›' && /text-rose-700/.test(r3.cls), `${r3.kind} ${r3.text}`)
    ok("못 읽음: none '위치를 못 읽었어요' 회색 · 막대 없음", r4.kind === 'none' && r4.text === '위치를 못 읽었어요' && /text-sub/.test(r4.cls) && (await a.locator(`#att-${P4} [data-arrive-dot]`).count()) === 0, `${r4.kind} ${r4.text}`)
    ok("200m: in '반경 300m 안' 초록", r5.kind === 'in' && r5.text === '반경 300m 안' && /text-emerald-700/.test(r5.cls), `${r5.kind} ${r5.text}`)
    ok('예전 글 그대로: \'현장 도착 · 위치 확인 실패 (약 450m로 잡힘)\' · \'(약 12,345m로 잡힘)\'', /현장 도착 · 위치 확인 실패 \(약 450m로 잡힘\)/.test(r1.box) && /\(약 12,345m로 잡힘\)/.test(r3.box) && /현장 도착 · 위치 확인 실패/.test(r4.box) && !/로 잡힘/.test(r4.box))
    ok('거리 숫자를 판단 줄에서 되풀이하지 않음', ![r1, r2, r3, r5].some((r) => /\d+(m|km) · /.test(r.text) || /약 /.test(r.text)))
    ok("far: '전화로 확인'은 그 사람 번호로 거는 링크", /^tel:\d{10,11}$/.test((await a.locator(`#att-${P3} [data-arrive-call]`).getAttribute('href').catch(() => '')) ?? ''))
    ok("길게 누르면: '행사장에서 약 12,345m로 잡혔어요 (허용 반경 300m)'", r3.title === '행사장에서 약 12,345m로 잡혔어요 (허용 반경 300m)', r3.title)
    ok("near 길게 누르면 실내 설명", /실내·지하에서는 이만큼 멀게 잡히곤 해요/.test(r1.title), r1.title)
    // 막대: 점 위치 (반경 안은 초록 칸 안 · 밖은 초록 칸 오른쪽)
    const geo = (uid) => a.locator(`#att-${uid} [data-arrive-dist] > span[aria-hidden]`).evaluate((bar) => {
      const z = bar.children[0].getBoundingClientRect(), d = bar.querySelector('[data-arrive-dot]').getBoundingClientRect(), r = bar.getBoundingClientRect()
      return { zoneR: z.right - r.left, dot: (d.left + d.right) / 2 - r.left, w: r.width }
    }).catch(() => null)
    const g1 = await geo(P1), g3 = await geo(P3), g5 = await geo(P5)
    ok('막대: 반경 안(200m)은 점이 초록 칸 안', g5 && g5.dot < g5.zoneR, JSON.stringify(g5))
    // 막대 끝 = 잡힌 거리 기준이라 점은 늘 오른쪽 끝 근처 · 먼 사람일수록 초록 칸(반경)이 좁아짐
    ok('막대: 반경 밖은 점이 초록 칸 오른쪽 · 먼 사람일수록 초록 칸이 좁음', g1 && g3 && g1.dot > g1.zoneR && g3.dot > g3.zoneR && g3.zoneR < g1.zoneR && g3.dot <= g3.w, `${JSON.stringify(g1)} ${JSON.stringify(g3)}`)
    ok('움직임: 자람 0.25초 · 점 톡 0.25초', (await anim(a.locator(`#att-${P3} [data-arrive-dist] .animate-grow`))) === 'grow 0.25s' && (await anim(a.locator(`#att-${P3} [data-arrive-dot]`))) === 'pop 0.25s', `${await anim(a.locator(`#att-${P3} [data-arrive-dist] .animate-grow`))} / ${await anim(a.locator(`#att-${P3} [data-arrive-dot]`))}`)
    // 출근 처리 버튼은 그대로
    ok("한 사람 '출근 처리' 버튼 그대로 (5명 각자)", (await a.locator('[data-att-row] button').filter({ hasText: /^\d\d:\d\d 출근 처리$/ }).count()) === 5)
    ok('360px: 판단 줄이 상자 안 · 한 줄', await a.locator(`#att-${P3} [data-arrive-dist]`).evaluate((e) => { const r = e.getBoundingClientRect(), p = e.parentElement.getBoundingClientRect(); return r.left >= p.left - 1 && r.right <= p.right + 1 && r.height <= 22 }).catch(() => false))
    ok('360px: 출퇴근 탭 옆으로 밀리지 않음', await noSide(a))

    // ── 4. '모두 처리' 칩: '먼 곳 1' + 첫 누름 문구 (처리 안 됨) ──
    const form = a.locator('#arrive-all')
    const btn = form.locator('button')
    ok("칩: '📍 출근 요청 5명 모두 처리' + '먼 곳 1' (빨간 점 칩)", /^📍 출근 요청 5명 모두 처리\s*먼 곳 1$/.test(one(await btn.innerText().catch(() => ''))) && (await btn.locator('[data-arrive-all-far]').getAttribute('data-arrive-all-far').catch(() => '')) === '1' && /bg-rose-500/.test((await btn.locator('[data-arrive-all-far]').getAttribute('class').catch(() => '')) ?? ''), one(await btn.innerText().catch(() => '')))
    ok("'먼 곳' 톡 0.25초", (await anim(btn.locator('[data-arrive-all-far]'))) === 'pop 0.25s', await anim(btn.locator('[data-arrive-all-far]')))
    if (SHOTS) {
      await a.evaluate(() => scrollTo(0, 0))
      await form.scrollIntoViewIfNeeded()
      await a.waitForTimeout(400)
      await a.screenshot({ path: `${SHOTS}/576-chip.png` }).catch(() => {})
    }
    await btn.click()
    await a.waitForTimeout(250)
    ok("첫 누름: '멀리서 요청한 1명도 있어요 · 그래도 모두 처리할까요?'", one(await btn.innerText().catch(() => '')) === '멀리서 요청한 1명도 있어요 · 그래도 모두 처리할까요?', one(await btn.innerText().catch(() => '')))
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/576-armed.png` }).catch(() => {})
    await a.waitForTimeout(600)
    ok('첫 누름엔 처리 안 됨 (기록 0)', (await myAtts()).length === 0)
    await a.waitForTimeout(4200)
    ok("4초 지나면 칩 글자 원래대로", /^📍 출근 요청 5명 모두 처리\s*먼 곳 1$/.test(one(await btn.innerText().catch(() => ''))), one(await btn.innerText().catch(() => '')))
    if (SHOTS) {
      for (const [uid, nm] of [[P1, 'near'], [P2, 'mid'], [P3, 'far'], [P4, 'none']]) {
        await a.locator(`#att-${uid}`).scrollIntoViewIfNeeded()
        await a.waitForTimeout(350)
        await a.locator(`#att-${uid}`).screenshot({ path: `${SHOTS}/576-${nm}.png` }).catch(() => {})
      }
    }

    // ── 5. 좌표 없는 공고: 판단 줄 없음 · 예전 글만 ──
    await a.goto(`${D}/admin/jobs/${J0}?tab=att&date=${today}`, { waitUntil: 'networkidle' })
    await a.locator(`#att-${P6}`).waitFor({ timeout: 15000 }).catch(() => {})
    ok("좌표 없는 공고: '(약 50,000m로 잡힘)' 예전 그대로 · 판단 줄 없음 · 1명이라 칩 없음", /\(약 50,000m로 잡힘\)/.test(one(await a.locator(`#att-${P6}`).innerText().catch(() => ''))) && (await a.locator('[data-arrive-dist]').count()) === 0 && (await a.locator('#arrive-all').count()) === 0)
    await a.context().close()

    // ── 6. 움직임 줄이기: 줄은 그대로 · 움직임 없음 ──
    const r = await mk(N, { company: C1, reducedMotion: 'reduce' })
    await r.goto(ATT, { waitUntil: 'networkidle' })
    await r.locator(`#att-${P3} [data-arrive-dist]`).waitFor({ timeout: 15000 }).catch(() => {})
    ok('움직임 줄이기: 판단 줄 보임 · 자람·톡 없음', (await r.locator(`#att-${P3} [data-arrive-dist]`).getAttribute('data-arrive-dist').catch(() => '')) === 'far' && (await anim(r.locator(`#att-${P3} [data-arrive-dist] .animate-grow`))).startsWith('none') && (await anim(r.locator(`#att-${P3} [data-arrive-dot]`))).startsWith('none') && (await anim(r.locator('[data-arrive-all-far]'))).startsWith('none'))
    await r.context().close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const j of [J1, J0]) for (const x of ((await rest(`attendance?job_id=eq.${j}`)) ?? [])) await rest(`attendance?id=eq.${x.id}`, 'DELETE').catch(() => {})
    for (const x of ((await rest('messages')) ?? []).filter((m) => !msgsBefore.has(m.id))) await rest(`messages?id=eq.${x.id}`, 'DELETE').catch(() => {})
    for (const x of msgs) await rest(`messages?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of [J1, J0]) await rest(`jobs?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const u of [P1, P2, P3, P4, P5, P6, N, O]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, O]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const x of [C2, C3]) await rest(`companies?id=eq.${x}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch576: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
