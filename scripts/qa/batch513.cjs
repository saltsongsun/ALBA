// 묶음 513 (정기 개선 2026-12-08 11:35 KST)
// 기능 · 여러 회사 (근무자 휴대폰 가입): 회사 공고 모음 링크(/?co=)로 온 가입·로그인 칸에 회사 이름 아래 '모집 중 n개 · 12/10(목)부터'
//   그 회사 · 아르바이트 · 모집 중 · 안 끝난 공고만 셈 (공개 전·마감·전문가·지난 공고·다른 회사 공고는 안 셈) · 오늘·내일은 말로
//   없으면 '지금 모집 중인 공고는 없어요' (흐린 글씨)
// 디자인·인터랙션 (근무자 휴대폰 로그인): 비밀번호가 틀리면 비밀번호 칸을 비우고 커서 + 칸 0.25초 흔들림·빨간 테두리 (다시 치면 사라짐)
//   번호 칸은 그대로 · 칸 0.25초 살짝 올라옴 · 움직임 줄이기면 흔들림·올라옴 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch513.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const J = 'cccccccc-0000-4000-8000-000000000003', W = 'bbbbbbbb-0000-4000-8000-000000000002'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5130000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), C3 = id('99999999', 2), C4 = id('99999999', 3), C5 = id('99999999', 4)
const N2 = '주식회사 오일삼기획', N3 = '봄날513', N4 = '진행중513', N5 = '내일513'
const U = id('bbbbbbbb', 1), PHONE = '01051305130'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const WD = ['일', '월', '화', '수', '목', '금', '토']
const md = (d) => { const [, m, dd] = d.split('-').map(Number); return `${m}/${dd}(${WD[new Date(d + 'T00:00:00Z').getUTCDay()]})` }
const still = (s) => s && (s.n === 'none' || parseFloat(s.d) < 0.001)
const enc = encodeURIComponent

;(async () => {
  const at = new Date(Date.now() - 30 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${base.company_id}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  for (const [cid, name, code] of [[C2, N2, 'ZZZZ5131'], [C3, N3, 'ZZZZ5132'], [C4, N4, 'ZZZZ5133'], [C5, N5, 'ZZZZ5134']]) {
    await rest('companies', 'POST', { ...c1, id: cid, company_name: name, verified: true, active: true, join_code: code, contact_phone: '01051300000', created_at: at })
  }
  // C2: 셀 공고 2개 (모레 · 5일 뒤) + 안 셀 공고 (공개 전 · 마감 · 전문가 · 지난 공고)
  const jobs = [
    [id('cccccccc', 1), C2, N2, '모집칸513 모레 행사', kday(2), kday(2), 'open', 'worker'],
    [id('cccccccc', 2), C2, N2, '모집칸513 닷새 뒤 행사', kday(5), kday(6), 'open', 'worker'],
    [id('cccccccc', 3), C2, N2, '모집칸513 공개 전', kday(1), kday(1), 'draft', 'worker'],
    [id('cccccccc', 4), C2, N2, '모집칸513 마감', kday(1), kday(1), 'closed', 'worker'],
    [id('cccccccc', 5), C2, N2, '모집칸513 전문가 의뢰', kday(1), kday(1), 'open', 'expert'],
    [id('cccccccc', 6), C2, N2, '모집칸513 지난 행사', kday(-3), kday(-2), 'open', 'worker'],
    // C4: 어제 시작해 내일 끝나는 공고 → '오늘부터' · C5: 내일 공고 → '내일부터'
    [id('cccccccc', 7), C4, N4, '모집칸513 이어지는 행사', kday(-1), kday(1), 'open', 'worker'],
    [id('cccccccc', 8), C5, N5, '모집칸513 내일 행사', kday(1), kday(1), 'open', 'worker'],
  ]
  for (const [jid, co, name, title, s, e, status, audience] of jobs) {
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: name }, title, status, audience, start_date: s, end_date: e, start_time: '09:00:00', end_time: '18:00:00', applications: [], attendance: [], created_at: at })
  }
  // 비밀번호 틀리기용 근무자 (다른 테스트 계정이 잠기지 않게 따로)
  const [wu] = await rest(`users?id=eq.${W}`)
  await rest('users', 'POST', { ...wu, id: U, phone: PHONE, name: '틀림513', failed_logins: 0, locked_until: null })

  const b = await chromium.launch()
  const errs = []
  const mk = async ({ reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const chip = async (p, kind, co) => {
    await p.goto(`${D}/${kind === 'login' ? 'login' : 'signup?type=worker&'}${kind === 'login' ? '?' : ''}next=${enc(`/?co=${co}`)}`, { waitUntil: 'networkidle' })
    const c = p.locator(`[data-${kind}-co]`)
    await c.waitFor({ timeout: 15000 }).catch(() => {})
    return c.evaluate((el) => {
      const o = el.querySelector('[data-return-open]')
      const cs = getComputedStyle(el)
      return {
        t: el.innerText.replace(/\n+/g, ' / ').trim(),
        open: o?.getAttribute('data-return-open') ?? null,
        line: o?.innerText ?? null,
        lineH: o ? o.getBoundingClientRect().height : 0,
        lineColor: o ? getComputedStyle(o).color : '',
        h: el.getBoundingClientRect().height,
        n: cs.animationName,
        d: cs.animationDuration,
      }
    }).catch(() => null)
  }

  // ── 1. 회사 링크로 온 가입: '모집 중 2개 · 모레 날짜부터'
  const p = await mk()
  let c = await chip(p, 'signup', C2)
  ok(`가입 칸: 회사 이름 / '모집 중 2개 · ${md(kday(2))}부터' / 안내`, c && c.t === `${N2} / 모집 중 2개 · ${md(kday(2))}부터 / 가입하면 이 회사 공고로 돌아가요`, c?.t)
  ok('공개 전·마감·전문가·지난 공고는 안 셈 (2개)', c?.open === '2', c?.open)
  ok('모집 줄은 한 줄 · 칸은 세 줄 (84px 미만)', c && c.lineH < 20 && c.h < 84, `${c?.lineH} · ${c?.h}`)
  ok('나타날 때 0.25초 살짝 올라옴', c && c.n === 'rise' && c.d === '0.25s', `${c?.n} ${c?.d}`)
  ok('360px: 옆으로 안 밀림 (가입)', await noSide(p))
  if (SHOTS) await p.waitForTimeout(400)
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/513-signup-co.png`, clip: { x: 0, y: 0, width: 360, height: 300 } }).catch(() => {})

  c = await chip(p, 'login', C2)
  ok("로그인 칸: '모집 중 2개 · 날짜부터' / '로그인하면 이 회사 공고로 돌아가요'", c && c.t === `${N2} / 모집 중 2개 · ${md(kday(2))}부터 / 로그인하면 이 회사 공고로 돌아가요`, c?.t)
  ok('360px: 옆으로 안 밀림 (로그인)', await noSide(p))

  // ── 2. 공고 없는 회사: 흐린 글씨 '지금 모집 중인 공고는 없어요'
  c = await chip(p, 'login', C3)
  ok("공고 없는 회사: '지금 모집 중인 공고는 없어요'", c && c.t === `${N3} / 지금 모집 중인 공고는 없어요 / 로그인하면 이 회사 공고로 돌아가요` && c.open === '0', c?.t)
  ok('없을 때는 흐린 글씨 (파란 글씨 아님)', c && !/rgb\(30, 64, 175\)|rgb\(29, 78, 216\)/.test(c.lineColor) && c.lineColor !== '', c?.lineColor)
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/513-login-none.png`, clip: { x: 0, y: 0, width: 360, height: 300 } }).catch(() => {})

  // ── 3. 이미 시작한 공고는 '오늘부터' · 내일 공고는 '내일부터'
  c = await chip(p, 'login', C4)
  ok("어제 시작해 내일 끝나는 공고: '모집 중 1개 · 오늘부터'", c && c.line === '모집 중 1개 · 오늘부터', c?.line)
  c = await chip(p, 'login', C5)
  ok("내일 공고: '모집 중 1개 · 내일부터'", c && c.line === '모집 중 1개 · 내일부터', c?.line)

  // ── 4. 자료 분리: 다른 회사 공고는 안 섞임 (C2 공고 수에 C1·C4·C5 공고 없음)
  c = await chip(p, 'signup', C2)
  ok('자료 분리: 그 회사 공고만 셈 (다른 회사 이름·공고 없음)', c && c.open === '2' && !/주식회사 테스트|진행중513|내일513/.test(c.t), c?.t)

  // ── 5. 움직임 줄이기: 칸 바로 보임
  const r = await mk({ reduce: true })
  c = await chip(r, 'signup', C2)
  ok('움직임 줄이기: 가입 칸 올라옴 없음', still(c), `${c?.n} ${c?.d}`)

  // ── 6. 로그인: 비밀번호가 틀리면 칸을 비우고 커서 + 흔들림·빨간 테두리
  await p.goto(`${D}/login`, { waitUntil: 'networkidle' })
  await p.fill('#phone', PHONE)
  await p.locator('#pin').pressSequentially('135792')
  await p.getByRole('button', { name: '로그인' }).click()
  const wrong = await p.locator('#pin[data-pin-wrong="1"]').waitFor({ timeout: 10000 }).then(() => true, () => false)
  const st = await p.evaluate(() => {
    const el = document.getElementById('pin')
    const cs = getComputedStyle(el)
    return { v: el.value, focus: document.activeElement === el, n: cs.animationName, d: cs.animationDuration, ring: cs.boxShadow, phone: document.getElementById('phone').value.replace(/\D/g, ''), dots: document.querySelector('[data-pin-dots]')?.getAttribute('data-pin-dots') }
  })
  ok('틀리면: 안내가 뜨고 비밀번호 칸이 비워짐', wrong && st.v === '' && (await p.locator('main').innerText()).includes('맞지 않습니다'), JSON.stringify(st))
  ok('비밀번호 칸에 커서 (바로 다시 치게)', st.focus)
  ok('비밀번호 점도 빈 점으로', st.dots === '0', st.dots)
  ok('칸 0.25초 흔들림 · 빨간 테두리', st.n === 'shake' && st.d === '0.25s' && /rgb/.test(st.ring) && st.ring !== 'none', `${st.n} ${st.d} ${st.ring.slice(0, 40)}`)
  ok('휴대폰 번호 칸은 그대로', st.phone === PHONE, st.phone)
  ok('360px: 옆으로 안 밀림 (틀린 뒤)', await noSide(p))
  if (SHOTS) await p.waitForTimeout(300)
  if (SHOTS) await p.locator('form').first().screenshot({ path: `${SHOTS}/513-login-wrong.png` }).catch(() => {})
  // 다시 치면 빨간 테두리 사라짐 · 점이 참
  await p.keyboard.type('2')
  const st2 = await p.evaluate(() => ({ w: document.getElementById('pin').getAttribute('data-pin-wrong'), dots: document.querySelector('[data-pin-dots]')?.getAttribute('data-pin-dots') }))
  ok('다시 치면 빨간 테두리가 사라지고 점 1칸', st2.w === null && st2.dots === '1', JSON.stringify(st2))
  // 또 틀리면 다시 비워지고 흔들림
  await p.keyboard.type('46802')
  await p.getByRole('button', { name: '로그인' }).click()
  const again = await p.locator('#pin[data-pin-wrong="1"]').waitFor({ timeout: 10000 }).then(() => true, () => false)
  ok('또 틀리면 다시 비워지고 흔들림', again && (await p.locator('#pin').inputValue()) === '' && (await p.locator('#pin').evaluate((el) => getComputedStyle(el).animationName)) === 'shake')
  // 6자리가 안 되면 여전히 보내지 않음 (원래 안내)
  await p.locator('#pin').pressSequentially('12')
  await p.getByRole('button', { name: '로그인' }).click()
  await p.waitForTimeout(400)
  ok("6자리가 안 되면 원래처럼 '지금 2자리' (보내지 않음)", (await p.locator('[data-pin-short]').count()) === 1 && (await p.locator('#pin').inputValue()) === '12')

  // 움직임 줄이기: 흔들림 없음 (빨간 테두리·비우기는 그대로)
  await r.goto(`${D}/login`, { waitUntil: 'networkidle' })
  await r.fill('#phone', PHONE)
  await r.locator('#pin').pressSequentially('975310')
  await r.getByRole('button', { name: '로그인' }).click()
  await r.locator('#pin[data-pin-wrong="1"]').waitFor({ timeout: 10000 }).catch(() => {})
  const rs = await r.locator('#pin').evaluate((el) => ({ n: getComputedStyle(el).animationName, d: getComputedStyle(el).animationDuration, v: el.value })).catch(() => null)
  ok('움직임 줄이기: 흔들림 없음 · 칸은 비워짐', still(rs) && rs.v === '', JSON.stringify(rs))

  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  // 정리
  for (const [jid] of jobs) await rest(`jobs?id=eq.${jid}`, 'DELETE')
  for (const co of [C2, C3, C4, C5]) await rest(`companies?id=eq.${co}`, 'DELETE')
  await rest(`users?id=eq.${U}`, 'DELETE')
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); console.log('1 FAILED'); process.exit(1) })
