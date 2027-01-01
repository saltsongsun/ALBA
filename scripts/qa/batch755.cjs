// ✏️ 정기 개선 2027-01-02 03:35 새 파일
// 묶음 755 · 새 공고 급여 칸이 새해(2027) 기준으로
//   · 회사 기본 시급이 2026년 값(10,320원)이면 새 공고 시급 칸에 10,700원을 넣고 '✓ 2027년 최저 10,700원으로 넣었어요 · 회사 기본 10,320원' 한 줄 (pop 0.25초)
//   · 칸을 고치면 그 줄은 사라짐 · '맞춰야 저장돼요'(2027 노란 줄) 안 나옴
//   · 시급 칸 안내 '2027년 최저 10,700원' / 낮으면 '최저 10,700원 미만' · 일급 안내도 2027년 기준(9~18시 → 85,600원)
//   · 회사 기본 시급이 10,700원 이상이면 그 값 그대로 · 한 줄 없음 · 공고 수정 화면엔 한 줄 없음
//   · 움직임 줄이기 → 톡 없음 · 360px 옆으로 안 밀림 · 회사 설정 값(DB)은 그대로
// node scripts/qa/batch755.cjs <앱> <가짜 DB> <shots>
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

;(async () => {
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
  const anim = (loc) => loc.evaluate((e) => { const c = getComputedStyle(e); return { name: c.animationName, dur: parseFloat(c.animationDuration) || 0 } }).catch(() => ({ name: '', dur: -1 }))
  const still = (a) => a.name === 'none' || (a.dur >= 0 && a.dur <= 0.011)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const orig = c1.default_hourly_wage
  const setWage = (w) => rest(`companies?id=eq.${C1}`, 'PATCH', { default_hourly_wage: w })
  const open = async (p, path = '/admin/jobs/new') => {
    await p.goto(`${D}${path}`, { waitUntil: 'domcontentloaded' })
    await p.locator('#job-form input[name="hourly_wage"]').waitFor({ state: 'attached', timeout: 25000 }).catch(() => {})
    await p.waitForTimeout(400)
  }
  const hw = (p) => p.locator('#job-form input[name="hourly_wage"]')
  const hwHint = (p) => hw(p).locator('xpath=following-sibling::p[contains(@class,"hint")]')
  const note = (p) => p.locator('[data-wage-raised]')
  const typeWage = async (p, v) => { await hw(p).fill(String(v)); await hw(p).dispatchEvent('input'); await p.waitForTimeout(250) }
  try {
    await setWage(10320)
    // ── ① 회사 기본 10,320 → 새 공고 ──
    let { ctx, p } = await mk(A, C1)
    await open(p)
    ok('새 공고 시급 칸 = 10,700 (회사 기본 10,320보다 올려 넣음)', (await hw(p).inputValue().catch(() => '')) === '10700', await hw(p).inputValue().catch(() => ''))
    ok("'✓ 2027년 최저 10,700원으로 넣었어요' 한 줄", (await note(p).count()) === 1)
    const t1 = sp(await note(p).textContent().catch(() => ''))
    ok("글: '… 넣었어요 · 회사 기본 10,320원'", t1.includes('2027년 최저 10,700원으로 넣었어요') && t1.includes('· 회사 기본 10,320원'), t1)
    ok("2027 노란 줄('맞춰야 저장돼요') 안 나옴", (await p.locator('[data-wage27="low"]').count()) === 0)
    const h1 = sp(await hwHint(p).textContent().catch(() => ''))
    ok("시급 안내 '2027년 최저 10,700원' (날짜 안 골라도 올해 기준)", h1 === '2027년 최저 10,700원', h1)
    const a1 = await anim(note(p))
    ok('한 줄 나올 때 pop 0.25초', a1.name.includes('pop') && Math.abs(a1.dur - 0.25) < 0.01, JSON.stringify(a1))
    const fit = await note(p).evaluate((e) => {
      const r = e.getBoundingClientRect()
      const spans = [...e.querySelectorAll('span')].map((s) => s.getBoundingClientRect())
      return { over: e.scrollWidth > e.clientWidth + 1, spill: spans.some((s) => s.right > r.right + 1 || s.left < r.left - 1), lines: Math.round(r.height / parseFloat(getComputedStyle(e).lineHeight || '18')) }
    }).catch(() => ({ over: true, spill: true, lines: 9 }))
    ok('360px: 한 줄이 칸 밖으로 안 나감 (덩이 사이에서만 줄바꿈)', !fit.over && !fit.spill && fit.lines <= 2, JSON.stringify(fit))
    ok('360px: 화면 옆으로 안 밀림', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
    const dot = await note(p).evaluate((e) => { const k = [...e.children].filter((c) => c.tagName === 'SPAN'); return { a: (k[0]?.textContent || '').trim(), b: (k[k.length - 1]?.textContent || '').trim() } }).catch(() => ({ a: '', b: '·' }))
    ok("두 줄이 돼도 '·'가 줄 맨 앞에 안 옴 (앞 덩이 끝에 붙음)", dot.a.endsWith('·') && !dot.b.startsWith('·'), JSON.stringify(dot))
    if (SHOTS) {
      await note(p).scrollIntoViewIfNeeded().catch(() => {})
      await p.evaluate(() => window.scrollBy(0, -140))
      await p.waitForTimeout(350)
      await p.screenshot({ path: `${SHOTS}/755-raised.png` })
    }
    // 날짜를 고르면 (2027년) 안내 그대로 · 한 줄 그대로
    const sd = p.locator('#job-form input[name="start_date"]')
    const day = await p.evaluate(() => { const d = new Date(Date.now() + 9 * 3600e3 + 3 * 86400e3); return d.toISOString().slice(0, 10) })
    await sd.fill(day).catch(() => {})
    await sd.dispatchEvent('input').catch(() => {})
    await sd.dispatchEvent('change').catch(() => {})
    await p.waitForTimeout(300)
    ok('2027년 날짜를 골라도 한 줄 그대로 · 노란 줄 없음', (await note(p).count()) === 1 && (await p.locator('[data-wage27="low"]').count()) === 0)
    // 칸을 고치면 사라짐
    await typeWage(p, 11000)
    ok('시급을 11,000으로 고치면 한 줄 사라짐', (await note(p).count()) === 0)
    ok("11,000: 안내 '2027년 최저 10,700원'", sp(await hwHint(p).textContent().catch(() => '')) === '2027년 최저 10,700원')
    await typeWage(p, 10500)
    ok('10,500: 한 줄 없음 · 2027 노란 줄 나옴', (await note(p).count()) === 0 && (await p.locator('[data-wage27="low"]').count()) === 1)
    const h2 = hwHint(p)
    ok("10,500: 안내 '2027년 최저 10,700원' (빨간 표시 없음 — 노란 줄이 알려 줌)", sp(await h2.textContent().catch(() => '')) === '2027년 최저 10,700원' && (await h2.getAttribute('data-warn')) === null)
    await typeWage(p, 9000)
    const h3 = hwHint(p)
    ok("9,000: '최저 10,700원 미만' (주황)", sp(await h3.textContent().catch(() => '')) === '최저 10,700원 미만' && (await h3.getAttribute('data-warn')) !== null, sp(await h3.textContent().catch(() => '')))
    await typeWage(p, 10700)
    ok('다시 10,700: 한 줄 다시 나옴', (await note(p).count()) === 1)
    // 일급제: 9~18시 (휴게 1시간) → 2027년 최저 일급 85,600원
    await p.locator('#job-form select[name="pay_type"]').selectOption('daily').catch(() => {})
    await p.waitForTimeout(300)
    ok('일급제로 바꾸면 한 줄 없음', (await note(p).count()) === 0)
    const dh = sp(await p.locator('#job-form input[name="daily_wage"]').locator('xpath=following-sibling::p[contains(@class,"hint")]').textContent().catch(() => ''))
    ok("일급 안내 '최저 85,600원 (8시간)' (2027년 기준 · 예전 82,560원 아님)", dh.startsWith('최저 85,600원') && !dh.includes('82,560'), dh)
    await ctx.close()

    // ── ② 공고 수정 화면엔 한 줄 없음 ──
    ;({ ctx, p } = await mk(A, C1))
    await open(p, `/admin/jobs/${J}/edit`)
    ok('공고 수정 화면: 한 줄 없음', (await hw(p).count()) === 1 && (await note(p).count()) === 0)
    await ctx.close()

    // ── ③ 회사 기본 10,700 / 11,000 → 그대로 · 한 줄 없음 ──
    await setWage(10700)
    ;({ ctx, p } = await mk(A, C1))
    await open(p)
    ok('회사 기본 10,700: 칸 10,700 · 한 줄 없음', (await hw(p).inputValue().catch(() => '')) === '10700' && (await note(p).count()) === 0)
    await setWage(11000)
    await open(p)
    ok('회사 기본 11,000: 칸 11,000 그대로 · 한 줄 없음', (await hw(p).inputValue().catch(() => '')) === '11000' && (await note(p).count()) === 0)
    await ctx.close()

    // ── ④ 움직임 줄이기 ──
    await setWage(10320)
    ;({ ctx, p } = await mk(A, C1, { reducedMotion: 'reduce' }))
    await open(p)
    const a2 = await anim(note(p))
    ok('움직임 줄이기: 한 줄은 나오되 톡 없음', (await note(p).count()) === 1 && still(a2), JSON.stringify(a2))
    await ctx.close()

    // ── ⑤ 회사 설정 값(DB)은 그대로 ──
    const [after] = await rest(`companies?id=eq.${C1}`)
    ok('새 공고 화면을 열어도 회사 기본 시급(DB)은 10,320 그대로', after.default_hourly_wage === 10320, String(after.default_hourly_wage))
  } catch (e) {
    ok('예외 없음', false, String(e).slice(0, 200))
  } finally {
    await setWage(orig).catch(() => {})
    await b.close()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL OK')
  process.exit(fails ? 1 : 0)
})()
