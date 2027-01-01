// ✏️ 정기 개선 2027-01-02 05:35 새 파일
// 묶음 757 · 정산 '내 다른 회사 · 12월분 신고' 칸 + '12월분 신고' 기한 막대
//  - 여러 회사를 맡은 관리자: 다른 회사마다 지난달분 남은 신고 건수와 가장 가까운 기한 (맡은 회사만 · 최고 관리자로 들른 회사 빼고)
//  - 누르면 그 회사로 바꾸고 그 회사 지난달 '신고자료 내려받기' 칸으로 (서버가 소속 다시 확인)
//  - 기한 막대: 오늘까지 채움 + 기한 점 (받음 초록)
// node scripts/qa/batch757.cjs <앱> <가짜 DB> <shots>
const { chromium } = require('playwright')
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

const M757 = 'aaaaaaaa-0000-4000-8000-000000007571' // 여러 회사 관리자 (최고 관리자 아님): C1 · 둘째 · 셋째 · 다섯
const N757 = 'aaaaaaaa-0000-4000-8000-000000007572' // 남의757만 맡은 관리자
const CO2 = '99999999-0000-4000-8000-000000007572' // 둘째757: 지난달 지급 있음 · 근로내용확인신고 받음 → 남은 2건
const CO3 = '99999999-0000-4000-8000-000000007573' // 셋째757: 지난달 지급 없음 → 안 나옴
const CO4 = '99999999-0000-4000-8000-000000007574' // 남의757: M757 소속 아님 → 절대 안 나옴
const CO5 = '99999999-0000-4000-8000-000000007575' // 다섯757: 지난달 지급 있음 · 받은 것 없음 → 남은 3건
const NAME = { [CO2]: '둘째757', [CO3]: '셋째757', [CO4]: '남의757', [CO5]: '다섯757' }
const JOB = (i) => `cccccccc-0000-4000-8000-00000000757${i}`
const ATT = (i) => `eeeeeeee-0000-4000-8000-00000000757${i}`
const AUD = (i) => `dddddddd-0000-4000-8000-00000000757${i}`
const kst = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date())

;(async () => {
  const today = kst()
  const thisM = today.slice(0, 7)
  const [yy, mm] = thisM.split('-').map(Number)
  const prev = new Date(Date.UTC(yy, mm - 2, 1)).toISOString().slice(0, 7)
  const pm = Number(prev.slice(5, 7))
  const dd = (d) => Math.round((Date.UTC(yy, mm - 1, d) - Date.parse(`${today}T00:00:00Z`)) / 86400000)
  const last = new Date(Date.UTC(yy, mm, 0)).getUTCDate()
  const todayDay = Number(today.slice(8, 10))
  const pct = (d) => (d - 1) / Math.max(1, last - 1)
  const tone = (d, done) => (done ? 'emerald' : dd(d) <= 3 ? 'rose' : dd(d) <= 7 ? 'amber' : 'brand')
  // 남은 줄 중 가장 가까운 기한 (지난 기한은 없음)
  const nearOf = (days) => days.filter((d) => dd(d) >= 0).sort((a, b) => dd(a) - dd(b))[0]
  const b = await chromium.launch()
  const mk = async (uid, co, opts = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => {
      try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {}
    })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, { name: 'hw_company', value: co, url: D }])
    const p = await ctx.newPage()
    return { ctx, p }
  }
  // 서버가 secure 쿠키로 바꾸므로 URL 거르지 않고 읽음 (batch753과 같게)
  const coCookie = async (ctx) => (await ctx.cookies()).filter((c) => c.name === 'hw_company').map((c) => c.value).join(',')
  const anim = (loc) => loc.evaluate((e) => { const c = getComputedStyle(e); return { name: c.animationName, dur: parseFloat(c.animationDuration) || 0 } }).catch(() => ({ name: '', dur: -1 }))
  const still = (a) => a.name === 'none' || (a.dur >= 0 && a.dur <= 0.011)
  const own = (p) => p.locator('[data-prev-due]')
  const sib = (p) => p.locator('[data-prev-due-other]')
  const rowsOf = (p) => p.locator('[data-prev-due-other-row]').evaluateAll((els) => els.map((e) => e.getAttribute('data-prev-due-other-row')))
  const open = async (p, q = '') => {
    await p.goto(`${D}/admin/reports${q}`, { waitUntil: 'domcontentloaded' })
    await p.locator('[data-month-nav], [data-report-first]').first().waitFor({ timeout: 25000 }).catch(() => {})
    await p.locator('[data-prev-due], [data-prev-due-other]').first().waitFor({ timeout: 5000 }).catch(() => {})
    await p.waitForTimeout(350)
  }
  const cleanup = async () => {
    for (let i = 1; i <= 6; i++) {
      await rest(`attendance?id=eq.${ATT(i)}`, 'DELETE').catch(() => {})
      await rest(`jobs?id=eq.${JOB(i)}`, 'DELETE').catch(() => {})
      await rest(`audit_logs?id=eq.${AUD(i)}`, 'DELETE').catch(() => {})
    }
    for (const u of [M757, N757]) {
      await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
      await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    }
    for (const co of [CO2, CO3, CO4, CO5]) await rest(`companies?id=eq.${co}`, 'DELETE').catch(() => {})
  }
  try {
    await cleanup()
    const at = new Date().toISOString()
    const [c1] = await rest(`companies?id=eq.${C1}`)
    const [ua] = await rest(`users?id=eq.${A}`)
    const [jb] = await rest(`jobs?id=eq.${J}`)
    const atts = await rest('attendance')
    const base = atts.find((a) => a.job_id === J && a.user_id === W)
    const day = `${prev}-20`
    for (const [k, co] of [CO2, CO3, CO4, CO5].entries())
      await rest('companies', 'POST', { ...c1, id: co, company_name: NAME[co], verified: true, active: true, seal_image: null, business_no: null, join_code: `ZZZZ757${k}`, created_at: new Date(Date.parse(at) + (k + 1) * 60e3).toISOString() })
    await rest('users', 'POST', { ...ua, id: M757, name: '여러회사757', phone: null, is_super: false, active: true })
    await rest('users', 'POST', { ...ua, id: N757, name: '남의관리757', phone: null, is_super: false, active: true })
    for (const co of [C1, CO2, CO3, CO5]) await rest('company_members', 'POST', { company_id: co, user_id: M757, role: 'admin', created_at: at })
    await rest('company_members', 'POST', { company_id: CO4, user_id: N757, role: 'owner', created_at: at })
    // 지난달 20일 09~18시 근무 마침 (지급 전) — C1 · 둘째 · 남의 · 다섯 (셋째는 없음)
    for (const [i, co] of [[1, C1], [2, CO2], [4, CO4], [5, CO5]]) {
      const jid = i === 1 ? J : JOB(i)
      if (i !== 1) await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: NAME[co] }, title: `지난달757-${i}`, status: 'closed', start_date: day, end_date: day, day_times: null, applications: [], attendance: [], created_at: at })
      await rest('attendance', 'POST', { ...base, id: ATT(i), job_id: jid, company_id: co, work_date: day, clock_in: new Date(`${day}T09:00:00+09:00`).toISOString(), clock_out: new Date(`${day}T18:00:00+09:00`).toISOString(), adj_in: null, adj_out: null, paid: false, paid_at: null })
    }
    // 둘째757: 지난달 근로내용확인신고 받음 (그 회사 기록)
    await rest('audit_logs', 'POST', { id: AUD(1), company_id: CO2, actor_id: M757, action: 'export.employment', detail: `${prev} 1명 (주민번호 포함)`, created_at: at })

    // ── ① 여러 회사 관리자 · C1 이번 달 ──
    let { ctx, p } = await mk(M757, C1)
    await open(p)
    ok(`C1 '${pm}월분 신고' 칸 그대로 있음`, (await own(p).count()) === 1)
    const track = own(p).locator('[data-prev-due-track]')
    ok('기한 막대 하나 · 읽기 프로그램엔 숨김 (aria-hidden)', (await track.count()) === 1 && (await track.getAttribute('aria-hidden')) === 'true')
    const items = await own(p).locator('[data-prev-due-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-prev-due-item')))
    const dots = await track.locator('[data-prev-due-dot]').evaluateAll((els) => els.map((e) => e.getAttribute('data-prev-due-dot')))
    ok('점 = 남은 기한 줄과 같은 수·순서', dots.length > 0 && JSON.stringify(dots) === JSON.stringify(items), JSON.stringify({ dots, items }))
    const geo = await track.evaluate((t) => {
      const r = t.getBoundingClientRect()
      const f = t.querySelector('[data-prev-due-fill]').getBoundingClientRect()
      const ds = [...t.querySelectorAll('[data-prev-due-dot]')].map((d) => { const b = d.getBoundingClientRect(); return { k: d.getAttribute('data-prev-due-dot'), cx: b.left + b.width / 2 - r.left, cls: d.className } })
      return { w: r.width, fw: f.width, ds }
    })
    ok(`채움 = 오늘(${todayDay}일)까지 · 약 ${Math.round(pct(todayDay) * 100)}%`, Math.abs(geo.fw / geo.w - pct(todayDay)) < 0.02, JSON.stringify({ w: geo.w, fw: geo.fw }))
    const dayOf = { tax: 10, employment: 15, daily: last }
    const posOk = geo.ds.every((d) => { const want = Math.min(Math.max(5, pct(dayOf[d.k]) * geo.w), geo.w - 5); return Math.abs(d.cx - want) <= 1.5 })
    ok('점 자리 = 기한 날 (10일·15일·말일, 양 끝은 안쪽으로)', posOk, JSON.stringify(geo.ds.map((d) => [d.k, Math.round(d.cx)])))
    const doneOf = async (k) => (await own(p).locator(`[data-prev-due-item="${k}"] [data-prev-due-done]`).count()) > 0
    let toneOk = true
    for (const d of geo.ds) if (!d.cls.includes(`bg-${tone(dayOf[d.k], await doneOf(d.k))}-500`)) toneOk = false
    ok('점 색 = 기한 칩과 같은 문턱 (받음은 초록)', toneOk, JSON.stringify(geo.ds.map((d) => [d.k, d.cls.match(/bg-\w+-500/)?.[0]])))
    const af = await anim(track.locator('[data-prev-due-fill]'))
    ok('채움 자람 0.25초 (grow)', af.name.includes('grow') && Math.abs(af.dur - 0.25) < 0.01, JSON.stringify(af))
    const ad = await anim(track.locator('[data-prev-due-dot] > span').first())
    ok('점 톡 0.25초 (pop)', ad.name.includes('pop') && Math.abs(ad.dur - 0.25) < 0.01, JSON.stringify(ad))

    ok(`'내 다른 회사 · ${pm}월분 신고' 칸 하나`, (await sib(p).count()) === 1 && (await sib(p).getAttribute('data-prev-due-other')) === prev)
    const sh = sp(await sib(p).locator('h2').innerText().catch(() => ''))
    ok(`제목 '내 다른 회사 · ${pm}월분 신고'`, sh === `내 다른 회사 · ${pm}월분 신고`, sh)
    ok("'회사 2곳' (지급 없는 셋째 · 남의 회사 빼고)", sp(await sib(p).innerText().catch(() => '')).includes('회사 2곳'))
    const rows = await rowsOf(p)
    ok('순서: 가까운 기한 → 남은 건 많은 순 (다섯757 · 둘째757)', JSON.stringify(rows) === JSON.stringify(['다섯757', '둘째757']), JSON.stringify(rows))
    ok('지난달 지급 없는 셋째757 안 나옴', !rows.includes('셋째757'))
    ok('소속 아닌 남의757 안 나옴 · 지금 회사(C1)도 안 나옴', !rows.includes('남의757') && rows.length === 2)
    const sub = async (n) => sp(await p.locator(`[data-prev-due-other-row="${n}"] [data-prev-due-other-sub]`).innerText().catch(() => ''))
    const n5 = nearOf([10, 15, last]), n2 = nearOf([10, last])
    ok(`다섯757: '남은 신고 3건 · ${mm}/${n5}까지'`, (await sub('다섯757')) === `남은 신고 3건 · ${mm}/${n5}까지`, await sub('다섯757'))
    ok(`둘째757: 받은 근로내용확인신고 빼고 '남은 신고 2건 · ${mm}/${n2}까지'`, (await sub('둘째757')) === `남은 신고 2건 · ${mm}/${n2}까지`, await sub('둘째757'))
    const chip = async (n) => p.locator(`[data-prev-due-other-row="${n}"] [data-prev-due-dday]`).getAttribute('data-prev-due-dday').catch(() => null)
    ok(`기한 칩 D-${dd(n5)} (둘 다)`, (await chip('다섯757')) === String(dd(n5)) && (await chip('둘째757')) === String(dd(n2)))
    ok('금액·사람 이름은 안 보임 (건수·기한만)', !/원|명/.test(sp(await sib(p).locator('ul').innerText().catch(() => ''))))
    const subH = await p.locator('[data-prev-due-other-sub]').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)))
    ok('360px: 줄마다 둘째 줄 한 줄', subH.length === 2 && subH.every((h) => h <= 18), JSON.stringify(subH))
    const as = await anim(sib(p))
    ok('칸 올라옴 0.25초 (rise)', as.name.includes('rise') && Math.abs(as.dur - 0.25) < 0.01, JSON.stringify(as))
    const order = await p.evaluate(() => {
      const a = document.querySelector('[data-prev-due]'), s = document.querySelector('[data-prev-due-other]'), n = document.querySelector('[data-month-nav]')
      const F = Node.DOCUMENT_POSITION_FOLLOWING
      return !!a && !!s && !!n && !!(a.compareDocumentPosition(s) & F) && !!(s.compareDocumentPosition(n) & F)
    })
    ok("자리: '12월분 신고' 칸 다음 · 달 고르기 위", order)
    ok('360px: 화면 옆으로 안 밀림', await noSide(p))
    if (SHOTS) {
      await own(p).scrollIntoViewIfNeeded().catch(() => {})
      await p.waitForTimeout(600)
      // 아래 메뉴에 안 가리게: 두 칸을 머리줄 바로 밑으로 올린 뒤 보이는 화면에서 찍음
      const a0 = await own(p).boundingBox()
      if (a0) await p.evaluate((dy) => window.scrollBy({ top: dy, behavior: 'instant' }), a0.y - 96)
      await p.waitForTimeout(300)
      const a = await own(p).boundingBox(), s = await sib(p).boundingBox()
      if (a && s) await p.screenshot({ path: `${SHOTS}/757-cards.png`, clip: { x: 0, y: Math.max(0, a.y - 8), width: 360, height: s.y + s.height - a.y + 16 } }).catch(() => {})
    }

    // ── ② 위조: 소속 아닌 회사로 바꾸기 → 거절 · 쿠키 그대로 ──
    await p.locator('[data-prev-due-other-row="둘째757"] input[name="company"]').evaluate((e, v) => { e.value = v }, CO4)
    await Promise.all([p.waitForURL(/\/admin(\?|$)/, { timeout: 20000 }).catch(() => {}), p.locator('[data-prev-due-other-row="둘째757"] button').click()])
    const refused = await p.waitForFunction(() => document.body.innerText.includes('들어갈 수 없는 회사예요'), null, { timeout: 6000 }).then(() => true).catch(() => false)
    ok("위조 회사(남의757): '들어갈 수 없는 회사예요'", refused, p.url())
    ok('위조 뒤 회사 쿠키 그대로 C1', (await coCookie(ctx)) === C1)
    // 위조: 돌아갈 주소를 바꿔 보내면 허용된 모양이 아니라 정산 목록으로만 (land 없음)
    await open(p)
    await p.locator('[data-prev-due-other-row="둘째757"] input[name="back"]').evaluate((e, v) => { e.value = v }, `/admin/reports?month=${prev}&land=downloads&x=1`)
    await Promise.all([p.waitForURL(/\/admin\/reports\?m=/, { timeout: 20000 }).catch(() => {}), p.locator('[data-prev-due-other-row="둘째757"] button').click()])
    ok('이상한 돌아갈 주소 → 정산 화면으로만 (month·land 없음)', /\/admin\/reports\?m=/.test(p.url()) && !p.url().includes('land=') && !p.url().includes('month='), p.url())
    await ctx.addCookies([{ name: 'hw_company', value: C1, url: D }])

    // ── ③ 누르면 그 회사 지난달 '신고자료 내려받기' 칸으로 ──
    await open(p)
    await p.locator('[data-prev-due-other-row="둘째757"]').scrollIntoViewIfNeeded().catch(() => {})
    await Promise.all([p.waitForURL(new RegExp(`month=${prev}&land=downloads`), { timeout: 20000 }).catch(() => {}), p.locator('[data-prev-due-other-row="둘째757"] button').click()])
    ok(`주소 ?month=${prev}&land=downloads`, p.url().includes(`month=${prev}&land=downloads`), p.url())
    const toast = await p.waitForFunction((t) => document.body.innerText.includes(t), `둘째757 화면으로 바꿨어요 · ${pm}월 신고자료`, { timeout: 6000 }).then(() => true).catch(() => false)
    ok(`안내 '둘째757 화면으로 바꿨어요 · ${pm}월 신고자료'`, toast)
    ok('회사 쿠키 = 둘째757 (서버가 소속 확인 뒤)', (await coCookie(ctx)) === CO2, (await coCookie(ctx)).split(',').map((v) => v.slice(-4)).join(' '))
    await p.locator('#report-downloads').waitFor({ timeout: 20000 }).catch(() => {})
    const filled = await p.waitForFunction(() => document.getElementById('report-downloads')?.hasAttribute('data-filled'), null, { timeout: 3000 }).then(() => true).catch(() => false)
    ok("도착: '신고자료 내려받기' 칸 한 번 반짝", filled)
    await p.waitForTimeout(700)
    ok('도착 칸이 화면 안에 보임', await p.locator('#report-downloads').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 }).catch(() => false))
    ok('도착 뒤 360px 옆으로 안 밀림', await noSide(p))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/757-land.png` }).catch(() => {})

    // ── ④ 둘째757 이번 달: 제 칸에 '✓ 받음' + 초록 점 · 다른 회사 칸엔 C1 · 다섯 (둘째 없음) ──
    await open(p)
    ok('둘째757 화면: 제 칸 있음', (await own(p).count()) === 1)
    if (dd(15) >= 0) {
      ok("근로내용확인신고 줄 '✓ 받음'", (await own(p).locator('[data-prev-due-item="employment"] [data-prev-due-done]').count()) === 1)
      const ec = await own(p).locator('[data-prev-due-dot="employment"]').getAttribute('class').catch(() => '')
      ok('그 점은 초록', (ec || '').includes('bg-emerald-500'), ec)
    }
    const rows2 = await rowsOf(p)
    ok('다른 회사 칸: 다섯757 + C1 (지금 회사 둘째757은 없음)', rows2.length === 2 && rows2.includes('다섯757') && !rows2.includes('둘째757') && !rows2.includes('셋째757') && !rows2.includes('남의757'), JSON.stringify(rows2))
    await ctx.close()

    // ── ⑤ 움직임 줄이기 ──
    ;({ ctx, p } = await mk(M757, C1, { reducedMotion: 'reduce' }))
    await open(p)
    const r1 = await anim(sib(p)), r2 = await anim(own(p).locator('[data-prev-due-fill]')), r3 = await anim(own(p).locator('[data-prev-due-dot] > span').first())
    ok('움직임 줄이기: 칸 올라옴·채움·점 톡 없음', still(r1) && still(r2) && still(r3), JSON.stringify([r1, r2, r3]))
    await ctx.close()

    // ── ⑥ 회사 간 자료 분리 ──
    ;({ ctx, p } = await mk(N757, CO4))
    await open(p)
    ok('남의757만 맡은 관리자: 제 칸만 · 다른 회사 칸 없음', (await own(p).count()) === 1 && (await sib(p).count()) === 0)
    await ctx.close()
    ;({ ctx, p } = await mk(N757, C1))
    await open(p)
    const body = sp(await p.locator('main').innerText().catch(() => ''))
    ok('쿠키를 C1로 바꿔도 다른 회사 칸 없음 · 757 회사 이름 안 보임', (await sib(p).count()) === 0 && !/둘째757|다섯757|셋째757/.test(body))
    await ctx.close()
    ;({ ctx, p } = await mk(A, C1))
    await open(p)
    const rowsA = await rowsOf(p)
    ok('최고 관리자로 들른 회사(757)는 다른 회사 칸에 안 나옴', !rowsA.some((r) => (r || '').includes('757')), JSON.stringify(rowsA))
    await ctx.close()
  } catch (e) {
    ok('예외 없음', false, String(e && e.stack || e).slice(0, 300))
  } finally {
    await cleanup()
    await b.close()
    console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
    process.exit(fails ? 1 : 0)
  }
})()
