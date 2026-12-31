// ✏️ 정기 개선 2026-12-31 18:35 새 파일
// 기능(근무자 휴대폰 · 서명) · 공고 화면 '서류' 줄: 내 서류가 이미 왔으면 '모집 마감 후 앱에서 전자서명' 대신 내 상태 한 줄
//   서명 전 → '아직 서명 전 · 서명하기 ›' / 일부 서명 → '서명 n/m건 · 이어서 서명 ›' / 다 서명 → '✓ 서명 끝 · M/D · 보기 ›' (가장 최근 서명)
//   로그인 전·관리자·서류 없는 근무자는 예전 글씨 그대로 · ✓ 톡 0.25s · 움직임 줄이기면 멈춤
// 디자인 · 정산 탭 '늦게 시작한 근무' 상자: 둘째 줄이 '·'로 시작하지 않게 (글자 그대로)
//         · 지원자 탭 '끝난 행사' 표가 첫 줄(대기 n명 옆)로 — 휴대폰에서 혼자 셋째 줄에 떨어지지 않게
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
const DOC = 'dddddddd-0000-4000-8000-000000000004' // seed: W · J · 근로계약서 · 서명 전
const U = 'bbbbbbbb-0000-4000-8000-000000007231' // 서류 없는 새 근무자
const L = 'bbbbbbbb-0000-4000-8000-000000007232' // 늦게 시작한 근무자
const JE = 'cccccccc-0000-4000-8000-000000007231' // 어제 끝난 공고 (대기 1명)
const LA = 'aaaa7231-0000-4000-8000-000000007231', LT = 'aaaa7232-0000-4000-8000-000000007232', EA = 'aaaa7233-0000-4000-8000-000000007233'
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const stateText = (loc) => loc.innerText().then((t) => sp(t).replace(/^✓\s*/, '')).catch(() => '')
// '·'가 줄 맨 앞에 오는지: 글자마다 줄 위치를 재서 '·'와 바로 앞 글자가 같은 줄인지
const dotLines = (loc) => loc.evaluate((el) => {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const cs = []
  let n
  while ((n = w.nextNode())) for (let i = 0; i < n.data.length; i++) {
    const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1)
    const b = r.getClientRects()[0]
    if (b && b.width > 0) cs.push({ c: n.data[i], top: Math.round(b.top) })
  }
  let dots = 0, bad = 0
  const lines = new Set(cs.map((c) => c.top)).size
  for (let i = 0; i < cs.length; i++) {
    if (cs[i].c !== '·') continue
    dots++
    let j = i - 1
    while (j >= 0 && /\s/.test(cs[j].c)) j--
    if (j >= 0 && Math.abs(cs[j].top - cs[i].top) > 4) bad++
  }
  return { dots, bad, lines }
}).catch((e) => ({ e: e.message }))

;(async () => {
  const docs0 = await rest(`signed_docs?job_id=eq.${J}&user_id=eq.${W}`)
  const other = docs0.find((d) => d.id !== DOC)
  ok('준비: seed 서류 2건 (서명 전 1 · 서명함 1)', docs0.length === 2 && docs0.some((d) => d.id === DOC && d.status === 'pending') && other?.status === 'signed', docs0.map((d) => d.status).join(','))
  const [uw] = await rest(`users?id=eq.${W}`)
  const [job] = await rest(`jobs?id=eq.${J}`)
  const [app0] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const { applications: _a, company: _c, ...jobRow } = job
  await rest('users', 'POST', { ...uw, id: U, name: '새사람723', phone: null })
  await rest('users', 'POST', { ...uw, id: L, name: '늦게723', phone: null })
  const today = kday(0), yday = kday(-1)
  // 지원 행에 붙는 사람 정보(user)도 같이 — 없으면 화면이 사람 이름을 못 읽음 (전화번호는 비움)
  const userOf = (id, name) => ({ ...(app0.user ?? {}), id, name, phone: null })
  await rest('applications', 'POST', { ...app0, id: LA, user_id: L, status: 'approved', user: userOf(L, '늦게723') })
  await rest('attendance', 'POST', {
    id: LT, company_id: C1, job_id: J, user_id: L, work_date: today, clock_in: kst(today, '13:30'), clock_out: kst(today, '18:00'), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app', confirmed: true, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null, job: jobRow,
  })
  await rest('jobs', 'POST', { ...jobRow, id: JE, title: '끝난 행사 723', start_date: yday, end_date: yday, status: 'closed', required_docs: [], created_at: new Date().toISOString() })
  await rest('applications', 'POST', { ...app0, id: EA, job_id: JE, user_id: U, status: 'applied', user: userOf(U, '새사람723'), job: { ...(app0.job ?? {}), id: JE, title: '끝난 행사 723', start_date: yday, end_date: yday, status: 'closed' } })

  const b = await chromium.launch()
  const errs = []
  const page = async (who, { reduce = false, width = 360 } = {}) => {
    const ctx = await b.newContext({ viewport: { width, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); sessionStorage.setItem('photo-prompt-later', '1') } catch {} })
    if (who) await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const jobPage = async (p) => { await p.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' }); await p.locator('[data-doc-lines]').waitFor({ timeout: 15000 }).catch(() => {}); await p.waitForTimeout(350) }
  try {
    // ── 1. 서명 1건 남음 → '서명 1/2건 · 이어서 서명 ›' ──
    const w = await page(W)
    await jobPage(w)
    const lines = w.locator('[data-doc-lines]')
    const pend = lines.locator('[data-my-doc-state=pending]')
    ok("서명 남음: '서명 1/2건 · 이어서 서명 ›'", (await pend.count()) === 1 && (await stateText(pend)) === '서명 1/2건 · 이어서 서명 ›', await stateText(pend))
    ok('→ 서명 안 한 서류로', ((await pend.getAttribute('href').catch(() => '')) || '').endsWith(`/docs/${DOC}`), await pend.getAttribute('href').catch(() => ''))
    const lt = sp(await lines.innerText().catch(() => ''))
    ok("서류 이름은 그대로 · '모집 마감 후 앱에서 전자서명'은 안 보임", lt.includes('근로계약서') && !lt.includes('모집 마감 후 앱에서 전자서명'), lt)
    const ph = await pend.evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => 99)
    ok('한 줄 (360px)', ph < 26, String(ph))
    ok('360px 옆으로 안 밀림', await noSide(w))
    if (SHOTS) await lines.locator('xpath=ancestor::*[self::div or self::li][1]').screenshot({ path: `${SHOTS}/1-pending.png` }).catch(() => {})
    await pend.click()
    await w.waitForURL(new RegExp(`/docs/${DOC}`), { timeout: 15000 }).catch(() => {})
    ok('누르면 그 서류 화면', w.url().includes(`/docs/${DOC}`), w.url())

    // ── 2. 서명한 것 없음(다른 서류 무효) → '아직 서명 전 · 서명하기 ›' ──
    await rest(`signed_docs?id=eq.${other.id}`, 'PATCH', { status: 'void' })
    await jobPage(w)
    ok("서명한 것 없음: '아직 서명 전 · 서명하기 ›'", (await stateText(pend)) === '아직 서명 전 · 서명하기 ›', await stateText(pend))

    // ── 3. 다 서명 → '✓ 서명 끝 · 12/31 · 보기 ›' ──
    await rest(`signed_docs?id=eq.${DOC}`, 'PATCH', { status: 'signed', signed_at: kst(today, '08:00') })
    await jobPage(w)
    const sig = lines.locator('[data-my-doc-state=signed]')
    const mdT = `${Number(today.slice(5, 7))}/${Number(today.slice(8, 10))}`
    ok(`다 서명: '✓ 서명 끝 · ${mdT} · 보기 ›'`, (await sig.count()) === 1 && (await pend.count()) === 0 && (await stateText(sig)) === `서명 끝 · ${mdT} · 보기 ›` && (await sig.innerText().catch(() => '')).trim().startsWith('✓'), await sig.innerText().catch(() => ''))
    ok('→ 서명한 서류 보기', ((await sig.getAttribute('href').catch(() => '')) || '').endsWith(`/docs/${DOC}`))
    ok('✓ 톡 0.25s', /^pop .*0\.25s/.test(await anim(sig.locator('span[aria-hidden]').first())), await anim(sig.locator('span[aria-hidden]').first()))
    const sh = await sig.evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => 99)
    ok('한 줄 (360px)', sh < 26, String(sh))

    // ── 4. 두 건 다 서명 → '서명 끝 2건 · 가장 최근 서명 날짜' (만든 날 같아도 서명 시각으로) ──
    await rest(`signed_docs?id=eq.${other.id}`, 'PATCH', { status: 'signed' })
    await jobPage(w)
    ok(`2건 서명: '서명 끝 2건 · ${mdT} · 보기 ›' (최근 서명 = 근로계약서)`, (await stateText(sig)) === `서명 끝 2건 · ${mdT} · 보기 ›` && ((await sig.getAttribute('href').catch(() => '')) || '').endsWith(`/docs/${DOC}`), `${await stateText(sig)} ${await sig.getAttribute('href').catch(() => '')}`)
    if (SHOTS) await lines.locator('xpath=ancestor::*[self::div or self::li][1]').screenshot({ path: `${SHOTS}/2-signed.png` }).catch(() => {})
    const r = await page(W, { reduce: true })
    await jobPage(r)
    ok('움직임 줄이기: ✓ 멈춤', (await anim(r.locator('[data-my-doc-state=signed] span[aria-hidden]').first())).startsWith('none'), await anim(r.locator('[data-my-doc-state=signed] span[aria-hidden]').first()))

    // ── 5. 로그인 전 · 관리자 · 서류 없는 근무자 → 예전 글씨 그대로 ──
    for (const [label, who] of [['로그인 전', null], ['관리자', A], ['서류 없는 근무자', U]]) {
      const p = await page(who)
      await jobPage(p)
      const t = sp(await p.locator('[data-doc-lines]').innerText().catch(() => ''))
      ok(`${label}: '모집 마감 후 앱에서 전자서명' 그대로 · 내 상태 줄 없음`, t.includes('모집 마감 후 앱에서 전자서명') && (await p.locator('[data-my-doc-state]').count()) === 0, t)
    }

    // ── 6. 정산 탭 '늦게 시작한 근무': 줄 앞머리가 '·'로 시작하지 않음 (글자는 그대로) ──
    for (const width of [360, 320]) {
      const a = await page(A, { width })
      await a.goto(`${D}/admin/jobs/${J}?tab=pay`, { waitUntil: 'networkidle' })
      await a.locator('[data-pay-late]').first().waitFor({ state: 'attached', timeout: 15000 }).catch(() => {})
      await a.evaluate(() => { const d = document.querySelector('[data-pay-late]')?.closest('details'); if (d) d.open = true })
      await a.waitForTimeout(400)
      const top = a.locator('[data-pay-late-top]')
      const tt = sp(await top.innerText().catch(() => ''))
      ok(`${width}px 늦게 시작: 글자 그대로 ('… (외 n건) · 시작 뒤만 들어가요')`, /늦게\(\d\d:\d\d\)( \(외 \d+건\))? · 시작 뒤만 들어가요$/.test(tt), tt) // ✏️ 정기 개선 2027-01-01 02:35: '(외 n건)'은 기본 근무자 기록(목업 시작 시각)에 따라 있거나 없음 — 새벽에 목업을 켜면 늦은 근무가 1건뿐 (예전: (외 n건) 꼭 있어야 함)
      const dl = await dotLines(top)
      ok(`${width}px 늦게 시작: '·' ${dl.dots}개 모두 앞 글자와 같은 줄 (줄 ${dl.lines})`, dl.dots >= 2 && dl.bad === 0, JSON.stringify(dl))
      ok(`${width}px 정산 탭 옆으로 안 밀림`, await noSide(a))
      if (SHOTS && width === 360) await a.locator('[data-pay-late]').screenshot({ path: `${SHOTS}/3-late.png` }).catch(() => {})
    }

    // ── 7. 지원자 탭 '끝난 행사' 표: 첫 줄('대기 n명' 옆) ──
    const e = await page(A)
    await e.goto(`${D}/admin/jobs/${JE}?tab=apps`, { waitUntil: 'networkidle' })
    await e.locator('[data-apps-head]').waitFor({ timeout: 15000 }).catch(() => {})
    const ended = e.locator('[data-apps-ended]')
    ok("끝난 공고 · 대기 1명: '끝난 행사' 표 (글자 그대로)", (await ended.count()) === 1 && sp(await ended.innerText().catch(() => '')) === '끝난 행사', String(await ended.count()))
    const pos = await e.locator('[data-apps-head] > p').evaluate((p) => {
      const b = p.querySelector('[data-apps-ended]')?.getBoundingClientRect()
      const r = document.createRange(); r.selectNodeContents(p); const first = r.getClientRects()[0]
      return b && first ? { dy: Math.round(Math.abs(b.top + b.height / 2 - (first.top + first.height / 2))), before: (p.textContent || '').indexOf('끝난 행사') > (p.textContent || '').indexOf('대기') } : null
    }).catch(() => null)
    ok("'끝난 행사' 표가 첫 줄 '대기 n명' 바로 뒤", !!pos && pos.dy <= 8 && pos.before, JSON.stringify(pos))
    ok('톡 0.25s', /^pop .*0\.25s/.test(await anim(ended)), await anim(ended))
    ok('360px 지원자 탭 옆으로 안 밀림', await noSide(e))
    if (SHOTS) await e.locator('[data-apps-head] > p').screenshot({ path: `${SHOTS}/4-ended.png` }).catch(() => {})
    const er = await page(A, { reduce: true })
    await er.goto(`${D}/admin/jobs/${JE}?tab=apps`, { waitUntil: 'networkidle' })
    ok('움직임 줄이기: 표 멈춤', (await anim(er.locator('[data-apps-ended]'))).startsWith('none'), await anim(er.locator('[data-apps-ended]')))

    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    fails++
    console.log('FAIL  예외 ' + (e?.message ?? e))
  } finally {
    await b.close().catch(() => {})
    for (const d of docs0) await rest(`signed_docs?id=eq.${d.id}`, 'PATCH', { status: d.status, signed_at: d.signed_at ?? null })
    await rest(`applications?id=eq.${EA}`, 'DELETE')
    await rest(`applications?id=eq.${LA}`, 'DELETE')
    await rest(`attendance?id=eq.${LT}`, 'DELETE')
    await rest(`jobs?id=eq.${JE}`, 'DELETE')
    await rest(`users?id=eq.${U}`, 'DELETE')
    await rest(`users?id=eq.${L}`, 'DELETE')
    const back = await rest(`signed_docs?job_id=eq.${J}&user_id=eq.${W}`)
    ok('정리: seed 서류 원래대로', back.length === 2 && back.every((d) => d.status === docs0.find((x) => x.id === d.id)?.status))
  }
  console.log(fails ? `FAIL ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
