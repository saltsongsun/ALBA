// 기능 · /me '이번 주 내 근무' 아래 회사 칩 (이번 주 확정 근무가 두 회사 이상일 때만): 회사 표시 + 짧은 이름 + 'n일' (많은 날 → 이름 순)
//   칩을 누르면 그 회사 근무가 없는 날 칸이 흐려짐 (0.2초) · '전체 보기'나 같은 칩을 다시 누르면 원래대로 · 화면에서만 (서버 없음)
//   한 회사 주간 · 다른 사람의 다른 회사 근무는 칩 없음 (내 확정 근무만)
// 디자인 · 이번 주 안에서 달이 바뀌는 날(1일) 칸 위에 작은 'n월' (칸 크기 그대로 · 0.25초 톡 · 움직임 줄이기면 없음)
// ✏️ 정기 개선 2026-12-30 23:35 새 파일
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x7040000 + n).toString(16).padStart(12, '0')}`
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const C2 = id('99999999', 1), C3 = id('99999999', 2)
const N = id('aaaaaaaa', 1)
const [P, L, X] = [1, 2, 3].map((n) => id('bbbbbbbb', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kst = (ms = 0) => new Date(Date.now() + 9 * 3600e3 + ms).toISOString()
const today = kst().slice(0, 10)
const kday = (n) => kst(n * 864e5).slice(0, 10)
;(async () => {
  const at = new Date(Date.now() - 20 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const coName = { [C2]: '(주)둘째704', [C3]: '셋째704' }
  const clean = async () => {
    for (const u of [P, L, X]) { await rest(`applications?user_id=eq.${u}`, 'DELETE'); await rest(`attendance?user_id=eq.${u}`, 'DELETE') }
    for (const co of [C2, C3]) { for (const j of (await rest(`jobs?company_id=eq.${co}`)) ?? []) await rest(`jobs?id=eq.${j.id}`, 'DELETE'); await rest(`company_members?company_id=eq.${co}`, 'DELETE'); await rest(`companies?id=eq.${co}`, 'DELETE') }
    for (const u of [P, L, X, N]) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  await clean()
  for (const [k, co] of [C2, C3].entries()) await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], verified: true, seal_image: null, business_no: null, join_code: `ZZZZ704${k}`, created_at: at })
  for (const [u, n] of [[P, '칠공사'], [L, '칠공사엘'], [X, '칠공사엑스']]) await rest('users', 'POST', { ...uw, id: u, name: n, phone: null, nickname: null, photo_at: new Date().toISOString(), careers: [], created_at: '2026-09-01T00:00:00Z' })
  const job = async (n, co, title, s, e, extra = {}) => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, title, status: 'open', start_date: s, end_date: e, start_time: '10:00:00', end_time: '18:00:00', day_times: null, lat: null, lng: null, gps_required: false, pay_day: null, required_docs: [], applications: [], attendance: [], audience: 'worker', pay_type: 'hourly', hourly_wage: 10700, created_at: at, ...extra })
    return jid
  }
  const app = async (n, jid, u, status) => {
    const [full] = await rest(`jobs?id=eq.${jid}`)
    await rest('applications', 'POST', { id: id('eeeeeeee', n), job_id: jid, company_id: full.company_id, user_id: u, status, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, held_at: null, created_at: at, job: full, user: { id: u, name: 'x', phone: '0' } })
  }
  // P: 둘째 2일 (내일~모레) + 셋째 1일 (3일 뒤) → 칩 '둘째704 2일' · '셋째704 1일'
  const J2 = await job(1, C2, '둘째행사704', kday(1), kday(2))
  const J3 = await job(2, C3, '셋째행사704', kday(3), kday(3))
  await app(1, J2, P, 'approved')
  await app(2, J3, P, 'approved')
  // L: 둘째 1일만 · X(다른 사람)는 셋째 확정 → L 화면에는 칩 없음
  const J4 = await job(3, C2, '한회사704', kday(2), kday(2))
  const J5 = await job(4, C3, '남의704', kday(4), kday(4))
  await app(3, J4, L, 'approved')
  await app(4, J5, X, 'approved')
  // 취소된 공고는 칩 일수에 안 들어감
  const J6 = await job(5, C3, '취소704', kday(5), kday(5), { status: 'cancelled' })
  await app(5, J6, P, 'approved')

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { rm } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(rm ? { reducedMotion: 'reduce' } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return { ctx, p }
  }
  const clip = async (p, sel, name, pad = 70) => {
    const el = p.locator(sel).first()
    await el.scrollIntoViewIfNeeded()
    await p.waitForTimeout(400)
    const bx = await el.boundingBox()
    if (SHOTS && bx) await p.screenshot({ path: `${SHOTS}/${name}`, clip: { x: 0, y: Math.max(0, bx.y - pad), width: 360, height: Math.min(740, bx.height + pad * 2) } })
  }
  const state = (p) => p.evaluate(() => {
    const sec = document.querySelector('[data-week]')
    const pick = sec?.querySelector('[data-week-co-pick]')
    const chips = [...(pick?.querySelectorAll('[data-week-co-chip]') ?? [])].map((c) => ({ id: c.getAttribute('data-week-co-chip'), text: c.textContent.replace(/\s+/g, ' ').trim(), label: c.querySelector('[data-company-label]')?.getAttribute('data-company-label') ?? '', mark: c.querySelector('[data-company-label] > :first-child')?.textContent?.trim() ?? '', pressed: c.getAttribute('aria-pressed'), w: c.getBoundingClientRect().right }))
    const lis = [...(sec?.querySelectorAll('li[data-week-day]') ?? [])].map((li) => ({ d: li.getAttribute('data-week-day'), cos: li.getAttribute('data-week-cos') ?? '', dim: li.hasAttribute('data-week-dim'), op: Number(getComputedStyle(li).opacity), tr: getComputedStyle(li).transitionDuration, co: li.querySelector('[data-week-co]')?.getAttribute('data-week-co') ?? '' }))
    const all = pick?.querySelector('[data-week-co-all]')
    const mon = sec?.querySelector('[data-week-month]')
    const monLi = mon?.closest('li')
    const monA = monLi?.querySelector('a, span[data-week-rest-day], span.flex')
    return { has: !!pick, role: pick?.getAttribute('role') ?? '', aria: pick?.getAttribute('aria-label') ?? '', chips, lis, all: all ? { text: all.textContent.trim(), anim: getComputedStyle(all).animationName } : null, sec: sec?.getAttribute('data-week-pick') ?? null,
      mon: mon ? { text: mon.textContent.trim(), day: monLi.getAttribute('data-week-day'), anim: getComputedStyle(mon).animationName, liH: monLi.getBoundingClientRect().height, cellH: monA?.getBoundingClientRect().height ?? 0, hidden: mon.closest('[aria-hidden]') != null } : null,
      cellHs: [...(sec?.querySelectorAll('li[data-week-day]') ?? [])].map((li) => Math.round(li.getBoundingClientRect().height)) }
  })
  const firstOfMonth = [1, 2, 3, 4, 5, 6].map(kday).find((d) => d.endsWith('-01')) ?? null
  try {
    // 1) 두 회사 주간 → 칩 2개 (많은 날 먼저)
    {
      const { ctx, p } = await mk(P)
      await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
      const s = await state(p)
      ok('두 회사 주간 · 회사 칩 보임', s.has && s.chips.length === 2, JSON.stringify(s.chips))
      ok("묶음 이름 '회사별로 보기' (role=group)", s.role === 'group' && s.aria === '회사별로 보기', `${s.role} ${s.aria}`)
      ok("첫 칩 '둘째704 2일' (많은 날 먼저 · 짧은 이름)", s.chips[0]?.id === C2 && s.chips[0]?.label === '둘째704' && /2일$/.test(s.chips[0]?.text ?? ''), JSON.stringify(s.chips[0]))
      ok("둘째 칩 '셋째704 1일' (취소된 공고 날은 안 셈)", s.chips[1]?.id === C3 && s.chips[1]?.label === '셋째704' && /1일$/.test(s.chips[1]?.text ?? ''), JSON.stringify(s.chips[1]))
      const coCells = s.lis.filter((l) => l.co)
      ok('칩 회사 표시 = 칸의 첫 글자', s.chips.every((c) => coCells.some((l) => l.co.includes(c.mark))), JSON.stringify({ marks: s.chips.map((c) => c.mark), cells: coCells.map((l) => l.co) }))
      ok('처음엔 아무 칸도 안 흐림 · 눌린 칩 없음', s.lis.every((l) => !l.dim) && s.chips.every((c) => c.pressed === 'false') && !s.all)
      ok('칸 7개 모두 날짜 표시', s.lis.length === 7 && s.lis[0].d === today, JSON.stringify(s.lis.map((l) => l.d)))
      ok('칸 흐림 0.2초 움직임', s.lis.every((l) => l.tr === '0.2s'), s.lis[0]?.tr)
      ok('칩이 화면 안 (360px)', s.chips.every((c) => c.w <= 360))
      ok('360px 옆으로 안 넘침 (/me)', await noSide(p))
      // 달 바뀌는 날 표시
      if (firstOfMonth) {
        ok(`'${Number(firstOfMonth.slice(5, 7))}월' 표시가 ${firstOfMonth} 칸에`, !!s.mon && s.mon.day === firstOfMonth && s.mon.text === `${Number(firstOfMonth.slice(5, 7))}월`, JSON.stringify(s.mon))
        ok("'n월' 표시 톡 (pop) · 읽어 주기 안 함", !!s.mon && /pop/.test(s.mon.anim) && s.mon.hidden, JSON.stringify(s.mon))
        ok('칸 크기 그대로 (모든 칸 높이 같음)', new Set(s.cellHs).size === 1, JSON.stringify(s.cellHs))
      } else {
        ok('이번 주에 1일이 없으면 달 표시 없음', !s.mon, JSON.stringify(s.mon))
      }
      ok('오늘 칸에는 달 표시 없음', !s.mon || s.mon.day !== today)
      await clip(p, '[data-week]', '704-week-cos.png', 16)
      // 2) 셋째 칩 누르기 → 셋째 근무 없는 날 흐림
      await p.locator(`[data-week-co-chip="${C3}"]`).click()
      await p.waitForTimeout(450)
      const t = await state(p)
      const c3days = t.lis.filter((l) => l.cos.split(' ').includes(C3)).map((l) => l.d)
      ok('셋째 칩 눌림 (aria-pressed)', t.chips.find((c) => c.id === C3)?.pressed === 'true' && t.chips.find((c) => c.id === C2)?.pressed === 'false')
      ok('셋째 근무 날만 진하게 (그 날 = 3일 뒤)', c3days.length === 1 && c3days[0] === kday(3) && t.lis.every((l) => l.dim === !c3days.includes(l.d)), JSON.stringify(t.lis.map((l) => [l.d, l.dim])))
      ok('흐린 칸 불투명도 0.3', t.lis.filter((l) => l.dim).every((l) => Math.abs(l.op - 0.3) < 0.02) && t.lis.filter((l) => !l.dim).every((l) => l.op === 1), JSON.stringify(t.lis.map((l) => l.op)))
      ok("'전체 보기' 버튼 톡 (pop)", !!t.all && t.all.text === '전체 보기' && /pop/.test(t.all.anim), JSON.stringify(t.all))
      ok('묶음에 고른 회사 표시 (data-week-pick)', t.sec === C3, t.sec)
      ok('360px 옆으로 안 넘침 (고른 뒤)', await noSide(p))
      await clip(p, '[data-week]', '704-week-pick.png', 16)
      // 3) 둘째 칩으로 바꾸기
      await p.locator(`[data-week-co-chip="${C2}"]`).click()
      await p.waitForTimeout(300)
      const u = await state(p)
      const c2days = u.lis.filter((l) => l.cos.split(' ').includes(C2)).map((l) => l.d)
      ok('둘째로 바꾸면 둘째 2일만 진하게', c2days.length === 2 && u.lis.every((l) => l.dim === !c2days.includes(l.d)) && c2days.includes(kday(1)) && c2days.includes(kday(2)), JSON.stringify(u.lis.map((l) => [l.d, l.dim])))
      // 4) 같은 칩 다시 누르면 원래대로
      await p.locator(`[data-week-co-chip="${C2}"]`).click()
      await p.waitForTimeout(300)
      const v = await state(p)
      ok('같은 칩 다시 누르면 흐림 풀림', v.lis.every((l) => !l.dim) && v.chips.every((c) => c.pressed === 'false') && !v.all && v.sec == null, JSON.stringify(v.lis.map((l) => l.dim)))
      // 5) '전체 보기'로 풀기
      await p.locator(`[data-week-co-chip="${C3}"]`).click()
      await p.waitForTimeout(200)
      await p.locator('[data-week-co-all]').click()
      await p.waitForTimeout(300)
      const w = await state(p)
      ok("'전체 보기' 누르면 흐림 풀림 · 버튼 사라짐", w.lis.every((l) => !l.dim) && !w.all && w.chips.every((c) => c.pressed === 'false'))
      // 6) 칸 누르기는 그대로 (근무 카드로)
      const href = await p.locator(`li[data-week-day="${kday(3)}"] a`).getAttribute('href')
      ok('칸 링크 그대로 (근무 카드로)', /^#work-|^#today-work|^#my-clash/.test(href ?? ''), href)
      await ctx.close()
    }
    // 7) 움직임 줄이기
    {
      const { ctx, p } = await mk(P, { rm: true })
      await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
      await p.locator(`[data-week-co-chip="${C3}"]`).click()
      await p.waitForTimeout(150)
      const s = await state(p)
      ok('움직임 줄이기 · 흐림 바로 (0초 · 전역 0.01ms 규칙 포함)', s.lis.every((l) => parseFloat(l.tr) < 0.01), s.lis[0]?.tr)
      ok("움직임 줄이기 · '전체 보기' 톡 없음", !!s.all && s.all.anim === 'none', JSON.stringify(s.all))
      if (firstOfMonth) ok("움직임 줄이기 · 'n월' 톡 없음", !!s.mon && s.mon.anim === 'none', JSON.stringify(s.mon))
      ok('움직임 줄이기 · 흐림은 그대로', s.lis.some((l) => l.dim))
      await ctx.close()
    }
    // 8) 한 회사 주간 (다른 사람의 다른 회사 근무는 안 섞임) → 칩 없음
    {
      const { ctx, p } = await mk(L)
      await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
      const s = await state(p)
      ok('한 회사 주간은 회사 칩 없음 (남의 다른 회사 근무 안 섞임)', s.lis.length === 7 && !s.has, JSON.stringify({ n: s.lis.length, has: s.has }))
      ok('한 회사 주간도 칸 링크·날짜 표시 그대로', s.lis.some((l) => l.cos === C2))
      ok('360px 옆으로 안 넘침 (한 회사)', await noSide(p))
      await ctx.close()
    }
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } finally {
    await b.close()
    await clean()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
