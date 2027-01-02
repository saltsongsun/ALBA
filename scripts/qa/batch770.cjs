// ✏️ 정기 개선 2027-01-02 18:35 새 파일
// 기능(근무자 휴대폰 출퇴근) · 담당자가 근무시간 변경(예: '20:45까지로')을 물어 답을 기다리는 중에 '근무 종료'를 처음 누르면
//   '근무 시간 변경에 먼저 답해 주세요 ↑' (→ #shift-ask) + '담당자가 …까지로 바꾸자고 했어요' + '그래도 끝내려면 한 번 더' · 6초 · 막지는 않음
//   변경 요청이 없거나 · 남의 요청이거나 · 담당자가 근무 종료 버튼을 따로 보냈으면 예전 그대로 ('실수로 끝나지 않도록…' · 4초)
// 디자인 · 정산 탭 '최저임금보다 낮은 근무' 상자 아랫줄이 '누가 · 언제' 한 줄 + '시급 → 최저 · 지급 전에 고쳐요'로 나뉨 (360px)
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
const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
const id770 = (p, n) => `${p}-0000-4000-8000-${(0x7700000 + n).toString(16).padStart(12, '0')}`
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const one = (s) => String(s || '').replace(/\s+/g, ' ').trim()
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const still = (a) => a.startsWith('none') || /0\.01ms|1e-05s|\b0s/.test(a)
// 글자마다 줄 위치로 '몇 줄인지'와 줄마다 글
const lineTexts = (loc) => loc.evaluate((el) => {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const rows = new Map()
  let n
  while ((n = w.nextNode())) {
    for (let i = 0; i < n.data.length; i++) {
      const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1)
      const b = r.getClientRects()[0]
      if (!b || b.width === 0) continue
      const top = Math.round(b.top / 4)
      rows.set(top, (rows.get(top) || '') + n.data[i])
    }
  }
  return [...rows.entries()].sort((x, y) => x[0] - y[0]).map(([, t]) => t.replace(/\s+/g, ' ').trim()).filter(Boolean)
}).catch(() => [])
const SC = id770('ffffffff', 1)
const SC_OTHER = id770('ffffffff', 2)
const NUDGE = id770('eeeeeeee', 1)

;(async () => {
  // 시작 '60분 전' · 변경 끝 '100분 뒤'가 오늘 안이어야 함 → 자정 근처는 기다림
  while (kMin() < 75 || kMin() > 22 * 60 + 10) await wait(30000)
  const today = kday(0)
  const now = kMin()
  const START = hm(now - 60), END = hm(now + 20), END_NEW = hm(now + 100)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const [att] = await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`)
  const keepAtt = { work_date: att.work_date, clock_in: att.clock_in, clock_out: att.clock_out, adj_in: att.adj_in, adj_out: att.adj_out, sched_start: att.sched_start ?? null, sched_end: att.sched_end ?? null }
  const keepJob = { start_date: j0.start_date, end_date: j0.end_date, start_time: j0.start_time, end_time: j0.end_time, status: j0.status }
  const pendingDocs = ((await rest(`signed_docs?job_id=eq.${J}&user_id=eq.${W}`)) ?? []).filter((d) => d.status === 'pending')
  const cleanup = async () => {
    await rest(`shift_changes?id=eq.${SC}`, 'DELETE').catch(() => {})
    await rest(`shift_changes?id=eq.${SC_OTHER}`, 'DELETE').catch(() => {})
    await rest(`messages?id=eq.${NUDGE}`, 'DELETE').catch(() => {})
  }
  await cleanup()
  // 공고: 오늘 START~END (종료까지 20분 → '아직 종료 시각 전' 안내는 안 나옴) · 근무자는 2분 늦게 시작해 근무 중
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, start_time: `${START}:00`, end_time: `${END}:00`, status: 'open' })
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { work_date: today, clock_in: ago(58), clock_out: null, adj_in: null, adj_out: null, sched_start: `${START}:00`, sched_end: `${END}:00` })
  for (const d of pendingDocs) await rest(`signed_docs?id=eq.${d.id}`, 'PATCH', { status: 'signed', signed_at: ago(60 * 24) })
  const ask = { id: SC, job_id: J, company_id: C1, user_id: W, work_date: today, status: 'pending', start_time: `${START}:00`, end_time: `${END_NEW}:00`, prev_start: `${START}:00`, prev_end: `${END}:00`, reason: '행사가 늦게 끝나요', requested_by: A, answered_at: null, answered_by: null, answer_ip: null, created_at: ago(10), job: { start_date: today, end_date: today, title: j0.title } }
  await rest('shift_changes', 'POST', ask)

  const b = await chromium.launch()
  const errs = []
  const mk = async (who, { reduced = false, width = 360 } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width, height: 740 }, locale: 'ko-KR', reducedMotion: reduced ? 'reduce' : 'no-preference' })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }, { name: 'hw_company', value: C1, url: D }])
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const drainDur = (p) => p.locator('[data-clock-main] [data-confirm-drain]').evaluate((el) => [getComputedStyle(el).animationDuration, getComputedStyle(el).display]).catch(() => [])
  const GEN = '실수로 끝나지 않도록 한 번 더 눌러야 종료돼요.'
  try {
    // ── ① 변경 답 기다림 · 첫 누름 ──
    const w = await mk(W)
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const main = w.locator('[data-clock-main]')
    await main.waitFor({ timeout: 15000 }).catch(() => {})
    const note = w.locator('[data-out-change-ask]')
    ok("준비: 근무 중 '근무 종료' 버튼 · 새 안내는 아직 없음 · 변경 요청 칸 있음", one(await main.innerText().catch(() => '')) === '근무 종료' && (await note.count()) === 0 && (await w.locator('#shift-ask [data-shift-ask-item]').count()) > 0, one(await main.innerText().catch(() => '')))
    await main.click()
    const t0 = Date.now()
    await w.waitForTimeout(350)
    const nt = one(await note.innerText().catch(() => ''))
    ok("① 첫 누름: 버튼 '한 번 더 누르면 종료'", one(await main.innerText()).includes('한 번 더 누르면 종료'))
    ok("① 안내 '근무 시간 변경에 먼저 답해 주세요 ↑'", nt.startsWith('근무 시간 변경에 먼저 답해 주세요'), nt)
    ok(`① '담당자가 ${END_NEW}까지로 바꾸자고 했어요'`, nt.includes(`담당자가 ${END_NEW}까지로 바꾸자고 했어요`), nt)
    ok("① '그래도 끝내려면 한 번 더 눌러 주세요'", nt.endsWith('그래도 끝내려면 한 번 더 눌러 주세요'), nt)
    ok("① 예전 '실수로 끝나지 않도록…' 줄 · '아직 종료 시각 전' 줄은 안 보임 (같은 말 두 번 없음)", (await w.getByText(GEN).count()) === 0 && (await w.locator('[data-early-out]').count()) === 0)
    const href = await w.locator('[data-out-change-ask-go]').getAttribute('href').catch(() => '')
    ok("① 안내 줄 → #shift-ask", href === '#shift-ask', href)
    const dd = await drainDur(w)
    ok('① 버튼 아래 줄어드는 막대 6초', dd[0] === '6s', dd.join(' '))
    const a1 = await anim(note)
    ok('① 안내 톡 0.25초', !a1.startsWith('none') && a1.endsWith('0.25s'), a1)
    const lt = await lineTexts(note)
    ok('① 360px: 안내 세 줄 (줄마다 한 줄 · 어색한 꺾임 없음)', lt.length === 3, JSON.stringify(lt))
    const sw = await w.evaluate(() => document.documentElement.scrollWidth)
    ok('① 360px 옆으로 넘침 없음', sw <= 360, String(sw))
    const nb = await note.boundingBox().catch(() => null)
    ok('① 안내가 화면 안에 보임', !!nb && nb.y >= 0 && nb.y + nb.height <= 740, JSON.stringify(nb))
    // 4.6초엔 아직 · 6.5초엔 사라지고 버튼 처음으로 (여전히 근무 중)
    await w.waitForTimeout(Math.max(0, 4600 - (Date.now() - t0)))
    ok('① 4.6초: 아직 안내 그대로 (4초에 안 사라짐)', (await note.count()) === 1)
    await w.waitForTimeout(Math.max(0, 6500 - (Date.now() - t0)))
    ok("① 6.5초: 안내 사라지고 '근무 종료'로 · 아직 근무 중", (await note.count()) === 0 && one(await main.innerText()) === '근무 종료')
    // 안내 줄 누르면 변경 요청 칸으로
    await main.click()
    await w.waitForTimeout(300)
    await w.locator('[data-out-change-ask-go]').click()
    await w.waitForTimeout(900)
    const inView = await w.locator('#shift-ask').evaluate((el) => { const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 }).catch(() => false)
    ok('① 안내 줄 누름 → 주소 #shift-ask · 변경 요청 칸이 화면에 보임', w.url().endsWith('#shift-ask') && inView, w.url())
    if (SHOTS) await w.screenshot({ path: `${SHOTS}/b770-ask.png` }).catch(() => {})
    const [{ clock_out: co1 } = {}] = await rest(`attendance?id=eq.${att.id}`)
    ok('① 한 번만 눌러서는 종료 안 됨 (기록 그대로)', !co1)
    await w.context().close()

    // ── ② 움직임 줄이기 ──
    const r = await mk(W, { reduced: true })
    await r.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await r.locator('[data-clock-main]').waitFor({ timeout: 15000 }).catch(() => {})
    await r.locator('[data-clock-main]').click()
    await r.waitForTimeout(350)
    const a2 = await anim(r.locator('[data-out-change-ask]'))
    const d2 = await drainDur(r)
    ok('② 움직임 줄이기: 안내는 보이고 톡 없음 · 막대 숨김', (await r.locator('[data-out-change-ask]').count()) === 1 && still(a2) && d2[1] === 'none', `${a2} / ${d2.join(' ')}`)
    await r.context().close()

    // ── ③ 320px도 옆으로 넘침 없음 ──
    const s = await mk(W, { width: 320 })
    await s.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await s.locator('[data-clock-main]').waitFor({ timeout: 15000 }).catch(() => {})
    await s.locator('[data-clock-main]').click()
    await s.waitForTimeout(350)
    const sw3 = await s.evaluate(() => document.documentElement.scrollWidth)
    const lt3 = await lineTexts(s.locator('[data-out-change-ask]'))
    ok('③ 320px: 옆으로 넘침 없음 · 안내 줄마다 꺾여도 4줄 이하', sw3 <= 320 && lt3.length >= 3 && lt3.length <= 4, `${sw3} ${JSON.stringify(lt3)}`)
    await s.context().close()

    // ── ④ 담당자가 근무 종료 버튼을 따로 보냈으면 예전 그대로 ──
    await rest('messages', 'POST', { id: NUDGE, thread_user_id: W, sender_id: A, from_admin: true, job_id: J, company_id: C1, body: `🏁 근무 종료 확인\n${j0.title} · 일이 끝났으면 근무 종료를 눌러 주세요`, read_at: null, created_at: ago(1) })
    const n4 = await mk(W)
    await n4.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await n4.locator('[data-clock-main]').waitFor({ timeout: 15000 }).catch(() => {})
    await n4.locator('[data-clock-main]').click()
    await n4.waitForTimeout(350)
    const d4 = await drainDur(n4)
    ok("④ 근무 종료 버튼을 받았으면: 예전 '실수로 끝나지 않도록…' · 새 안내 없음 · 4초", (await n4.getByText(GEN).count()) === 1 && (await n4.locator('[data-out-change-ask]').count()) === 0 && d4[0] === '4s', d4.join(' '))
    await n4.context().close()
    await rest(`messages?id=eq.${NUDGE}`, 'DELETE')

    // ── ⑤ 내 요청 없음 · 남의 요청만 있으면 예전 그대로 ──
    await rest(`shift_changes?id=eq.${SC}`, 'DELETE')
    await rest('shift_changes', 'POST', { ...ask, id: SC_OTHER, user_id: id770('bbbbbbbb', 9), end_time: '23:50:00' })
    const n5 = await mk(W)
    await n5.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await n5.locator('[data-clock-main]').waitFor({ timeout: 15000 }).catch(() => {})
    await n5.locator('[data-clock-main]').click()
    await n5.waitForTimeout(350)
    const d5 = await drainDur(n5)
    ok("⑤ 내 변경 요청 없음 (남의 요청만): 예전 '실수로 끝나지 않도록…' · 새 안내 없음 · 4초", (await n5.getByText(GEN).count()) === 1 && (await n5.locator('[data-out-change-ask]').count()) === 0 && d5[0] === '4s', d5.join(' '))
    await n5.context().close()

    // ── ⑥ 정산 탭 '최저임금보다 낮은 근무' 상자 아랫줄 (관리자 · 360px / 320px) ──
    for (const width of [360, 320]) {
      const ad = await mk(A, { width })
      await ad.goto(`${D}/admin/jobs/${J}?tab=pay`, { waitUntil: 'networkidle' })
      const top = ad.locator('[data-pay-w27-top]')
      await top.waitFor({ timeout: 15000 }).catch(() => {})
      const who = ad.locator('[data-pay-w27-who]')
      const whoL = await lineTexts(who)
      const topL = await lineTexts(top)
      const tt = one(await top.innerText().catch(() => ''))
      ok(`⑥ ${width}px: '누가 · 언제'가 따로 한 줄 (금액 안 섞임)`, whoL.length === 1 && !whoL[0].includes('원') && whoL[0].includes(' · '), JSON.stringify(whoL))
      ok(`⑥ ${width}px: 어떤 줄도 '·'로 시작 안 함 · 금액 줄은 '시급 … → 최저 10,700원'으로 시작`, topL.every((l) => !l.startsWith('·')) && (topL[1] || '').startsWith('시급 ') && (topL[1] || '').includes('→ 최저 10,700원'), JSON.stringify(topL))
      ok(`⑥ ${width}px: 글은 그대로 ('지급 전에 고쳐요'로 끝남)`, tt.endsWith('지급 전에 고쳐요') && /시급 [\d,]+원 → 최저 10,700원/.test(tt), tt)
      const swp = await ad.evaluate(() => document.documentElement.scrollWidth)
      ok(`⑥ ${width}px: 옆으로 넘침 없음`, swp <= width, String(swp))
      if (SHOTS && width === 360) await ad.locator('[data-pay-w27]').screenshot({ path: `${SHOTS}/b770-w27.png` }).catch(() => {})
      await ad.context().close()
    }
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    await cleanup()
    await rest(`jobs?id=eq.${J}`, 'PATCH', keepJob).catch(() => {})
    await rest(`attendance?id=eq.${att.id}`, 'PATCH', keepAtt).catch(() => {})
    for (const d of pendingDocs) await rest(`signed_docs?id=eq.${d.id}`, 'PATCH', { status: 'pending', signed_at: null }).catch(() => {})
    const left = ((await rest(`shift_changes?id=in.(${SC},${SC_OTHER})`)) || []).length + ((await rest(`messages?id=eq.${NUDGE}`)) || []).length
    ok('뒷정리 끝 (변경 요청·메시지 없음 · 공고·기록 되돌림)', left === 0, String(left))
  }
  console.log(`\n${fails ? `FAILED ${fails}` : 'ALL PASS'}`)
  process.exit(fails ? 1 : 0)
})()
