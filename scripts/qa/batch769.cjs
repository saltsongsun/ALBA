// ✏️ 정기 개선 2027-01-02 17:35 새 파일
// 기능(관리자 현장 운영) · 근무자 상세 '서류' 칸 서명 대기 줄 오른쪽 '알림' — 그 사람에게 바로 서명 요청 (출퇴근 탭 '알림'과 같은 서버 · 이 회사 공고·서류만 · 10분에 한 번)
// 디자인 · 접힌 '서류' 요약 '대기 n건'만 주황 굵게 · 0건 쪽 흐리게 (글은 그대로) · '✓ 방금 알림' 톡 0.25초 (움직임 줄이기면 없음)
// 다른 회사 관리자·위조 회사 쿠키는 버튼 없음 + 직접 불러도 막힘 · 360px 옆으로 넘침 없음
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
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
const HEAD = '✍️ 서류 서명 요청'
const C2 = '99999999-0000-4000-8000-000000007691' // 둘째769 (다른 회사)
const K = 'aaaaaaaa-0000-4000-8000-000000007691' // 둘째769만 맡은 관리자
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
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
const signMsgs = async () => ((await rest(`messages?thread_user_id=eq.${W}`)) ?? []).filter((m) => String(m.body).startsWith(`${HEAD}\n`))
const clearLimit = () => rest(`rate_events?bucket=eq.sign-one:${J}:${W}`, 'DELETE').catch(() => {})
const signLogs = async () => ((await rest('audit_logs')) ?? []).filter((l) => l.action === 'nudge.sign' && l.target_user_id === W)

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [jb] = await rest(`jobs?id=eq.${J}`)
  const pending = ((await rest(`signed_docs?job_id=eq.${J}`)) ?? []).filter((d) => d.user_id === W && d.status === 'pending')
  // 예전 테스트가 10분 안에 보낸 서명 요청이 있으면 버튼 대신 '✓ n분 전'이 보이므로 잠시 한 시간 전으로 옮겨 둠 (끝나면 되돌림)
  const oldMsgs = await signMsgs()
  const moved = []
  for (const m of oldMsgs) if (Date.now() - Date.parse(m.created_at) < 11 * 60e3) { moved.push([m.id, m.created_at]); await rest(`messages?id=eq.${m.id}`, 'PATCH', { created_at: at }) }
  const beforeIds = new Set(oldMsgs.map((m) => m.id))
  const beforeLogs = new Set((await signLogs()).map((l) => l.id))
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째769', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ7691', created_at: at })
  await rest('users', 'POST', { ...ua, id: K, name: '둘째관리769', phone: null, is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: K, role: 'owner', created_at: at })
  await clearLimit()
  const fresh = async () => (await signMsgs()).filter((m) => !beforeIds.has(m.id))

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, co, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, { name: 'hw_company', value: co, url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const URL_W = `${D}/admin/workers/${W}`

  try {
    ok('준비: 앱 서명 공고 · 근무자 서명 대기 서류 있음 · 서버 주소', jb?.contract_method === 'app' && pending.length > 0 && !!idOf('admin', 'remindSignOne'), `${jb?.contract_method} ${pending.length}`)

    // ── 1. 접힌 '서류' 요약: 글은 그대로 · 대기만 주황 굵게 ──
    const a = await mk(A, C1)
    await a.goto(URL_W, { waitUntil: 'networkidle' })
    const sum = a.locator('#worker-docs summary')
    const sumT = one(await sum.innerText().catch(() => ''))
    ok("요약 글 '서명 n건 · 대기 1건' (예전 글 그대로)", /서명 \d+건 · 대기 1건/.test(sumT), sumT)
    const wait = a.locator('[data-worker-docs-wait]')
    const wc = await wait.evaluate((e) => [getComputedStyle(e).fontWeight, getComputedStyle(e).color]).catch(() => ['?', '?'])
    ok("'대기 1건'만 굵게 주황 (data-worker-docs-wait)", (await wait.count()) === 1 && one(await wait.innerText()) === '대기 1건' && Number(wc[0]) >= 600 && wc[1] !== 'rgb(0, 0, 0)', wc.join(' '))

    // ── 2. 펼치면 서명 대기 줄 오른쪽 '알림' ──
    await a.goto(`${URL_W}#worker-docs`, { waitUntil: 'networkidle' })
    await a.waitForTimeout(500)
    ok('#worker-docs 로 오면 서류 칸이 열림', await a.locator('#worker-docs').evaluate((e) => e.open).catch(() => false))
    const askF = a.locator('[data-worker-sign-ask]')
    const askB = askF.first().locator('button')
    ok("서명 대기 줄 오른쪽에 '알림' 버튼 (공고마다 하나)", (await askF.count()) === 1 && one(await askB.innerText().catch(() => '')) === '알림', `${await askF.count()} ${one(await askB.innerText().catch(() => ''))}`)
    ok('줄 안 서류 링크는 그대로 (대기 링크 1개)', (await a.locator('#worker-docs a[href^="/docs/"]', { hasText: '대기' }).count()) === 1)
    const box = await askB.boundingBox().catch(() => null)
    ok('360px: 버튼이 화면 안 · 옆으로 안 밀림', !!box && box.x + box.width <= 360 && (await noSide(a)), JSON.stringify(box && { r: Math.round(box.x + box.width), h: Math.round(box.height) }))
    const rowH = await a.locator('[data-worker-doc-row]').first().evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => 0)
    ok('줄 높이는 한 줄 서류 줄과 비슷 (버튼 때문에 늘지 않음)', rowH > 0 && rowH <= 80, String(rowH))
    if (SHOTS) { await askF.first().scrollIntoViewIfNeeded().catch(() => {}); await a.waitForTimeout(300); await a.locator('#worker-docs').screenshot({ path: `${SHOTS}/769-docs-ask.png` }) }

    // ── 3. 누르면: 그 사람에게 한 건 · 이 화면 서류 칸으로 돌아옴 · '✓ 방금 알림' ──
    await askB.click()
    await a.waitForURL((u) => u.pathname === `/admin/workers/${W}` && u.hash === '#worker-docs' && u.search.includes('m='), { timeout: 15000 }).catch(() => {})
    const toast = await a.locator('[role=status]', { hasText: '서명 알림을 보냈어요.' }).first().waitFor({ timeout: 15000 }).then(() => true, () => false)
    const sent = await fresh()
    ok("누르면 '서명 알림을 보냈어요.' · 근무자 문의함에 한 건", toast && sent.length === 1, `${toast} ${sent.length}`)
    const m1 = sent[0] ?? {}
    ok('글: 이 공고 · 이 회사 · 관리자가 보냄 · 첫 줄 서명 요청', m1.job_id === J && m1.company_id === C1 && m1.from_admin === true && m1.sender_id === A && String(m1.body).split('\n')[0] === HEAD)
    const logs = (await signLogs()).filter((l) => !beforeLogs.has(l.id))
    ok('기록: nudge.sign (우리 대표 · 근무자 · 이 회사)', logs.length === 1 && logs[0].actor_id === A && logs[0].company_id === C1, String(logs.length))
    const u1 = new URL(a.url())
    ok('돌아오는 곳: 근무자 상세 서류 칸 (#worker-docs)', u1.pathname === `/admin/workers/${W}` && u1.hash === '#worker-docs', u1.pathname + u1.hash)
    await a.waitForTimeout(400)
    ok('돌아와도 서류 칸이 열려 있음', await a.locator('#worker-docs').evaluate((e) => e.open).catch(() => false))
    const asked = a.locator('[data-worker-sign-asked]').first()
    ok("버튼 대신 '✓ 방금 알림' (톡 0.25초)", one(await asked.innerText().catch(() => '')) === '✓ 방금 알림' && (await anim(asked)).startsWith('pop') && (await anim(asked)).includes('0.25s'), `${one(await asked.innerText().catch(() => ''))} ${await anim(asked)}`)
    ok('보낸 뒤 알림 버튼 없음 · 360px 옆으로 안 밀림', (await askF.count()) === 0 && (await noSide(a)))
    if (SHOTS) { await asked.scrollIntoViewIfNeeded().catch(() => {}); await a.waitForTimeout(400); await a.locator('#worker-docs').screenshot({ path: `${SHOTS}/769-docs-asked.png` }) }

    // ── 4. 10분 제한 · 예전 세 칸 호출(출퇴근 탭)은 예전 자리로 · 이상한 넷째 칸은 무시 ──
    const again = await call(a, 'admin', 'remindSignOne', [J, W, today(), 'worker'])
    ok("10분 안에 또 부르면 '방금 알렸어요' · 근무자 상세로 · 글은 그대로 한 건", again.redirect.includes('방금 알렸어요') && again.redirect.startsWith(`/admin/workers/${W}`) && (await fresh()).length === 1, again.redirect.slice(0, 70))
    const old3 = await call(a, 'admin', 'remindSignOne', [J, W, today()])
    ok('세 칸만 부르면 예전처럼 출퇴근 탭 그 사람 줄로', old3.redirect.startsWith(`/admin/jobs/${J}?tab=att`) && old3.redirect.includes(`#att-${W}`), old3.redirect.slice(-50))
    const odd = await call(a, 'admin', 'remindSignOne', [J, W, today(), 'https://evil.example/x'])
    ok('넷째 칸이 worker가 아니면 예전 자리로 (다른 주소로 안 감)', odd.redirect.startsWith(`/admin/jobs/${J}?tab=att`), odd.redirect.slice(0, 60))

    // ── 5. 10분 지나면 '다시 알림 · HH:MM' ──
    const back11 = new Date(Date.now() - 11 * 60e3).toISOString()
    await rest(`messages?id=eq.${m1.id}`, 'PATCH', { created_at: back11 })
    // 알림 글(?m=)이 주소에서 지워지면 같은 주소+# 이동은 새로 안 불러옴 → 빈 화면 거쳐 새로 열기
    await a.goto('about:blank')
    await a.goto(`${URL_W}#worker-docs`, { waitUntil: 'networkidle' })
    const againT = one(await a.locator('[data-worker-sign-ask] button').first().innerText().catch(() => ''))
    ok(`10분 지나면 '다시 알림 · ${hm(back11)}'`, againT === `다시 알림 · ${hm(back11)}`, againT || one(await a.locator('#worker-docs').innerText().catch(() => '')).slice(0, 120) + ' / ' + JSON.stringify(((await rest(`messages?id=eq.${m1.id}`)) ?? [])[0]?.created_at))
    ok('360px: 다시 알림 버튼도 옆으로 안 밀림', await noSide(a))
    await rest(`messages?id=eq.${m1.id}`, 'PATCH', { created_at: m1.created_at })

    // ── 6. 움직임 줄이기: 톡 없음 ──
    const r = await mk(A, C1, { reducedMotion: 'reduce' })
    await r.goto(`${URL_W}#worker-docs`, { waitUntil: 'networkidle' })
    const ra = await anim(r.locator('[data-worker-sign-asked]').first())
    ok("움직임 줄이기: '✓ 방금 알림' 톡 없음", ra.startsWith('none') || /^\S+ (0\.01ms|1e-05s|0s)/.test(ra), ra)
    await r.context().close()

    // ── 7. 다른 회사 관리자 (둘째769만 맡음) · 위조 회사 쿠키 ──
    await clearLimit()
    const n0 = (await fresh()).length
    for (const [label, co] of [['다른 회사 관리자', C2], ['위조 쿠키(hw_company=우리 회사)', C1]]) {
      const k = await mk(K, co)
      await k.goto(`${URL_W}#worker-docs`, { waitUntil: 'networkidle' })
      ok(`${label}: 근무자 상세에 '알림' 버튼 없음`, (await k.locator('[data-worker-sign-ask]').count()) === 0 && (await k.locator('[data-worker-sign-asked]').count()) === 0)
      const forged = await call(k, 'admin', 'remindSignOne', [J, W, today(), 'worker'])
      ok(`${label}: 직접 불러도 막힘 (글 안 감)`, !forged.redirect.includes('서명 알림을 보냈어요') && (await fresh()).length === n0, `${forged.status} ${forged.redirect.slice(0, 50)}`)
      await k.context().close()
    }
    const logs2 = (await signLogs()).filter((l) => !beforeLogs.has(l.id))
    ok('다른 회사 쪽 기록 없음 (nudge.sign 그대로 1건)', logs2.length === 1, String(logs2.length))

    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 2).join(' | '))
    await a.context().close()
  } catch (e) {
    ok('예외 없이 끝남', false, String(e).slice(0, 200))
  } finally {
    await b.close()
    // 뒷정리: 이번에 보낸 글·기록·10분 제한 지움 · 옮겨 둔 예전 글 시각 되돌림 · 둘째769 지움
    for (const m of await fresh()) await rest(`messages?id=eq.${m.id}`, 'DELETE').catch(() => {})
    for (const l of (await signLogs()).filter((x) => !beforeLogs.has(x.id))) await rest(`audit_logs?id=eq.${l.id}`, 'DELETE').catch(() => {})
    for (const [id, c] of moved) await rest(`messages?id=eq.${id}`, 'PATCH', { created_at: c }).catch(() => {})
    await clearLimit()
    await rest(`company_members?company_id=eq.${C2}&user_id=eq.${K}`, 'DELETE').catch(() => {})
    await rest(`users?id=eq.${K}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
    const left = (await fresh()).length + (await signLogs()).filter((x) => !beforeLogs.has(x.id)).length + ((await rest(`companies?id=eq.${C2}`)) || []).length
    ok('뒷정리 끝 (남은 글·기록·회사 없음)', left === 0, String(left))
  }
  console.log(`\n${fails ? `FAILED ${fails}` : 'ALL PASS'}`)
  process.exit(fails ? 1 : 0)
})()
