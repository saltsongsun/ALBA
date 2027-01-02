// ✏️ 정기 개선 2027-01-02 22:35 새 파일
// 기능(근무자 휴대폰) · 내 정보 › 회원 탈퇴: 확정된 근무가 남아 있으면 '확정된 근무 n건이 남아 있어요' + 가장 가까운 근무 + '먼저 ‘못 가요’로 알리기 ›'
//   지원 중은 '함께 취소돼요' 한 줄 · 6자리 전엔 보내지 않음 (틀린 횟수 안 씀) · 틀린 비밀번호는 칸 비우고 커서 · 확정 근무가 있으면 두 번 눌러야 보냄
// 디자인 · 접힌 줄 '확정 근무 n건' 배지 (톡 0.25초) · 두 번째 누르기 전 상자 테두리 + 6초 줄어드는 줄 · 흔들림 0.25초 · 움직임 줄이기면 색만 · 360px 한 줄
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

const { scryptSync: pinScrypt, randomBytes: pinRand } = require('node:crypto')
const pinHash = (pin) => { const salt = pinRand(16); return `s1:${salt.toString('base64')}:${pinScrypt(pin, salt, 32).toString('base64')}` }
// 테스트용 숫자 (실제 비밀번호 아님)
const T_PIN = '482915'
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const id774 = (p, n) => `${p}-0000-4000-8000-${(0x7740000 + n).toString(16).padStart(12, '0')}`
const wd = (s) => '일월화수목금토'[new Date(`${s}T00:00:00Z`).getUTCDay()]
const fmt = (s) => { const [, m, d] = s.split('-').map(Number); return `${m}/${d}(${wd(s)})` }

;(async () => {
  const b = await chromium.launch()
  const U1 = id774('77400000', 1), U2 = id774('77400000', 2), U3 = id774('77400000', 3)
  const JA = id774('77410000', 1), JB = id774('77410000', 2), JC = id774('77410000', 3), JD = id774('77410000', 4), JE = id774('77410000', 5)
  const users = [U1, U2, U3], jobs = [JA, JB, JC, JD, JE]
  const clean = async () => {
    for (const j of jobs) {
      await rest(`applications?job_id=eq.${j}`, 'DELETE').catch(() => {})
      await rest(`jobs?id=eq.${j}`, 'DELETE').catch(() => {})
    }
    for (const u of users) {
      await rest(`applications?user_id=eq.${u}`, 'DELETE').catch(() => {})
      await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
      await rest(`rate_events?bucket=eq.pin-check-fail:${u}`, 'DELETE').catch(() => {})
    }
  }
  const fails774 = async (u) => ((await rest(`rate_events?bucket=eq.pin-check-fail:${u}`).catch(() => [])) ?? []).length

  await clean()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  ok('시험 자료 있음 (공고·지원·근무자)', !!base.id && !!wa && !!uw)
  if (!base.id || !wa || !uw) { await b.close(); process.exit(1) }
  const at = new Date(Date.now() - 3 * 3600e3).toISOString()
  const names = { [U1]: '근무자7741', [U2]: '근무자7742', [U3]: '근무자7743' }
  for (const u of users) {
    await rest('users', 'POST', { ...uw, id: u, name: names[u], phone: null, emergency_phone: null, is_super: false, attendance: [], ratings: [], pin_hash: pinHash(T_PIN) })
  }
  const mkJob = async (id, title, n, extra = {}) => {
    const job = { ...base, id, title, start_date: day(n), end_date: day(n), start_time: '10:00', end_time: '16:00', status: 'open', audience: 'worker', event_name: null, day_times: null, meeting_point: null, dress_code: null, supplies: null, ...extra }
    await rest('jobs', 'POST', { ...job, applications: [{ status: 'approved' }] })
    return job
  }
  const jA = await mkJob(JA, '탈퇴시험 가까운 근무', 3)
  const jB = await mkJob(JB, '탈퇴시험 나중 근무', 5)
  const jC = await mkJob(JC, '탈퇴시험 지원 공고', 4)
  const jD = await mkJob(JD, '탈퇴시험 취소된 행사', 6, { status: 'cancelled' })
  const jE = await mkJob(JE, '탈퇴시험 지난 근무', -2)
  let an = 0
  const app = async (u, job, status) => {
    an++
    await rest('applications', 'POST', { ...wa, id: id774('77420000', an), user_id: u, job_id: job.id, status, available_dates: null, position: null, decided_at: at, created_at: at, job })
  }
  await app(U1, jA, 'approved')
  await app(U1, jB, 'approved')
  await app(U1, jC, 'applied')
  await app(U2, jC, 'applied')
  await app(U1, jD, 'approved')
  await app(U1, jE, 'approved')

  const mk = async (u, opts = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => {
      try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {}
    })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(u), url: D }, { name: 'alba_roster', value: roster(u), url: D }])
    const p = await ctx.newPage()
    return { ctx, p }
  }
  const foldOf = (p) => p.locator('details', { has: p.locator('summary', { hasText: '회원 탈퇴' }) }).first()
  const openW = async (p, { open = true } = {}) => {
    await p.goto(`${D}/me/profile`, { waitUntil: 'domcontentloaded' })
    const det = foldOf(p)
    await det.waitFor({ timeout: 15000 })
    await p.waitForTimeout(300)
    if (open) {
      if (!(await det.evaluate((d) => d.open))) await det.locator('summary').first().click()
      await p.locator('[data-withdraw] input[name=pin]').waitFor({ state: 'visible', timeout: 8000 })
      await p.waitForTimeout(450)
    }
    const f = p.locator('form', { has: p.locator('[data-withdraw]') })
    return {
      det,
      f,
      pin: f.locator('input[name=pin]'),
      box: f.locator('[data-withdraw-left]'),
      next: f.locator('[data-withdraw-next]'),
      cant: f.locator('[data-withdraw-cant]'),
      applied: f.locator('[data-withdraw-applied]'),
      hint: f.locator('[data-withdraw-hint]'),
      status: f.locator('[role=status]'),
      submit: f.locator('button[type=submit]'),
      badge: det.locator('[data-withdraw-badge]'),
    }
  }
  const focusedName = (p) => p.evaluate(() => document.activeElement?.getAttribute('name') ?? '')
  const h = (l) => l.evaluate((e) => e.getBoundingClientRect().height)
  const anim = (l) => l.evaluate((e) => { const s = getComputedStyle(e); return { name: s.animationName, dur: s.animationDuration, display: s.display } })
  const noSideways = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
  // 안내 글이 없을 때 기다리지 않게 (기다리면 6초 두 번 누르기 시간이 지나 버림)
  const statusText = async (x) => ((await x.status.count()) ? ((await x.status.first().textContent({ timeout: 1000 }).catch(() => '')) ?? '') : '').trim()
  const shot = async (x, p, name) => {
    if (!SHOTS) return
    await p.waitForTimeout(450)
    await x.det.screenshot({ path: `${SHOTS}/${name}.png` }).catch(() => {})
  }

  try {
    // ── U1: 확정 근무 2건 (가까운 것 3일 뒤) · 지원 1건 · 취소된 행사·지난 근무는 안 셈
    {
      const { ctx, p } = await mk(U1)
      const x = await openW(p, { open: false })
      ok('접힌 줄에 배지 \'확정 근무 2건\'', (await x.badge.count()) === 1 && (await x.badge.innerText()).trim() === '확정 근무 2건', await x.badge.innerText().catch(() => ''))
      const ba = await anim(x.badge)
      ok('배지 톡 0.25초', /pop/.test(ba.name) && ba.dur === '0.25s', `${ba.name} ${ba.dur}`)
      ok('접힌 줄 설명 글 그대로', /계정 삭제 · 근무 기록은 법에 따라 3년 보관/.test(await x.det.locator('summary').innerText()))
      await x.det.locator('summary').first().click()
      await p.locator('[data-withdraw] input[name=pin]').waitFor({ state: 'visible', timeout: 8000 })
      await p.waitForTimeout(450)
      ok('남은 근무 칸: 2건 (취소된 행사·지난 근무 뺌)', (await x.box.getAttribute('data-withdraw-left')) === '2' && /확정된 근무 2건이 남아 있어요/.test(await x.box.innerText()), await x.box.innerText().catch(() => ''))
      const nt = (await x.next.innerText()).trim()
      ok('가장 가까운 근무 줄: 날짜 · 공고', nt.includes(fmt(day(3))) && nt.includes('탈퇴시험 가까운 근무') && !nt.includes('나중'), nt)
      ok('가까운 근무 줄 360px 한 줄', (await h(x.next)) <= 22, String(await h(x.next)))
      ok('\'못 가요\' 링크 → 그 공고 근무를 못 하게 됐어요 칸', (await x.cant.getAttribute('href')) === `/jobs/${JA}?cant=1#cant`, await x.cant.getAttribute('href'))
      ok('\'탈퇴해도 확정은 취소되지 않아\' 안내', /탈퇴해도 확정은 취소되지 않아 담당자가 기다려요/.test(await x.box.innerText()))
      ok('지원 중 한 줄: \'지원 중 1건은 함께 취소돼요\'', (await x.applied.count()) === 1 && (await x.applied.innerText()).trim() === '지원 중 1건은 함께 취소돼요')
      const bx = await anim(x.box)
      ok('남은 근무 칸 올라오기 0.25초', /rise/.test(bx.name) && bx.dur === '0.25s', `${bx.name} ${bx.dur}`)
      ok('예전 설명 글·자리표시 글 그대로', /근무 기록이 없으면 정보가 바로 지워져요/.test(await x.f.innerText()) && (await x.pin.getAttribute('placeholder')) === '비밀번호 확인' && (await x.pin.getAttribute('type')) === 'password')
      ok('버튼 처음 글 \'탈퇴하기\'', (await x.submit.innerText()).trim() === '탈퇴하기' && (await x.submit.getAttribute('data-confirm')) === 'idle')
      ok('360px 옆으로 넘침 없음 (처음)', await noSideways(p))
      await shot(x, p, '774-left')

      // 6자리 전엔 보내지 않음 (틀린 횟수 안 씀)
      await x.pin.fill('123')
      await x.submit.click()
      await p.waitForTimeout(500)
      ok('3자리: \'비밀번호는 6자리예요 · 지금 3자리\'', (await x.hint.count()) === 1 && (await x.hint.innerText()).trim() === '비밀번호는 6자리예요 · 지금 3자리', await x.hint.innerText().catch(() => ''))
      ok('안내 360px 한 줄', (await h(x.hint)) <= 22, String(await h(x.hint)))
      ok('3자리: 서버에 안 보냄 (메시지 없음 · 틀린 횟수 0)', (await statusText(x)) === '' && (await fails774(U1)) === 0, `${await statusText(x)} / ${await fails774(U1)}`)
      ok('3자리: 비밀번호 칸으로 커서 + 빨간 테두리', (await focusedName(p)) === 'pin' && (await x.pin.getAttribute('aria-invalid')) === 'true' && /border-rose-400/.test(await x.pin.getAttribute('class')))
      ok('3자리: 아직 두 번 누르기 아님', (await x.submit.getAttribute('data-confirm')) === 'idle')
      await shot(x, p, '774-short')
      await x.pin.fill('')
      await x.pin.type('111111')
      await p.waitForTimeout(150)
      ok('다시 쓰면 안내·빨간 테두리 없어짐', (await x.hint.count()) === 0 && (await x.pin.getAttribute('aria-invalid')) === null)

      // 확정 근무가 있으면 첫 누름은 확인만
      await x.submit.click()
      await p.waitForTimeout(350)
      const bt = (await x.submit.innerText()).trim()
      ok('첫 누름: 보내지 않고 \'그래도 탈퇴하려면 한 번 더\'', (await x.submit.getAttribute('data-confirm')) === 'armed' && bt === '확정 근무 2건 · 그래도 탈퇴하려면 한 번 더', bt)
      ok('첫 누름: 서버에 안 보냄', (await statusText(x)) === '' && (await fails774(U1)) === 0)
      ok('첫 누름: 남은 근무 칸 테두리 강조 (data-armed)', (await x.box.getAttribute('data-armed')) === '' && /ring-amber-200/.test(await x.box.getAttribute('class')))
      const dr = x.submit.locator('[data-withdraw-drain]')
      const da = (await dr.count()) ? await anim(dr) : { name: '', dur: '' }
      ok('첫 누름: 6초 줄어드는 줄', (await dr.count()) === 1 && /grow/.test(da.name) && da.dur === '6s', `${da.name} ${da.dur}`)
      const bh = await h(x.submit)
      ok('두 번째 버튼 360px 두 줄 넘지 않음', bh <= 66, String(bh))
      ok('360px 옆으로 넘침 없음 (두 번째 버튼)', await noSideways(p))
      await shot(x, p, '774-armed')

      // 두 번째 누름 → 서버 (틀린 비밀번호)
      await x.submit.click()
      await p.waitForFunction(() => /비밀번호가 맞지/.test(document.querySelector('[data-withdraw]')?.closest('form')?.querySelector('[role=status]')?.textContent ?? ''), null, { timeout: 10000 }).catch(() => {})
      ok('두 번째 누름: 서버가 확인 (예전 글 그대로)', /비밀번호가 맞지 않습니다/.test(await statusText(x)), await statusText(x))
      await p.waitForTimeout(350)
      ok('틀리면 칸 비우고 커서', (await x.pin.inputValue()) === '' && (await focusedName(p)) === 'pin')
      const sa = await anim(x.pin)
      ok('틀리면 흔들림 0.25초 + 빨간 테두리', /shake/.test(sa.name) && sa.dur === '0.25s' && /border-rose-400/.test(await x.pin.getAttribute('class')), `${sa.name} ${sa.dur}`)
      ok('서버 답 뒤엔 두 번 누르기 처음부터', (await x.submit.getAttribute('data-confirm')) === 'idle' && (await x.box.getAttribute('data-armed')) === null)
      ok('틀린 횟수 1번만 (첫 누름은 안 셈)', (await fails774(U1)) === 1, String(await fails774(U1)))
      await shot(x, p, '774-wrong')

      // 6초 지나면 다시 처음
      await x.pin.type('222222')
      await x.submit.click()
      await p.waitForTimeout(300)
      ok('다시 첫 누름 → 확인 상태', (await x.submit.getAttribute('data-confirm')) === 'armed')
      await p.waitForTimeout(6300)
      ok('6초 뒤 저절로 처음으로', (await x.submit.getAttribute('data-confirm')) === 'idle' && (await x.submit.innerText()).trim() === '탈퇴하기' && (await fails774(U1)) === 1)
      await ctx.close()
    }

    // ── 움직임 줄이기: 줄·올라오기 없이 색만
    {
      const { ctx, p } = await mk(U1, { reducedMotion: 'reduce' })
      const x = await openW(p)
      await x.pin.fill('333333')
      await x.submit.click()
      await p.waitForTimeout(300)
      const dr = x.submit.locator('[data-withdraw-drain]')
      const dd = (await dr.count()) ? await anim(dr) : { display: 'none' }
      ok('움직임 줄이기: 줄어드는 줄 숨김', dd.display === 'none', dd.display)
      const bx = await anim(x.box)
      ok('움직임 줄이기: 칸 올라오기 없음 · 테두리 강조는 그대로', (bx.name === 'none' || parseFloat(bx.dur) < 0.02) && /ring-amber-200/.test(await x.box.getAttribute('class')), `${bx.name} ${bx.dur}`)
      await ctx.close()
    }

    // ── U2: 지원만 → 남은 근무 칸·배지 없음 · 한 번 누르면 바로 서버
    {
      const { ctx, p } = await mk(U2)
      const x = await openW(p)
      ok('지원만: 배지·남은 근무 칸 없음', (await x.badge.count()) === 0 && (await x.box.count()) === 0)
      ok('지원만: \'지원 중 1건은 함께 취소돼요\'', (await x.applied.count()) === 1 && (await x.applied.innerText()).trim() === '지원 중 1건은 함께 취소돼요')
      await x.pin.fill('111111')
      await x.submit.click()
      await p.waitForFunction(() => /비밀번호가 맞지/.test(document.querySelector('[data-withdraw]')?.closest('form')?.querySelector('[role=status]')?.textContent ?? ''), null, { timeout: 10000 }).catch(() => {})
      ok('지원만: 한 번 누르면 바로 서버 (예전처럼)', /비밀번호가 맞지 않습니다/.test(await statusText(x)))
      await ctx.close()
    }

    // ── U3: 아무것도 없음 → 예전 모습 그대로 · 맞는 비밀번호면 탈퇴 (칸 이름 pin 그대로)
    {
      const { ctx, p } = await mk(U3)
      const x = await openW(p)
      ok('아무것도 없음: 배지·칸·지원 줄 없음', (await x.badge.count()) === 0 && (await x.box.count()) === 0 && (await x.applied.count()) === 0)
      await x.pin.fill(T_PIN)
      await x.submit.click()
      await p.waitForURL((u) => u.pathname === '/' && /m=/.test(u.search), { timeout: 15000 }).catch(() => {})
      const u = new URL(p.url())
      ok('맞는 비밀번호: 탈퇴 완료로 이동 (서버 그대로)', u.pathname === '/' && decodeURIComponent(u.search).includes('탈퇴가 완료됐습니다'), p.url().replace(D, ''))
      ok('탈퇴한 계정 지워짐 (기록 없음)', ((await rest(`users?id=eq.${U3}`)) ?? []).length === 0)
      await ctx.close()
    }

    // ── 다른 사람 자료는 안 셈: 원래 시험 근무자 화면엔 시험 공고 이름이 없음
    {
      const { ctx, p } = await mk(W)
      const x = await openW(p)
      const txt = await x.f.innerText()
      ok('다른 사람 근무는 안 보임', !/탈퇴시험/.test(txt))
      await ctx.close()
    }
  } finally {
    await clean()
    await b.close()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
