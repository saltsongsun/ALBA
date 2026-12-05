// 묶음 494 (정기 개선 2026-12-06 02:36 KST)
// 기능·디자인 · 근무자 '내 근무' > '서명한 서류': 서명한 달이 두 달 이상이면 서명한 달별로 묶고 접기 (관리자 '서류' 메뉴와 같은 모양):
//   최근 달부터 · 머리글 '2026년 12월'(+ '이번 달') + '서류 n건 · 회사 n곳(여러 회사일 때) · 일정 바뀜 n건(주황)'
//   처음엔 가장 최근 달 · 서명 뒤 일정이 바뀐 서류가 있는 달만 펼침 · 달 안에서는 최근에 서명한 것부터
//   펴면 화살표 0.2초 · 줄 0.2초 내려옴 (움직임 줄이기면 바로) · 한 줄 모양은 그대로 · 한 달뿐이면 예전 그대로 (최근 4건 + 더 보기)
// 자료 분리 점검 20 (서명한 서류): 다른 회사 관리자는 우리 회사 서류를 못 엶 (반대로 우리 회사 보통 관리자도 다른 회사 서류를 못 엶) · 다른 근무자는 남의 서류를 못 보고 못 엶
//   대조: 그 회사 관리자는 자기 회사 서류를 엶 · 근무자 본인은 두 회사 서류를 모두 엶
// node scripts/qa/batch494.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-0000004940c2', M = 'aaaaaaaa-0000-4000-8000-0000004940a2', P = 'bbbbbbbb-0000-4000-8000-0000004940b1'
// N: 우리 회사(C1)의 보통 관리자 (A는 전체 운영자라 모든 회사를 봄 — 회사 간 분리는 보통 관리자로 확인)
const N = 'aaaaaaaa-0000-4000-8000-0000004940a1'
const id = (p, n) => `${p}-0000-4000-8000-${(0x4940000 + n).toString(16).padStart(12, '0')}`
const [JN, JA, JB, JC, JM] = [1, 2, 3, 4, 9].map((n) => id('cccccccc', n))
const [DN, DA, DB, DC, DM] = [1, 2, 3, 4, 9].map((n) => id('dddddddd', n))
const [PN, PA, PB, PC, PM] = [1, 2, 3, 4, 9].map((n) => id('11111111', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
// n달 전 그 달의 d일 (YYYY-MM-DD, 한국 날짜)
const monthsAgo = (n, d) => { const t = new Date(Date.now() + 9 * 3600e3); return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - n, d)).toISOString().slice(0, 10) }
const label = (ym) => `${Number(ym.slice(0, 4))}년 ${Number(ym.slice(5, 7))}월`

;(async () => {
  const today = kday(0)
  const dA = monthsAgo(1, 10), dM = monthsAgo(1, 11), dB = monthsAgo(1, 12), dC = monthsAgo(2, 10)
  const ymNow = today.slice(0, 7), ymMid = dA.slice(0, 7), ymOld = dC.slice(0, 7)
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째494', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ4941', created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표494', phone: '01049400003', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '우리관리자494', phone: '01049400004', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: at })
  await rest('users', 'POST', { ...uw, id: P, name: '사구사', phone: '01049400001', nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const [doc0] = await rest(`signed_docs?status=eq.signed&user_id=eq.${W}`)
  const jobs = [
    [JN, PN, DN, C1, '이번달 행사494', today, '계약N494', at],
    [JA, PA, DA, C1, '지난달 행사A494', dA, '계약A494', `${dA}T10:00:00+09:00`],
    [JM, PM, DM, C2, '둘째회사 행사494', dM, '계약M494', `${dM}T10:00:00+09:00`],
    [JB, PB, DB, C1, '지난달 행사B494', dB, '계약B494', `${dB}T10:00:00+09:00`],
    [JC, PC, DC, C1, '두달전 행사C494', dC, '계약C494', `${dC}T10:00:00+09:00`],
  ]
  for (const [jid, aid, did, co, title, date, dtitle, signedAt] of jobs) {
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: co === C2 ? '둘째494' : '주식회사 테스트' }, title, status: 'closed', start_date: date, end_date: date, pay_day: null, applications: [], attendance: [], created_at: at })
    const [full] = await rest(`jobs?id=eq.${jid}`)
    await rest('applications', 'POST', { id: aid, job_id: jid, user_id: P, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: { id: P, name: '사구사', phone: '01049400001' } })
    await rest('signed_docs', 'POST', { ...doc0, id: did, company_id: co, job_id: jid, user_id: P, title: dtitle, status: 'signed', signed_at: signedAt, created_at: signedAt, job: full, worker: { name: '사구사', phone: '01049400001', birth_date: '1990-01-01', address: '서울' } })
  }
  // 두 달 전 서류: 서명한 뒤에 그 공고의 '🔔 일정 변경'을 받음 → '일정 바뀜' (그 달은 펼쳐 둠)
  await rest('messages', 'POST', { id: 4940001, thread_user_id: P, sender_id: A, from_admin: true, company_id: C1, job_id: JC, body: '🔔 일정 변경\n두달전 행사C494의 내용이 바뀌었어요.\n시간: 09:00~18:00 → 10:00~19:00\n못 오게 되면 앱에서 담당자에게 알려 주세요.', read_at: null, created_at: `${dC}T20:00:00+09:00`, job: { id: JC, title: '두달전 행사C494' }, sender: { name: '관리자' }, user: { id: P, name: '사구사', phone: '0' } })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const months = (p) =>
    p.$$eval('[data-my-doc-month]', (els) =>
      els.map((e) => ({
        ym: e.getAttribute('data-my-doc-month'),
        open: e.open,
        head: e.querySelector('h3')?.textContent.replace(/\s+/g, ' ').trim(),
        sum: e.querySelector('[data-my-doc-month-sum]')?.textContent.replace(/\s+/g, ' ').trim(),
        titles: [...e.querySelectorAll('[data-my-doc-month-list] > a b')].map((x) => x.textContent.trim()),
      })),
    )
  // 서류가 열렸는지: 서류 종이(article.print-sheet) + 그 근무자 이름 (서류 제목은 서류 안 내용의 제목으로 나와서 이름으로 확인)
  const docShown = async (p, did) => {
    await p.goto(`${D}/docs/${did}`, { waitUntil: 'networkidle' })
    return (await p.locator('article.print-sheet').count()) > 0 && (await p.locator('article.print-sheet').innerText()).includes('사구사')
  }
  try {
    // ── 1. 근무자 P: 세 달로 묶임 ──
    const p = await mk(P)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('서명한 서류 달 묶음 하나', (await p.locator('[data-my-doc-months]').count()) === 1)
    let ms = await months(p)
    ok('달 순서: 이번 달 → 지난달 → 두 달 전', ms.map((m) => m.ym).join() === [ymNow, ymMid, ymOld].join(), ms.map((m) => m.ym).join())
    ok("달 머리글 '2026년 12월'처럼 · '이번 달'은 이번 달에만", ms[0]?.head === `${label(ymNow)}이번 달` && ms[1]?.head === label(ymMid) && ms[2]?.head === label(ymOld), ms.map((m) => m.head).join(' | '))
    ok('달마다 그 달 서류 · 달 안에서는 최근에 서명한 것부터', JSON.stringify(ms.map((m) => m.titles)) === JSON.stringify([['계약N494'], ['계약B494', '계약M494', '계약A494'], ['계약C494']]), JSON.stringify(ms.map((m) => m.titles)))
    ok("요약: 이번 달 '서류 1건' · 지난달 '서류 3건 · 회사 2곳' · 두 달 전 '서류 1건 · 일정 바뀜 1건'", ms[0]?.sum === '서류 1건' && ms[1]?.sum === '서류 3건 · 회사 2곳' && ms[2]?.sum === '서류 1건 · 일정 바뀜 1건', ms.map((m) => m.sum).join(' | '))
    ok('처음엔 가장 최근 달 · 일정 바뀐 서류가 있는 달만 펼침', ms[0]?.open && !ms[1]?.open && ms[2]?.open, JSON.stringify(ms.map((m) => m.open)))
    const rowC = p.locator('[data-my-doc-month-list] > a', { hasText: '계약C494' })
    ok("두 달 전 줄: 예전처럼 '일정 바뀜 →' (그대로)", (await rowC.locator('[data-my-doc-changed]').count()) === 1 && one(await rowC.innerText()).includes('일정 바뀜 →'))
    ok("줄 아랫줄은 예전처럼 '회사 · 공고'", one(await p.locator('[data-my-doc-month-list] > a', { hasText: '계약N494' }).innerText()).includes('주식회사 테스트 · 이번달 행사494'))
    ok('접힌 달의 줄은 안 보임 · 펼친 달은 보임', !(await p.locator('[data-my-doc-month-list] > a', { hasText: '계약M494' }).isVisible()) && (await rowC.isVisible()))
    const unp = await p.evaluate(() => {
      const s = document.querySelector('[data-my-doc-month-changed]')
      return s ? { cls: s.className, color: getComputedStyle(s).color, parent: getComputedStyle(s.parentElement).color } : null
    })
    ok("'일정 바뀜 n건'은 주황 글자", !!unp && unp.cls.includes('text-amber-700') && unp.color !== unp.parent, JSON.stringify(unp))
    ok('360px 옆으로 안 밀림', await noSide(p))
    const lines = await p.$$eval('[data-my-doc-month-sum] > span', (els) => els.map((e) => new Set([...e.getClientRects()].map((r) => Math.round(r.top))).size))
    ok('요약 덩어리는 한 줄씩 (끊기지 않음)', lines.length > 0 && lines.every((n) => n === 1), JSON.stringify(lines))
    if (SHOTS) {
      const s = await mk(P, { deviceScaleFactor: 2 })
      await s.goto(`${D}/me`, { waitUntil: 'networkidle' })
      await s.addStyleTag({ content: '[data-bottom-nav]{visibility:hidden!important}' })
      const sec = s.locator('section', { has: s.locator('[data-my-doc-months]') })
      await sec.screenshot({ path: `${SHOTS}/494-doc-months.png` }).catch(() => {})
      await s.locator(`[data-my-doc-month="${ymMid}"] > summary`).click()
      await s.waitForTimeout(500)
      await s.locator(`[data-my-doc-month="${ymMid}"]`).screenshot({ path: `${SHOTS}/494-month-open.png`, animations: 'disabled' }).catch(() => {})
      await s.context().close()
    }

    // ── 2. 접힌 달 펴기·접기 (0.2초) ──
    await p.locator(`[data-my-doc-month="${ymMid}"] > summary`).click()
    await p.waitForTimeout(80)
    const anim = await p.evaluate((ym) => {
      const d = document.querySelector(`[data-my-doc-month="${ym}"]`)
      const list = d.querySelector('[data-my-doc-month-list]'), svg = d.querySelector('summary svg')
      const cs = getComputedStyle(list), ss = getComputedStyle(svg)
      return { open: d.open, name: cs.animationName, dur: cs.animationDuration, tr: ss.transitionProperty, trd: ss.transitionDuration }
    }, ymMid)
    ok('누르면 펼쳐짐 · 줄이 0.2초 내려옴', anim.open && anim.name.includes('slide-down') && anim.dur === '0.2s', JSON.stringify(anim))
    ok('화살표는 0.2초 돌아감', anim.tr.includes('transform') && anim.trd === '0.2s', JSON.stringify(anim))
    await p.waitForTimeout(300)
    await p.locator('[data-my-doc-month-list] > a', { hasText: '계약M494' }).click()
    await p.waitForURL(`**/docs/${DM}`, { timeout: 10000 }).catch(() => {})
    await p.locator('article.print-sheet').first().waitFor({ timeout: 10000 }).catch(() => {})
    ok('펼친 달의 다른 회사 서류도 눌러서 바로 엶 (근무자 본인)', p.url().endsWith(`/docs/${DM}`) && (await p.locator('article.print-sheet').count()) > 0, p.url().slice(-30))
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await p.locator(`[data-my-doc-month="${ymOld}"] > summary`).click()
    await p.waitForTimeout(300)
    ok('다시 누르면 접힘', !(await p.evaluate((ym) => document.querySelector(`[data-my-doc-month="${ym}"]`).open, ymOld)))

    // ── 3. 움직임 줄이기 · 넓은 화면 ──
    const r = await mk(P, { reducedMotion: 'reduce' })
    await r.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await r.locator(`[data-my-doc-month="${ymMid}"] > summary`).click()
    const rd = await r.evaluate((ym) => getComputedStyle(document.querySelector(`[data-my-doc-month="${ym}"] [data-my-doc-month-list]`)).animationDuration, ymMid)
    ok('움직임 줄이기면 내려오는 움직임 없음', parseFloat(rd) <= 0.01, rd)
    await r.context().close()
    const w = await mk(P, { viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false })
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('넓은 화면도 같은 달 묶음 (3달)', (await w.locator('[data-my-doc-month]').count()) === 3)
    await w.context().close()

    // ── 4. 한 달뿐이면 예전 그대로 (기존 근무자 W) ──
    const ww = await mk(W)
    await ww.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const wt = one(await ww.locator('main').innerText())
    ok('서명한 달이 하나뿐인 근무자 W: 달 묶음 없음 (예전 목록)', (await ww.locator('[data-my-doc-months]').count()) === 0 && wt.includes('서명한 서류'))

    // ── 5. 자료 분리 점검 20 ──
    ok('다른 근무자 W 화면에 P의 서류 이름이 하나도 없음', !['계약N494', '계약A494', '계약M494', '계약B494', '계약C494'].some((t) => wt.includes(t)))
    ok('다른 근무자 W는 P의 서류를 못 엶', !(await docShown(ww, DA)) && !(await docShown(ww, DM)))
    await ww.context().close()
    const m = await mk(M)
    ok('둘째 회사 대표 M은 우리 회사 서류(계약A494)를 못 엶', !(await docShown(m, DA)))
    ok('대조: M은 자기 회사 서류(계약M494)는 엶', await docShown(m, DM))
    await m.context().close()
    const n = await mk(N)
    ok('우리 회사 관리자 N은 둘째 회사 서류(계약M494)를 못 엶', !(await docShown(n, DM)))
    ok('대조: N은 우리 회사 서류(계약A494)는 엶', await docShown(n, DA))
    await n.context().close()
    await p.context().close()
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    await rest('messages?id=eq.4940001', 'DELETE')
    for (const x of [DN, DA, DB, DC, DM]) await rest(`signed_docs?id=eq.${x}`, 'DELETE')
    for (const x of [PN, PA, PB, PC, PM]) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of [JN, JA, JB, JC, JM]) await rest(`jobs?id=eq.${x}`, 'DELETE')
    await rest(`company_members?company_id=eq.${C2}&user_id=eq.${M}`, 'DELETE')
    await rest(`company_members?company_id=eq.${C1}&user_id=eq.${N}`, 'DELETE')
    for (const u of [M, N, P]) await rest(`users?id=eq.${u}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    const logs = ((await rest('audit_logs')) ?? []).filter((l) => [DN, DA, DB, DC, DM, P, M, N].some((x) => JSON.stringify(l).includes(x)))
    for (const l of logs) await rest(`audit_logs?id=eq.${l.id}`, 'DELETE')
    const left = [
      ...((await rest(`signed_docs?id=in.(${[DN, DA, DB, DC, DM].join(',')})`)) ?? []),
      ...((await rest(`applications?id=in.(${[PN, PA, PB, PC, PM].join(',')})`)) ?? []),
      ...((await rest(`jobs?id=in.(${[JN, JA, JB, JC, JM].join(',')})`)) ?? []),
      ...((await rest(`users?id=in.(${M},${N},${P})`)) ?? []),
      ...((await rest(`company_members?user_id=eq.${N}`)) ?? []),
      ...((await rest(`companies?id=eq.${C2}`)) ?? []),
    ]
    ok('정리: 만든 자료가 남지 않음', left.length === 0, String(left.length))
  }
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED')
  process.exit(fails ? 1 : 0)
})()
