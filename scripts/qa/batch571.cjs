// ✏️ 묶음 571 (정기 개선 2026-12-15 12:35 KST) — 새 파일
// 기능 · 근무자 '내 근무' 출근 확인 요청 기다리는 상자 (components/worker.tsx ClockPanel · app/(site)/me/page.tsx)
//   머리 줄 오른쪽에 '방금' / 'n분째' (30초마다 바뀜 · 10분 넘으면 주황 — 담당자 화면 'n분째 기다려요'와 같은 기준)
//   10분 넘으면 '오래 걸리면 현장 담당(회사 담당)에게 전화해 주세요 ↑' → 같은 카드의 연락처 줄(#contact-공고)로 · 내려앉으면 테두리 한 번
//   연락처 줄이 없으면(현장 담당·회사 문의 번호 없음) 안내도 없음
// 기능 · 담당자가 출근 확인 요청을 승인해 시작된 근무 → '✓ 담당자 확인 · 출근 확인 요청한 시각으로 시작했어요'
//   이 휴대폰에서 기다리던 화면을 봤으면 축하 효과 한 번 (다시 열면 없음) · 앱으로 시작한 근무·담당자가 시각을 고친 근무엔 없음
// 디자인 · 칩·안내·줄 톡 0.25초 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// 자료 분리: 다른 사람의 요청·승인 기록은 내 화면에 안 보임
// node scripts/qa/batch571.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5710000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2)
const P = Array.from({ length: 11 }, (_, i) => id('bbbbbbbb', i + 1)) // P[1]..P[10]
const NAME = Object.fromEntries(P.map((u, i) => [u, `기다림${i}571`]))
const [JM, JC, JN] = [1, 2, 3].map((n) => id('cccccccc', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const midnight = Date.parse(kst(today, '00:00'))
// 오늘 0시 직후에 돌려도 '오늘' 글이 되게 (자정 바로 뒤면 0시 넘어서부터 차례로)
const ago = (min) => new Date(Math.max(Date.now() - min * 60e3, midnight + (60 - min) * 1000 + 60e3)).toISOString()
const hm = (iso) => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(11, 16)
const minsOf = (iso) => Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60e3))
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
const call = (p, file, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) })
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || '') }
    },
    { id: idOf(file, name), args },
  )

;(async () => {
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw

  // ── 준비: C1(문의 번호 있음) · C2(문의 번호 없음) ──
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '번호없는회사571', contact_name: null, contact_phone: null, company_phone: null, verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('company_members', 'POST', { company_id: C2, user_id: A, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const [n, uid] of P.entries()) if (n > 0) await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `010571000${String(n).padStart(2, '0')}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 12, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], gps_required: false, created_at: at }
  const mkJob = (jid, co, coName, title, mgr) =>
    rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: coName }, title, created_by: A, status: 'open', start_date: today, end_date: today, start_time: '00:00:00', end_time: '23:59:00', manager_name: mgr ? '김현장' : null, manager_phone: mgr })
  await mkJob(JM, C1, c1.company_name, '현장담당 있음571', '01057109999')
  await mkJob(JC, C1, c1.company_name, '회사담당만571', null)
  await mkJob(JN, C2, '번호없는회사571', '연락처 없음571', null)
  const full = {}
  for (const j of [JM, JC, JN]) full[j] = (await rest(`jobs?id=eq.${j}`))[0]
  const coOf = { [JM]: C1, [JC]: C1, [JN]: C2 }
  const jobOf = { [P[1]]: JM, [P[2]]: JM, [P[3]]: JC, [P[4]]: JN, [P[5]]: JM, [P[6]]: JM, [P[7]]: JM, [P[8]]: JM, [P[9]]: JM, [P[10]]: JM }
  let an = 0
  for (const [uid, job] of Object.entries(jobOf))
    await rest('applications', 'POST', { id: id('eeeeeeee', ++an), company_id: coOf[job], job_id: job, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[job], user: { id: uid, name: NAME[uid], phone: '0105710000', photo_at: null, member_type: 'worker' } })
  // 출근 확인 요청 (근무자가 보낸 것 · requestClockIn과 같은 모양)
  let mn = 0
  const say = async (uid, created_at) => {
    const job = jobOf[uid]
    await rest('messages', 'POST', { id: id('ffffffff', ++mn), thread_user_id: uid, sender_id: uid, from_admin: false, company_id: coOf[job], job_id: job, body: `📍 출근 확인 요청\n${full[job].title} · ${hm(created_at)}에 현장에 도착했는데 위치 확인이 안 돼요 (행사장에서 약 300m로 잡힘)`, read_at: null, created_at, job: null, sender: { name: NAME[uid] }, user: { id: uid, name: NAME[uid], phone: '01057100099' } })
    return created_at
  }
  let tn = 0
  const att = (uid, clock_in, extra) =>
    rest('attendance', 'POST', {
      id: id('dddddddd', ++tn), company_id: coOf[jobOf[uid]], job_id: jobOf[uid], user_id: uid, work_date: today, clock_in, clock_out: null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: false, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null, job: full[jobOf[uid]], ...extra,
    })
  const sent = {}
  sent[1] = await say(P[1], ago(15)) // 15분째 · 주황 · 현장 담당 안내
  sent[2] = await say(P[2], ago(3)) // 3분째 · 안내 없음
  sent[3] = await say(P[3], ago(12)) // 회사 담당 안내
  sent[4] = await say(P[4], ago(25)) // 연락처 줄 없음 → 안내 없음
  sent[5] = await say(P[5], ago(6)) // 기다림 → 담당자 승인 → 효과
  sent[10] = await say(P[10], new Date(Date.now() - 20e3).toISOString()) // 방금
  const okNote = (iso) => `위치 확인 실패 · ${hm(iso)} 출근 확인 요청 승인`
  const in6 = ago(40)
  await att(P[6], in6, { source: 'admin', note: okNote(in6) }) // 승인으로 시작 · 이 휴대폰에서 기다린 적 없음 → 줄만
  await att(P[7], ago(30)) // 앱으로 시작 → 줄 없음
  const in8 = ago(50)
  await att(P[8], in8, { source: 'admin', note: okNote(in8), adj_in: new Date(Date.parse(in8) - 20 * 60e3).toISOString() }) // 담당자가 시각을 고침 → '담당자가 고침' 줄만

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion, clock } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => {
      try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); localStorage.setItem('install-later', String(Date.now())) } catch {}
      // 축하 효과(.burst)가 잠깐이라도 생겼는지 (1.5초 뒤 사라짐)
      window.__burst = 0
      new MutationObserver(() => { if (document.querySelector('.burst')) window.__burst++ }).observe(document, { childList: true, subtree: true })
    })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    if (clock) await p.clock.install({ time: new Date() })
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const goMe = async (p) => {
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await p.locator('[data-arrive-wait], [data-arrive-ok], [data-clock-panel], main').first().waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(400)
  }
  const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
  const chipOf = async (p) => {
    const c = p.locator('[data-arrive-wait-min]').first()
    return { c, n: Number(await c.getAttribute('data-arrive-wait-min').catch(() => 'NaN')), text: one(await c.innerText().catch(() => '')), cls: (await c.getAttribute('class').catch(() => '')) ?? '' }
  }

  try {
    ok('점검 준비: 서버 주소를 찾음', !!idOf('admin', 'approveArrival'))

    // ── 1. 15분째 · 주황 · 현장 담당 안내 → 연락처 줄로 ──
    const p1 = await mk(P[1])
    await goMe(p1)
    const box1 = p1.locator('[data-arrive-wait]').first()
    ok('기다리는 상자가 보임', (await box1.count()) === 1)
    const c1x = await chipOf(p1)
    const e1 = minsOf(sent[1])
    ok(`머리 줄 오른쪽 '${e1}분째' (요청 ${hm(sent[1])})`, (c1x.n === e1 || c1x.n === e1 - 1) && c1x.text === `${c1x.n}분째`, JSON.stringify([c1x.n, c1x.text]))
    ok(e1 >= 10 ? '10분 넘음 → 주황' : '(자정 직후) 10분 전 → 흰 바탕', e1 >= 10 ? /bg-amber-100/.test(c1x.cls) : /bg-white/.test(c1x.cls), c1x.cls.slice(-60))
    ok('칩 톡 나타남 (pop · 0.25초)', /^pop 0\.25s/.test(await anim(c1x.c)), await anim(c1x.c))
    ok('원래 문구 그대로 (HH:MM 출근 확인 요청함 · 담당자가 확인하면…)', one(await box1.innerText()).includes(`${hm(sent[1])} 출근 확인 요청함`) && one(await box1.innerText()).includes('담당자가 확인하면 요청한 시각으로 출근 처리되고'))
    ok('머리 줄 한 줄 (360px)', await box1.locator('p').first().evaluate((el) => el.getBoundingClientRect().height < 32).catch(() => false))
    const help1 = p1.locator('[data-arrive-wait-help]')
    if (e1 >= 10) {
      ok("'오래 걸리면 현장 담당에게 전화해 주세요 ↑'", one(await help1.innerText().catch(() => '')) === '오래 걸리면 현장 담당에게 전화해 주세요 ↑', one(await help1.innerText().catch(() => '')))
      ok('안내는 같은 카드 연락처 줄로 (#contact-공고)', (await help1.getAttribute('href').catch(() => null)) === `#contact-${JM}`)
      ok('연락처 줄이 있고 전화 버튼은 거기 그대로', (await p1.locator(`#contact-${JM}`).count()) === 1 && (await p1.locator(`#contact-${JM} a[href^="tel:"]`).count()) >= 1)
      ok('전화 버튼을 새로 만들지 않음 (상자 안에 tel 링크 없음)', (await box1.locator('a[href^="tel:"]').count()) === 0)
      if (SHOTS) await box1.screenshot({ path: `${SHOTS}/571-wait-15.png` }).catch(() => {})
      await help1.click()
      await p1.waitForTimeout(450)
      ok('누르면 주소 #contact-공고', new URL(p1.url()).hash === `#contact-${JM}`, p1.url())
      const land = await p1.locator(`#contact-${JM}`).evaluate((el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: innerHeight, a: getComputedStyle(el).animationName, t: el.matches(':target') } })
      ok('연락처 줄이 화면 안으로 · :target', land.t && land.top >= 0 && land.bottom <= land.h, JSON.stringify(land))
      ok('내려앉으면 테두리 한 번 (flash-ring)', land.a === 'flash-ring', land.a)
      if (SHOTS) await p1.screenshot({ path: `${SHOTS}/571-contact-land.png` }).catch(() => {})
    }
    ok('360px 옆으로 안 밀림 (기다림)', await noSide(p1))

    // ── 2. 3분째 · 흰 바탕 · 안내 없음 ──
    const p2 = await mk(P[2])
    await goMe(p2)
    const c2x = await chipOf(p2)
    const e2 = minsOf(sent[2])
    ok(`'${e2}분째' 흰 바탕`, (c2x.n === e2 || c2x.n === e2 - 1) && c2x.text === `${c2x.n}분째` && /bg-white/.test(c2x.cls), JSON.stringify([c2x.n, c2x.text]))
    ok('10분 전이면 전화 안내 없음', (await p2.locator('[data-arrive-wait-help]').count()) === 0)

    // ── 3. 방금 ──
    const p10 = await mk(P[10])
    await goMe(p10)
    const c10 = await chipOf(p10)
    ok("1분 안이면 '방금'", c10.n === 0 && c10.text === '방금', JSON.stringify([c10.n, c10.text]))
    if (SHOTS) await p10.locator('[data-arrive-wait]').first().screenshot({ path: `${SHOTS}/571-wait-now.png` }).catch(() => {})

    // ── 4. 시간이 지나면 저절로 바뀜 (30초마다 · 시계를 10분 앞으로) ──
    const pc = await mk(P[2], { clock: true })
    await goMe(pc)
    const before = (await chipOf(pc)).n
    await pc.clock.fastForward('10:00')
    await pc.waitForTimeout(500)
    const after = await chipOf(pc)
    ok(`10분 뒤 '${before + 10}분째'로 바뀜 · 주황`, after.n >= before + 9 && after.n <= before + 11 && /bg-amber-100/.test(after.cls), JSON.stringify([before, after.n, after.text]))
    ok('그때 전화 안내가 나타남 (현장 담당)', /현장 담당에게 전화해 주세요/.test(one(await pc.locator('[data-arrive-wait-help]').innerText().catch(() => ''))))

    // ── 5. 회사 담당 · 연락처 없음 ──
    const p3 = await mk(P[3])
    await goMe(p3)
    if (minsOf(sent[3]) >= 10) {
      ok("현장 담당 번호가 없으면 '회사 담당에게 전화해 주세요'", one(await p3.locator('[data-arrive-wait-help]').innerText().catch(() => '')) === '오래 걸리면 회사 담당에게 전화해 주세요 ↑')
      ok('회사 담당 연락처 줄이 그 자리', (await p3.locator(`#contact-${JC} [data-today-contact="company"]`).count()) === 1)
    }
    const p4 = await mk(P[4])
    await goMe(p4)
    const c4 = await chipOf(p4)
    ok('연락처가 없는 공고도 칩은 보임', c4.n >= 0 && /분째|방금/.test(c4.text), JSON.stringify([c4.n, c4.text]))
    ok('연락처 줄이 없으면 전화 안내도 없음', (await p4.locator('[data-arrive-wait-help]').count()) === 0 && (await p4.locator(`#contact-${JN} [data-today-contact]`).count()) === 0)

    // ── 6. 기다리던 화면 → 담당자 승인 → '✓ 담당자 확인' + 효과 한 번 ──
    const p5 = await mk(P[5])
    await goMe(p5)
    ok('승인 전: 기다리는 상자', (await p5.locator('[data-arrive-wait]').count()) === 1)
    ok('기다린 표시를 이 휴대폰에 남김 (sessionStorage)', (await p5.evaluate((k) => sessionStorage.getItem(k), `arrive-wait:${JM}:${today}`)) === '1')
    const adm = await (async () => {
      const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, locale: 'ko-KR' })
      await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'hw_company', value: C1, url: D }])
      const p = await ctx.newPage()
      p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
      return p
    })()
    await adm.goto(`${D}/admin/jobs/${JM}?tab=att&date=${today}`, { waitUntil: 'networkidle' })
    const r = await call(adm, 'admin', 'approveArrival', [JM, P[5], today])
    ok('담당자 승인 (출근 처리)', /출근으로 처리했어요/.test(r.redirect), r.redirect.slice(0, 120))
    const rec5 = ((await rest(`attendance?user_id=eq.${P[5]}`)) ?? []).filter((x) => x.work_date === today)
    ok('기록: 요청 시각 · source admin · 승인 메모', rec5.length === 1 && rec5[0].clock_in === sent[5] && rec5[0].source === 'admin' && /출근 확인 요청 승인/.test(rec5[0].note ?? ''), JSON.stringify(rec5.map((x) => [x.clock_in, x.source, x.note])))
    await p5.reload({ waitUntil: 'networkidle' })
    const line5 = p5.locator('[data-arrive-ok]')
    await line5.waitFor({ timeout: 10000 }).catch(() => {})
    ok("근무 중 화면에 '✓ 담당자 확인 출근 확인 요청한 시각으로 시작했어요'", one(await line5.innerText().catch(() => '')) === '✓ 담당자 확인 출근 확인 요청한 시각으로 시작했어요', one(await line5.innerText().catch(() => '')))
    ok('기다리는 상자는 사라짐', (await p5.locator('[data-arrive-wait]').count()) === 0)
    ok('기다리던 화면이었으니 축하 효과 한 번', (await p5.evaluate(() => window.__burst)) > 0)
    ok('줄 톡 나타남 (pop · 0.25초)', /^pop 0\.25s/.test(await anim(line5)), await anim(line5))
    ok('표시는 지움 (다시 열면 효과 없음)', (await p5.evaluate((k) => sessionStorage.getItem(k), `arrive-wait:${JM}:${today}`)) === null)
    ok('360px 옆으로 안 밀림 (근무 중)', await noSide(p5))
    if (SHOTS) await p5.locator('[data-arrive-ok]').first().evaluate((el) => el.scrollIntoView({ block: 'center' })).catch(() => {})
    if (SHOTS) await p5.screenshot({ path: `${SHOTS}/571-ok-line.png` }).catch(() => {})
    await p5.reload({ waitUntil: 'networkidle' })
    await p5.waitForTimeout(600)
    ok('다시 열면: 줄은 그대로 · 효과 없음', (await p5.locator('[data-arrive-ok]').count()) === 1 && (await p5.evaluate(() => window.__burst)) === 0)

    // ── 7. 승인으로 시작했지만 이 휴대폰에서 기다린 적 없음 → 줄만 ──
    const p6 = await mk(P[6])
    await goMe(p6)
    ok('줄은 보임', (await p6.locator('[data-arrive-ok]').count()) === 1)
    ok('효과는 없음 (기다린 화면을 안 봄)', (await p6.evaluate(() => window.__burst)) === 0)

    // ── 8. 앱으로 시작 · 담당자가 시각을 고침 → 줄 없음 ──
    const p7 = await mk(P[7])
    await goMe(p7)
    ok('앱으로 시작한 근무엔 줄 없음', (await p7.locator('[data-arrive-ok]').count()) === 0 && (await p7.locator('[data-clock-panel], button:has-text("근무 종료")').count()) >= 1)
    const p8 = await mk(P[8])
    await goMe(p8)
    ok("담당자가 시각을 고쳤으면 '담당자가 고침' 줄만 (✓ 담당자 확인 없음)", (await p8.locator('[data-arrive-ok]').count()) === 0 && /담당자가 고침/.test(one(await p8.locator('main').innerText().catch(() => ''))))

    // ── 9. 자료 분리: 같은 공고의 다른 사람 요청·승인 기록은 안 보임 ──
    const p9 = await mk(P[9])
    await goMe(p9)
    ok('남의 출근 확인 요청 → 내 화면에 기다리는 상자 없음', (await p9.locator('[data-arrive-wait]').count()) === 0)
    ok('남의 승인 기록 → 내 화면에 ✓ 담당자 확인 없음', (await p9.locator('[data-arrive-ok]').count()) === 0)
    ok('내 화면엔 남의 이름 없음', !/기다림[15678]571/.test(one(await p9.locator('main').innerText().catch(() => ''))))

    // ── 10. 움직임 줄이기 ──
    const pr = await mk(P[1], { reducedMotion: 'reduce' })
    await goMe(pr)
    const cr = await chipOf(pr)
    ok('움직임 줄이기: 칩 움직임 없음', /^none/.test(await anim(cr.c)), await anim(cr.c))
    if (minsOf(sent[1]) >= 10) ok('움직임 줄이기: 안내 움직임 없음', /^none/.test(await anim(pr.locator('[data-arrive-wait-help]'))), await anim(pr.locator('[data-arrive-wait-help]')))
    const pr6 = await mk(P[6], { reducedMotion: 'reduce' })
    await goMe(pr6)
    ok('움직임 줄이기: ✓ 줄 움직임 없음', /^none/.test(await anim(pr6.locator('[data-arrive-ok]'))), await anim(pr6.locator('[data-arrive-ok]')))

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    console.error(e)
    fails++
  }
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
