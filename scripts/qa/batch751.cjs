// 묶음 751 (✏️ 정기 개선 2027-01-01 22:35~23:35 KST)
// 공지 보낸 뒤 '다음 공고'로 이어 보내기 (대시보드 '공지 안 보냄 · 내일 근무' → fill=1로 들어온 공고만)
//   · 보낸 뒤 '내일 근무 공지 n/m 보냄' + 진행 점 (방금 보낸 칸 0.25초 튀어나옴) + '다음: ‘제목’ ›' (주황)
//     → 같은 날 시작 · 확정자 있음 · 공지 안 보낸 이 회사 공고 중 시작 시각이 이른 것 · fill=1로 이어짐
//   · 다 보냈으면 초록 '내일 근무 공고에 공지를 다 보냈어요 · 홈으로 ›' + 체크가 그려짐
//   · fill 없이 · 내일이 아닌 공고 → 줄 없음 · 대기만 있는 공고 · 다른 회사 공고는 안 나옴
//   · 0.25초 올라옴 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// (가짜 DB는 like 조건을 거르지 않음 → 이 공고들에는 공지 말고 다른 관리자 글을 넣지 않음)
// node scripts/qa/batch751.cjs <default 앱> <default 가짜> <shots>
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래 줄들은 batch715와 같은 로그인 도우미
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

const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const TOM = kday(1)
const DAT = kday(2)
const OC = 'dddddddd-0000-4000-8000-000000007519' // 다른 회사 (A 관리자 아님)
const JA = 'cccccccc-0000-4000-8000-000000007511' // 내일 06:00 · 확정 2
const JB = 'cccccccc-0000-4000-8000-000000007512' // 내일 00:05 · 확정 1 (가장 이름)
const JE = 'cccccccc-0000-4000-8000-000000007513' // 내일 00:10 · 확정 1
const JF = 'cccccccc-0000-4000-8000-000000007514' // 내일 23:50 · 확정 1 (fill 없이 보냄)
const JC = 'cccccccc-0000-4000-8000-000000007515' // 내일 00:01 · 대기만
const JD = 'cccccccc-0000-4000-8000-000000007516' // 모레 · 확정 1
const JX = 'cccccccc-0000-4000-8000-000000007517' // 다른 회사 · 내일 00:00 · 확정 1
const MINE = [JA, JB, JE, JF, JC, JD, JX]
const U = (n) => `bbbbbbbb-0000-4000-8000-0000007510${String(n).padStart(2, '0')}`
const AP = (n) => `11111111-0000-4000-8000-0000007510${String(n).padStart(2, '0')}`
const NAMES = ['김이음751', '이이음751', '박이음751', '최이음751', '정이음751', '강이음751']

;(async () => {
  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const created = []
  const next = (p) => p.locator('#announce [data-notice-next]')
  const send = async (p, jobId, q) => {
    await p.goto(`${D}/admin/jobs/${jobId}?tab=apps&notice=1${q}#announce`, { waitUntil: 'networkidle' }).catch(() => {})
    const body = p.locator('#announce textarea[name="body"]')
    await body.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    await body.fill('내일 정문 751 앞에서 만나요. 늦지 않게 와 주세요. (751)')
    const before = ((await rest(`messages?job_id=eq.${jobId}`)) ?? []).length
    await p.locator('#announce button[type="submit"]').click()
    let after = before
    for (let i = 0; i < 40 && after === before; i++) { await p.waitForTimeout(250); after = ((await rest(`messages?job_id=eq.${jobId}`)) ?? []).length }
    for (const m of (await rest(`messages?job_id=eq.${jobId}`)) ?? []) created.push(`messages?id=eq.${m.id}`)
    await p.locator('#announce [data-notice-reads], #announce a[href^="sms:"], #announce button:has-text("같은 내용 문자로")').first().waitFor({ state: 'attached', timeout: 8000 }).catch(() => {})
    await p.waitForTimeout(600)
    return after > before
  }
  const prog = async (p) => {
    const t = sp(await p.locator('#announce [data-notice-progress]').textContent().catch(() => ''))
    const m = t.match(/(\d+)\/(\d+) 보냄/)
    return m ? { done: Number(m[1]), total: Number(m[2]), t } : { done: -1, total: -1, t }
  }
  try {
    // ── 심기 ──
    const [base] = await rest(`jobs?id=eq.${J}`)
    const [w] = await rest(`users?id=eq.${W}`)
    const A_ = (st) => ({ status: st, available_dates: null })
    const job = (id, title, company, day, at, apps) => ({ ...base, id, title, company_id: company, status: 'open', start_date: day, end_date: day, start_time: at, end_time: '23:59', day_times: null,
      meeting_point: '정문 751 앞', dress_code: '검정 바지 751', supplies: null, manager_name: null, manager_phone: null,
      ...(base.pay_type === 'hourly' ? { wage: Math.max(Number(base.wage) || 0, 11000) } : {}), applications: apps })
    const seeds = [
      [JA, '이음751가', C1, TOM, '06:00', [A_('approved'), A_('approved')]],
      [JB, '이음751나', C1, TOM, '00:05', [A_('approved')]],
      [JE, '이음751다', C1, TOM, '00:10', [A_('approved')]],
      [JF, '이음751늦게', C1, TOM, '23:50', [A_('approved')]],
      [JC, '이음751대기', C1, TOM, '00:01', [A_('applied')]],
      [JD, '이음751모레', C1, DAT, '00:02', [A_('approved')]],
      [JX, '남의이음751', OC, TOM, '00:00', [A_('approved')]],
    ]
    for (const [id, t, co, day, at, apps] of seeds) { await rest('jobs', 'POST', job(id, t, co, day, at, apps)); created.push(`jobs?id=eq.${id}`) }
    for (let i = 0; i < NAMES.length; i++) {
      await rest('users', 'POST', { ...w, id: U(i + 1), name: NAMES[i], phone: `0107510${String(i + 1).padStart(4, '0')}`, attendance: [], ratings: [] })
      created.push(`users?id=eq.${U(i + 1)}`)
    }
    const app = async (n, jobId, u, status) => {
      await rest('applications', 'POST', { id: AP(n), job_id: jobId, user_id: U(u), status, position: null, available_dates: null, created_at: new Date(Date.now() - n * 1000).toISOString(), user: { id: U(u), name: NAMES[u - 1], phone: `0107510${String(u).padStart(4, '0')}` } })
      created.push(`applications?id=eq.${AP(n)}`)
    }
    await app(1, JA, 1, 'approved'); await app(2, JA, 2, 'approved'); await app(3, JB, 3, 'approved'); await app(4, JE, 4, 'approved')
    await app(5, JF, 5, 'approved'); await app(6, JC, 6, 'applied'); await app(7, JD, 1, 'approved'); await app(8, JX, 2, 'approved')

    // 기대값: 이 회사 · 내일 · 모집/마감 · 확정자 있는 공고 (가짜 DB는 like를 안 거르므로 관리자 글이 있으면 보낸 것으로 봄 — 화면과 같은 규칙)
    const all = ((await rest(`jobs?company_id=eq.${C1}&start_date=eq.${TOM}`)) ?? []).filter((j) => j.company_id === C1 && j.start_date === TOM && ['open', 'closed'].includes(j.status) && (j.applications ?? []).some((a) => a.status === 'approved'))
    const adminMsg = new Set(((await rest(`messages?company_id=eq.${C1}&from_admin=eq.true`)) ?? []).filter((m) => m.from_admin).map((m) => m.job_id))
    const baseLeft = all.filter((j) => !MINE.includes(j.id) && !adminMsg.has(j.id))
    const TOTAL = all.length
    ok('(기준) 내일 확정자 있는 이 회사 공고 수', TOTAL >= 4, `total=${TOTAL} · 다른 안 보낸 공고 ${baseLeft.length}개`)

    // ── 1. fill=1로 '가'에 공지 → 다음 '나' (시작 시각 이른 순) ──
    const ad = await mk(A)
    ok("보내기 전에는 '다음' 줄 없음", await (async () => { await ad.goto(`${D}/admin/jobs/${JA}?tab=apps&notice=1&fill=1#announce`, { waitUntil: 'networkidle' }).catch(() => {}); await ad.locator('#announce textarea[name="body"]').waitFor({ state: 'visible', timeout: 15000 }).catch(() => {}); return (await next(ad).count()) === 0 })())
    ok('가: 공지가 감', await send(ad, JA, '&fill=1'))
    const n1 = next(ad)
    ok("보낸 뒤 '다음 공고' 줄 (주황)", (await n1.count()) === 1 && (await n1.getAttribute('data-notice-next')) === 'next', String(await n1.getAttribute('data-notice-next').catch(() => '')))
    const t1 = sp(await n1.textContent().catch(() => ''))
    const baseEarly = baseLeft.some((j) => (j.start_time ?? '') < '00:05')
    ok("다음: ‘이음751나’ (시작 시각 이른 공고 · 대기만·다른 회사 공고 아님)", baseEarly || t1.includes('다음: ‘이음751나’'), t1)
    ok('대기만 있는 공고 · 모레 공고 · 다른 회사 공고는 안 나옴', !t1.includes('이음751대기') && !t1.includes('이음751모레') && !t1.includes('남의이음751'), t1)
    const p1 = await prog(ad)
    const left1 = baseLeft.length + 3 // 나 · 다 · 늦게
    ok("'내일 근무 공지 n/m 보냄' (m = 내일 확정자 있는 공고 수 · n = m − 남은 수)", p1.total === TOTAL && p1.done === TOTAL - left1, `${p1.t} · 기대 ${TOTAL - left1}/${TOTAL}`)
    const href1 = (await n1.getAttribute('href')) ?? ''
    ok('누르면 → 다음 공고 지원자 탭 · 공지 칸 · fill=1', baseEarly || href1 === `/admin/jobs/${JB}?tab=apps&notice=1&fill=1#announce`, href1)
    if (TOTAL <= 8) {
      ok('진행 점: 칸 수 = 공고 수 · 색 칸 = 보낸 수', (await n1.locator('[data-dot]').count()) === TOTAL && (await n1.locator('[data-dot="on"]').count()) === p1.done, `${await n1.locator('[data-dot]').count()} / on ${await n1.locator('[data-dot="on"]').count()}`)
      const pop = await n1.locator('[data-dot="on"]').last().evaluate((e) => { const s = getComputedStyle(e); return { a: s.animationName, d: s.animationDuration } }).catch(() => ({}))
      ok('방금 보낸 칸만 0.25초 튀어나옴', pop.a === 'pop' && pop.d === '0.25s' && (await n1.locator('[data-dot="on"]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '')) === (p1.done === 1 ? 'pop' : 'none'), JSON.stringify(pop))
    }
    const rise = await n1.evaluate((e) => { const s = getComputedStyle(e); return { a: s.animationName, d: s.animationDuration } }).catch(() => ({}))
    ok('줄은 0.25초 올라옴', rise.a === 'rise' && rise.d === '0.25s', JSON.stringify(rise))
    const box = await n1.boundingBox().catch(() => null)
    ok('누르기 쉬운 높이 (44px 이상)', !!box && box.height >= 43.5, String(box?.height))
    ok('360px 옆으로 넘침 없음', await noSide(ad))
    if (SHOTS) {
      await n1.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })).catch(() => {})
      await ad.waitForTimeout(700)
      const bb = await ad.locator('#announce').boundingBox().catch(() => null)
      const nb = await n1.boundingBox().catch(() => null)
      if (bb && nb) await ad.screenshot({ path: `${SHOTS}/n751-next.png`, clip: { x: bb.x, y: Math.max(0, nb.y - 150), width: bb.width, height: nb.height + 166 } }).catch(() => {})
    }

    // ── 2. 눌러서 '나'로 → 짚어 주기 그대로 · 보내면 다음 '다' ──
    if (!baseEarly) {
      await n1.click()
      await ad.waitForURL((u) => u.pathname === `/admin/jobs/${JB}`, { timeout: 15000 }).catch(() => {})
      await ad.locator('#announce [data-fill-facts]').waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
      await ad.waitForTimeout(400)
      ok("눌러서 '나' 공고로 감 · 공지 칸 펼쳐짐 · '📋 공고 내용 넣기' 짚어 주기", new URL(ad.url()).pathname === `/admin/jobs/${JB}` && (await ad.locator('details#announce').evaluate((e) => e.open).catch(() => false)) && (await ad.locator('#announce [data-fill-nudge]').count()) === 1, ad.url())
    }
    ok('나: 공지가 감', await send(ad, JB, '&fill=1'))
    const t2 = sp(await next(ad).textContent().catch(() => ''))
    const p2 = await prog(ad)
    ok("다음: ‘이음751다’ · 보낸 수 +1", (baseLeft.some((j) => (j.start_time ?? '') < '00:10') || t2.includes('다음: ‘이음751다’')) && p2.done === p1.done + 1 && p2.total === TOTAL, `${t2} · ${p2.t}`)

    // ── 3. fill 없이 · 내일 아닌 공고 → 줄 없음 ──
    ok('늦게: fill 없이 공지가 감', await send(ad, JF, ''))
    ok("fill 없이 온 공고는 보낸 뒤에도 '다음' 줄 없음", (await next(ad).count()) === 0)
    ok('모레: fill=1이어도 공지가 감', await send(ad, JD, '&fill=1'))
    ok("내일 시작이 아닌 공고는 '다음' 줄 없음", (await next(ad).count()) === 0)

    // ── 4. 마지막 '다' → 다 보냄 (초록 · 체크 그려짐 · 홈으로) ──
    ok('다: 공지가 감', await send(ad, JE, '&fill=1'))
    const n4 = next(ad)
    const state4 = await n4.getAttribute('data-notice-next').catch(() => null)
    if (baseLeft.length === 0) {
      ok("다 보냈으면 초록 '내일 근무 공고에 공지를 다 보냈어요'", state4 === 'done' && sp(await n4.textContent().catch(() => '')).includes('내일 근무 공고에 공지를 다 보냈어요'), String(state4))
      ok("'홈으로 ›' → /admin", (await n4.getAttribute('href').catch(() => '')) === '/admin')
      const ck = await n4.locator('svg path.check-draw').evaluate((e) => getComputedStyle(e).animationName).catch(() => '')
      ok('체크가 그려짐 (check-draw)', !!ck && ck !== 'none', ck)
      if (TOTAL <= 8) ok('진행 점 모두 색', (await n4.locator('[data-dot="on"]').count()) === TOTAL && (await n4.locator('[data-dot="off"]').count()) === 0)
      ok('360px 옆으로 넘침 없음 (다 보냄)', await noSide(ad))
      if (SHOTS) {
        await n4.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })).catch(() => {})
        await ad.waitForTimeout(700)
        const bb = await ad.locator('#announce').boundingBox().catch(() => null)
        const nb = await n4.boundingBox().catch(() => null)
        if (bb && nb) await ad.screenshot({ path: `${SHOTS}/n751-done.png`, clip: { x: bb.x, y: Math.max(0, nb.y - 8), width: bb.width, height: nb.height + 16 } }).catch(() => {})
      }
    } else {
      const t4 = sp(await n4.textContent().catch(() => ''))
      ok('(기존 안 보낸 공고가 있어 다음 줄) 내 공고·다른 회사 공고는 안 나옴', state4 === 'next' && !/이음751/.test(t4.replace(/^.*다음:/, '')), t4)
    }
    await ad.context().close()

    // ── 5. 움직임 줄이기 ──
    const rm = await mk(A, { reducedMotion: 'reduce' })
    ok('(움직임 줄이기) 가: 한 번 더 공지', await send(rm, JA, '&fill=1'))
    const rn = next(rm)
    const ra = await rn.evaluate((e) => getComputedStyle(e).animationName).catch(() => '')
    const rd = await rn.locator('[data-dot], svg path').evaluateAll((es) => es.filter((e) => { const c = getComputedStyle(e); return c.animationName !== 'none' && parseFloat(c.animationDuration) > 0.001 }).length) // 전역 '동작 줄이기' 규칙은 0.01ms로 끝냄 (체크 그리기 포함).catch(() => -1)
    ok('움직임 줄이기: 올라옴·튀어나옴·체크 그리기 없음', (await rn.count()) === 1 && ra === 'none' && rd === 0, `${ra} · ${rd}`)
    await rm.context().close()

    // ── 6. 다른 회사 관리자 (O): 이 회사 공고 화면에 '다음' 줄 · 제목 안 보임 ──
    const op = await mk(O)
    await op.goto(`${D}/admin/jobs/${JA}?tab=apps&notice=1&fill=1#announce`, { waitUntil: 'networkidle' }).catch(() => {})
    await op.waitForTimeout(500)
    const ob = sp(await op.locator('body').textContent().catch(() => ''))
    ok("다른 회사 관리자: 이 회사 공고 '다음' 줄·제목 안 보임", (await next(op).count()) === 0 && !ob.includes('이음751나') && !ob.includes('이음751다'))
    await op.context().close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    for (const path of created.reverse()) await rest(path, 'DELETE').catch(() => {})
    await b.close()
  }
  console.log(fails ? `FAILS ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
