// ✏️ 정기 개선 2027-01-01 05:35 새 파일
// (1) 근무자 홈: 회사 담당자가 내 대화방으로 보낸 '📣 새 모집' 공고 카드에 '📣 나에게 온 모집 · 어제' 칩 + 목록 위 '나에게 온 모집 n개' 줄 → #invited 카드
//     지원한 공고·근무자가 쓴 글·다른 글·다른 사람 대화방·회사가 안 맞는 글(공고 회사 ≠ 글 회사)은 안 셈 · 회사 2곳이면 '회사 2곳'
// (2) 근무자 대화방: '📣 새 모집' 말풍선의 긴 '지원하기: 주소' 줄 → 말풍선 아래 버튼 하나 (지원 전 '지원하러 가기 ›' · 지원함 ✓ · 끝난 모집 '다른 공고 보기 ›')
//     다른 회사 공고를 가리키는 글은 버튼 없이 예전 그대로 · 관리자 화면은 그대로
// (3) 움직임 줄이기 · 360px 옆으로 안 밀림 · 오류 없음
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래는 batch715와 같은 로그인 도우미 (12~25줄)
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

// (rest · noSide · sp · A · W · C1 · J 는 위 도우미 줄에 이미 있음)
const id = (p, n) => `${p}-0000-4000-8000-${(0x7340000 + n).toString(16).padStart(12, '0')}`
const [JN, JA, JC, JF, JG, JW, JO, JU] = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => id('cccccccc', n))
const C2 = id('99999999', 9)
const U9 = id('bbbbbbbb', 9)
const MIDS = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => 7340000 + n)
const kday = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jobBase } = j0
  const { job: _wj, user: _wu, ...wa } = (await rest(`applications?user_id=eq.${W}&job_id=eq.${J}`))[0]
  const clean = async () => {
    for (const m of MIDS) await rest(`messages?id=eq.${m}`, 'DELETE')
    await rest(`applications?id=eq.${id('11111111', 1)}`, 'DELETE')
    for (const j of [JN, JA, JC, JF, JG, JW, JO, JU]) await rest(`jobs?id=eq.${j}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    await rest(`users?id=eq.${U9}`, 'DELETE')
  }
  await clean()
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '남의734', created_at: '2026-12-01T00:00:00Z' })
  await rest('users', 'POST', { ...uw, id: U9, name: '다른734', phone: null, nickname: null, emergency_phone: null, created_at: '2026-12-01T00:00:00Z' })
  const coName = (co) => (co === C1 ? c1.company_name : '남의734')
  const job = (jid, co, title, n, status) => ({ ...jobBase, id: jid, company_id: co, company: { company_name: coName(co), verified: true }, title, audience: 'worker', start_date: kday(n), end_date: kday(n), start_time: '09:00:00', end_time: '18:00:00', day_times: null, status, headcount: 5, applications: [], attendance: [] })
  await rest('jobs', 'POST', job(JN, C1, '알림734 행사', 1, 'open'))
  await rest('jobs', 'POST', job(JA, C1, '지원함734 행사', 2, 'open'))
  await rest('jobs', 'POST', job(JC, C1, '마감734 행사', 2, 'closed'))
  await rest('jobs', 'POST', job(JF, C2, '남의734 행사', 3, 'open'))
  await rest('jobs', 'POST', job(JG, C2, '엇갈림734 행사', 3, 'open'))
  await rest('jobs', 'POST', job(JW, C1, '내글734 행사', 3, 'open'))
  await rest('jobs', 'POST', job(JO, C1, '딴글734 행사', 3, 'open'))
  await rest('jobs', 'POST', job(JU, C1, '남대화734 행사', 3, 'open'))
  const at = new Date(Date.now() - 864e5 * 3).toISOString()
  await rest('applications', 'POST', { ...wa, id: id('11111111', 1), user_id: W, job_id: JA, company_id: C1, status: 'applied', available_dates: null, held_at: null, decided_at: null, created_at: at, job: { id: JA, title: '지원함734 행사' } })
  const yest = new Date(`${kday(-1)}T10:00:00+09:00`).toISOString()
  const body = (title, jid) => `📣 새 모집\n${title}\n일정 · 장소\n시급 10,700원\n지원하기: ${D}/jobs/${jid}`
  const msg = (mid, jid, title, extra) => rest('messages', 'POST', { id: mid, thread_user_id: W, sender_id: A, from_admin: true, company_id: C1, job_id: jid, body: body(title, jid), read_at: yest, created_at: yest, job: { id: jid, title }, ...extra })
  await msg(MIDS[0], JN, '알림734 행사') // 이 회사 · 지원 전 → 칩 + 버튼
  await msg(MIDS[1], JA, '지원함734 행사') // 지원함 → 칩 없음 · 버튼 '지원했어요'
  await msg(MIDS[2], JC, '마감734 행사') // 마감 → 목록 칩 없음 · 버튼 '모집이 끝났어요'
  await msg(MIDS[3], JF, '남의734 행사', { company_id: C2 }) // 다른 회사가 보낸 진짜 알림 → 칩 (회사 2곳)
  await msg(MIDS[4], JG, '엇갈림734 행사') // 글 회사(C1) ≠ 공고 회사(C2) → 안 셈 · 대화방 버튼 없음
  await rest(`messages?id=eq.${MIDS[4]}`, 'PATCH', { company_id: C1 }) // 넣을 때는 공고 회사로 채워지므로 (실제 DB 트리거와 같음) 뒤에 억지로 엇갈리게
  await msg(MIDS[5], JW, '내글734 행사', { from_admin: false, sender_id: W }) // 근무자가 쓴 글 → 안 셈
  await msg(MIDS[6], JO, '딴글734 행사', { body: '내일 일정 확인 부탁드려요' }) // 다른 글 → 안 셈
  await msg(MIDS[7], JU, '남대화734 행사', { thread_user_id: U9 }) // 다른 사람 대화방 → 안 셈
  await msg(MIDS[8], JN, '알림734 행사', { created_at: new Date(`${kday(-3)}T10:00:00+09:00`).toISOString(), read_at: yest }) // 더 예전 알림 → 마지막(어제)만

  const b = await chromium.launch()
  const errs = []
  const mk = async (rm = false, who = W) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: rm ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return { ctx, p }
  }
  const card = (p, jid) => p.locator(`a[href="/jobs/${jid}"]`).first()
  const chipOf = (p, jid) => card(p, jid).locator('[data-card-invited]')

  // ── (1) 홈 카드 칩 + 목록 위 줄
  {
    const { ctx, p } = await mk()
    await p.goto(`${D}/`, { waitUntil: 'networkidle' })
    await card(p, JN).waitFor({ timeout: 15000 })
    await p.waitForTimeout(400)
    const c1t = sp(await chipOf(p, JN).innerText().catch(() => ''))
    ok("알림734: '📣 나에게 온 모집 · 어제' (마지막 알림 기준)", c1t === '📣 나에게 온 모집 · 어제', c1t)
    ok('칩 설명 (title)', (await chipOf(p, JN).getAttribute('title').catch(() => '')) === '이 회사 담당자가 나에게 이 모집을 알려 줬어요')
    ok('칩 톡 (pop)', (await chipOf(p, JN).evaluate((e) => getComputedStyle(e).animationName).catch(() => '')) === 'pop')
    const fC = sp(await chipOf(p, JF).innerText().catch(() => ''))
    ok("남의734(다른 회사가 보낸 진짜 알림): 칩 있음", fC === '📣 나에게 온 모집 · 어제', fC)
    for (const [jid, why] of [[JA, '지원한 공고'], [JG, '글 회사 ≠ 공고 회사'], [JW, '근무자가 쓴 글'], [JO, '다른 글'], [JU, '다른 사람 대화방']]) {
      const n = await card(p, jid).count()
      ok(`${why}: 칩 없음`, n === 1 && (await chipOf(p, jid).count()) === 0, `card=${n}`)
    }
    ok('마감 공고 카드엔 칩 없음', (await chipOf(p, JC).count()) === 0)
    const row = p.locator('[data-invited-row]')
    const rt = sp(await row.innerText().catch(() => ''))
    ok("목록 위 '📣 나에게 온 모집 2개 · 회사 2곳 보기 ↓'", /나에게 온 모집 2개/.test(rt) && /회사 2곳/.test(rt) && /보기 ↓/.test(rt), rt)
    ok('줄 올라옴 (rise)', (await row.evaluate((e) => getComputedStyle(e).animationName).catch(() => '')) === 'rise')
    const rb = await row.evaluate((e) => { const t = e.querySelector('.truncate'); return { h: Math.round(e.getBoundingClientRect().height), cut: t ? t.scrollWidth > t.clientWidth + 1 : null } })
    ok('줄 한 줄 (높이 < 56px) · 글 안 잘림 (360px)', rb.h < 56 && rb.cut === false, JSON.stringify(rb))
    const firstId = await p.locator('[data-job-list] a[data-card-invited], [data-job-list] a:has([data-card-invited])').first().getAttribute('href').catch(() => '')
    const anchorHref = await row.getAttribute('href')
    ok('줄 → 첫 칩 카드 자리 (#invited 또는 더 보기 자리)', anchorHref === '#invited' || /^#more-/.test(anchorHref ?? ''), anchorHref)
    const anc = p.locator(anchorHref ?? '#invited')
    ok('그 자리 카드 = 첫 칩 카드', (await anc.getAttribute('href').catch(() => '')) === firstId, `${firstId}`)
    ok('옆으로 안 밀림 (360px)', await noSide(p))
    if (SHOTS) {
      await row.scrollIntoViewIfNeeded()
      await p.screenshot({ path: `${SHOTS}/home-row.png` }).catch(() => {})
    }
    await row.click()
    await p.waitForTimeout(700)
    ok('누르면 주소 끝이 그 자리', new URL(p.url()).hash === anchorHref, p.url())
    const vis = await anc.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight })
    ok('그 카드가 화면 안으로', vis)
    if (SHOTS) await anc.screenshot({ path: `${SHOTS}/card.png` }).catch(() => {})
    await ctx.close()
  }
  // 회사 공고 모음(?co=C1): 이 회사 공고만 → '회사 2곳' 없이 1개
  {
    const { ctx, p } = await mk()
    await p.goto(`${D}/?co=${C1}`, { waitUntil: 'networkidle' })
    await card(p, JN).waitFor({ timeout: 15000 })
    const rt = sp(await p.locator('[data-invited-row]').innerText().catch(() => ''))
    ok("?co=이 회사: '나에게 온 모집 1개 · 담당자가 알려 줬어요'", /나에게 온 모집 1개/.test(rt) && /담당자가 알려 줬어요/.test(rt) && !/회사 2곳/.test(rt), rt)
    ok('?co=이 회사: 남의734 공고 없음', (await card(p, JF).count()) === 0)
    await ctx.close()
  }
  // 다른 근무자(U9)는 자기 대화방 글만 → 남대화734만 칩
  {
    const { ctx, p } = await mk(false, U9)
    await p.goto(`${D}/`, { waitUntil: 'networkidle' })
    await card(p, JU).waitFor({ timeout: 15000 }).catch(() => {})
    ok('다른734: 남대화734 칩 있음 (자기 대화방)', (await chipOf(p, JU).count()) === 1)
    ok('다른734: 알림734·남의734 칩 없음 (W의 대화방 글)', (await chipOf(p, JN).count()) === 0 && (await chipOf(p, JF).count()) === 0)
    await ctx.close()
  }
  // 손님(로그인 안 함): 칩·줄 없음
  {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR' })
    const p = await ctx.newPage()
    await p.goto(`${D}/`, { waitUntil: 'networkidle' })
    await card(p, JN).waitFor({ timeout: 15000 }).catch(() => {})
    ok('손님: 칩·줄 없음', (await p.locator('[data-card-invited]').count()) === 0 && (await p.locator('[data-invited-row]').count()) === 0)
    await ctx.close()
  }

  // ── (2) 근무자 대화방 '📣 새 모집' 아래 버튼
  {
    const { ctx, p } = await mk()
    await p.goto(`${D}/me/chat?co=${C1}`, { waitUntil: 'networkidle' })
    await p.locator('[data-invite-act]').first().waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(400)
    const acts = await p.locator('[data-invite-act]').evaluateAll((els) => els.map((e) => ({ v: e.getAttribute('data-invite-act'), href: e.getAttribute('href'), t: e.textContent.replace(/\s+/g, ' ').trim(), anim: getComputedStyle(e).animationName })))
    const by = (v) => acts.filter((a) => a.v === v)
    ok("지원 전(알림734 2개): '지원하러 가기 ›' → 공고 지원 칸", by('apply').length === 2 && by('apply').every((a) => a.href === `/jobs/${JN}#apply` && a.t === '지원하러 가기 ›'), JSON.stringify(by('apply')))
    ok("지원함734: '✓ 지원했어요 · 결과를 기다려요' → 공고", by('applied').length === 1 && by('applied')[0].href === `/jobs/${JA}` && by('applied')[0].t === '지원했어요 · 결과를 기다려요', JSON.stringify(by('applied')))
    ok("마감734: '모집이 끝났어요 · 다른 공고 보기 ›' → 이 회사 공고 모음", by('closed').length === 1 && by('closed')[0].href === `/?co=${C1}#jobs` && by('closed')[0].t === '모집이 끝났어요 · 다른 공고 보기 ›', JSON.stringify(by('closed')))
    ok('버튼 톡 (pop)', acts.length > 0 && acts.every((a) => a.anim === 'pop'), JSON.stringify(acts.map((a) => a.anim)))
    ok('버튼 수 = 이 회사 공고 알림 수 (엇갈림734 · 근무자 글 · 다른 글은 버튼 없음)', acts.length === 4, String(acts.length))
    const bubbles = await p.locator('ol li').evaluateAll((lis) => lis.map((li) => ({ t: li.textContent, act: !!li.querySelector('[data-invite-act]') })).filter((x) => x.t.includes('📣 새 모집')))
    ok("버튼 있는 말풍선엔 '지원하기: 주소' 줄 없음", bubbles.filter((x) => x.act).every((x) => !x.t.includes('지원하기:')), JSON.stringify(bubbles.filter((x) => x.act).length))
    ok("엇갈림734(다른 회사 공고)는 예전 그대로 '지원하기:' 줄", bubbles.some((x) => !x.act && x.t.includes('엇갈림734') && x.t.includes('지원하기:')))
    const mt = await p.locator('ol li', { hasText: '알림734 행사' }).first().evaluate((li) => { const b = li.querySelector('[data-notice-head]'); return b ? b.textContent : null })
    ok("첫 줄 '📣 새 모집' 굵게는 그대로", mt === '📣 새 모집', mt)
    ok('옆으로 안 밀림 (360px)', await noSide(p))
    if (SHOTS) {
      const li = p.locator('ol li', { has: p.locator('[data-invite-act="apply"]') }).last()
      await li.scrollIntoViewIfNeeded()
      await li.screenshot({ path: `${SHOTS}/chat-apply.png` }).catch(() => {})
      // 사진만: 아래 입력칸·빠른 질문(고정 위치)이 말풍선을 가리지 않게 잠깐 숨김
      const hideFixed = (on) => p.evaluate((v) => { for (const el of document.querySelectorAll('body *')) { const cs = getComputedStyle(el); if (cs.position === 'fixed' || cs.position === 'sticky') { if (v) { el.dataset.shotHide = el.style.visibility; el.style.visibility = 'hidden' } else if ('shotHide' in el.dataset) { el.style.visibility = el.dataset.shotHide; delete el.dataset.shotHide } } } }, on)
      await hideFixed(true)
      const la = p.locator('ol li', { has: p.locator('[data-invite-act="applied"]') }).first()
      await la.scrollIntoViewIfNeeded()
      await la.screenshot({ path: `${SHOTS}/chat-applied.png` }).catch(() => {})
      const lc = p.locator('ol li', { has: p.locator('[data-invite-act="closed"]') }).first()
      await lc.scrollIntoViewIfNeeded()
      await lc.screenshot({ path: `${SHOTS}/chat-closed.png` }).catch(() => {})
      await hideFixed(false)
    }
    // 누르면 공고 지원 칸으로
    await p.locator(`[data-invite-act="apply"]`).last().click()
    await p.waitForURL(new RegExp(`/jobs/${JN}`), { timeout: 15000 }).catch(() => {})
    ok('지원하러 가기 → 그 공고', new RegExp(`/jobs/${JN}#apply$`).test(p.url()), p.url())
    await ctx.close()
  }
  // 관리자 화면은 그대로 (버튼 없음 · 한 줄 접힘)
  {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR' })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'alba_roster', value: roster(A), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    await p.goto(`${D}/admin/chat/${W}`, { waitUntil: 'networkidle' })
    await p.waitForTimeout(600)
    ok('관리자 대화: 버튼 없음', (await p.locator('[data-invite-act]').count()) === 0)
    await ctx.close()
  }
  // ── (3) 움직임 줄이기
  {
    const { ctx, p } = await mk(true)
    await p.goto(`${D}/`, { waitUntil: 'networkidle' })
    await card(p, JN).waitFor({ timeout: 15000 })
    ok('움직임 줄이기: 칩 톡 없음', (await chipOf(p, JN).evaluate((e) => getComputedStyle(e).animationName).catch(() => '')) === 'none')
    ok('움직임 줄이기: 줄 올라옴 없음', (await p.locator('[data-invited-row]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '')) === 'none')
    await p.goto(`${D}/me/chat?co=${C1}`, { waitUntil: 'networkidle' })
    await p.locator('[data-invite-act]').first().waitFor({ timeout: 15000 }).catch(() => {})
    ok('움직임 줄이기: 버튼 톡 없음', (await p.locator('[data-invite-act]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '')) === 'none')
    await ctx.close()
  }
  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  await clean()
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})().catch(async (e) => { console.error(e); process.exit(1) })
