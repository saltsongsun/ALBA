// 묶음 642 (정기 개선 2026-12-26 00:35 UTC · KST 12/26 09:35)
// 기능(관리자) · 출퇴근 탭 '서명 안 함' 옆 '알림' — 그 사람 한 명에게만 서명 요청 (문의함 글 + 휴대폰 알림)
//   - 이 회사 앱 서명 공고 · 그 사람이 이 공고 서류를 아직 서명 안 했을 때만 · 같은 사람에게 10분에 한 번 · 기록 nudge.sign
//   - 보낸 뒤 10분은 버튼 대신 '✓ 방금/n분 전 알림' · 그 뒤엔 '다시 알림 · HH:MM'
// 기능(근무자) · 내 근무 서명 줄 아래 '담당자가 서명을 기다려요 · HH:MM' (그 공고 서명 요청 · 24시간 안 · 어제면 '어제 HH:MM')
// 인터랙션 · 방금 보낸 표시 톡 0.25초 · 근무자 줄 10분 안이면 톡 0.25초 + 깜빡이는 점 (움직임 줄이기면 모두 없음) · 360px
// 회사별 자료 분리: 다른 회사 대표·근무자가 직접 불러도 안 감 · 서명할 서류가 없는 사람에게도 안 감
// 가짜 DB 자료만 씀 (실제 DB 안 건드림)
// node scripts/qa/batch642.cjs <default 앱> <default 가짜> <shots>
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
const C2 = '99999999-0000-4000-8000-000000064201'
const M = 'aaaaaaaa-0000-4000-8000-000000064201'
const NOBODY = 'bbbbbbbb-0000-4000-8000-000000064209'
const HEAD = '✍️ 서류 서명 요청'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const hm = (iso) => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(11, 16)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
const call = (p, file, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) })
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || '') }
    },
    { id: idOf(file, name), args },
  ).catch((e) => ({ status: 0, redirect: String(e).slice(0, 80) }))
const asks = async (uid) => ((await rest(`messages?thread_user_id=eq.${uid}`)) ?? []).filter((m) => String(m.body).startsWith(`${HEAD}\n`))
const clearLimit = async () => { for (const u of [W, NOBODY]) await rest(`rate_events?bucket=eq.sign-one:${J}:${u}`, 'DELETE').catch(() => {}) }

;(async () => {
  // 날짜가 바뀌는 순간은 피함 (출퇴근 탭은 그날 0시부터 보낸 글만 봄 · 20분 전 글을 씀)
  for (;;) { const m = kmin(); if (m >= 25 && m <= 1430) break; await wait(20e3) }
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const pending = ((await rest(`signed_docs?job_id=eq.${J}`)) ?? []).filter((d) => d.user_id === W && d.status === 'pending')
  const [jb] = await rest(`jobs?id=eq.${J}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째642', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6421', created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표642', phone: '01064200003', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  await clearLimit()
  const before = (await asks(W)).map((m) => m.id)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const fresh = async () => (await asks(W)).filter((m) => !before.includes(m.id))

  try {
    ok('준비: 이 공고는 앱 서명 · 근무자 서명 안 한 서류 있음', jb?.contract_method === 'app' && pending.length > 0, `${jb?.contract_method} ${pending.length}`)
    ok('준비: 서버 주소를 찾음', !!idOf('admin', 'remindSignOne'))

    // ── 1. 관리자 출퇴근 탭: '서명 안 함' 옆 '알림' ──
    const a = await mk(A)
    await a.goto(`${D}/admin/jobs/${J}?tab=att`, { waitUntil: 'networkidle' })
    const btn = a.locator('[data-att-sign-ask]').first()
    ok("'서명 안 함' 옆에 '알림' 버튼", (await a.locator('[data-att-unsigned]').count()) > 0 && one(await btn.innerText().catch(() => '')) === '알림', one(await btn.innerText().catch(() => '')))
    ok('알림 버튼은 서명 안 한 사람 줄에만 (서명 안 함 칩 수 이하)', (await a.locator('[data-att-sign-ask]').count()) <= (await a.locator('[data-att-unsigned]').count()))
    ok('360px: 옆으로 안 밀림 (알림 버튼)', await noSide(a))
    if (SHOTS) { await btn.scrollIntoViewIfNeeded().catch(() => {}); await a.waitForTimeout(300); await a.screenshot({ path: `${SHOTS}/642-att-ask.png` }) }

    // 누르면: 그 사람에게만 한 건 · 돌아오면 '✓ 방금 알림'
    await btn.locator('button').click()
    const toast = await a.locator('[role=status]', { hasText: '서명 알림을 보냈어요.' }).first().waitFor({ timeout: 15000 }).then(() => true, () => false)
    const sent = await fresh()
    ok("누르면 '서명 알림을 보냈어요.' · 근무자 문의함에 서명 요청 한 건", toast && sent.length === 1, `${toast} ${sent.length}`)
    const m1 = sent[0] ?? {}
    ok('글: 이 공고 · 이 회사 · 관리자가 보냄 · 첫 줄 서명 요청 · 서명 버튼', m1.job_id === J && m1.company_id === C1 && m1.from_admin === true && m1.sender_id === A && String(m1.body).split('\n')[0] === HEAD, JSON.stringify({ j: m1.job_id === J, c: m1.company_id, f: m1.from_admin }))
    ok('글에 공고 이름과 내 근무 탭 이름', String(m1.body).includes(jb.title) && /앱 '.+'에서/.test(String(m1.body)))
    const logs = ((await rest('audit_logs')) ?? []).filter((l) => l.action === 'nudge.sign' && l.target_user_id === W)
    ok('기록: nudge.sign (우리 대표 · 근무자 · 이 회사)', logs.length === 1 && logs[0].actor_id === A && logs[0].company_id === C1, JSON.stringify(logs.map((l) => [l.actor_id === A, l.company_id === C1])))
    ok('돌아오면 그 사람 줄로 (#att-근무자)', new URL(a.url()).hash === `#att-${W}`, a.url())
    const asked = a.locator('[data-att-sign-asked]').first()
    ok("버튼 대신 '✓ 방금 알림' (톡 0.25초)", one(await asked.innerText().catch(() => '')) === '✓ 방금 알림' && (await asked.getAttribute('data-att-sign-asked')) === 'now' && (await anim(asked)).startsWith('pop'), `${one(await asked.innerText().catch(() => ''))} ${await anim(asked)}`)
    ok('보낸 뒤 그 사람 알림 버튼 없음', (await a.locator('[data-att-sign-ask]').count()) === 0)
    ok('360px: 옆으로 안 밀림 (보낸 뒤)', await noSide(a))
    if (SHOTS) { await asked.scrollIntoViewIfNeeded().catch(() => {}); await a.waitForTimeout(400); await a.screenshot({ path: `${SHOTS}/642-att-asked.png` }) }

    // 10분 안에 또 부르면: 막음
    const again = await call(a, 'admin', 'remindSignOne', [J, W, today()])
    ok("10분 안에 또 부르면 '방금 알렸어요' · 글은 그대로 한 건", again.redirect.includes('방금 알렸어요') && (await fresh()).length === 1, again.redirect.slice(0, 80))

    // ── 2. 근무자 내 근무: '담당자가 서명을 기다려요 · HH:MM' ──
    const w = await mk(W)
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const lines = w.locator('[data-sign-asked]')
    const t1 = one(await lines.first().innerText().catch(() => ''))
    ok(`근무자 서명 줄 아래 '담당자가 서명을 기다려요 · ${hm(m1.created_at)}'`, (await lines.count()) >= 1 && t1 === `담당자가 서명을 기다려요 · ${hm(m1.created_at)}`, t1)
    ok("방금 받았으면 'fresh' · 톡 0.25초 · 깜빡이는 점", (await lines.first().getAttribute('data-sign-asked')) === 'fresh' && (await anim(lines.first())).startsWith('pop'), await anim(lines.first()))
    ok('360px: 옆으로 안 밀림 (근무자)', await noSide(w))
    ok('줄은 한 줄 (두 줄로 안 접힘)', await lines.first().evaluate((e) => { const s = e.querySelector('span.truncate') ?? e; return s.getBoundingClientRect().height <= parseFloat(getComputedStyle(s).lineHeight) * 1.5 }))
    if (SHOTS) { await lines.first().scrollIntoViewIfNeeded().catch(() => {}); await w.waitForTimeout(400); await w.screenshot({ path: `${SHOTS}/642-me-asked.png` }) }

    // ── 3. 20분 전에 보낸 것: 관리자 '다시 알림 · HH:MM' · 근무자 톡 없음 ──
    const old = new Date(Date.now() - 20 * 60e3).toISOString()
    await rest(`messages?id=eq.${m1.id}`, 'PATCH', { created_at: old })
    await a.goto(`${D}/admin/jobs/${J}?tab=att`, { waitUntil: 'networkidle' })
    const re = a.locator('[data-att-sign-ask]').first()
    ok(`10분 지나면 '다시 알림 · ${hm(old)}' 버튼`, one(await re.innerText().catch(() => '')) === `다시 알림 · ${hm(old)}`, one(await re.innerText().catch(() => '')))
    ok('360px: 옆으로 안 밀림 (다시 알림)', await noSide(a))
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok("근무자: 10분 지나면 'old' · 톡 없음 · 시각은 그대로", (await lines.first().getAttribute('data-sign-asked')) === 'old' && (await anim(lines.first())).startsWith('none') && one(await lines.first().innerText()) === `담당자가 서명을 기다려요 · ${hm(old)}`, await anim(lines.first()))

    // 하루(24시간) 지난 요청은 근무자 줄 없음 · 관리자는 처음처럼 '알림'
    await rest(`messages?id=eq.${m1.id}`, 'PATCH', { created_at: new Date(Date.now() - 25 * 3600e3).toISOString() })
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('24시간 지난 요청은 근무자 줄 없음', (await w.locator('[data-sign-asked]').count()) === 0)
    await a.goto(`${D}/admin/jobs/${J}?tab=att`, { waitUntil: 'networkidle' })
    // 진짜 DB는 그날 0시 뒤 글만 읽어 '알림' · 가짜 DB는 날짜 조건(gte)을 안 걸러서 그 글이 보임 → 그때는 오늘 시각이 아닌 날짜로 '다시 알림 · M/D(요)'
    const yd = new Date(Date.now() + 9 * 3600e3 - 25 * 3600e3).toISOString().slice(0, 10)
    const ydLabel = `${Number(yd.slice(5, 7))}/${Number(yd.slice(8, 10))}(${'일월화수목금토'[new Date(`${yd}T00:00:00Z`).getUTCDay()]})`
    const prevTxt = one(await a.locator('[data-att-sign-ask]').first().innerText().catch(() => ''))
    ok(`하루 지난 요청은 관리자에게 '알림' 또는 '다시 알림 · ${ydLabel}' (오늘 시각으로 안 보임)`, prevTxt === '알림' || prevTxt === `다시 알림 · ${ydLabel}`, prevTxt)

    // 서명하면: 버튼·줄 없음
    for (const d of pending) await rest(`signed_docs?id=eq.${d.id}`, 'PATCH', { status: 'signed', signed_at: new Date().toISOString() })
    await rest(`messages?id=eq.${m1.id}`, 'PATCH', { created_at: new Date().toISOString() })
    await a.goto(`${D}/admin/jobs/${J}?tab=att`, { waitUntil: 'networkidle' })
    ok('서명하면 알림 버튼·표시 없음', (await a.locator('[data-att-sign-ask], [data-att-sign-asked]').count()) === 0)
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('서명하면 근무자 줄도 없음 (서명 줄이 없으니)', (await w.locator('[data-sign-asked]').count()) === 0)
    await clearLimit()
    const done = await call(a, 'admin', 'remindSignOne', [J, W, today()])
    ok("서명이 끝난 사람에게 직접 불러도 안 감 ('서명할 서류가 없어요.')", done.redirect.includes('서명할 서류가 없어요') && (await fresh()).length === 1, done.redirect.slice(0, 60))
    for (const d of pending) await rest(`signed_docs?id=eq.${d.id}`, 'PATCH', { status: 'pending', signed_at: null })

    // ── 4. 자료 분리 ──
    await clearLimit()
    const mm = await mk(M)
    await mm.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    await call(mm, 'admin', 'remindSignOne', [J, W, today()])
    ok('다른 회사 대표가 우리 근무자 서명 알림을 직접 불러도 안 감', (await fresh()).length === 1)
    await call(w, 'admin', 'remindSignOne', [J, W, today()])
    ok('근무자가 직접 불러도 안 감', (await fresh()).length === 1)
    await call(a, 'admin', 'remindSignOne', [J, NOBODY, today()])
    ok('이 공고 서류가 없는 사람에게는 안 감', (await asks(NOBODY)).length === 0)
    await call(a, 'admin', 'remindSignOne', [J, W, 'not-a-date'])
    ok('날짜가 이상하면 안 감', (await fresh()).length === 1)
    const mlogs = ((await rest('audit_logs')) ?? []).filter((l) => l.action === 'nudge.sign' && l.actor_id !== A)
    ok('다른 사람 이름으로 남은 기록 없음', mlogs.length === 0)
    const r = await mm.goto(`${D}/admin/jobs/${J}?tab=att`, { waitUntil: 'networkidle' })
    const mt = one(await mm.locator('body').innerText().catch(() => ''))
    ok('다른 회사 대표는 우리 출퇴근 탭을 못 봄 (공고 이름·알림 버튼 없음)', (r?.status() === 404 || !mt.includes(jb.title)) && (await mm.locator('[data-att-sign-ask], [data-att-sign-asked], [data-att-unsigned]').count()) === 0, `${r?.status()} ${mt.includes(jb.title)}`)
    // 대조: 우리 대표는 됨
    await clearLimit()
    await call(a, 'admin', 'remindSignOne', [J, W, today()])
    ok('대조: 같은 방법으로 우리 대표는 보내짐', (await fresh()).length === 2)

    // ── 5. 움직임 줄이기 ──
    const ra = await mk(A, { reducedMotion: 'reduce' })
    await ra.goto(`${D}/admin/jobs/${J}?tab=att`, { waitUntil: 'networkidle' })
    const ras = ra.locator('[data-att-sign-asked="now"]').first()
    ok("움직임 줄이기: '✓ 방금 알림' 톡 없음", (await ras.count()) === 1 && (await anim(ras)).startsWith('none'), await anim(ras))
    const rw = await mk(W, { reducedMotion: 'reduce' })
    await rw.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const rl = rw.locator('[data-sign-asked="fresh"]').first()
    const dot = rl.locator('span[aria-hidden]').first()
    ok('움직임 줄이기: 근무자 줄 톡 없음 · 깜빡이는 점 없음', (await rl.count()) === 1 && (await anim(rl)).startsWith('none') && (await dot.evaluate((e) => getComputedStyle(e).display === 'none' || getComputedStyle(e).animationName === 'none').catch(() => true)), `${await anim(rl)}`)
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const m of await asks(W)) if (!before.includes(m.id)) await rest(`messages?id=eq.${m.id}`, 'DELETE').catch(() => {})
    for (const d of pending) await rest(`signed_docs?id=eq.${d.id}`, 'PATCH', { status: 'pending', signed_at: null }).catch(() => {})
    await clearLimit()
    for (const l of ((await rest('audit_logs')) ?? []).filter((x) => x.action === 'nudge.sign')) await rest(`audit_logs?id=eq.${l.id}`, 'DELETE').catch(() => {})
    await rest(`company_members?user_id=eq.${M}`, 'DELETE').catch(() => {})
    await rest(`users?id=eq.${M}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch642: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
