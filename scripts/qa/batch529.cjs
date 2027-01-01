// 묶음 529 (✏️ 정기 개선 2026-12-10 12:35 KST)
// ① 확정자에게 공지 — '📋 공고 내용 넣기' (관리자 · 공고 화면)
//   · 공고에 집결·복장·준비물·현장 담당 중 하나라도 적혀 있을 때만 칩이 보임 (없으면 칩 없음)
//   · 누르면 '오늘 M/D(요일) 근무 안내예요.' + · 시간 · 집결 · 복장 · 준비물 · 현장 담당 (빈 칸은 빼고)
//   · 이미 쓴 글(예: 자주 쓰는 첫머리)이 있으면 그 아래에 줄만 이어 붙임 · 두 번 눌러도 두 번 안 붙음 · 커서는 끝
//   · 입력칸이 한 번 반짝 (지난 공지 불러오기와 같음)
// ② 첫머리만 넣고 보내기 막기 — '준비물 안내:'만 있으면 보내지 않고 '‘준비물 안내’ 뒤에 내용을 적어 주세요' + 노란 테두리
//   · 실제로 메시지가 안 들어감 · 글을 쓰면 안내가 사라짐 · 뒤에 내용을 쓰면 그대로 보내짐
// ③ 받는 사람 이름 한 줄 ('받는 사람 김… · 이… · 박… 외 n명') · 배치를 바꾸면 그 사람들로 · 보내기 버튼 숫자 톡
//   · 움직임 줄이기면 톡·흔들기 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch529.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const WD = ['일', '월', '화', '수', '목', '금', '토']
const label = (d) => { const [, m, dd] = d.split('-').map(Number); return `${m}/${dd}(${WD[new Date(`${d}T12:00:00Z`).getUTCDay()]})` }
const U = (n) => `bbbbbbbb-0000-4000-8000-0000005290${String(n).padStart(2, '0')}`
const AP = (n) => `11111111-0000-4000-8000-0000005290${String(n).padStart(2, '0')}`
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const notices = async () => ((await rest(`messages?job_id=eq.${J}`)) ?? []).filter((m) => String(m.body).startsWith('📢 공지'))
const PEOPLE = [
  ['김민수', 'A게이트'],
  ['이하늘', 'B게이트'],
  ['박서준', 'A게이트'],
  ['최지우', 'B게이트'],
]

;(async () => {
  const b = await chromium.launch()
  const errs = []
  const pg = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const open = async (p) => {
    await p.goto(`${D}/admin/jobs/${J}?notice=1`)
    await p.locator('#announce textarea[name="body"]').waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
  }
  const [base] = await rest(`jobs?id=eq.${J}`)
  const ad = await pg(A)
  const body = ad.locator('#announce textarea[name="body"]')
  const fill = ad.locator('#announce [data-fill-facts]')

  // ── 0. 공고에 집결·복장·준비물·담당이 하나도 없으면 칩 없음 ──
  await rest(`jobs?id=eq.${J}`, 'PATCH', { meeting_point: null, dress_code: null, supplies: null, manager_name: null, manager_phone: null })
  await open(ad)
  ok('공고에 집결·복장·준비물·담당이 없으면: 공고 내용 넣기 칩 없음', (await body.isVisible()) && (await fill.count()) === 0)

  // ── 확정자 4명 더 (배치 A게이트 2 · B게이트 2) + 공고 내용 ──
  const [w] = await rest(`users?id=eq.${W}`)
  for (let i = 0; i < PEOPLE.length; i++) {
    const [name, pos] = PEOPLE[i]
    const id = U(i + 1)
    await rest('users', 'POST', { ...w, id, name, phone: `0105290${String(i + 1).padStart(4, '0')}`, attendance: [], ratings: [] })
    await rest('applications', 'POST', { id: AP(i + 1), job_id: J, user_id: id, status: 'approved', position: pos, available_dates: null, created_at: new Date(Date.now() + (i + 1) * 1000).toISOString(), user: { id, name, phone: `0105290${String(i + 1).padStart(4, '0')}`, birth_date: '1990-01-01', address: '서울', bank_name: '국민', bank_account_enc: null, account_holder: name, photo_at: null } })
  }
  await rest(`jobs?id=eq.${J}`, 'PATCH', { meeting_point: '정문 A게이트 앞', dress_code: '검은 바지·흰 셔츠', supplies: '신분증', manager_name: '김담당', manager_phone: '01099998888' })
  await open(ad)
  ok('공고에 내용이 있으면: 칩 보임 (자주 쓰는 첫머리 앞 · 쉬운 말)', (await fill.isVisible()) && one(await fill.innerText()) === '📋 공고 내용 넣기' && (await ad.locator('#announce .fade-x button').first().getAttribute('data-fill-facts')) !== null)

  // ③ 받는 사람 이름 한 줄
  const to = ad.locator('#announce [data-notice-to]')
  const count = ad.locator('#announce [data-notice-count]')
  const toAll = one(await to.innerText().catch(() => ''))
  ok('받는 사람 이름 한 줄: 3명 + 외 n명', /^받는 사람 \S+ · \S+ · \S+ 외 2명$/.test(toAll), toAll)
  ok('보내기 버튼: 받는 사람 수 그대로 (5명)', one(await count.innerText().catch(() => '')) === '5' && /앱으로 보내기 \( ?5 ?명\)/.test(one(await ad.locator('#announce button[type="submit"]').innerText())))
  const sel = ad.locator('#announce select[name="target"]')
  await sel.selectOption('pos:B게이트')
  await ad.waitForTimeout(80)
  const toB = one(await to.innerText().catch(() => ''))
  ok('배치 B게이트를 고르면 그 사람들만 (외 n명 없음)', toB === '받는 사람 이하늘 · 최지우' || toB === '받는 사람 최지우 · 이하늘', toB)
  ok('보내기 숫자 2 · 살짝 톡 (pop)', one(await count.innerText()) === '2' && (await count.evaluate((el) => getComputedStyle(el).animationName)) === 'pop')
  ok('이름 줄도 바뀔 때 톡', (await to.evaluate((el) => getComputedStyle(el).animationName)) === 'pop')
  await sel.selectOption('all')

  // ① 공고 내용 넣기 (빈 칸에서)
  await fill.click()
  await ad.waitForTimeout(60)
  const v1 = await body.inputValue()
  const lines = v1.split('\n')
  ok('첫 줄: 오늘 M/D(요일) 근무 안내예요. (하루짜리 공고)', lines[0] === `오늘 ${label(today)} 근무 안내예요.`, lines[0])
  ok('시간 줄 (공고 시간 그대로)', /^· 시간 \d{2}:\d{2} ~ \d{2}:\d{2}/.test(lines[1] ?? ''), lines[1])
  ok('집결·복장·준비물·현장 담당 줄 (전화 번호 꼴)', lines.includes('· 집결 정문 A게이트 앞') && lines.includes('· 복장 검은 바지·흰 셔츠') && lines.includes('· 준비물 신분증') && lines.includes('· 현장 담당 김담당 010-9999-8888'), JSON.stringify(lines))
  ok('커서는 맨 끝 · 입력칸에 초점', await body.evaluate((el) => document.activeElement === el && el.selectionStart === el.value.length))
  ok('입력칸이 줄 수만큼 늘어나 한눈에 (6줄 · 안 잘림)', await body.evaluate((el) => el.rows === 6 && el.scrollHeight <= el.clientHeight + 2))
  ok('보내기 버튼 글자 한 덩어리: ‘앱으로 보내기 (5명)’ (숫자 양옆이 벌어지지 않음)', await ad.locator('#announce button[type="submit"]').evaluate((b) => { const c = b.querySelector('[data-notice-count]'); const p = c.parentElement; return p !== b && p.parentElement === b && b.children.length === 1 && b.innerText.replace(/\s+/g, ' ').trim() === '앱으로 보내기 (5명)' }))
  ok('입력칸이 한 번 반짝 (data-filled)', (await body.getAttribute('data-filled')) !== null || (await body.evaluate((el) => getComputedStyle(el).animationName)) !== 'none')
  await fill.click()
  await ad.waitForTimeout(60)
  ok('두 번 눌러도 두 번 안 붙음', (await body.inputValue()) === v1)

  // 첫머리 + 공고 내용 → 그 아래에 이어 붙임 (첫 줄은 첫머리 그대로)
  await ad.locator('#announce button', { hasText: /^집결 장소·시간이 바뀌었어요$/ }).click()
  await fill.click()
  await ad.waitForTimeout(60)
  const v2 = (await body.inputValue()).split('\n')
  ok('첫머리 아래에 줄만 이어 붙임 (오늘 … 안내예요 줄 없음)', v2[0] === '집결 장소·시간이 바뀌었어요:' && v2[1]?.startsWith('· 시간 ') && !v2.some((l) => l.includes('근무 안내예요')), JSON.stringify(v2))
  ok('360px 옆으로 안 밀림 (칩·이름 줄)', await noSide(ad))
  if (SHOTS) { await ad.locator('#announce').scrollIntoViewIfNeeded(); await ad.waitForTimeout(150); await ad.locator('#announce').screenshot({ path: `${SHOTS}/529-notice-facts.png` }) }

  // ② 첫머리만 보내기 막기
  const before = (await notices()).length
  await ad.locator('#announce button', { hasText: /^준비물 안내$/ }).click()
  // 흔들기는 0.25초 뒤 사라지므로 class·애니메이션 이름을 그때그때 기록
  await body.evaluate((el) => { window.__shake = []; new MutationObserver(() => window.__shake.push(el.className.includes('animate-shake') ? getComputedStyle(el).animationName + ' ' + getComputedStyle(el).animationDuration : '')).observe(el, { attributes: true, attributeFilter: ['class'] }) })
  await ad.locator('#announce button[type="submit"]').click()
  await ad.waitForTimeout(400)
  const bare = ad.locator('#announce [data-notice-bare]')
  ok('첫머리만 있으면 보내지 않고 안내: ‘준비물 안내’ 뒤에 내용을 적어 주세요', one(await bare.innerText().catch(() => '')) === '‘준비물 안내’ 뒤에 내용을 적어 주세요' && (await bare.getAttribute('role')) === 'alert')
  ok('실제로 메시지가 안 들어감', (await notices()).length === before)
  // ✏️ 정기 개선 2026-12-10 15:35: 노란 테두리는 data-missing (초점이 있어도 노란색이 보임) · 예전: className에 ring-amber-300
  ok('입력칸 노란 테두리 · 초점 (초점이 있어도 노란색)', (await body.evaluate((el) => el.hasAttribute('data-missing') && document.activeElement === el && getComputedStyle(el).borderTopColor === 'rgb(251, 191, 36)')))
  const shook = await ad.evaluate(() => window.__shake ?? [])
  ok('입력칸 한 번 흔들기 (shake 0.25초) · 끝나면 지움', shook.some((x) => /^shake 0\.25s/.test(x)) && !(await body.evaluate((el) => el.className.includes('animate-shake'))), JSON.stringify(shook))
  if (SHOTS) { await ad.waitForTimeout(300); await ad.locator('#announce').screenshot({ path: `${SHOTS}/529-notice-bare.png` }) }
  await body.press('End')
  await body.pressSequentially(' 우산', { delay: 20 })
  await ad.waitForTimeout(80)
  ok('글을 쓰면 안내·노란 테두리가 사라짐', (await bare.count()) === 0 && !(await body.evaluate((el) => el.hasAttribute('data-missing')))) // ✏️ 2026-12-10 15:35 · 예전: ring-amber-300
  // 끝에 콜론 없이 첫머리만 (직접 지운 경우)도 막음
  await body.fill('내일 근무 잊지 마세요. 집결')
  await ad.locator('#announce button[type="submit"]').click()
  await ad.waitForTimeout(300)
  ok('끝 글자만 다른 첫머리(‘…집결’)도 막음', (await bare.isVisible().catch(() => false)) && (await notices()).length === before)
  // 내용을 쓰면 그대로 보내짐
  await body.fill('준비물 안내: 우산 챙겨 주세요')
  await ad.locator('#announce button[type="submit"]').click()
  await ad.locator('#announce [role="status"], #announce .text-emerald-700, #announce [data-sent]').first().waitFor({ timeout: 15000 }).catch(() => {})
  await ad.waitForTimeout(500)
  const after = await notices()
  ok('보낸 뒤 입력칸 다시 3줄', (await body.evaluate((el) => el.rows)) === 3)
  ok('뒤에 내용을 쓰면 그대로 보내짐 (5명)', after.length === before + 5 && after.every((m) => m.body === '📢 공지\n준비물 안내: 우산 챙겨 주세요' || before > 0), `${before}→${after.length}`)

  // 날짜를 고르면 그 날 (여러 날 공고)
  const kday = (n) => new Date(Date.parse(`${today}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: kday(2) })
  await open(ad)
  await fill.click()
  await ad.waitForTimeout(60)
  ok('여러 날 공고 · 전체: 첫 줄에 날짜 없음 (사람마다 근무일이 다름)', (await body.inputValue()).split('\n')[0] === '근무 안내예요.', (await body.inputValue()).split('\n')[0])
  await body.fill('')
  await sel.selectOption(`date:${kday(1)}`)
  await fill.click()
  await ad.waitForTimeout(60)
  ok('날짜를 고르면 그 날 (내일이면 ‘내일’)', (await body.inputValue()).split('\n')[0] === `내일 ${label(kday(1))} 근무 안내예요.`, (await body.inputValue()).split('\n')[0])
  await body.fill('')
  await sel.selectOption(`date:${kday(2)}`)
  await fill.click()
  await ad.waitForTimeout(60)
  ok('모레는 날짜만', (await body.inputValue()).split('\n')[0] === `${label(kday(2))} 근무 안내예요.`, (await body.inputValue()).split('\n')[0])
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: base.start_date, end_date: base.end_date })

  // 집결만 있고 나머지는 빈 칸이면 그 줄만
  await rest(`jobs?id=eq.${J}`, 'PATCH', { dress_code: '', supplies: null, manager_name: null, manager_phone: null })
  await body.fill('') // ✏️ 정기 개선 2027-01-01 20:35 — 쓰던 공지는 이제 다시 열면 불러와져서, 비우고 떠나요 (batch749)
  await open(ad)
  await fill.click()
  await ad.waitForTimeout(60)
  const v3 = (await body.inputValue()).split('\n')
  ok('빈 칸은 빼고 (시간·집결만)', v3.length === 3 && v3[2] === '· 집결 정문 A게이트 앞', JSON.stringify(v3))

  // 움직임 줄이기
  const rm = await pg(A, { reducedMotion: 'reduce' })
  await open(rm)
  const rmSel = rm.locator('#announce select[name="target"]')
  await rmSel.selectOption('pos:A게이트')
  await rm.waitForTimeout(80)
  ok('움직임 줄이기: 숫자·이름 줄 톡 없음', (await rm.locator('#announce [data-notice-count]').evaluate((el) => getComputedStyle(el).animationName)) === 'none' && (await rm.locator('#announce [data-notice-to]').evaluate((el) => getComputedStyle(el).animationName)) === 'none')
  await rm.locator('#announce button', { hasText: /^준비물 안내$/ }).click()
  await rm.locator('#announce button[type="submit"]').click()
  await rm.waitForTimeout(300)
  ok('움직임 줄이기: 안내는 그대로 · 흔들기·톡 없음', (await rm.locator('#announce [data-notice-bare]').isVisible().catch(() => false)) && !(await rm.locator('#announce textarea[name="body"]').evaluate((el) => el.className.includes('animate-shake'))) && (await rm.locator('#announce [data-notice-bare]').evaluate((el) => getComputedStyle(el).animationName)) === 'none')
  ok('움직임 줄이기: 360px 옆으로 안 밀림', await noSide(rm))

  await rest(`jobs?id=eq.${J}`, 'PATCH', { meeting_point: base.meeting_point ?? null, dress_code: base.dress_code ?? null, supplies: base.supplies ?? null, manager_name: base.manager_name ?? null, manager_phone: base.manager_phone ?? null })
  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAIL` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
