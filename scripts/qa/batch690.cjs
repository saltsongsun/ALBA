// 기능 · 근무자 휴대폰 서명: 서명란 아래 '크게 쓰기' → 화면 아래에서 넓은 칸이 올라옴 (role=dialog · 닫기 커서 · Esc/바깥/닫기)
//   짧으면 '조금 더 길게' · 지우기 · 다 썼어요 · 옮기기 → 글씨 자리만 잘라 서명란 가운데에 맞춤 · 제출 값 그대로 (data:image/png) · 남은 것 칩 따라감
//   화면 돌리면 비우고 알림 · 가로 740×360에서도 버튼 보임 · 다시 쓰기/되돌리기 그대로 · 서류는 제출하지 않음
// 디자인 · 막 0.15초 (pt-fade) · 칸 0.25초 올라옴 (slide-up) · 옮긴 뒤 초록 테두리 0.9초 · '✓ 크게 쓴 서명을 옮겼어요' 톡 0.25초 (4초)
//   움직임 줄이기: 움직임 없음 · 360px 옆으로 안 밀림
// 정기 개선 2026-12-30 09:35 새 파일
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const DOC = 'dddddddd-0000-4000-8000-000000000004'
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()

;(async () => {
  const [d0] = await rest(`signed_docs?id=eq.${DOC}`)
  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    if (uid) {
      const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
      if (company) cks.push({ name: 'hw_company', value: company, url: D })
      await ctx.addCookies(cks)
    }
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  try {
    const drawOn = async (p, n, y = 120) => {
      const box = await p.locator('[data-sign-big-pad]').boundingBox()
      await p.mouse.move(box.x + 30, box.y + y)
      await p.mouse.down()
      for (let i = 1; i <= n; i++) await p.mouse.move(box.x + 30 + i * 22, box.y + y + (i % 2 ? -40 : 40))
      await p.mouse.up()
    }
    const anim = (loc) => loc.evaluate((el) => { const c = getComputedStyle(el); return `${c.animationName} ${c.animationDuration}` }).catch(() => '?')

    // ── 1. '크게 쓰기' 버튼
    const w = await mk(W)
    await w.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
    const pad = w.locator('[data-sign-pad]')
    await pad.waitFor({ timeout: 15000 }).catch(() => {})
    const open = w.locator('#sign [data-sign-big-open]')
    ok("'크게 쓰기' 버튼 하나 (칸을 연다고 알림 aria-haspopup)", (await open.count()) === 1 && one(await open.innerText()) === '크게 쓰기' && (await open.getAttribute('aria-haspopup')) === 'dialog')
    const geo = await w.evaluate(() => {
      const h = [...document.querySelectorAll('#sign h2')].find((e) => e.textContent.trim() === '근로자 서명'), bt = document.querySelector('#sign [data-sign-big-open]'), row = h?.parentElement
      if (!h || !bt) return null
      const a = h.getBoundingClientRect(), c = bt.getBoundingClientRect(), r = row.getBoundingClientRect()
      return { inSlot: !!bt.closest('[data-sign-big-slot]'), dy: Math.abs((a.top + a.bottom) / 2 - (c.top + c.bottom) / 2), right: c.left > a.right, rowH: r.height, hH: a.height }
    })
    ok("버튼은 '근로자 서명' 제목 줄 오른쪽 (같은 높이 · 제목 줄 높이 그대로)", !!geo && geo.inSlot && geo.dy <= 3 && geo.right && geo.rowH <= geo.hH + 1, JSON.stringify(geo))
    const rowH = await pad.getByRole('button', { name: '다시 쓰기' }).evaluate((el) => el.parentElement.getBoundingClientRect().height)
    ok('360px: 아래 버튼 줄 한 줄 · 옆으로 안 밀림', rowH <= 44 && (await noSide(w)), `${Math.round(rowH)}px`)
    ok("예전 '다시 쓰기' 버튼 그대로", (await pad.getByRole('button', { name: '다시 쓰기' }).count()) === 1)
    const left = () => w.locator('[data-sign-ready]').getAttribute('data-sign-ready').catch(() => '?')
    ok("처음: '남은 것 2개'", (await left()) === '2')

    await open.click()
    const dlg = w.locator('[data-sign-big]')
    await dlg.waitFor({ timeout: 3000 }).catch(() => {})
    ok("누르면 '크게 서명하기' 칸 (role=dialog · aria-modal · 이름)", (await dlg.count()) === 1 && (await dlg.getAttribute('role')) === 'dialog' && (await dlg.getAttribute('aria-modal')) === 'true' && (await dlg.getAttribute('aria-label')) === '크게 서명하기')
    ok("열리면 '닫기'에 커서", (await w.evaluate(() => !!document.activeElement?.hasAttribute('data-sign-big-close'))) === true)
    ok('열린 동안 뒤 화면은 안 움직임 (body overflow hidden)', (await w.evaluate(() => document.body.style.overflow)) === 'hidden')
    const done = dlg.locator('[data-sign-big-done]')
    const clr = dlg.locator('[data-sign-big-clear]')
    ok("처음: '다 썼어요 · 옮기기'·'지우기' 못 누름 · 안내 '여기에 크게 서명해 주세요'", (await done.isDisabled()) && (await clr.isDisabled()) && one(await done.innerText()) === '다 썼어요 · 옮기기' && (await dlg.innerText()).includes('여기에 크게 서명해 주세요'))
    const a1 = await anim(dlg), a2 = await anim(w.locator('[data-sign-big-sheet]'))
    ok('회색 막 0.15초 (pt-fade) · 칸 0.25초에 올라옴 (slide-up)', a1 === 'pt-fade 0.15s' && a2 === 'slide-up 0.25s', `${a1} | ${a2}`)
    await w.waitForTimeout(400)
    const bp = await dlg.locator('[data-sign-big-pad]').boundingBox()
    const sp = await pad.locator('canvas').boundingBox()
    ok('넓은 칸: 원래 서명란보다 2배 넘게 높음 · 화면 안', bp && sp && bp.height >= sp.height * 2 && bp.y >= 0 && bp.y + bp.height <= 740, bp && sp ? `${Math.round(bp.height)} vs ${Math.round(sp.height)}` : '')
    const db0 = await done.boundingBox()
    ok('옮기기 버튼도 화면 안 (360×740)', db0 && db0.y + db0.height <= 740)
    ok('360px: 옆으로 안 밀림 (칸 열림)', await noSide(w))

    // ── 2. 짧게 / 지우기 / 길게
    const bb = await dlg.locator('[data-sign-big-pad]').boundingBox()
    await w.mouse.move(bb.x + 40, bb.y + 100); await w.mouse.down(); await w.mouse.move(bb.x + 48, bb.y + 108); await w.mouse.up()
    await w.waitForTimeout(60)
    const sh = dlg.locator('[data-sign-big-short]')
    ok("짧게 쓰면 '조금 더 길게 이름을 써 주세요' · 옮기기 아직 못 누름", (await sh.count()) === 1 && one(await sh.innerText()) === '조금 더 길게 이름을 써 주세요' && (await done.isDisabled()))
    const sa = await anim(sh)
    ok('짧다는 줄: 톡 0.25초 (pop)', sa === 'pop 0.25s', sa)
    await clr.click()
    await w.waitForTimeout(60)
    ok("'지우기' → 비워짐 (안내 글 다시 · 옮기기 못 누름)", (await sh.count()) === 0 && (await done.isDisabled()) && (await dlg.innerText()).includes('여기에 크게 서명해 주세요'))
    await drawOn(w, 12)
    await w.waitForTimeout(80)
    ok('길게 쓰면 옮기기 누를 수 있음', !(await done.isDisabled()) && (await sh.count()) === 0)
    ok("크게 쓰는 동안 서명란은 아직 그대로 ('남은 것 2개')", (await left()) === '2')
    if (SHOTS) await w.locator('[data-sign-big-sheet]').screenshot({ path: `${SHOTS}/690-big-open.png` }).catch(() => {})

    // ── 3. 옮기기
    await done.click()
    await w.waitForTimeout(120)
    if (SHOTS) {
      const hb = await w.locator('#sign [data-sign-big-slot]').evaluate((el) => el.parentElement.getBoundingClientRect().top)
      const pb2 = await pad.boundingBox()
      if (pb2) await w.screenshot({ path: `${SHOTS}/690-big-moved.png`, clip: { x: pb2.x - 4, y: Math.max(0, hb - 6), width: pb2.width + 8, height: pb2.y + pb2.height - hb + 12 } }).catch(() => {})
    }
    ok('옮기면 칸이 닫힘', (await dlg.count()) === 0)
    ok("'크게 쓰기' 버튼으로 커서가 돌아옴", (await w.evaluate(() => !!document.activeElement?.hasAttribute('data-sign-big-open'))) === true)
    ok('닫히면 뒤 화면 스크롤 되돌림', (await w.evaluate(() => document.body.style.overflow)) !== 'hidden')
    ok("서명란에 '서명됨 ✓'", (await pad.innerText()).includes('서명됨 ✓'))
    const val = await w.locator('#sign input[name=signature]').inputValue().catch(() => '')
    ok('제출 값: 서명 그림 (data:image/png)', val.startsWith('data:image/png') && val.length > 500, String(val.length))
    const ink = await pad.locator('canvas').evaluate((c) => {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
      let n = 0, x0 = c.width, x1 = 0, y0 = c.height, y1 = 0
      for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) { if (d[(y * c.width + x) * 4 + 3] > 40) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y } }
      return { n, wr: (x1 - x0) / c.width, hr: (y1 - y0) / c.height, cx: (x0 + x1) / 2 / c.width, cy: (y0 + y1) / 2 / c.height }
    })
    ok('서명란에 글씨가 가운데 크게 들어감 (가로·세로 맞춤)', ink.n > 50 && (ink.wr > 0.5 || ink.hr > 0.6) && Math.abs(ink.cx - 0.5) < 0.08 && Math.abs(ink.cy - 0.5) < 0.12, JSON.stringify({ n: ink.n, wr: +ink.wr.toFixed(2), hr: +ink.hr.toFixed(2), cx: +ink.cx.toFixed(2), cy: +ink.cy.toFixed(2) }))
    ok("서명 칩 끝 ✓ · '남은 것 1개'", (await left()) === '1' && (await w.locator('[data-sign-ready] [data-step="sign"]').getAttribute('data-done')) !== null)
    const mv = pad.locator('[data-sign-moved]')
    ok("한 줄 '✓ 크게 쓴 서명을 옮겼어요' (role=status)", one(await mv.innerText().catch(() => '')) === '✓ 크게 쓴 서명을 옮겼어요' && (await mv.getAttribute('role')) === 'status')
    const mvRow = await mv.evaluate((el) => el.parentElement.getBoundingClientRect().height).catch(() => 999)
    ok("360px: '옮겼어요' 줄과 '다시 쓰기'가 한 줄 (밀려 내려가지 않음)", mvRow <= 44, `${Math.round(mvRow)}px`)
    const ma = await anim(mv)
    ok('옮긴 줄: 톡 0.25초 (pop)', ma === 'pop 0.25s', ma)
    const land = pad.locator('[data-sign-landed]')
    const lc = await land.evaluate((el) => getComputedStyle(el).borderTopStyle).catch(() => '?')
    ok('서명란 초록 테두리 (실선)', (await land.count()) === 1 && lc === 'solid', lc)
    ok('동의 칸에 다음 할 일 테두리 (예전 서명 흐름 그대로)', (await w.locator('[data-agree-nudge]').count()) === 1)
    ok('360px: 옆으로 안 밀림 (옮긴 뒤)', await noSide(w))
    await w.waitForTimeout(1000)
    ok('초록 테두리는 0.9초 뒤 사라짐 (예전 테두리로)', (await land.count()) === 0)
    await w.waitForTimeout(3100)
    ok("'옮겼어요' 줄은 4초 뒤 사라짐", (await mv.count()) === 0)

    // ── 4. 다시 쓰기 / 되돌리기 (옮긴 서명도 같은 흐름)
    await pad.getByRole('button', { name: '다시 쓰기' }).click()
    await w.waitForTimeout(300)
    ok("옮긴 서명도 '다시 쓰기'로 지워짐 → '남은 것 2개'", (await left()) === '2' && (await w.locator('#sign input[name=signature]').inputValue()) === '')
    const undo = pad.locator('[data-sign-undo]')
    if (await undo.count()) { await undo.click(); await w.waitForTimeout(150) }
    ok("되돌리기 → 옮긴 서명 다시 ('남은 것 1개' · 같은 그림)", (await left()) === '1' && (await w.locator('#sign input[name=signature]').inputValue()) === val)

    // ── 5. Esc · 바깥 · 닫기 (서명은 그대로)
    await open.click(); await dlg.waitFor({ timeout: 3000 }).catch(() => {})
    await w.keyboard.press('Escape'); await w.waitForTimeout(80)
    ok("Esc로 닫힘 · '크게 쓰기' 버튼으로 커서", (await dlg.count()) === 0 && (await w.evaluate(() => !!document.activeElement?.hasAttribute('data-sign-big-open'))))
    await open.click(); await dlg.waitFor({ timeout: 3000 }).catch(() => {}); await w.waitForTimeout(350)
    await w.mouse.click(180, 20); await w.waitForTimeout(80)
    ok('바깥 회색 부분 누르면 닫힘', (await dlg.count()) === 0)
    await open.click(); await dlg.waitFor({ timeout: 3000 }).catch(() => {}); await w.waitForTimeout(350)
    await drawOn(w, 6)
    await dlg.locator('[data-sign-big-close]').click(); await w.waitForTimeout(80)
    ok("쓰다가 '닫기' → 서명란은 예전 서명 그대로 ('남은 것 1개' · 같은 그림)", (await dlg.count()) === 0 && (await left()) === '1' && (await w.locator('#sign input[name=signature]').inputValue()) === val)

    // ── 6. 화면 돌리기 (가로 740×360)
    await open.click(); await dlg.waitFor({ timeout: 3000 }).catch(() => {}); await w.waitForTimeout(350)
    await drawOn(w, 8)
    await w.setViewportSize({ width: 740, height: 360 })
    await w.waitForTimeout(400)
    ok("화면이 돌아가면 비우고 '화면이 돌아가서 지웠어요. 다시 써 주세요'", (await dlg.innerText()).includes('화면이 돌아가서 지웠어요. 다시 써 주세요') && (await done.isDisabled()))
    const db = await done.boundingBox()
    ok('가로 화면: 옮기기 버튼이 화면 안에 보임', db && db.y >= 0 && db.y + db.height <= 360, db ? `${Math.round(db.y + db.height)}` : '')
    ok("가로 화면: '가로로 돌리면' 안내는 숨김", !(await dlg.getByText('가로로 돌리면').isVisible()))
    await drawOn(w, 12, 80)
    await w.waitForTimeout(80)
    ok('가로 화면에서 쓰고 옮기기 됨', !(await done.isDisabled()))
    await done.click(); await w.waitForTimeout(120)
    ok("가로에서 옮겨도 '서명됨 ✓' · 새 그림", (await dlg.count()) === 0 && (await pad.innerText()).includes('서명됨 ✓') && (await w.locator('#sign input[name=signature]').inputValue()) !== val)
    await w.setViewportSize({ width: 360, height: 740 })

    // ── 7. 움직임 줄이기
    const r = await mk(W, { reduce: true })
    await r.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
    await r.locator('[data-sign-pad]').waitFor({ timeout: 15000 }).catch(() => {})
    await r.locator('[data-sign-big-open]').click()
    await r.locator('[data-sign-big]').waitFor({ timeout: 3000 }).catch(() => {})
    const r1 = await anim(r.locator('[data-sign-big]')), r2 = await anim(r.locator('[data-sign-big-sheet]'))
    ok('움직임 줄이기: 막·칸 움직임 없음 (바로 보임)', r1.startsWith('none') && r2.startsWith('none'), `${r1} | ${r2}`)
    await drawOn(r, 12)
    await r.locator('[data-sign-big-done]').click()
    await r.waitForTimeout(100)
    const r3 = await anim(r.locator('[data-sign-moved]'))
    ok("움직임 줄이기: '옮겼어요' 줄 톡 없음 (글은 그대로)", r3.startsWith('none') && (await r.locator('[data-sign-moved]').count()) === 1, r3)

    // 서류는 그대로 (제출 안 함)
    const [d1] = await rest(`signed_docs?id=eq.${DOC}`)
    ok('서류 상태 그대로 (제출 안 함)', JSON.stringify(d0?.status) === JSON.stringify(d1?.status) && !d1?.signature === !d0?.signature)
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 2).join(' | '))
  } catch (e) {
    ok('예외 없이 끝남', false, String(e?.message ?? e).slice(0, 200))
  } finally {
    await b.close().catch(() => {})
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})().catch((e) => {
  console.log('FAIL  crash', String(e?.message ?? e).slice(0, 200))
  process.exit(1)
})
