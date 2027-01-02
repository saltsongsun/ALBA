// ✏️ 정기 개선 2027-01-02 20:35 새 파일
// 기능 · 공고 만들기·고치기에서 '공고 등록'을 눌렀는데 빈 필수 칸(또는 잘못된 숫자)이 접힌 칸 안에 있으면
//   예전엔 브라우저가 그 칸을 못 찾아 아무 안내 없이 끝났음 → 이제 그 칸을 펼치고 그 칸에 커서 · 버튼 위 '⚠ 빈 필수 칸 n개 · 공고 제목 ›' 한 줄
//   줄을 누르면 다시 그 칸으로 · 칸을 채우면 줄이 바로 사라짐 · 잘못된 숫자는 '확인할 칸 n개 · 1일 수당(원) · 1,000 단위로'
// 디자인 · 남은 칸은 주황 테두리, 그 칸이 든 카드도 주황 테두리, 접힌 카드 요약 줄은 주황 글씨 (form[data-need-tried])
// 360px 옆으로 넘침 없음 · 한 줄 · 움직임 줄이기면 톡 없음 · 검사 규칙·서버는 그대로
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
  const mk = async (opts = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', ...opts })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'alba_roster', value: roster(A), url: D }, { name: 'hw_company', value: C1, url: D }])
    await ctx.addInitScript(() => {
      try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {}
    })
    const p = await ctx.newPage()
    return { ctx, p }
  }
  const open = async (p, path = '/admin/jobs/new') => {
    await p.goto(`${D}${path}`, { waitUntil: 'domcontentloaded' })
    await p.locator('#job-form input[name="title"]').waitFor({ state: 'attached', timeout: 25000 }).catch(() => {})
    await p.waitForTimeout(600)
  }
  const foldOf = (p, name) => p.locator('#job-form details.fold-card', { has: p.locator(`[name="${name}"]`) }).first()
  const closeFold = async (p, name) => {
    const d = foldOf(p, name)
    if (await d.evaluate((e) => e.open).catch(() => false)) {
      await d.locator('summary').first().click()
      await p.waitForTimeout(400)
    }
    return !(await d.evaluate((e) => e.open).catch(() => true))
  }
  const line = (p) => p.locator('[data-required-jump]')
  const lineText = async (p) => sp(await line(p).innerText().catch(() => ''))
  const active = (p) => p.evaluate(() => document.activeElement?.getAttribute('name') || document.activeElement?.tagName || '')
  const tried = (p) => p.locator('#job-form').evaluate((f) => f.hasAttribute('data-need-tried')).catch(() => false)
  const submit = async (p) => {
    await p.locator('#job-form [data-job-submit] button[type="submit"]').last().click()
    await p.waitForTimeout(1100)
  }
  const anim = (loc) => loc.evaluate((e) => { const c = getComputedStyle(e); return { name: c.animationName, dur: parseFloat(c.animationDuration) || 0 } }).catch(() => ({ name: '', dur: -1 }))
  const day = () => new Date(Date.now() + 9 * 3600e3 + 20 * 86400e3).toISOString().slice(0, 10)
  let ctx, p
  try {
    // ── ① 새 공고 · 접힌 '기본 정보' 안 빈 공고 제목 ──
    ;({ ctx, p } = await mk())
    await open(p)
    await p.locator('#job-form input[name="start_date"]').fill(day())
    ok('기본 정보 칸을 접음 (공고 제목이 접힌 칸 안)', await closeFold(p, 'title'))
    ok('처음엔 안내 줄 없음', (await line(p).count()) === 0)
    await submit(p)
    ok('공고 등록 → 주소 그대로 (저장 안 됨)', p.url().includes('/admin/jobs/new'), p.url().replace(D, ''))
    ok('접힌 칸이 펼쳐짐', await foldOf(p, 'title').evaluate((e) => e.open).catch(() => false))
    ok('커서가 공고 제목 칸으로 감 (예전엔 아무 반응 없음)', (await active(p)) === 'title', await active(p))
    const t1 = await lineText(p)
    ok("버튼 위 '빈 필수 칸 1개 · 공고 제목' 한 줄", t1.includes('빈 필수 칸 1개') && t1.includes('공고 제목') && !t1.includes('외 '), t1)
    ok("칸 이름에 '*' 안 붙음", !t1.includes('*'), t1)
    const a1 = await anim(line(p))
    ok('한 줄 나올 때 pop 0.2초', a1.name.includes('pop') && Math.abs(a1.dur - 0.2) < 0.01, JSON.stringify(a1))
    ok('form[data-need-tried] 붙음', await tried(p))
    const look = await p.evaluate(() => {
      const t = document.querySelector('#job-form input[name="title"]')
      const d = t.closest('details')
      return { border: getComputedStyle(t).borderTopColor, ring: getComputedStyle(d).boxShadow }
    })
    ok('빈 칸 테두리 주황 (#fbbf24)', look.border === 'rgb(251, 191, 36)', look.border)
    ok('그 칸이 든 카드 주황 테두리', /rgba?\(251, 191, 36/.test(look.ring), look.ring.slice(0, 80))
    const fit = await line(p).evaluate((e) => ({ h: Math.round(e.getBoundingClientRect().height), over: e.scrollWidth > e.clientWidth + 1 })).catch(() => ({ h: 99, over: true }))
    ok('360px: 안내 줄 한 줄 (높이 ≤ 40px) · 칸 밖으로 안 나감', fit.h <= 40 && !fit.over, JSON.stringify(fit))
    ok('360px: 화면 옆으로 안 밀림', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/772-title.png` })
    // 접은 채로 다시 → 접힌 카드 요약 줄 주황 글씨
    await p.locator('#job-form input[name="title"]').blur()
    ok('다시 접음', await closeFold(p, 'title'))
    const sumColor = await foldOf(p, 'title').locator('[data-fold-summary]').first().evaluate((e) => getComputedStyle(e).color).catch(() => '')
    ok('접힌 카드 요약 줄 주황 글씨 (#b45309)', sumColor === 'rgb(180, 83, 9)', sumColor)
    // 줄을 누르면 다시 그 칸으로
    await line(p).click()
    await p.waitForTimeout(700)
    ok("줄 '›'을 누르면 다시 펼치고 공고 제목으로", (await active(p)) === 'title' && (await foldOf(p, 'title').evaluate((e) => e.open)), await active(p))
    // 칸을 채우면 사라짐
    await p.locator('#job-form input[name="title"]').fill('시험 공고 772')
    await p.waitForTimeout(300)
    ok('제목을 채우면 줄 바로 사라짐', (await line(p).count()) === 0)
    ok('다 채우면 data-need-tried 떼짐', !(await tried(p)))
    const okBorder = await p.locator('#job-form input[name="title"]').evaluate((e) => getComputedStyle(e).borderTopColor)
    ok('채운 칸은 주황 테두리 아님', okBorder !== 'rgb(251, 191, 36)', okBorder)

    // ── ② 잘못된 숫자 (1일 수당 1,500원 · 1,000 단위) · 접힌 급여 칸 ──
    await p.locator('#job-form input[name="allowance"]').fill('1500')
    ok('급여 칸을 접음', await closeFold(p, 'allowance'))
    await submit(p)
    ok('공고 등록 → 저장 안 됨', p.url().includes('/admin/jobs/new'))
    ok('커서가 1일 수당 칸으로', (await active(p)) === 'allowance', await active(p))
    const t2 = await lineText(p)
    ok("'확인할 칸 1개 · 1일 수당(원) · 1,000 단위로'", t2.includes('확인할 칸 1개') && t2.includes('1일 수당(원)') && t2.includes('1,000 단위로'), t2)
    await p.locator('#job-form input[name="allowance"]').fill('2000')
    await p.waitForTimeout(300)
    ok('2,000으로 고치면 줄 사라짐', (await line(p).count()) === 0)

    // ── ③ 빈 칸 두 개 → '외 1' ──
    await p.locator('#job-form input[name="title"]').fill('')
    await p.locator('#job-form input[name="start_date"]').fill('')
    await closeFold(p, 'title')
    await submit(p)
    const t3 = await lineText(p)
    ok("빈 칸 2개: '빈 필수 칸 2개 · … 외 1'", t3.includes('빈 필수 칸 2개') && t3.includes('외 1'), t3)
    ok('커서는 화면 순서 첫 칸', ['title', 'start_date'].includes(await active(p)), await active(p))
    await p.locator('#job-form input[name="title"]').fill('시험 공고 772')
    await p.waitForTimeout(300)
    const t4 = await lineText(p)
    ok("하나 채우면 '빈 필수 칸 1개'로 줄어듦", t4.includes('빈 필수 칸 1개') && !t4.includes('외 '), t4)
    await ctx.close()

    // ── ④ 공고 고치기 화면도 같게 ──
    ;({ ctx, p } = await mk())
    await open(p, `/admin/jobs/${J}/edit`)
    const hasForm = (await p.locator('#job-form input[name="title"]').count()) === 1
    ok('공고 고치기 화면 열림', hasForm)
    if (hasForm) {
      await p.locator('#job-form input[name="title"]').fill('')
      await closeFold(p, 'title')
      await submit(p)
      ok('고치기: 커서가 공고 제목으로 · 줄 나옴', (await active(p)) === 'title' && (await lineText(p)).includes('공고 제목'), await active(p))
      ok('고치기: 주소 그대로 (저장 안 됨)', p.url().includes(`/admin/jobs/${J}/edit`))
    }
    await ctx.close()

    // ── ⑤ 움직임 줄이기 ──
    ;({ ctx, p } = await mk({ reducedMotion: 'reduce' }))
    await open(p)
    await p.locator('#job-form input[name="start_date"]').fill(day())
    await closeFold(p, 'title')
    await submit(p)
    ok('움직임 줄이기: 커서는 그대로 옮겨 감', (await active(p)) === 'title', await active(p))
    const a2 = await anim(line(p))
    ok('움직임 줄이기: 줄은 나오되 톡 없음', (await line(p).count()) === 1 && (a2.name === 'none' || (a2.dur >= 0 && a2.dur <= 0.011)), JSON.stringify(a2))
    await ctx.close()
  } catch (e) {
    ok('예외 없음', false, String(e).slice(0, 200))
  } finally {
    await b.close()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL OK')
  process.exit(fails ? 1 : 0)
})()
