// ✏️ 정기 개선 2027-01-02 15:35 새 파일
// 기능(관리자 현장 운영) · 관리자 홈 '확인할 일' 상황 칸 안 줄을 눌러 다른 화면에 갔다가 '뒤로' 오면 보던 칸을 다시 펼침
//   (예전: 늘 가장 급한 칸이 펼쳐져서 보던 칸을 매번 다시 눌러야 했음) · 누른 줄에 테두리 한 번 0.3초 (움직임 줄이기면 없음)
//   메뉴·주소로 새로 들어오면 예전처럼 가장 급한 칸 · 전화·문자 링크는 기록 안 함
// 디자인 · 상황 버튼 아래 작은 줄이 말 중간에서 잘리지 않게 — ' · ' 마디마다 통째로 보이거나 통째로 숨김 · '외 n'은 오른쪽 끝
//   글(innerText)은 예전 그대로 · 360px 한 줄 · 옆 밀림 없음 · 넓은 화면 한 줄 4칸 그대로
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (name, cond, extra) => { console.log(`${cond ? '✓' : '✗'} ${name}${!cond && extra !== undefined ? ` — ${extra}` : ''}`); if (!cond) fails++ }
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
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const still = (a) => a.startsWith('none') || /0\.01ms|1e-05s|\b0s/.test(a)

;(async () => {
  // 준비: 우리 회사(J의 회사)에 '내일 행사 · 집결 없음 · 확정 1명' → '출근 전' 칸에 화면 이동 줄이 생김
  const id767 = (pre, n) => `${pre}-0000-4000-8000-${(0x7670000 + n).toString(16).padStart(12, '0')}`
  const JB = id767('cccccccc', 1), UB = id767('bbbbbbbb', 1), AB = id767('11111111', 1)
  const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const cleanup = async () => {
    await rest(`messages?thread_user_id=eq.${UB}`, 'DELETE').catch(() => {})
    await rest(`applications?job_id=eq.${JB}`, 'DELETE').catch(() => {})
    await rest(`jobs?id=eq.${JB}`, 'DELETE').catch(() => {})
    await rest(`users?id=eq.${UB}`, 'DELETE').catch(() => {})
  }
  await cleanup()
  {
    const [j0] = await rest(`jobs?id=eq.${J}`)
    const { applications: _a, attendance: _t, company: _c, ...base } = j0
    const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
    const [uw] = await rest(`users?id=eq.${W}`)
    const { attendance: _ua, ratings: _ur, ...ub } = uw
    await rest('users', 'POST', { ...ub, id: UB, name: '내일근무767', phone: null, emergency_phone: null, is_super: false, created_at: at })
    const job = { ...base, id: JB, title: '내일 행사767', start_date: day(1), end_date: day(1), start_time: '10:00:00', end_time: '18:00:00', status: 'open', audience: 'worker', event_name: null, day_times: null, meeting_point: null, required_docs: [], hidden_fields: [], created_at: at }
    await rest('jobs', 'POST', { ...job, applications: [{ status: 'approved' }], attendance: [] })
    const [full] = await rest(`jobs?id=eq.${JB}`)
    await rest('applications', 'POST', { ...wa, id: AB, user_id: UB, job_id: JB, company_id: base.company_id, status: 'approved', available_dates: null, position: null, admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full })
  }
  const b = await chromium.launch()
  const page = async (u, { reduce = false, width = 360 } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => {
      try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {}
    })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(u), url: D }, { name: 'alba_roster', value: roster(u), url: D }])
    return { ctx, p: await ctx.newPage() }
  }
  // 상황 칸 아래 작은 줄 모양 읽기
  const topInfo = (p) => p.evaluate(() => [...document.querySelectorAll('[data-todo-sit-top]')].map((top) => {
    const tr = top.getBoundingClientRect()
    const segBox = top.querySelector('[data-todo-sit-segs]')
    const sb = segBox.getBoundingClientRect()
    const segs = [...segBox.children].map((c) => { const r = c.getBoundingClientRect(); return { t: r.top - sb.top, l: r.left, r: r.right, sw: c.scrollWidth, cw: c.clientWidth } })
    const more = top.lastElementChild !== segBox ? top.lastElementChild.getBoundingClientRect() : null
    return {
      key: top.closest('[data-todo-sit]')?.getAttribute('data-todo-sit'),
      h: tr.height, segH: sb.height, segR: sb.right, topR: tr.right,
      segs, moreR: more ? more.right : null, moreL: more ? more.left : null,
      title: segBox.getAttribute('title'), text: top.innerText.replace(/\s+/g, ' ').trim(),
      btnR: top.closest('[data-todo-sit-btn]').getBoundingClientRect().right,
    }
  }))
  const opened = (p) => p.evaluate(() => [...document.querySelectorAll('details[data-todo-sit]')].filter((d) => d.open).map((d) => d.getAttribute('data-todo-sit')))
  try {
    // ── 1) 360px · 작은 줄이 마디 단위로만 끊김
    {
      const { ctx, p } = await page(A)
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const info = await topInfo(p)
      ok('상황 버튼 작은 줄이 1개 이상 있음', info.length >= 1, info.length)
      for (const t of info) {
        ok(`${t.key}: 작은 줄 한 줄 높이 (≤17px)`, t.h <= 17 && t.segH <= 17, `${t.h}/${t.segH}`)
        const bad = t.segs.slice(1).filter((s) => s.t > 1 && s.t < 15)
        ok(`${t.key}: 둘째 마디부터는 통째로 보이거나 통째로 아래(숨김)`, bad.length === 0, JSON.stringify(t.segs))
        const shown = t.segs.filter((s) => s.t < 1)
        ok(`${t.key}: 보이는 마디가 글 칸 밖으로 안 나감`, shown.every((s) => s.r <= t.segR + 1), JSON.stringify(shown))
        ok(`${t.key}: 둘째 마디부터는 … 없이 (잘림 없음)`, t.segs.slice(1).every((s) => s.sw <= s.cw + 1))
        if (t.moreR !== null) ok(`${t.key}: '외 n'은 오른쪽 끝에 붙음`, Math.abs(t.moreR - t.topR) <= 1 && t.moreL >= t.segR - 1, `${t.moreR}/${t.topR}`)
        ok(`${t.key}: 글(innerText)은 예전처럼 전체 · title도 전체`, !!t.title && t.text.startsWith(t.title.replace(/\s+/g, ' ').trim()), `${t.text} | ${t.title}`)
        ok(`${t.key}: 버튼 밖으로 안 나감`, t.topR <= t.btnR + 1)
      }
      const desk = info.find((t) => t.key === 'desk')
      if (desk) ok('desk: 첫 마디는 잘리지 않음 (짧은 말)', desk.segs[0].sw <= desk.segs[0].cw + 1, JSON.stringify(desk.segs[0]))
      const w = await p.evaluate(() => [...document.querySelectorAll('[data-todo-sit-btn],[data-todo-sit-empty]')].map((e) => Math.round(e.getBoundingClientRect().width)))
      ok('상황 칸 4개 너비 같음', w.length === 4 && Math.max(...w) - Math.min(...w) <= 1, w.join(','))
      ok('360px 옆 밀림 없음', await noSide(p))
      // batch620 규칙 그대로
      const nowTop = p.locator('[data-todo-sit-btn="now"] [data-todo-sit-top]')
      if (await nowTop.count()) {
        const txt = (await nowTop.innerText()).replace(/\s+/g, ' ')
        ok("now 줄 글에 '외 n' 그대로 (있을 때)", !/외/.test(txt) || /외 \d+/.test(txt), txt)
      }
      if (SHOTS) {
        const grid = await p.locator('[data-todo-sits]').boundingBox()
        const btn = await p.locator('[data-todo-sit-btn], [data-todo-sit-empty]').first().boundingBox()
        await p.screenshot({ path: `${SHOTS}/767-tiles-360.png`, clip: { x: 0, y: btn.y - 44, width: 360, height: Math.min(grid.y + grid.height, btn.y + 150) - (btn.y - 44) } })
      }
      await ctx.close()
    }
    // ── 2) 줄 눌러 갔다가 '뒤로' → 보던 칸 다시 펼침 + 누른 줄 테두리
    for (const reduce of [false, true]) {
      const tag = reduce ? '움직임 줄이기: ' : ''
      const { ctx, p } = await page(A, { reduce })
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const def = await p.locator('[data-todo-sits]').getAttribute('data-todo-sits')
      // 기본 칸이 아닌, 화면 이동 링크 줄이 있는 칸 고르기
      const pick = await p.evaluate((def) => {
        for (const d of document.querySelectorAll('details[data-todo-sit]')) {
          const k = d.getAttribute('data-todo-sit')
          if (k === def) continue
          const a = [...d.querySelectorAll('li[data-todo] > a[href^="/"]')].find((x) => !/^\/admin\/?$/.test(x.getAttribute('href')))
          if (a) return { k, row: a.closest('[data-todo]').getAttribute('data-todo'), href: a.getAttribute('href') }
        }
        return null
      }, def)
      ok(`${tag}기본 칸(${def}) 말고 링크 줄이 있는 칸이 있음`, !!pick, def)
      if (!pick) { await ctx.close(); continue }
      await p.click(`[data-todo-sit-btn="${pick.k}"]`)
      await wait(350)
      ok(`${tag}누른 칸 펼침`, (await opened(p)).join() === pick.k, (await opened(p)).join())
      await p.locator(`[data-todo-panel="${pick.k}"] li[data-todo="${pick.row}"] > a`).first().click()
      await p.waitForURL((u) => !/\/admin\/?$/.test(new URL(u).pathname), { timeout: 15000 })
      await p.waitForLoadState('networkidle').catch(() => {})
      await p.goBack()
      await p.waitForURL((u) => /\/admin\/?$/.test(new URL(u).pathname), { timeout: 15000 })
      await p.waitForSelector('[data-todo-sits][data-todo-sit-kept]', { timeout: 8000 }).catch(() => {})
      const back = p.locator('[data-todo-back]')
      const a1 = (await back.count()) ? await anim(back.first()) : 'none'
      ok(`${tag}돌아오면 보던 칸(${pick.k})이 펼쳐짐 · 기본 칸은 닫힘`, (await opened(p)).join() === pick.k, (await opened(p)).join())
      ok(`${tag}상자에 data-todo-sit-kept=${pick.k}`, (await p.locator('[data-todo-sits]').getAttribute('data-todo-sit-kept')) === pick.k)
      ok(`${tag}누른 줄에 표시 (data-todo-back)`, (await p.locator(`li[data-todo="${pick.row}"] > a[data-todo-back]`).count()) === 1)
      if (!reduce) ok('누른 줄 테두리 flash-ring 0.3s', /^flash-ring 0\.3s/.test(a1), a1)
      else ok('움직임 줄이기: 테두리 움직임 없음', still(a1), a1)
      ok(`${tag}펼친 줄 보임`, await p.locator(`li[data-todo="${pick.row}"]`).isVisible())
      await wait(800)
      ok(`${tag}0.7초 뒤 data-filled 걷힘`, (await p.locator('[data-todo-back][data-filled]').count()) === 0)
      if (!reduce && SHOTS) {
        const grid = await p.locator('[data-todo-sits]').boundingBox()
        const btn = await p.locator('[data-todo-sit-btn], [data-todo-sit-empty]').first().boundingBox()
        await p.screenshot({ path: `${SHOTS}/767-back-360.png`, clip: { x: 0, y: btn.y - 44, width: 360, height: Math.min(grid.y + grid.height, btn.y + 260) - (btn.y - 44) } })
      }
      // 칸을 직접 바꿔 펼치고 다른 화면 → 뒤로: 그 칸
      if (!reduce) {
        const other = await p.evaluate((k) => [...document.querySelectorAll('details[data-todo-sit]')].map((d) => d.getAttribute('data-todo-sit')).find((x) => x !== k), pick.k)
        if (other) {
          await p.click(`[data-todo-sit-btn="${other}"]`)
          await wait(300)
          await p.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
          await p.goBack()
          await p.waitForURL((u) => /\/admin\/?$/.test(new URL(u).pathname), { timeout: 15000 })
          await wait(600)
          ok(`직접 펼친 칸(${other})도 '뒤로' 오면 그대로`, (await opened(p)).join() === other, (await opened(p)).join())
          ok('직접 펼친 칸엔 줄 반짝임 없음', (await p.locator('[data-todo-back]').count()) === 0)
        }
      }
      // 주소로 새로 들어오면 예전처럼 기본 칸
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      await wait(300)
      ok(`${tag}새로 들어오면 가장 급한 칸(${def})`, (await opened(p)).join() === def && (await p.locator('[data-todo-sits]').getAttribute('data-todo-sit-kept')) === null, (await opened(p)).join())
      ok(`${tag}360px 옆 밀림 없음`, await noSide(p))
      await ctx.close()
    }
    // ── 3) 넓은 화면 한 줄 4칸 그대로
    {
      const { ctx, p } = await page(A, { width: 1280 })
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const ys = await p.evaluate(() => [...document.querySelectorAll('[data-todo-sit-btn],[data-todo-sit-empty]')].map((e) => Math.round(e.getBoundingClientRect().top)))
      ok('1280px: 상황 칸 4개 한 줄', ys.length === 4 && new Set(ys).size === 1, ys.join(','))
      const info = await topInfo(p)
      ok('1280px: 작은 줄 한 줄 높이', info.every((t) => t.h <= 17), info.map((t) => t.h).join(','))
      await ctx.close()
    }
    ok('예외 없이 끝남', true)
  } catch (e) {
    ok('예외 없이 끝남', false, e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : String(e))
  } finally {
    await b.close()
    await cleanup()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
