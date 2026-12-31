// ✏️ 정기 개선 2026-12-31 13:35 새 파일
// 기능(여러 회사 함께 쓰기 · 회사별 설정) · 회사 설정 '5인 이상' 체크 아래 '🎌 1/1(금) 신정 · 근무 확정 n명' 한 줄
//   이 회사 공고만 · 그날 고른 확정자만 (다른 날만·대기·취소·취소된 공고 안 셈) · 체크 바꾸면 말이 바로 바뀜 · 회사 사이 자료 분리
// 디자인(근무자 휴대폰) · 공고 화면 '일정' 줄 · 공고 카드 날짜 옆 '🎌 신정' 빨간 칩 (글자는 ::before — 줄 글자 그대로, 가산 말 없음)
// 360px 옆으로 넘침 없음 · 움직임 줄이기면 톡 없음 · 급여 계산·서버·DB 그대로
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
const P = 'aaaaaaaa-0000-4000-8000-000000007181' // 대표718 (본사718·쉼718·빈718 대표)
const Q = 'aaaaaaaa-0000-4000-8000-000000007182' // 남대표718 (남의718만)
const wk = (n) => `bbbbbbbb-0000-4000-8000-00000000718${n}`
const WK = [1, 2, 3, 4, 5].map(wk) // 근무자 (휴대폰 없음)
const co = (n) => `99999999-0000-4000-8000-00000000718${n}`
const CA = co(1) // 본사718 · 5인 이상
const CB = co(2) // 남의718 · 5인 이상 · P는 소속 아님
const CN = co(3) // 쉼718 · 5인 미만
const CE = co(4) // 빈718 · 공휴일 근무 없음
const COS = [CA, CB, CN, CE]
const jb = (n) => `cccccccc-0000-4000-8000-00000000718${n}`
const JH = jb(1) // 본사718 · 공휴일 하루
const JD = jb(2) // 본사718 · 공휴일~다음날 (이틀)
const JC = jb(3) // 본사718 · 취소된 공고 (공휴일)
const JX = jb(4) // 남의718 · 공휴일 하루
const JN = jb(5) // 쉼718 · 공휴일 하루
const JL = jb(6) // 본사718 · 공휴일 두 개 넘게 걸친 긴 공고 (칩 '외 n')
const JOBS = [JH, JD, JC, JX, JN, JL]
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const FIXED = { '01-01': '신정', '03-01': '삼일절', '05-05': '어린이날', '06-06': '현충일', '08-15': '광복절', '10-03': '개천절', '10-09': '한글날', '12-25': '성탄절' }
const ymd = (d) => new Date(Date.now() + 9 * 3600e3 + d * 864e5).toISOString().slice(0, 10)
const addDays = (s, n) => { const t = new Date(s + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10) }
const hol = (s) => FIXED[s.slice(5)] ?? null
const md = (s) => `${Number(s.slice(5, 7))}/${Number(s.slice(8, 10))}`
const dow = (s) => new Date(s + 'T00:00:00Z').getUTCDay()
const fmt = (s) => `${md(s)}(${'일월화수목금토'[dow(s)]})`

;(async () => {
  // 14일 안(오늘~13일 뒤) 고정 공휴일 — 없으면 설정 줄 확인은 건너뜀 (칩은 다음 고정 공휴일로 확인)
  let H = null
  for (let d = 0; d <= 13 && !H; d++) if (hol(ymd(d))) H = ymd(d)
  let F = H
  for (let d = 1; d <= 400 && !F; d++) if (hol(ymd(d))) F = ymd(d)
  // F 다음 고정 공휴일 (긴 공고 칩 '외 n' 확인)
  let F2 = null
  for (let d = 1; d <= 200 && !F2; d++) if (hol(addDays(F, d))) F2 = addDays(F, d)
  const T = H ?? F // 공고 날짜
  console.log(`(오늘 ${ymd(0)} · 14일 안 공휴일 ${H ?? '없음'} · 칩 확인 날 ${T} ${hol(T)} · 다음 ${F2})`)
  const at = new Date(Date.now() - 864e5 * 30).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  for (const [id, name, code, five] of [[CA, '본사718', 'HD7181ZQ', true], [CB, '남의718', 'HD7182ZQ', true], [CN, '쉼718', 'HD7183ZQ', false], [CE, '빈718', 'HD7184ZQ', true]]) {
    await rest('companies', 'POST', { ...c1, id, company_name: name, verified: true, active: true, seal_image: null, business_no: null, contact_phone: null, join_code: code, created_at: at, workplace_5plus: five })
  }
  await rest('users', 'POST', { ...ua, id: P, name: '대표718', phone: null, is_super: false, active: true })
  await rest('users', 'POST', { ...ua, id: Q, name: '남대표718', phone: null, is_super: false, active: true })
  const WN = ['가휴일718', '나휴일718', '다휴일718', '라휴일718', '마휴일718']
  const UR = {}
  for (const [i, u] of WK.entries()) { UR[u] = { ...uw, id: u, name: WN[i], phone: null, emergency_phone: null, bank_account: null }; await rest('users', 'POST', UR[u]) }
  for (const c of [CA, CN, CE]) await rest('company_members', 'POST', { company_id: c, user_id: P, role: 'owner', created_at: at })
  await rest('company_members', 'POST', { company_id: CB, user_id: Q, role: 'owner', created_at: at })
  const JR = {}
  const job = (id, company_id, title, sd, ed, extra = {}) => rest('jobs', 'POST', (JR[id] = { ...base, id, company_id, title, status: 'open', start_date: sd, end_date: ed, hourly_wage: 10700, meeting_point: '정문 앞', manager_phone: null, manager_name: null, ...extra }))
  let seq = 10
  const rid = () => `dddddddd-0000-4000-8000-0000007180${seq++}`
  const app = (job_id, company_id, user_id, status = 'approved', available_dates = null) => rest('applications', 'POST', { id: rid(), job: JR[job_id], user: UR[user_id], job_id, company_id, user_id, status, available_dates, created_at: at })
  // 가짜 DB는 공고 줄에 붙은 applications로 embed 를 돌려줘서 같은 내용을 붙여 둠 (batch714·717과 같음)
  const emb = (rows) => rows.map(([status, available_dates]) => ({ status, available_dates }))
  // 본사718 공휴일 하루: 가·나 확정 → 셈 / 다 대기 · 라 취소 → 안 셈
  await job(JH, CA, '신년718', T, T)
  await app(JH, CA, WK[0]); await app(JH, CA, WK[1]); await app(JH, CA, WK[2], 'applied'); await app(JH, CA, WK[3], 'cancelled')
  await rest(`jobs?id=eq.${JH}`, 'PATCH', { applications: emb([['approved', null], ['approved', null], ['applied', null], ['cancelled', null]]) })
  // 본사718 이틀 공고: 마 확정이지만 다음날만 고름 → 안 셈 (나중에 그날 고른 확정자 추가)
  await job(JD, CA, '이틀718', T, addDays(T, 1))
  await app(JD, CA, WK[4], 'approved', [addDays(T, 1)])
  await rest(`jobs?id=eq.${JD}`, 'PATCH', { applications: emb([['approved', [addDays(T, 1)]]]) })
  // 취소된 공고 · 다른 회사 · 5인 미만 회사
  await job(JC, CA, '취소718', T, T, { status: 'cancelled' })
  await rest(`jobs?id=eq.${JC}`, 'PATCH', { applications: emb([['approved', null], ['approved', null], ['approved', null]]) })
  await job(JX, CB, '남의718 근무', T, T)
  await app(JX, CB, WK[0])
  await rest(`jobs?id=eq.${JX}`, 'PATCH', { applications: emb([['approved', null]]) })
  await job(JN, CN, '쉼718 근무', T, T)
  await app(JN, CN, WK[1])
  await rest(`jobs?id=eq.${JN}`, 'PATCH', { applications: emb([['approved', null]]) })
  // 긴 공고 (T ~ 다음 고정 공휴일) — 칩 '🎌 신정 외 n'
  if (F2) await job(JL, CA, '긴718', T, F2)

  const b = await chromium.launch()
  const errs = []
  const page = async (company, who = P, { reduce = false, width = 360 } = {}) => {
    const ctx = await b.newContext({ viewport: { width, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const ck = [{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }]
    if (company) ck.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(ck)
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const settings = async (p) => { await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' }); await p.waitForTimeout(300); return p.locator('[data-holiday-work]') }
  try {
    // ── 1. 본사718 설정 → '🎌 날짜 공휴일 · 근무 확정 2명' + 가산 직접 + 보기 › ──
    if (H) {
      const p = await page(CA)
      const line = await settings(p)
      ok('설정: 공휴일 근무 줄 하나', (await line.count()) === 1, String(await line.count()))
      ok('5인 이상 저장됨 → 켜짐', (await line.getAttribute('data-holiday-work').catch(() => '')) === 'on')
      ok(`날짜 ${H}`, (await line.getAttribute('data-date').catch(() => '')) === H)
      ok('확정 2명 (대기·취소·다른 날만·취소된 공고·다른 회사 빼고)', (await line.getAttribute('data-n').catch(() => '')) === '2', String(await line.getAttribute('data-n').catch(() => '')))
      const t = sp(await line.innerText().catch(() => ''))
      ok(`글 '🎌 ${fmt(H)} ${hol(H)} · 근무 확정 2명 / 휴일 가산 50%는 근무 뒤 직접 넣어요 보기 ›'`, t === `🎌 ${fmt(H)} ${hol(H)} · 근무 확정 2명 휴일 가산 50%는 근무 뒤 직접 넣어요 보기 ›`, t)
      const go = line.locator('[data-holiday-work-go]')
      ok('보기 › → 그 공고 출석 체크 탭 그날 🎌 줄', (await go.getAttribute('href').catch(() => '')) === `/admin/jobs/${JH}?tab=att&date=${H}#holiday-note`, String(await go.getAttribute('href').catch(() => '')))
      ok('5인 이상 체크와 같은 폼 안', await line.evaluate((e) => !!e.closest('form')?.elements.namedItem('workplace_5plus')).catch(() => false))
      ok('체크 칸 바로 아래 (사이에 다른 줄 없음)', await line.evaluate((e) => { const prev = e.previousElementSibling; return !!prev && !!prev.querySelector('input[name=workplace_5plus]') }).catch(() => false))
      ok('처음엔 톡 없음', !(await anim(line.locator('[data-holiday-work-hint]'))).startsWith('pop'), await anim(line.locator('[data-holiday-work-hint]')))
      ok('360px 옆으로 넘침 없음', await noSide(p))
      const rows = await line.evaluate((e) => { const r = [...e.querySelectorAll(':scope > span, :scope > span > *')].map((c) => c.getBoundingClientRect().top).sort((x, y) => x - y); let n = 0, last = -99; for (const t of r) { if (t - last > 8) n++; last = t } return n }).catch(() => 9)
      ok('360px: 딱 두 줄 (사실 한 줄 · 짧은 말 한 줄)', rows === 2, String(rows))
      ok("둘째 줄은 '·'로 시작 안 함", !(await line.locator('[data-holiday-work-hint]').innerText().catch(() => '·')).trim().startsWith('·'))
      if (SHOTS) await line.screenshot({ path: `${SHOTS}/settings-on.png` })
      // 체크 끄기 → 회색 '5인 이상이면 휴일 가산 50%가 붙어요' + 보기 없음 + 톡
      const box = p.locator('input[name=workplace_5plus]')
      await box.uncheck()
      await p.waitForTimeout(80)
      ok('체크 끄면 바로 꺼짐 (저장 전)', (await line.getAttribute('data-holiday-work').catch(() => '')) === 'off')
      ok("꺼짐 말 '5인 이상이면 휴일 가산 50%가 붙어요'", sp(await line.locator('[data-holiday-work-hint]').innerText().catch(() => '')) === '5인 이상이면 휴일 가산 50%가 붙어요')
      ok('꺼짐: 보기 › 없음', (await line.locator('[data-holiday-work-go]').count()) === 0)
      ok('바꾸면 말 톡 0.2s', (await anim(line.locator('[data-holiday-work-hint]'))).startsWith('pop 0.2s'), await anim(line.locator('[data-holiday-work-hint]')))
      ok('꺼짐: 회색 바탕', /gray/.test((await line.getAttribute('class').catch(() => '')) ?? ''))
      if (SHOTS) await line.screenshot({ path: `${SHOTS}/settings-off.png` })
      await box.check()
      await p.waitForTimeout(80)
      ok('다시 켜면 보기 › 돌아옴', (await line.getAttribute('data-holiday-work').catch(() => '')) === 'on' && (await line.locator('[data-holiday-work-go]').count()) === 1)
      // 누르면 그 공고 출석 체크 탭 (🎌 줄 보임)
      await Promise.all([p.waitForURL(/tab=att/), line.locator('[data-holiday-work-go]').click()])
      await p.locator('#holiday-note').waitFor({ timeout: 8000 }).catch(() => {})
      ok('누르면 그 공고 출석 체크 탭', p.url().includes(`/admin/jobs/${JH}`) && p.url().includes(`date=${H}`), p.url().replace(D, ''))
      ok('출석 체크 탭 🎌 공휴일 줄 있음', (await p.locator('#holiday-note').count()) === 1)
      await p.context().close()
    } else console.log('SKIP  14일 안 고정 공휴일 없음 → 설정 줄 확인 건너뜀')
    // ── 2. 움직임 줄이기 → 바꿔도 톡 없음 ──
    if (H) {
      const p = await page(CA, P, { reduce: true })
      const line = await settings(p)
      await p.locator('input[name=workplace_5plus]').uncheck()
      await p.waitForTimeout(80)
      ok('움직임 줄이기: 바꿔도 톡 없음', (await anim(line.locator('[data-holiday-work-hint]'))).startsWith('none'), await anim(line.locator('[data-holiday-work-hint]')))
      await p.context().close()
    }
    // ── 3. 그날 고른 확정자가 다른 공고에 더 생기면 합쳐서 셈 · 공고가 둘이면 보기 › 없음 ──
    if (H) {
      await app(JD, CA, WK[3], 'approved', [H])
      await rest(`jobs?id=eq.${JD}`, 'PATCH', { applications: emb([['approved', [addDays(H, 1)]], ['approved', [H]]]) })
      const p = await page(CA)
      const line = await settings(p)
      ok('두 공고 합쳐 3명', (await line.getAttribute('data-n').catch(() => '')) === '3', String(await line.getAttribute('data-n').catch(() => '')))
      ok('그날 공고가 둘이면 보기 › 없음', (await line.locator('[data-holiday-work-go]').count()) === 0)
      await p.context().close()
    }
    // ── 4. 5인 미만 회사 → 꺼짐 말 · 보기 없음 / 공휴일 근무 없는 회사 → 줄 없음 ──
    if (H) {
      const p = await page(CN)
      const line = await settings(p)
      ok('5인 미만(쉼718): 줄 있음 · 꺼짐', (await line.getAttribute('data-holiday-work').catch(() => '')) === 'off', String(await line.count()))
      ok('5인 미만: 확정 1명 (그 회사 공고만)', (await line.getAttribute('data-n').catch(() => '')) === '1')
      ok('5인 미만: 보기 › 없음', (await line.locator('[data-holiday-work-go]').count()) === 0)
      await p.locator('input[name=workplace_5plus]').check()
      await p.waitForTimeout(80)
      ok('5인 미만에서 체크 → 켜짐 말 (저장 전이라 보기 › 없음)', (await line.getAttribute('data-holiday-work').catch(() => '')) === 'on' && (await line.locator('[data-holiday-work-go]').count()) === 0)
      await p.context().close()
      const e = await page(CE)
      ok('공휴일 근무 없는 회사(빈718): 줄 없음', (await (await settings(e)).count()) === 0)
      await e.context().close()
    }
    // ── 5. 회사 사이 자료 분리 ──
    if (H) {
      const q = await page(CB, Q)
      const lq = await settings(q)
      ok('남대표718(남의718): 자기 회사 1명만', (await lq.getAttribute('data-n').catch(() => '')) === '1', String(await lq.getAttribute('data-n').catch(() => '')))
      ok('남대표718: 본사718 공고로 가는 보기 없음', !((await lq.locator('[data-holiday-work-go]').getAttribute('href').catch(() => '')) ?? '').includes(JH))
      ok('남대표718: 본사718 이름 안 보임', !/본사718|쉼718|빈718/.test(sp(await q.locator('body').innerText())))
      await q.context().close()
      // 소속 아닌 회사(남의718) 쿠키를 붙여도 남의718 자료는 안 보임
      const f = await page(CB, P)
      const lf = await settings(f)
      const n = await lf.getAttribute('data-n').catch(() => null)
      ok('대표718 + 남의718 쿠키: 남의718 1명 안 보임', n !== '1' && !((await lf.locator('[data-holiday-work-go]').getAttribute('href').catch(() => '')) ?? '').includes(JX), String(n))
      ok('대표718 + 남의718 쿠키: 남의718 이름 안 보임', !sp(await f.locator('main').innerText().catch(() => '')).includes('남의718'))
      await f.context().close()
    }
    // ── 6. 근무자 공고 화면 '일정' 줄 '🎌 신정' ──
    {
      const p = await page(null, WK[4])
      const r = await p.goto(`${D}/jobs/${JH}`, { waitUntil: 'networkidle' })
      ok('공고 화면 열림', r?.status() === 200, String(r?.status()))
      // 아래 '같은 특징·같은 회사 다른 공고' 카드에도 칩이 있어서 '일정' 칸(dd) 안만 봄
      const mk = p.locator(`dd [data-holiday-mark="${T}"]`)
      ok('일정 줄에 공휴일 칩 하나', (await mk.count()) === 1, String(await mk.count()))
      ok(`칩 글 '🎌 ${hol(T)}' (::before)`, (await mk.getAttribute('data-label').catch(() => '')) === `🎌 ${hol(T)}`, String(await mk.getAttribute('data-label').catch(() => '')))
      ok('칩 ::before 로 그림', (await mk.evaluate((e) => getComputedStyle(e, '::before').content).catch(() => '')) === `"🎌 ${hol(T)}"`)
      ok('줄 글자(innerText)는 예전 그대로 (칩 글자 안 들어감)', (await mk.innerText().catch(() => 'x')) === '' && !sp(await mk.locator('xpath=..').innerText().catch(() => '')).includes(hol(T)))
      ok(`길게 누르면 '${fmt(T)} ${hol(T)}'`, (await mk.getAttribute('title').catch(() => '')) === `${fmt(T)} ${hol(T)}`)
      ok('일정 줄 안 (날짜 옆)', sp(await mk.locator('xpath=..').innerText().catch(() => '')).includes(md(T)))
      ok("근무자 화면엔 '휴일 가산' 말 없음", !sp(await p.locator('body').innerText()).includes('휴일 가산'))
      ok('칩 톡 0.25s', (await anim(mk)).startsWith('pop 0.25s'), await anim(mk))
      ok('칩 빨강 (rose)', /text-rose-600/.test((await mk.getAttribute('class').catch(() => '')) ?? ''))
      ok('360px 옆으로 넘침 없음', await noSide(p))
      if (SHOTS) await mk.locator('xpath=..').screenshot({ path: `${SHOTS}/job-row.png` })
      // 이틀 공고: 공휴일 하나 → 칩 하나
      await p.goto(`${D}/jobs/${JD}`, { waitUntil: 'networkidle' })
      ok('이틀 공고(공휴일+다음날): 칩 하나', (await p.locator('dd [data-holiday-mark]').count()) === 1 && (await p.locator('dd [data-holiday-mark]').getAttribute('data-label').catch(() => '')) === `🎌 ${hol(T)}`)
      // 긴 공고: '외 n'
      if (F2) {
        await p.goto(`${D}/jobs/${JL}`, { waitUntil: 'networkidle' })
        const lab = (await p.locator('dd [data-holiday-mark]').first().getAttribute('data-label').catch(() => '')) ?? ''
        ok(`긴 공고: '🎌 ${hol(T)} 외 n'`, new RegExp(`^🎌 ${hol(T)} 외 [1-5]$`).test(lab), lab)
        ok('긴 공고: title에 공휴일 여러 개', ((await p.locator('dd [data-holiday-mark]').first().getAttribute('title').catch(() => '')) ?? '').includes(`${fmt(F2)} ${hol(F2)}`))
        ok('긴 공고: 360px 옆으로 넘침 없음', await noSide(p))
      }
      // 오늘 공고(시드): 오늘이 공휴일이 아니면 칩 없음
      if (!hol(ymd(0))) {
        await p.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
        ok('평일 공고: 일정 칸 칩 없음', (await p.locator('dd [data-holiday-mark]').count()) === 0)
      }
      await p.context().close()
    }
    // ── 7. 움직임 줄이기 → 칩 톡 없음 ──
    {
      const p = await page(null, WK[4], { reduce: true })
      await p.goto(`${D}/jobs/${JH}`, { waitUntil: 'networkidle' })
      ok('움직임 줄이기: 칩 톡 없음', (await anim(p.locator('dd [data-holiday-mark]').first())).startsWith('none'), await anim(p.locator('dd [data-holiday-mark]').first()))
      await p.context().close()
    }
    // ── 8. 홈 공고 카드 날짜 옆 칩 ──
    {
      const p = await page(null, WK[4])
      await p.goto(`${D}/?co=${CA}`, { waitUntil: 'networkidle' })
      await p.waitForTimeout(300)
      const card = p.locator(`a[href="/jobs/${JH}"]`).first()
      ok('홈(본사718): 신년718 카드 있음', (await card.count()) === 1)
      const mk = card.locator('[data-holiday-mark]')
      ok('카드 날짜 옆 공휴일 칩', (await mk.count()) === 1 && (await mk.getAttribute('data-label').catch(() => '')) === `🎌 ${hol(T)}`)
      ok('카드 글자(innerText)엔 칩 글자 없음', !sp(await card.innerText().catch(() => '')).includes(hol(T)))
      const line = mk.locator('xpath=..')
      const lt = sp(await line.innerText().catch(() => ''))
      ok('날짜 줄: 날짜 + 시간 그대로', lt.includes(md(T)), lt)
      ok('칩은 날짜 줄 안 (밖으로 안 넘침)', await mk.evaluate((e) => { const r = e.getBoundingClientRect(); const w = e.closest('a').getBoundingClientRect(); return r.right <= w.right + 0.5 && r.left >= w.left - 0.5 }).catch(() => false))
      ok('홈 360px 옆으로 넘침 없음', await noSide(p))
      ok("홈에 '휴일 가산' 말 없음", !sp(await p.locator('body').innerText()).includes('휴일 가산'))
      if (SHOTS) await card.screenshot({ path: `${SHOTS}/card.png` })
      await p.context().close()
    }
    // ── 9. 서버 값 그대로 (지원·공고 바뀌지 않음) ──
    {
      const apps = await rest(`applications?job_id=eq.${JH}`)
      ok('지원 4건 그대로 (상태 안 바뀜)', apps.length === 4 && apps.filter((a) => a.status === 'approved').length === 2, String(apps.length))
      const [c] = await rest(`companies?id=eq.${CN}`)
      ok('5인 미만 회사 값 그대로 (체크만 하고 저장 안 함)', c?.workplace_5plus === false)
    }
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('실행 오류 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const j of JOBS) {
      await rest(`applications?job_id=eq.${j}`, 'DELETE')
      await rest(`jobs?id=eq.${j}`, 'DELETE')
    }
    for (const c of COS) await rest(`company_members?company_id=eq.${c}`, 'DELETE')
    for (const u of [P, Q, ...WK]) await rest(`users?id=eq.${u}`, 'DELETE')
    for (const c of COS) await rest(`companies?id=eq.${c}`, 'DELETE')
    console.log(fails ? `FAIL ${fails}` : 'ALL PASS')
    process.exit(fails ? 1 : 0)
  }
})()
