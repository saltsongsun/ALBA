// ✏️ 정기 개선 2027-01-02 19:35 새 파일
// 기능(관리자 현장 운영 · 실수 막기) · 끝난 행사의 대기 지원자 카드(지원자 탭 휴대폰 카드·넓은 표 줄)에서 확정은 회색 · 미선발은 파랗게
//   (관리자 홈 '확정 대기' 카드와 같은 규칙 · 안 끝난 행사는 예전 그대로 확정 파랑)
// 인터랙션 · 회색 확정을 한 번 누르면(4초 안에 한 번 더 누르면 확정) 같은 카드의 파란 미선발 버튼 둘레가 한 번 퍼짐 (지원자 탭 · 관리자 홈)
//   움직임 줄이기면 테두리만 · 실제로 확정하지는 않음 (한 번만 누름)
const { chromium, devices } = require('playwright')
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

const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kMin = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes() }
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const one = (s) => String(s || '').replace(/\s+/g, ' ').trim()
const style = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return { name: s.animationName, dur: s.animationDuration, ol: s.outlineStyle, olw: s.outlineWidth } }).catch(() => ({ name: '?', dur: '?', ol: '?', olw: '?' }))
const still = (a) => a.name === 'none' || /0\.01ms|1e-05s|^0s/.test(a.dur)

;(async () => {
  // 끝난 행사: 오늘 (지금-180분 ~ 지금-60분) / 안 끝난 행사: 오늘 (지금-180분 ~ 지금+60분) → 자정 근처는 기다림
  while (kMin() < 190 || kMin() > 22 * 60 + 50) await wait(30000)
  const today = kday(0)
  const now = kMin()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const keepJob = { start_date: j0.start_date, end_date: j0.end_date, start_time: j0.start_time, end_time: j0.end_time, status: j0.status }
  if ('day_times' in j0) keepJob.day_times = j0.day_times
  const apps = ((await rest(`applications?job_id=eq.${J}`)) || []).filter((a) => a.status === 'applied')
  const app = apps[0]
  ok('준비: 이 공고에 대기 지원자가 있음', !!app, String(apps.length))
  if (!app) { console.log('\nFAILED'); process.exit(1) }
  const setJob = (endMin) => rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, start_time: `${hm(now - 180)}:00`, end_time: `${hm(endMin)}:00`, status: 'open', ...('day_times' in j0 ? { day_times: null } : {}) })

  const b = await chromium.launch()
  const errs = []
  const mk = async ({ reduced = false, width = 360 } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width, height: 740 }, locale: 'ko-KR', reducedMotion: reduced ? 'reduce' : 'no-preference' })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'alba_roster', value: roster(A), url: D }, { name: 'hw_company', value: C1, url: D }])
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  // 버튼 줄(확정·보류·미선발)만 찍음 — 전화번호가 있는 윗줄은 빼고, 파란 빛이 보이게 둘레 12px 더
  const shotRow = async (p, scope, name) => {
    if (!SHOTS) return
    const row = scope.locator('form[data-ended-reject]').locator('xpath=..')
    const bb = await row.boundingBox().catch(() => null)
    if (!bb) return
    await p.evaluate(() => document.querySelectorAll('form[data-ended-reject] .btn-primary').forEach((el) => el.getAnimations().forEach((an) => { an.pause(); an.currentTime = 110 })))
    const vw = p.viewportSize().width
    const x = Math.max(0, bb.x - 12), y = Math.max(0, bb.y - 12)
    await p.screenshot({ path: `${SHOTS}/${name}.png`, clip: { x, y, width: Math.min(vw - x, bb.width + 24), height: bb.height + 24 } }).catch(() => {})
  }
  try {
    // ── ① 끝난 행사 · 지원자 탭 휴대폰 카드 (360px) ──
    await setJob(now - 60)
    {
      const p = await mk()
      await p.goto(`${D}/admin/jobs/${J}?tab=apps`, { waitUntil: 'networkidle' })
      const card = p.locator(`[id="app-${app.id}"]`)
      await card.waitFor({ timeout: 15000 }).catch(() => {})
      const yes = card.locator('form[data-ended-confirm] button[type="submit"]')
      const no = card.locator('form[data-ended-reject] button[type="submit"]')
      ok('① 끝난 행사 카드: 확정 폼·미선발 폼 표시 있음', (await yes.count()) === 1 && (await no.count()) === 1, `${await yes.count()}/${await no.count()}`)
      const yc = (await yes.getAttribute('class').catch(() => '')) || ''
      const nc = (await no.getAttribute('class').catch(() => '')) || ''
      ok('① 확정은 회색 (btn-gray) · 미선발은 파랑 (btn-primary)', /\bbtn-gray\b/.test(yc) && !/\bbtn-primary\b/.test(yc) && /\bbtn-primary\b/.test(nc), `${yc} | ${nc}`)
      ok('① 글자는 그대로 (확정 / 미선발)', one(await yes.innerText().catch(() => '')) === '확정' && one(await no.innerText().catch(() => '')) === '미선발')
      const s0 = await style(no)
      ok('① 누르기 전: 미선발 버튼 움직임·테두리 없음', s0.name === 'none' && s0.ol === 'none', JSON.stringify(s0))
      await yes.click()
      await p.waitForTimeout(60)
      const armed = await yes.getAttribute('data-confirm').catch(() => '')
      const s1 = await style(no)
      ok('① 확정 한 번 누름 → 한 번 더 묻기 (끝난 행사 · 확정?)', armed === 'armed' && one(await yes.innerText().catch(() => '')).includes('끝난 행사'), `${armed} ${one(await yes.innerText().catch(() => ''))}`)
      ok('① 그때 미선발 버튼 둘레가 퍼짐 (ended-nudge 0.3s) + 파란 테두리', s1.name === 'ended-nudge' && s1.dur === '0.3s' && s1.ol === 'solid', JSON.stringify(s1))
      await shotRow(p, card, 'b771-apps-armed')
      const sw = await p.evaluate(() => document.documentElement.scrollWidth)
      ok('① 360px 옆으로 넘침 없음', sw <= 360, String(sw))
      await p.waitForTimeout(4300)
      const s2 = await style(no)
      ok('① 4초 지나면 처음으로 (묻기 끝 · 테두리 없음)', (await yes.getAttribute('data-confirm').catch(() => '')) === 'idle' && s2.name === 'none' && s2.ol === 'none', JSON.stringify(s2))
      const [a1] = await rest(`applications?id=eq.${app.id}`)
      ok('① 한 번만 눌렀으니 확정 안 됨 (대기 그대로)', a1 && a1.status === 'applied', a1 && a1.status)
      await p.context().close()
    }
    // ── ② 움직임 줄이기: 움직임 없이 테두리만 ──
    {
      const p = await mk({ reduced: true })
      await p.goto(`${D}/admin/jobs/${J}?tab=apps`, { waitUntil: 'networkidle' })
      const card = p.locator(`[id="app-${app.id}"]`)
      await card.waitFor({ timeout: 15000 }).catch(() => {})
      await card.locator('form[data-ended-confirm] button[type="submit"]').click()
      await p.waitForTimeout(60)
      const s = await style(card.locator('form[data-ended-reject] button[type="submit"]'))
      ok('② 움직임 줄이기: 퍼짐 없음 · 파란 테두리만', still(s) && s.ol === 'solid', JSON.stringify(s))
      await p.context().close()
    }
    // ── ③ 넓은 화면 표 줄 (1280px) ──
    {
      const p = await mk({ width: 1280 })
      await p.goto(`${D}/admin/jobs/${J}?tab=apps`, { waitUntil: 'networkidle' })
      const row = p.locator('tr').filter({ has: p.locator('form[data-ended-confirm]') }).filter({ has: p.locator(`a[href="/admin/workers/${app.user_id}"]`) }).first()
      await row.waitFor({ timeout: 15000 }).catch(() => {})
      const yes = row.locator('form[data-ended-confirm] button[type="submit"]')
      const no = row.locator('form[data-ended-reject] button[type="submit"]')
      ok('③ 표 줄: 확정 회색 · 미선발 파랑', /\bbtn-gray\b/.test((await yes.getAttribute('class').catch(() => '')) || '') && /\bbtn-primary\b/.test((await no.getAttribute('class').catch(() => '')) || ''))
      await yes.click()
      await p.waitForTimeout(60)
      const s = await style(no)
      ok('③ 표 줄: 확정 한 번 → 미선발 퍼짐', s.name === 'ended-nudge', JSON.stringify(s))
      await p.context().close()
    }
    // ── ④ 관리자 홈 '확정 대기' 카드 (360px) ──
    {
      const p = await mk()
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const card = p.locator('[data-pending-card]').filter({ has: p.locator(`a[href="/admin/workers/${app.user_id}"]`) }).first()
      await card.waitFor({ state: 'attached', timeout: 15000 }).catch(() => {})
      await card.scrollIntoViewIfNeeded().catch(() => {})
      const yes = card.locator('form[data-ended-confirm] button[type="submit"]')
      const no = card.locator('form[data-ended-reject] button[type="submit"]')
      ok('④ 홈 카드: 표시 있음 · 확정 회색 · 미선발 파랑 (예전과 같음)', (await yes.count()) === 1 && /\bbtn-gray\b/.test((await yes.getAttribute('class').catch(() => '')) || '') && /\bbtn-primary\b/.test((await no.getAttribute('class').catch(() => '')) || ''))
      await yes.click()
      await p.waitForTimeout(60)
      const s = await style(no)
      ok('④ 홈 카드: 확정 한 번 → 미선발 퍼짐 + 테두리', s.name === 'ended-nudge' && s.ol === 'solid', JSON.stringify(s))
      await shotRow(p, card, 'b771-home-armed')
      const sw = await p.evaluate(() => document.documentElement.scrollWidth)
      ok('④ 360px 옆으로 넘침 없음', sw <= 360, String(sw))
      await p.context().close()
    }
    // ── ⑤ 안 끝난 행사: 예전 그대로 (확정 파랑 · 표시 없음) ──
    await setJob(now + 60)
    {
      const p = await mk()
      await p.goto(`${D}/admin/jobs/${J}?tab=apps`, { waitUntil: 'networkidle' })
      const card = p.locator(`[id="app-${app.id}"]`)
      await card.waitFor({ timeout: 15000 }).catch(() => {})
      const forms = await card.locator('form[data-ended-confirm], form[data-ended-reject]').count()
      const btns = card.locator('form button[type="submit"]')
      const texts = await btns.evaluateAll((els) => els.map((e) => `${e.innerText.trim()}:${/btn-primary/.test(e.className) ? 'P' : 'G'}`)).catch(() => [])
      ok('⑤ 안 끝난 행사 카드: 끝난 행사 표시 없음', forms === 0, String(forms))
      ok('⑤ 확정은 파랑 · 미선발은 회색 (예전 그대로)', texts.includes('확정:P') && texts.includes('미선발:G'), texts.join(' '))
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const hc = p.locator('[data-pending-card]').filter({ has: p.locator(`a[href="/admin/workers/${app.user_id}"]`) }).first()
      await hc.waitFor({ state: 'attached', timeout: 15000 }).catch(() => {})
      ok('⑤ 홈 카드도 표시 없음', (await hc.locator('form[data-ended-confirm], form[data-ended-reject]').count()) === 0)
      await p.context().close()
    }
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    await rest(`jobs?id=eq.${J}`, 'PATCH', keepJob).catch(() => {})
    const [j1] = await rest(`jobs?id=eq.${J}`)
    const [a2] = await rest(`applications?id=eq.${app.id}`)
    ok('뒷정리 끝 (공고 되돌림 · 지원 대기 그대로)', j1 && j1.end_time === keepJob.end_time && j1.start_date === keepJob.start_date && a2 && a2.status === 'applied', `${j1 && j1.end_time} ${a2 && a2.status}`)
  }
  console.log(`\n${fails ? `FAILED ${fails}` : 'ALL PASS'}`)
  process.exit(fails ? 1 : 0)
})()
