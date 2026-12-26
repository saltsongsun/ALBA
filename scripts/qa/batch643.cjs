// 묶음 643 (정기 개선 2026-12-26 04:35 UTC · KST 12/26 13:35)
// 기능(근무자) · 홈 맨 위 '오늘 근무' 카드가 '서명 →'일 때 '담당자가 기다려요 · HH:MM' (어제면 '어제 HH:MM')
//   - 내 문의함 · 그 공고 · 그 공고 회사 · 담당자가 보낸 '✍️ 서류 서명 요청' · 24시간 안 가장 최근 것 · 서명 끝나면 없음
// 기능(관리자) · 공고 서류 탭 '서명 완료 n / m건' 아래 '+n건 새로 서명 · 이름' (이 휴대폰으로 지난번 본 뒤 새로 서명한 서류)
//   - 회사·공고마다 따로 기억 (서류 번호만 저장) · 처음 보면 표시 없음 · 한 번 보면 다음엔 없음 · 줄어들면 없음
// 인터랙션 · 근무자 줄 10분 안이면 톡 0.25초 + 깜빡이는 점 · 관리자 칩 톡 0.25초 · 줄 0.25초 올라옴 · 막대 0.3초 (지난 칸 → 지금 칸 또는 테두리 한 번)
//   움직임 줄이기면 모두 없음 · 360px 옆으로 안 밀림 · 한 줄
// 회사별 자료 분리: 다른 회사 이름으로 온 글·다른 공고 글·근무자가 보낸 글은 안 보임 · 다른 회사 대표는 서류 탭 못 봄
// 가짜 DB 자료만 씀 (실제 DB 안 건드림)
// node scripts/qa/batch643.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')
const crypto = require('node:crypto')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-000000064301'
const M = 'aaaaaaaa-0000-4000-8000-000000064301'
const J2 = 'cccccccc-0000-4000-8000-000000064309'
const HEAD = '✍️ 서류 서명 요청'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const kday = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10)
const hm = (iso) => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(11, 16)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const oneLine = (loc) => loc.evaluate((e) => { const s = e.querySelector('.truncate') ?? e; return s.getBoundingClientRect().height <= parseFloat(getComputedStyle(s).lineHeight) * 1.5 }).catch(() => false)
const mine = []
const post = async (o) => { const id = crypto.randomUUID(); mine.push(id); await rest('messages', 'POST', { id, thread_user_id: W, company_id: C1, job_id: J, from_admin: true, sender_id: A, body: `${HEAD}\n'테스트 643' 서류에 서명해 주세요.`, read_at: null, created_at: new Date().toISOString(), ...o }); return id }
const setAt = (id, ms) => rest(`messages?id=eq.${id}`, 'PATCH', { created_at: new Date(Date.now() - ms).toISOString() })

;(async () => {
  // 날짜가 바뀌는 순간은 피함 (23시간 전 글이 '어제'인지 계산)
  for (;;) { const m = kmin(); if (m >= 10 && m <= 1430) break; await wait(20e3) }
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const pending = ((await rest(`signed_docs?job_id=eq.${J}`)) ?? []).filter((d) => d.user_id === W && d.status === 'pending')
  const [jb] = await rest(`jobs?id=eq.${J}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째643', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6431', created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표643', phone: '01064300003', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  // 예전 서명 요청 글은 잠깐 다른 사람 앞으로 (끝나면 되돌림)
  const oldAsks = ((await rest(`messages?thread_user_id=eq.${W}`)) ?? []).filter((m) => String(m.body).startsWith(HEAD))
  for (const m of oldAsks) await rest(`messages?id=eq.${m.id}`, 'PATCH', { thread_user_id: M })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => {
      try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {}
      // 막대 움직임 기록 (서명 진행 막대·채움만)
      window.__anims = []
      const o = Element.prototype.animate
      Element.prototype.animate = function (k, opt) {
        try { const who = this.hasAttribute('data-signed-bar') ? 'bar' : this.parentElement && this.parentElement.hasAttribute('data-signed-bar') ? 'fill' : ''; if (who) window.__anims.push({ who, k: JSON.stringify(k), d: typeof opt === 'object' ? opt.duration : opt }) } catch {}
        return o.apply(this, arguments)
      }
    })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }

  try {
    ok('준비: 이 공고는 앱 서명 · 오늘 근무 · 근무자 서명 안 한 서류 있음', jb?.contract_method === 'app' && jb.start_date <= kday(Date.now()) && pending.length > 0, `${jb?.contract_method} ${pending.length}`)

    // ── 1. 근무자 홈 맨 위 카드 ──
    const w = await mk(W)
    await w.goto(`${D}/`, { waitUntil: 'networkidle' })
    ok("요청이 없으면 '서명을 기다려요' 줄 없음 · 카드는 '서명 →'", (await w.locator('[data-today-sign-asked]').count()) === 0 && (await w.locator('[data-today-label]').count()) === 1 && one(await w.locator('[data-today-label]').innerText()).includes('서명'), one(await w.locator('[data-today-label]').innerText().catch(() => '')))
    const m1 = await post({})
    await w.goto(`${D}/`, { waitUntil: 'networkidle' })
    const line = w.locator('[data-today-sign-asked]')
    const [msg1] = await rest(`messages?id=eq.${m1}`)
    const t1 = one(await line.innerText().catch(() => ''))
    ok(`방금 요청: '담당자가 기다려요 · ${hm(msg1.created_at)}'`, t1 === `담당자가 기다려요 · ${hm(msg1.created_at)}`, t1)
    ok("10분 안이면 'fresh' · 톡 0.25초 · 깜빡이는 점", (await line.getAttribute('data-today-sign-asked')) === 'fresh' && (await anim(line)).startsWith('pop 0.25s') && (await line.locator('.animate-ping').count()) === 1, await anim(line))
    ok('줄은 오늘 근무 카드 안 (서명 → 버튼과 같은 카드)', await line.evaluate((e) => !!e.closest('a') && /서명 →/.test(e.closest('a').innerText)))
    ok('360px: 옆으로 안 밀림 · 한 줄', (await noSide(w)) && (await oneLine(line)))
    ok('360px: 시각은 잘리지 않음 (카드 안)', await line.locator('[data-sign-asked-at]').evaluate((e) => { const r = e.getBoundingClientRect(), c = e.closest('a').getBoundingClientRect(); return e.scrollWidth <= e.clientWidth + 1 && r.right <= c.right && r.width > 20 }))
    if (SHOTS) { await w.evaluate(() => scrollTo(0, 0)); await w.waitForTimeout(400); await w.screenshot({ path: `${SHOTS}/643-home-asked.png` }) }

    // 20분 전: old · 톡 없음
    await setAt(m1, 20 * 60e3)
    await w.goto(`${D}/`, { waitUntil: 'networkidle' })
    const [o1] = await rest(`messages?id=eq.${m1}`)
    ok(`20분 전 요청: 'old' · 톡·점 없음 · 시각 ${hm(o1.created_at)}`, (await line.getAttribute('data-today-sign-asked')) === 'old' && (await anim(line)).startsWith('none') && (await line.locator('.animate-ping').count()) === 0 && one(await line.innerText()) === `담당자가 기다려요 · ${hm(o1.created_at)}`, await anim(line))

    // 23시간 전: 날짜가 다르면 '어제 HH:MM'
    await setAt(m1, 23 * 3600e3)
    await w.goto(`${D}/`, { waitUntil: 'networkidle' })
    const [y1] = await rest(`messages?id=eq.${m1}`)
    const yWant = `담당자가 기다려요 · ${kday(Date.parse(y1.created_at)) === kday(Date.now()) ? '' : '어제 '}${hm(y1.created_at)}`
    ok(`23시간 전 요청: '${yWant.split('· ')[1]}'`, one(await line.innerText().catch(() => '')) === yWant, one(await line.innerText().catch(() => '')))
    ok("'어제 HH:MM'처럼 길어도 시각은 다 보임", await line.locator('[data-sign-asked-at]').evaluate((e) => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= e.closest('a').getBoundingClientRect().right).catch(() => false))
    // 25시간 전: 없음
    await setAt(m1, 25 * 3600e3)
    await w.goto(`${D}/`, { waitUntil: 'networkidle' })
    ok('24시간 지난 요청은 줄 없음', (await line.count()) === 0)

    // 두 개면 가장 최근 것
    await setAt(m1, 40 * 60e3)
    const m2 = await post({})
    await setAt(m2, 5 * 60e3)
    await w.goto(`${D}/`, { waitUntil: 'networkidle' })
    const [n2] = await rest(`messages?id=eq.${m2}`)
    ok(`요청이 둘이면 가장 최근 것 (${hm(n2.created_at)})`, one(await line.innerText().catch(() => '')).endsWith(hm(n2.created_at)), one(await line.innerText().catch(() => '')))

    // ── 2. 자료 분리 ──
    for (const id of [m1, m2]) await rest(`messages?id=eq.${id}`, 'DELETE')
    // 가짜 DB도 실제 DB처럼 공고 글은 공고 회사로 채움 → 저장 뒤 회사만 바꿔서 화면 쪽 회사 확인을 시험
    const forged = await post({})
    await rest(`messages?id=eq.${forged}`, 'PATCH', { company_id: C2 })
    const [fg] = await rest(`messages?id=eq.${forged}`)
    ok('준비: 우리 공고 글인데 회사 칸만 다른 회사로 바뀐 글', fg?.company_id === C2 && fg?.job_id === J)
    await post({ job_id: J2 })
    await post({ from_admin: false, sender_id: W })
    await post({ body: '📢 공지\n서명 요청 아님' })
    await post({ thread_user_id: M })
    await w.goto(`${D}/`, { waitUntil: 'networkidle' })
    ok('다른 회사 이름 글 · 다른 공고 글 · 근무자가 보낸 글 · 다른 글 · 남의 문의함 글은 안 보임', (await line.count()) === 0)
    const ctrl = await post({})
    await w.goto(`${D}/`, { waitUntil: 'networkidle' })
    ok('대조: 같은 방법으로 우리 회사 서명 요청은 보임', (await line.count()) === 1)

    // 서명이 끝나면: 카드가 '서명 →'이 아니니 줄 없음
    for (const d of pending) await rest(`signed_docs?id=eq.${d.id}`, 'PATCH', { status: 'signed', signed_at: new Date().toISOString() })
    await w.goto(`${D}/`, { waitUntil: 'networkidle' })
    ok('서명이 끝나면 줄 없음', (await line.count()) === 0)
    for (const d of pending) await rest(`signed_docs?id=eq.${d.id}`, 'PATCH', { status: 'pending', signed_at: null })

    // 움직임 줄이기
    const rw = await mk(W, { reducedMotion: 'reduce' })
    await rw.goto(`${D}/`, { waitUntil: 'networkidle' })
    const rl = rw.locator('[data-today-sign-asked="fresh"]')
    ok('움직임 줄이기: 톡 없음 · 깜빡이는 점 숨김', (await rl.count()) === 1 && (await anim(rl)).startsWith('none') && (await rl.locator('.animate-ping').evaluate((e) => getComputedStyle(e).display === 'none').catch(() => true)), await anim(rl))
    await rest(`messages?id=eq.${ctrl}`, 'DELETE')

    // ── 3. 관리자 서류 탭: 지난번 본 뒤 새로 서명 ──
    const a = await mk(A)
    const docsUrl = `${D}/admin/jobs/${J}?tab=docs`
    const KEY = `hw_docs_seen:${C1}:${J}`
    await a.goto(docsUrl, { waitUntil: 'networkidle' })
    const gain = a.locator('[data-signed-gain]')
    const stored0 = await a.evaluate((k) => localStorage.getItem(k), KEY)
    ok('처음 보면 표시 없음 · 기억만 (회사·공고 열쇠)', (await gain.count()) === 0 && stored0 !== null, String(stored0 === null))
    ok('기억은 서류 번호만 (이름·내용 없음)', (stored0 ?? '').split(',').filter(Boolean).every((x) => /^[0-9a-f-]{36}$/.test(x)) && !(stored0 ?? '').includes(uw.name))
    const bar0 = await a.locator('[data-signed-bar]').getAttribute('data-signed-bar')
    for (const d of pending) await rest(`signed_docs?id=eq.${d.id}`, 'PATCH', { status: 'signed', signed_at: new Date().toISOString() })
    await a.goto(docsUrl, { waitUntil: 'networkidle' })
    await a.waitForTimeout(500)
    const g1 = one(await gain.innerText().catch(() => ''))
    ok(`근무자가 서명하면 '+${pending.length}건 새로 서명 · ${uw.name}'`, g1 === `+${pending.length}건 새로 서명 ${uw.name}` && (await gain.getAttribute('data-signed-gain')) === String(pending.length), `${g1} (${bar0} → ${await a.locator('[data-signed-bar]').getAttribute('data-signed-bar')})`)
    ok('칩 톡 0.25초 · 줄 0.25초 올라옴', (await anim(gain.locator('b'))).startsWith('pop 0.25s') && (await anim(gain)).startsWith('rise 0.25s'), `${await anim(gain.locator('b'))} / ${await anim(gain)}`)
    const an1 = await a.evaluate(() => window.__anims)
    ok('막대: 지난 칸 → 지금 칸 0.3초 또는 테두리 한 번 0.3초', an1.length === 1 && an1[0].d === 300 && ((an1[0].who === 'fill' && an1[0].k.includes('scaleX')) || (an1[0].who === 'bar' && an1[0].k.includes('boxShadow'))), JSON.stringify(an1.map((x) => x.who)))
    ok('막대는 끝나면 지금 칸 그대로', await a.locator('[data-signed-bar] > div').evaluate((e) => e.style.transform.startsWith('scaleX(')))
    ok('360px: 옆으로 안 밀림 · 한 줄', (await noSide(a)) && (await oneLine(gain)))
    if (SHOTS) { await gain.scrollIntoViewIfNeeded().catch(() => {}); await a.waitForTimeout(400); await a.screenshot({ path: `${SHOTS}/643-docs-gain.png` }) }
    // 다시 열면 없음
    await a.goto(docsUrl, { waitUntil: 'networkidle' })
    await a.waitForTimeout(300)
    ok('한 번 보면 다음엔 표시 없음 · 막대 움직임도 없음', (await gain.count()) === 0 && (await a.evaluate(() => window.__anims.length)) === 0)
    // 줄어들면 (재서명 등): 없음
    for (const d of pending) await rest(`signed_docs?id=eq.${d.id}`, 'PATCH', { status: 'pending', signed_at: null })
    await a.goto(docsUrl, { waitUntil: 'networkidle' })
    ok('서명이 줄어들면 표시 없음', (await gain.count()) === 0)

    // 움직임 줄이기: 글만
    const ra = await mk(A, { reducedMotion: 'reduce' })
    await ra.goto(docsUrl, { waitUntil: 'networkidle' })
    for (const d of pending) await rest(`signed_docs?id=eq.${d.id}`, 'PATCH', { status: 'signed', signed_at: new Date().toISOString() })
    await ra.goto(docsUrl, { waitUntil: 'networkidle' })
    await ra.waitForTimeout(400)
    const rg = ra.locator('[data-signed-gain]')
    ok('움직임 줄이기: 글은 보이고 톡·올라옴·막대 움직임 없음', (await rg.count()) === 1 && (await anim(rg)).startsWith('none') && (await anim(rg.locator('b'))).startsWith('none') && (await ra.evaluate(() => window.__anims.length)) === 0, `${await anim(rg)} ${await ra.evaluate(() => window.__anims.length)}`)

    // 다른 회사 대표: 우리 서류 탭 못 봄
    const mm = await mk(M)
    const r = await mm.goto(docsUrl, { waitUntil: 'networkidle' })
    const mt = one(await mm.locator('body').innerText().catch(() => ''))
    ok('다른 회사 대표는 우리 서류 탭을 못 봄 (공고 이름·새로 서명 줄 없음)', (r?.status() === 404 || !mt.includes(jb.title)) && (await mm.locator('[data-signed-gain], [data-signed-bar]').count()) === 0, `${r?.status()} ${mt.includes(jb.title)}`)
    ok('다른 회사 대표 휴대폰에 우리 공고 기억 없음', (await mm.evaluate((k) => localStorage.getItem(k), KEY)) === null)
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const id of mine) await rest(`messages?id=eq.${id}`, 'DELETE').catch(() => {})
    for (const m of oldAsks) await rest(`messages?id=eq.${m.id}`, 'PATCH', { thread_user_id: W }).catch(() => {})
    for (const d of pending) await rest(`signed_docs?id=eq.${d.id}`, 'PATCH', { status: 'pending', signed_at: null }).catch(() => {})
    await rest(`company_members?user_id=eq.${M}`, 'DELETE').catch(() => {})
    await rest(`users?id=eq.${M}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch643: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
