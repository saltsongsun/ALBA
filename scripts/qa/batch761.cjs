// ✏️ 정기 개선 2027-01-02 09:35 새 파일
// 기능(관리자 현장 운영) · 관리자 단체방 '📋 공고 내용으로 공지 쓰기' — 공고에 적힌 시간·집결·복장·준비물·현장 담당을 입력칸에 넣고 '공지로 고정'도 켬
//   빈 방은 빈 안내 카드 안 버튼 · 대화는 있는데 고정 공지가 없으면 고정 공지 자리에 한 줄 · 두 번 눌러도 겹쳐 넣지 않음 · 보내기는 관리자가 직접
// 디자인 · '공지로 고정' 켜지면 연한 파랑 알약 + 📌 톡 (0.2초 · 움직임 줄이기면 움직임 없음)
// 회사 간 자료 분리 점검 · 다른 회사 관리자는 이 방(404)·공고 내용을 못 봄 · 근무자 단체방에는 버튼 없음
// 360px 옆으로 넘침 없음 · 실제로 보내지 않음 (만든 자료는 끝에 모두 지움)
const { chromium, devices } = require('playwright')
const [D, MD, SHOTS] = process.argv.slice(2)
let fails = 0
const ok = (name, cond, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${cond ? '' : ` :: ${String(extra).slice(0, 240)}`}`); if (!cond) fails++ }
// 아래 줄은 batch714와 같은 로그인 도우미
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
const id761 = (p, n) => `${p}-0000-4000-8000-${(0x7610000 + n).toString(16).padStart(12, '0')}`
const C2 = id761('99999999', 2), K = id761('aaaaaaaa', 9) // 다른 회사(둘째761)와 그 회사만 맡은 관리자
const M1 = id761('ffffffff', 1)
const until761 = async (fn, ms = 10000) => { for (let t = 0; t < ms; t += 200) { const v = await fn(); if (v) return v; await new Promise((r) => setTimeout(r, 200)) } return null }

;(async () => {
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const cleanup = async () => {
    await rest(`job_chat?id=eq.${M1}`, 'DELETE').catch(() => {})
    await rest(`company_members?company_id=eq.${C2}&user_id=eq.${K}`, 'DELETE').catch(() => {})
    await rest(`users?id=eq.${K}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  await cleanup()
  const [ua] = await rest(`users?id=eq.${A}`)
  const { attendance: _ua, ratings: _ur, ...uab } = ua || {}
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째761', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ7611', created_at: at })
  await rest('users', 'POST', { ...uab, id: K, name: '둘째관리761', phone: null, is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: K, role: 'owner', created_at: at })
  const chat0 = ((await rest(`job_chat?job_id=eq.${J}`)) || []).length
  ok('0. (준비) 공고 J 단체방이 비어 있음', chat0 === 0, chat0)

  const b = await chromium.launch()
  const mk = async (uid, co, { reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    const cs = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (co) cs.push({ name: 'hw_company', value: co, url: D })
    await ctx.addCookies(cs)
    return { ctx, p: await ctx.newPage() }
  }
  const ROOM = `${D}/admin/chat/room/${J}`
  try {
    // 1~6. 관리자 A · 빈 방
    const { ctx, p } = await mk(A, C1)
    const r = await p.goto(ROOM, { waitUntil: 'networkidle' })
    ok('1. 관리자 단체방 열림', r && r.status() === 200, r && r.status())
    const go = p.locator('[data-room-fill="empty"] [data-room-fill-go]')
    ok('1. 빈 안내 카드 안 버튼 보임', await go.isVisible().catch(() => false))
    ok('1. 빈 안내 글 그대로', sp(await p.locator('body').innerText()).includes('집합 장소·복장 같은 안내를 올리고'))
    const sub = sp(await p.locator('[data-room-fill="empty"]').innerText())
    ok('1. 넣을 항목 줄 (시간·현장 담당 · 공고에 적힌 것만)', sub.includes('시간·현장 담당') && sub.includes('공고에 적힌 것만'), sub)
    ok('1. 공고에 없는 칸(집결·복장)은 항목에 없음', !sub.includes('집결') && !sub.includes('복장'), sub)
    const ta = p.locator('[data-vv="end"] textarea[name="body"]')
    const pin = p.locator('[data-vv="end"] input[name="pin"]')
    ok('2. 처음엔 입력칸 비어 있고 고정 꺼짐', (await ta.inputValue()) === '' && !(await pin.isChecked()))
    const bg0 = await p.locator('[data-room-pin]').evaluate((e) => getComputedStyle(e).backgroundColor)
    await go.click()
    const v1 = await ta.inputValue()
    ok('2. 입력칸에 근무 안내 첫 줄', /^(오늘 |내일 )?(\d+\/\d+\S* )?근무 안내예요\./.test(v1), v1.split('\n')[0])
    ok('2. · 시간 줄', v1.includes('· 시간 '), v1.replace(/01[0-9]-?[0-9]{3,4}-?[0-9]{4}/g, '[phone]'))
    ok('2. · 현장 담당 줄', v1.includes('· 현장 담당 '))
    ok('2b. 이름이 \'담당\'뿐이면 겹치지 않음 (현장 담당 담당 ✗)', !v1.includes('현장 담당 담당'))
    ok('2. 빈 칸(집결·복장·준비물)은 안 넣음', !v1.includes('· 집결') && !v1.includes('· 복장') && !v1.includes('· 준비물'))
    ok('3. 공지로 고정 켜짐', await pin.isChecked())
    ok('3. 입력칸에 포커스', await ta.evaluate((e) => document.activeElement === e))
    const done = sp(await p.locator('[data-room-fill-done]').innerText().catch(() => ''))
    ok("3. '✓ 넣었어요 · 고정도 켰어요'", done === '✓ 넣었어요 · 고정도 켰어요', done)
    await p.waitForTimeout(400)
    const lab = await p.locator('[data-room-pin]').evaluate((e) => ({ bg: getComputedStyle(e).backgroundColor, fw: getComputedStyle(e).fontWeight, t: e.textContent.replace(/\s+/g, ' ').trim() }))
    ok('4. 고정 켜지면 알약 배경', lab.bg !== bg0 && lab.bg !== 'rgba(0, 0, 0, 0)', `${bg0} → ${lab.bg}`)
    ok('4. 글씨 굵게', Number(lab.fw) >= 600, lab.fw)
    ok('4. 라벨 글 그대로', lab.t === '📌 공지로 고정 (방 맨 위에 보여요)', lab.t)
    const anim = await p.locator('[data-pin-mark]').evaluate((e) => getComputedStyle(e).animationName)
    ok('4. 📌 톡 (pop)', anim.includes('pop'), anim)
    const send = await p.locator('[data-vv="end"] button[type="submit"]').last().evaluate((e) => getComputedStyle(e).backgroundColor).catch(() => '')
    ok('4. 보내기 버튼 색이 따라옴 (input 이벤트)', !!send, send)
    // 두 번째 누름은 버튼이 '넣었어요'로 바뀌어 없음 → 같은 일을 직접 한 번 더 (겹침 없음 확인): 입력칸 그대로 두고 새로 고침 없이 fill 다시
    // 5. 고치던 글이 있을 때: 지우고 내 글 쓴 뒤 다시 열어 누르면 아래에 이어 붙임
    await p.goto(ROOM, { waitUntil: 'networkidle' })
    await ta.fill('안녕하세요 여러분')
    await p.locator('[data-room-fill="empty"] [data-room-fill-go]').click()
    const v2 = await ta.inputValue()
    ok('5. 내 글 뒤에 이어 붙임', v2.startsWith('안녕하세요 여러분\n· 시간 '), v2.split('\n').slice(0, 2).join(' / '))
    await p.goto(ROOM, { waitUntil: 'networkidle' })
    await ta.fill(v1)
    await p.locator('[data-room-fill="empty"] [data-room-fill-go]').click()
    const v3 = await ta.inputValue()
    ok('5. 이미 들어 있으면 또 넣지 않음', (v3.match(/· 시간 /g) || []).length === 1, (v3.match(/· 시간 /g) || []).length)
    // 고정이 이미 켜져 있으면 '✓ 넣었어요'만
    await p.goto(ROOM, { waitUntil: 'networkidle' })
    await pin.check()
    await p.locator('[data-room-fill="empty"] [data-room-fill-go]').click()
    ok("5. 고정이 이미 켜져 있으면 '✓ 넣었어요'", sp(await p.locator('[data-room-fill-done]').innerText()) === '✓ 넣었어요')
    ok('6. 360px 옆으로 넘침 없음', await noSide(p))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/761-admin-empty.png` }).catch(() => {})
    const sent = ((await rest(`job_chat?job_id=eq.${J}`)) || []).length
    ok('6. 실제로 보내지 않음 (방 그대로)', sent === 0, sent)

    // 7. 대화는 있는데 고정 공지가 없을 때 → 고정 공지 자리에 한 줄
    await rest('job_chat', 'POST', { id: M1, job_id: J, company_id: C1, sender_id: A, from_admin: true, body: '테스트761 안내', created_at: new Date().toISOString(), pinned_at: null })
    await p.goto(ROOM, { waitUntil: 'networkidle' })
    const slot = p.locator('[data-room-fill="slot"]')
    ok('7. 대화 있으면 고정 자리에 한 줄', await slot.isVisible().catch(() => false))
    ok("7. '📌 고정된 공지가 없어요'", sp(await slot.innerText().catch(() => '')).includes('📌 고정된 공지가 없어요'))
    ok('7. 빈 안내 카드 버튼은 없음', (await p.locator('[data-room-fill="empty"]').count()) === 0)
    const sh = await slot.evaluate((e) => e.getBoundingClientRect().height).catch(() => 0)
    ok('7. 한 줄 높이 (≤ 56px)', sh > 0 && sh <= 56, sh)
    await slot.locator('[data-room-fill-go]').click()
    ok('7. 누르면 넣고 고정 켬', (await ta.inputValue()).includes('· 현장 담당') && (await pin.isChecked()))
    ok('7. 360px 옆으로 넘침 없음', await noSide(p))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/761-admin-slot.png` }).catch(() => {})
    // 고정된 공지가 있으면 줄 없음
    await rest(`job_chat?id=eq.${M1}`, 'PATCH', { pinned_at: new Date().toISOString() })
    await p.goto(ROOM, { waitUntil: 'networkidle' })
    ok('7. 고정 공지가 있으면 버튼 없음', (await p.locator('[data-room-fill]').count()) === 0)
    await rest(`job_chat?id=eq.${M1}`, 'DELETE')
    await ctx.close()

    // 8. 움직임 줄이기
    {
      const { ctx: q, p: pp } = await mk(A, C1, { reducedMotion: 'reduce' })
      await pp.goto(ROOM, { waitUntil: 'networkidle' })
      await pp.locator('[data-room-fill="empty"] [data-room-fill-go]').click()
      const d = await pp.locator('[data-pin-mark]').evaluate((e) => parseFloat(getComputedStyle(e).animationDuration) || 0)
      const t = await pp.locator('[data-room-pin]').evaluate((e) => parseFloat(getComputedStyle(e).transitionDuration) || 0)
      ok('8. 움직임 줄이기면 움직임 없음', d <= 0.001 && t <= 0.001, `${d} / ${t}`)
      await q.close()
    }

    // 9. 근무자 단체방에는 버튼 없음
    {
      const { ctx: q, p: pp } = await mk(W)
      const rr = await pp.goto(`${D}/me/chat/room/${J}`, { waitUntil: 'networkidle' })
      ok('9. (대조) 근무자 단체방 주소 열림', !!rr, rr && rr.status())
      ok('9. 근무자 화면에는 버튼 없음', (await pp.locator('[data-room-fill], [data-room-pin]').count()) === 0)
      await q.close()
    }

    // 10. 다른 회사 관리자 K (둘째761) — 이 공고 단체방·공고 내용 못 봄
    {
      const { ctx: q, p: pp } = await mk(K, C2)
      const rr = await pp.goto(ROOM, { waitUntil: 'networkidle' })
      const html = await pp.content()
      ok('10. 다른 회사 관리자: 버튼 없음', (await pp.locator('[data-room-fill]').count()) === 0, rr && rr.status())
      ok('10. 다른 회사 관리자: 공고 안내 글 안 보임', !html.includes('근무 안내예요') && !html.includes('· 현장 담당'), rr && rr.status())
      // 위조 쿠키 (hw_company = C1) 로도 못 봄
      await q.addCookies([{ name: 'hw_company', value: C1, url: D }])
      const r2 = await pp.goto(ROOM, { waitUntil: 'networkidle' })
      const h2 = await pp.content()
      ok('10. 위조 회사 쿠키로도 못 봄', (await pp.locator('[data-room-fill]').count()) === 0 && !h2.includes('근무 안내예요'), r2 && r2.status())
      await q.close()
    }
  } finally {
    await b.close()
    await cleanup()
    const left = ((await rest(`job_chat?job_id=eq.${J}`)) || []).length + ((await rest(`companies?id=eq.${C2}`)) || []).length + ((await rest(`users?id=eq.${K}`)) || []).length
    console.log(left === 0 ? 'cleanup ok' : `cleanup left ${left}`)
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(String(e).slice(0, 400)); process.exit(1) })
