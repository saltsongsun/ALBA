// ✏️ 정기 개선 2026-12-31 21:35 새 파일
// 기능(근무자 휴대폰 · 서명) · 서류 화면 '계약서 글자 가 / 가': 내 서류(서명 전·서명 끝)면 계약서 위 오른쪽에 두 칸 → 본문([data-doc-body])만 14.5px ↔ 17px
//   (이 휴대폰에만 · localStorage 'doc-text' · 화면 그리기 전에 적용 · 인쇄는 예전 크기 · 남의 서류·관리자 화면에는 없음)
// 디자인 · '글자 크게 보기'를 켰으면 처음부터 크게 · 같은 쪽을 고르면 따로 저장 안 함 · 손잡이 0.2초 미끄러짐 + 본문 0.2초 흐렸다 또렷 (움직임 줄이기면 바로)
//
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

const P = 'dddddddd-0000-4000-8000-000000000004' // W 서명 전 서류
const G = 'dddddddd-0000-4000-8000-000000000005' // W 서명 끝 서류
const fsz = (p) => p.locator('[data-doc-body]').first().evaluate((e) => getComputedStyle(e).fontSize).catch(() => '?')
const pressed = async (p) => [await p.locator('[data-doc-text-pick="md"]').getAttribute('aria-pressed').catch(() => '?'), await p.locator('[data-doc-text-pick="lg"]').getAttribute('aria-pressed').catch(() => '?')].join('/')
const store = (p) => p.evaluate(() => [localStorage.getItem('doc-text'), document.documentElement.dataset.docText ?? null].join('|'))

async function ctxFor(b, who, opts = {}) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: SHOTS ? 2 : 1, ...opts })
  if (who) await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }])
  return ctx
}

;(async () => {
  const b = await chromium.launch()
  try {
    // 1) 처음: 보통 (14.5px) · 두 칸 · 옆으로 안 넘침
    const ctx = await ctxFor(b, W)
    const p = await ctx.newPage()
    await p.goto(`${D}/docs/${P}`, { waitUntil: 'networkidle' })
    ok('서명 전 내 서류: 계약서 글자 줄 보임', await p.locator('[data-doc-text-size]').isVisible())
    ok('라벨 "계약서 글자" · 두 칸 (보통/큰 글자)', sp(await p.locator('#doc-text-label').textContent()) === '계약서 글자' && (await p.locator('[data-doc-text-size] button').count()) === 2)
    ok('버튼 이름: 보통 글자 · 큰 글자 (읽어 주기)', sp(await p.locator('[data-doc-text-pick="md"]').textContent()).includes('보통 글자') && sp(await p.locator('[data-doc-text-pick="lg"]').textContent()).includes('큰 글자'))
    await p.waitForTimeout(150)
    ok('처음엔 보통 (aria-pressed true/false)', (await pressed(p)) === 'true/false', await pressed(p))
    ok('본문 14.5px (예전 그대로)', (await fsz(p)) === '14.5px', await fsz(p))
    ok('계약서 글자 줄이 서류 바로 위 (Guard 앞)', await p.evaluate(() => { const t = document.querySelector('[data-doc-text-size]'); const s = document.querySelector('.print-sheet'); return !!t && !!s && !!(t.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING) }))
    ok('360px 옆으로 안 넘침', await noSide(p))
    const tb = await p.locator('[data-doc-text-size]').boundingBox()
    ok('한 줄 (높이 ≤ 44px)', tb && tb.height <= 44, tb && String(Math.round(tb.height)))
    if (SHOTS) {
      const top = tb.y - 8
      await p.screenshot({ path: `${SHOTS}/md.png`, clip: { x: 0, y: top, width: 360, height: 210 } })
    }

    // 2) 크게: 17px · 저장 · 손잡이 이동 · 본문 살짝 흐렸다 또렷
    await p.locator('[data-doc-text-pick="lg"]').click()
    const anims = await p.locator('[data-doc-body]').first().evaluate((e) => e.getAnimations().length)
    ok('누르면 본문 0.2초 흐렸다 또렷 (애니메이션 1개)', anims >= 1, String(anims))
    ok('크게: aria-pressed false/true', (await pressed(p)) === 'false/true')
    ok('크게: 본문 17px', (await fsz(p)) === '17px', await fsz(p))
    ok('크게: 저장 lg · html data-doc-text=lg', (await store(p)) === 'lg|lg', await store(p))
    await p.waitForTimeout(260)
    const tr = await p.locator('[data-doc-text-thumb]').evaluate((e) => [getComputedStyle(e).translate, getComputedStyle(e).transitionDuration].join(' '))
    ok('손잡이가 오른쪽으로 (translate) · 0.2초', !tr.startsWith('none') && !tr.startsWith('0px') && tr.includes('0.2s'), tr)
    ok('크게도 360px 옆으로 안 넘침', await noSide(p))
    ok('다른 글자는 그대로 (돌아가기 줄 크기 같음)', (await p.locator('text=돌아가기').first().evaluate((e) => getComputedStyle(e).fontSize)) !== '17px')
    if (SHOTS) {
      const tb2 = await p.locator('[data-doc-text-size]').boundingBox()
      await p.screenshot({ path: `${SHOTS}/lg.png`, clip: { x: 0, y: tb2.y - 8, width: 360, height: 210 } })
    }

    // 3) 다시 열어도 그대로 · 화면 그리기 전에 적용
    await p.goto(`${D}/docs/${P}`, { waitUntil: 'domcontentloaded' })
    ok('다시 열면 그리기 전부터 data-doc-text=lg', (await p.evaluate(() => document.documentElement.dataset.docText ?? '')) === 'lg')
    await p.waitForLoadState('networkidle')
    await p.waitForTimeout(150)
    ok('다시 열어도 크게 (17px · 큰 글자 눌림)', (await fsz(p)) === '17px' && (await pressed(p)) === 'false/true', `${await fsz(p)} ${await pressed(p)}`)

    // 4) 인쇄는 예전 크기 · 줄은 안 보임
    await p.emulateMedia({ media: 'print' })
    ok('인쇄: 본문 14.5px 그대로', (await fsz(p)) === '14.5px', await fsz(p))
    ok('인쇄: 계약서 글자 줄 안 보임', !(await p.locator('[data-doc-text-size]').isVisible()))
    await p.emulateMedia({ media: 'screen' })

    // 5) 서명 끝 서류에도 같은 크기 · 보통으로 돌리면 저장 지움
    await p.goto(`${D}/docs/${G}`, { waitUntil: 'networkidle' })
    await p.waitForTimeout(150)
    ok('서명 끝 내 서류에도 줄 보임 · 17px', (await p.locator('[data-doc-text-size]').isVisible()) && (await fsz(p)) === '17px', await fsz(p))
    await p.locator('[data-doc-text-pick="md"]').click()
    ok('보통으로: 14.5px · 저장 지움 (글자 크게 보기 꺼짐이라 따라감)', (await fsz(p)) === '14.5px' && (await store(p)) === '|', `${await fsz(p)} ${await store(p)}`)
    ok('서명 끝 360px 옆으로 안 넘침', await noSide(p))
    await ctx.close()

    // 6) '글자 크게 보기'를 켠 휴대폰: 처음부터 크게 · 보통 고르면 md 저장 · 다시 크게 고르면 저장 지움
    const c2 = await ctxFor(b, W)
    await c2.addInitScript(() => { if (!sessionStorage.getItem('t726')) { sessionStorage.setItem('t726', '1'); localStorage.setItem('text-size', 'lg'); localStorage.removeItem('doc-text') } })
    const q = await c2.newPage()
    await q.goto(`${D}/docs/${P}`, { waitUntil: 'networkidle' })
    await q.waitForTimeout(150)
    ok('글자 크게 보기 켬: 계약서도 처음부터 17px · 큰 글자 눌림', (await fsz(q)) === '17px' && (await pressed(q)) === 'false/true', `${await fsz(q)} ${await pressed(q)}`)
    await q.locator('[data-doc-text-pick="md"]').click()
    ok('여기서 보통: 14.5px · md 저장', (await fsz(q)) === '14.5px' && (await store(q)) === 'md|md', `${await fsz(q)} ${await store(q)}`)
    await q.reload({ waitUntil: 'networkidle' })
    await q.waitForTimeout(150)
    ok('다시 열어도 보통 (글자 크게 보기 켜져 있어도)', (await fsz(q)) === '14.5px' && (await pressed(q)) === 'true/false', `${await fsz(q)} ${await pressed(q)}`)
    await q.locator('[data-doc-text-pick="lg"]').click()
    ok('다시 크게: 17px · 저장 지움 (글자 크게 보기 따라감)', (await fsz(q)) === '17px' && (await store(q)) === '|', `${await fsz(q)} ${await store(q)}`)
    ok('글자 크게 보기 + 큰 계약서 360px 옆으로 안 넘침', await noSide(q))
    await c2.close()

    // 7) 움직임 줄이기: 흐림 없음 · 손잡이 바로
    const c3 = await ctxFor(b, W, { reducedMotion: 'reduce' })
    const r = await c3.newPage()
    await r.goto(`${D}/docs/${P}`, { waitUntil: 'networkidle' })
    await r.waitForTimeout(150)
    await r.locator('[data-doc-text-pick="lg"]').click()
    ok('움직임 줄이기: 본문 애니메이션 없음', (await r.locator('[data-doc-body]').first().evaluate((e) => e.getAnimations().length)) === 0)
    ok('움직임 줄이기: 손잡이 전환 없음', (await r.locator('[data-doc-text-thumb]').evaluate((e) => getComputedStyle(e).transitionProperty)) === 'none')
    ok('움직임 줄이기에서도 17px', (await fsz(r)) === '17px')
    await c3.close()

    // 8) 320px도 한 줄
    const c4 = await ctxFor(b, W, { viewport: { width: 320, height: 700 } })
    const s = await c4.newPage()
    await s.goto(`${D}/docs/${P}`, { waitUntil: 'networkidle' })
    const tb4 = await s.locator('[data-doc-text-size]').boundingBox()
    ok('320px: 한 줄 · 옆으로 안 넘침', tb4 && tb4.height <= 44 && (await noSide(s)))
    await c4.close()

    // 9) 관리자가 보는 근무자 서류에는 없음
    const c5 = await ctxFor(b, A)
    const a = await c5.newPage()
    const res = await a.goto(`${D}/docs/${P}`, { waitUntil: 'networkidle' })
    ok('관리자 화면에는 계약서 글자 줄 없음', (await a.locator('[data-doc-text-size]').count()) === 0, String(res && res.status()))
    await c5.close()

    // 10) 로그인 안 한 사람: 줄 없음
    const c6 = await ctxFor(b, null)
    const g = await c6.newPage()
    await g.goto(`${D}/docs/${P}`, { waitUntil: 'networkidle' })
    ok('로그인 전에는 줄 없음', (await g.locator('[data-doc-text-size]').count()) === 0)
    await c6.close()
  } catch (e) {
    fails++
    console.log('FAIL  예외', String(e && e.message).slice(0, 200))
  } finally {
    await b.close()
  }
  console.log(fails ? `\n${fails} failed` : '\nall passed')
  process.exit(fails ? 1 : 0)
})()
