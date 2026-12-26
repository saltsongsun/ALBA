// 화면 점검용 가짜 Supabase(PostgREST). 요청마다 LAT ms 지연. 실제 DB에는 연결하지 않습니다.
// LAT=5 node scripts/qa/mock-supabase.mjs   (기본 포트 54321)
import fs from 'node:fs'
import http from 'node:http'

const LAT = Number(process.env.LAT ?? 40)
const PORT = Number(process.env.PORT ?? 54321)
// SCENARIO=working: 서류 서명 끝, 근무 중 / SCENARIO=fresh: 서류 서명 끝, 아직 출근 전 (기본: 서명 대기 1건 + 근무 중)
const SCENARIO = process.env.SCENARIO ?? 'default'
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)

const ADMIN = 'aaaaaaaa-0000-4000-8000-000000000001'
const WORKER = 'bbbbbbbb-0000-4000-8000-000000000002'
const JOB = 'cccccccc-0000-4000-8000-000000000003'
const DOC = 'dddddddd-0000-4000-8000-000000000004'
const DOC_SIGNED = 'dddddddd-0000-4000-8000-000000000005'
const ATT = 'eeeeeeee-0000-4000-8000-000000000006'
const TPL = 'ffffffff-0000-4000-8000-000000000007'
const APPLICANT = '33333333-0000-4000-8000-000000000011' // 확정 대기 중인 지원자
const COMPANY = '99999999-0000-4000-8000-000000000099' // 기본 회사 (예전 settings 1행)

// 400KB 직인 → base64 약 533KB
const SEAL = 'data:image/png;base64,' + Buffer.alloc(400_000, 7).toString('base64')
// 지원자 김지원만 얼굴 사진이 있음 (근무자는 사진 없음 → 이름 글자·사진 올리기 안내)
const FACE = fs.readFileSync(new URL('./face.jpg', import.meta.url)).toString('base64')
const FACE_AT = '2026-10-29T00:00:00Z'

const user = (id, role, name, phone) => ({
  id, role, name, phone, pin_hash: 's1:x:y', rrn_enc: null, rrn_hash: null, rrn_masked: '900101-1******',
  birth_date: '1990-01-01', gender: 'M', is_foreigner: false, address: '서울', bank_name: '국민',
  bank_account_enc: null, account_holder: name, bank_changed_at: null, emergency_phone: null, admin_memo: null,
  active: true, privacy_agreed_at: '2026-10-01T00:00:00Z', failed_logins: 0, locked_until: null, session_version: 1, is_super: role === 'admin', member_type: 'worker', biz_name: null, biz_no: null, specialty: null, intro: null, portfolio_url: null, nickname: null,
  photo_at: id === APPLICANT ? FACE_AT : null, careers: id === APPLICANT ? [{ event: '부산국제영화제', period: '2025.10', role: '안내' }] : [], created_at: '2026-10-01T00:00:00Z', attendance: [{ work_date: today }], ratings: [{ score: 4 }],
})
const users = [user(ADMIN, 'admin', '관리자', '01011112222'), user(WORKER, 'worker', '근무자', '01033334444'), user(APPLICANT, 'worker', '김지원', '01077778888')]
const workerLite = { id: WORKER, name: '근무자', phone: '01033334444', birth_date: '1990-01-01', address: '서울', bank_name: '국민', bank_account_enc: null, account_holder: '근무자', photo_at: null }

const job = {
  id: JOB, company_id: COMPANY, audience: 'worker', company: { company_name: '주식회사 테스트' }, title: '경상남도 생활체육대축전 행사장 안내 스태프', event_name: '2026 경상남도 생활체육대축전', description: '설명', task: '안내', location_name: '광장',
  address: '서울 중구', lat: 37.5, lng: 127.0, gps_required: false, gps_radius_m: 300, start_date: today, end_date: today,
  start_time: '09:00:00', end_time: '18:00:00', headcount: 5, pay_type: 'hourly', hourly_wage: 10320, daily_wage: 0,
  break_mode: 'auto', break_minutes: 0, round_unit: 1, early_clamp: false, premium_enabled: false, allowance: 0,
  allowance_label: '교통비', tax_type: 'daily', employment_insurance: true, pay_day: '익월 10일', dress_code: null,
  supplies: null, meeting_point: null, manager_name: '담당', manager_phone: '01055556666', required_docs: [TPL],
  contract_method: 'app', contract_url: null,
  auto_approve: false, status: 'open', created_by: ADMIN,
  hidden_fields: [], conditions: [{ label: '휴게 시간', value: '12:00~13:00 점심' }, { label: '식사', value: '점심 도시락 제공' }], created_at: '2026-10-01T00:00:00Z', updated_at: '2026-10-01T00:00:00Z',
  applications: [{ status: 'approved' }, { status: 'applied' }],
}
const jobLite = { ...job }
delete jobLite.applications

const tables = {
  users,
  settings: [{
    id: 1, company_name: '주식회사 테스트', ceo_name: '대표', business_no: '123-45-67890', company_address: '서울',
    company_phone: '0212345678', contact_name: '담당', contact_phone: '01012345678', seal_image: SEAL,
    default_hourly_wage: 10320, workplace_5plus: true, updated_at: '2026-10-01T00:00:00Z',
  }],
  companies: [{
    id: COMPANY, company_name: '주식회사 테스트', ceo_name: '대표', business_no: '123-45-67890', company_address: '서울',
    company_phone: '0212345678', contact_name: '담당', contact_phone: '01012345678', seal_image: SEAL,
    default_hourly_wage: 10320, workplace_5plus: true, active: true, created_at: '2026-09-01T00:00:00Z', updated_at: '2026-10-01T00:00:00Z',
  }],
  company_members: [{ company_id: COMPANY, user_id: ADMIN, role: 'owner', created_at: '2026-09-01T00:00:00Z' }],
  company_worker_notes: [],
  jobs: [job],
  applications: [{
    id: '11111111-0000-4000-8000-000000000008', job_id: JOB, user_id: WORKER, status: 'approved', available_dates: null, position: 'A게이트', contract_received_at: null,
    message: '행사 스태프 경험 3회, 주말 모두 가능합니다', admin_memo: null, decided_at: null, created_at: '2026-10-01T00:00:00Z', job: jobLite, user: workerLite,
  }, {
    id: '11111111-0000-4000-8000-000000000012', job_id: JOB, user_id: APPLICANT, status: 'applied', available_dates: [today], position: null, contract_received_at: null,
    message: '행사장 안내 경험 있어요. 당일 아침 일찍 도착 가능합니다', admin_memo: null, decided_at: null, created_at: '2026-10-02T00:00:00Z', job: jobLite,
    user: { ...workerLite, id: APPLICANT, name: '김지원', phone: '01077778888', photo_at: FACE_AT, careers: [{ event: '부산국제영화제', period: '2025.10', role: '안내' }] },
  }],
  attendance: SCENARIO === 'fresh' ? [] : [{
    id: ATT, job_id: JOB, user_id: WORKER, work_date: today, clock_in: new Date().toISOString(), clock_out: null,
    in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null, adj_in: null,
    adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app', confirmed: false,
    paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, created_at: '2026-10-01T00:00:00Z', updated_at: '2026-10-01T00:00:00Z',
    job: jobLite, user: { ...workerLite, rrn_enc: null, is_foreigner: false },
  }],
  signed_docs: [
    { id: DOC, job_id: JOB, user_id: WORKER, template_id: TPL, kind: 'contract', title: '근로계약서', body: null, signature: null,
      seal_image: null, company_snapshot: null, signed_at: null, signed_ip: null, signed_ua: null, status: 'pending',
      created_at: '2026-10-01T00:00:00Z', worker: { name: '근무자', phone: '01033334444', birth_date: '1990-01-01', address: '서울' } },
    { id: DOC_SIGNED, job_id: JOB, user_id: WORKER, template_id: TPL, kind: 'contract', title: '서약서', body: '# 서약서\n\n내용',
      signature: null, seal_image: null, company_snapshot: { company_name: '주식회사 테스트', ceo_name: null, business_no: null, company_address: null, company_phone: null },
      signed_at: '2026-10-01T00:00:00Z', signed_ip: '1.1.1.1', signed_ua: 'x', status: 'signed',
      created_at: '2026-10-01T00:00:00Z', worker: { name: '근무자', phone: '01033334444', birth_date: '1990-01-01', address: '서울' } },
  ].map((d) => (SCENARIO === 'default' ? d : { ...d, status: 'signed', signed_at: '2026-10-01T00:00:00Z' })),
  doc_templates: [{ id: TPL, kind: 'contract', title: '근로계약서', body: '# 계약서\n\n{{근로자명}}', is_default: true, active: true, created_at: '2026-10-01T00:00:00Z', updated_at: '2026-10-01T00:00:00Z' }],
  messages: [
    { id: 1, thread_user_id: WORKER, sender_id: WORKER, from_admin: false, job_id: JOB, body: '내일 집결 장소가 어디인가요?', read_at: null,
      created_at: new Date(Date.now() - 3600e3).toISOString(), job: { id: JOB, title: '경상남도 생활체육대축전 행사장 안내 스태프' }, sender: { name: '근무자' },
      user: { id: WORKER, name: '근무자', phone: '01033334444' } },
    { id: 2, thread_user_id: WORKER, sender_id: ADMIN, from_admin: true, job_id: null, body: '촉석문 앞 운영본부 천막입니다.', read_at: null,
      created_at: new Date(Date.now() - 1800e3).toISOString(), job: null, sender: { name: '관리자' },
      user: { id: WORKER, name: '근무자', phone: '01033334444' } },
  ],
  worker_ratings: [
    { id: '22222222-0000-4000-8000-000000000009', user_id: WORKER, job_id: JOB, rater_id: ADMIN, score: 4, comment: '시간 약속 잘 지킴',
      created_at: '2026-10-01T00:00:00Z', updated_at: '2026-10-01T00:00:00Z', job: { title: '경상남도 생활체육대축전 행사장 안내 스태프' }, rater: { name: '관리자' } },
  ],
  user_photos: [{ user_id: APPLICANT, data: FACE, updated_at: FACE_AT, updated_by: APPLICANT }],
  shift_changes: [],
  rate_events: [],
  job_views: [],
  audit_logs: [{ id: 1, actor_id: ADMIN, action: 'user.edit', target_user_id: WORKER, detail: 'admin', ip: '1.1.1.1', created_at: '2026-10-01T00:00:00Z', actor: { name: '관리자' }, target: { name: '근무자' } }],
}

// 회사별 표의 시드 행은 모두 기본 회사 (실제 DB 이전 작업과 같게)
const COMPANY_TABLES = ['jobs', 'applications', 'attendance', 'signed_docs', 'shift_changes', 'job_chat', 'messages', 'worker_ratings', 'doc_templates', 'vendors', 'quote_requests', 'vendor_payments', 'audit_logs']
for (const t of COMPANY_TABLES) for (const r of tables[t] ?? []) r.company_id ??= COMPANY
// 실제 DB 트리거처럼: 공고에 딸린 행은 공고의 회사, 그 밖에 비어 있으면 기본 회사
const FROM_JOB = ['applications', 'attendance', 'signed_docs', 'shift_changes', 'job_chat']
const FROM_JOB_OR_GIVEN = ['messages', 'worker_ratings', 'quote_requests', 'vendor_payments']
function fillCompany(table, row) {
  if (!COMPANY_TABLES.includes(table) || table === 'audit_logs') return row
  const jobCo = row.job_id ? tables.jobs.find((j) => j.id === row.job_id)?.company_id : undefined
  if (FROM_JOB.includes(table) && jobCo) row.company_id = jobCo
  else if (FROM_JOB_OR_GIVEN.includes(table) && jobCo) row.company_id = jobCo
  row.company_id ??= [...tables.companies].sort((a, b) => a.created_at.localeCompare(b.created_at))[0]?.id
  return row
}

// select의 최상위 항목만 고름 (괄호 안은 무시). "*"면 전부.
function project(row, select) {
  if (!select || select.includes('*')) return row
  const keys = []
  let depth = 0, cur = ''
  for (const ch of select) {
    if (ch === '(') depth++
    if (ch === ')') depth--
    if (ch === ',' && depth === 0) { keys.push(cur); cur = '' } else cur += ch
  }
  keys.push(cur)
  const out = {}
  for (let k of keys) {
    k = k.trim().replace(/\(.*$/s, '')
    const alias = k.includes(':') ? k.split(':')[0] : k.split('!')[0]
    if (alias in row) out[alias] = row[alias]
  }
  return out
}

function filter(rows, params) {
  return rows.filter((r) => {
    for (const [k, v] of params) {
      if (['select', 'order', 'limit', 'offset', 'or', 'columns'].includes(k) || k.includes('.')) continue
      // ilike: 대소문자 구분 없이 (%·*는 아무 글자). 값이 없으면 안 맞음 (별명 중복 확인)
      if (v.startsWith('ilike.')) {
        // ✏️ 정기 개선 2026-12-23 11:35: 's' 더함 — 진짜 DB(ILIKE)처럼 %가 줄바꿈도 건넘 (예: '✅ 역할 바꿈%'로 두 줄 글 찾기) · 예전: 'i'만
        const re = new RegExp('^' + v.slice(6).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/[%*]/g, '.*') + '$', 'is')
        if (!re.test(String(r[k] ?? ''))) return false
        continue
      }
      if (!(k in r)) continue
      if (v.startsWith('eq.') && String(r[k]) !== v.slice(3)) return false
      if (v === 'is.null' && r[k] != null) return false
      if (v === 'not.is.null' && r[k] == null) return false
      if (v.startsWith('in.(')) {
        const set = v.slice(4, -1).split(',').map((s) => s.replace(/^"|"$/g, ''))
        if (!set.includes(String(r[k]))) return false
      }
      if (v.startsWith('neq.') && String(r[k]) === v.slice(4)) return false
    }
    return true
  })
}

let reqs = 0
let maxRows = 0
let maxUrl = 0
let lat = LAT
let bytes = 0
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x')
  // 운영 DB 한도 흉내 (켤 때만 · 데이터가 쌓였을 때 빠지는 문제 확인용): /__limits?rows=1000&url=16384 · 끄기 /__limits
  //   rows: 한 번에 돌려주는 줄 수 상한 (Supabase 기본 1000 — 넘는 줄은 말없이 잘림) · 나눠 받기(offset)도 그때만 따름
  //   url: 주소 길이 상한 (넘으면 414 — 긴 id 목록을 한 번에 넣으면 앞단에서 거절됨)
  if (url.pathname === '/__limits') {
    maxRows = Number(url.searchParams.get('rows')) || 0
    maxUrl = Number(url.searchParams.get('url')) || 0
    res.end(JSON.stringify({ maxRows, maxUrl }))
    return
  }
  if (maxUrl && req.url.length > maxUrl) {
    reqs++
    res.writeHead(414, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ message: 'URI Too Long' }))
    return
  }
  // 테스트에서 느린 서버 흉내 (불러오는 중 화면 확인용): /__latency?ms=800
  if (url.pathname === '/__latency') {
    lat = Math.max(0, Number(url.searchParams.get('ms')) || 0)
    res.end(JSON.stringify({ lat }))
    return
  }
  if (url.pathname === '/__stats') {
    res.end(JSON.stringify({ reqs, bytes }))
    reqs = 0
    bytes = 0
    return
  }
  reqs++
  // 성능 확인용: TRACE=1이면 조회가 시작된 시각과 주소를 남김 (어느 조회가 앞 조회를 기다리는지 보려고)
  if (process.env.TRACE) console.log(`T ${Date.now()} ${req.method} ${url.pathname.replace('/rest/v1/', '')}?${decodeURIComponent(url.search.slice(1)).replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, 'ID').slice(0, 140)}`)
  await new Promise((r) => setTimeout(r, lat))
  const table = url.pathname.replace('/rest/v1/', '')
  const rows = filter(tables[table] ?? [], url.searchParams)
  const send = (status, body, headers = {}) => {
    const s = body === undefined ? '' : JSON.stringify(body)
    bytes += s.length
    res.writeHead(status, { 'content-type': 'application/json', ...headers })
    res.end(s)
  }
  if (req.method === 'HEAD' || (req.headers.prefer ?? '').includes('count=exact')) {
    return send(200, req.method === 'HEAD' ? undefined : rows, { 'content-range': `0-${Math.max(rows.length - 1, 0)}/${rows.length}` })
  }
  if (req.method === 'PATCH') {
    // 수정은 실제로 반영 (공고 저장 → 화면 확인 테스트용)
    let body = ''
    for await (const c of req) body += c
    const patch = JSON.parse(body || '{}')
    for (const r of rows) Object.assign(r, patch)
    // 근무자 정보를 바꾸면 다른 표에 함께 담긴 근무자(user·worker)에도 반영
    if (table === 'users')
      for (const list of Object.values(tables))
        for (const row of list)
          for (const v of [row.user, row.worker]) if (v && rows.some((r) => r.id === v.id)) Object.assign(v, patch)
    // 공고를 바꾸면 다른 표에 함께 담긴 공고(job)에도 반영
    if (table === 'jobs')
      for (const list of Object.values(tables))
        for (const row of list) if (row.job && rows.some((r) => r.id === row.job.id)) Object.assign(row.job, patch)
    return send(200, rows)
  }
  if (req.method === 'POST') {
    // 넣기·upsert도 실제로 반영 (사진 올리기 테스트용). 같은 user_id(없으면 id)가 있으면 합침
    let body = ''
    for await (const c of req) body += c
    const parsed = JSON.parse(body || '[]')
    const list = (tables[table] ??= [])
    const out = []
    for (let row of Array.isArray(parsed) ? parsed : [parsed]) {
      // 실제 DB의 기본값 (가입 후 바로 로그인되게)
      if (table === 'users') row = { role: 'worker', member_type: 'worker', is_super: false, nickname: null, active: true, session_version: 1, failed_logins: 0, locked_until: null, created_at: new Date().toISOString(), ...row }
      // 회사 소속·회사별 메모는 (회사, 사람)이 열쇠
      const pair = table === 'company_members' || table === 'company_worker_notes' || table === 'company_join_requests'
      // 단체방 읽음 표시는 (공고, 사람)이 열쇠
      const jobPair = table === 'job_chat_reads'
      const key = table === 'user_photos' ? 'user_id' : 'id'
      if (key === 'id' && !pair && !jobPair) row.id ??= crypto.randomUUID()
      fillCompany(table, row)
      // 실제 DB에서 함께 읽어 오는 공고 제목·보낸 사람 이름 (앱이 넣은 문의 글도 대화 화면에서 공고·이름이 보이게)
      if (table === 'messages') {
        const j = row.job_id && !row.job ? tables.jobs.find((x) => x.id === row.job_id) : null
        if (j) row.job = { id: j.id, title: j.title }
        const s = row.sender_id && !row.sender ? tables.users.find((x) => x.id === row.sender_id) : null
        if (s) row.sender = { name: s.name }
      }
      if (table === 'companies') row.active ??= true
      if (table === 'jobs') row.audience ??= 'worker'
      if (table === 'vendors') row.user_id ??= null
      if (table === 'signed_docs') row.status ??= 'pending' // 실제 DB 기본값 (서명 대기)
      row.created_at ??= new Date().toISOString() // 실제 DB 기본값처럼
      // 커뮤니티·후기: 가려짐 없음으로 시작
      if (table.startsWith('community_') || table === 'company_reviews') {
        if (table !== 'community_likes' && table !== 'community_reports') row.hidden_at ??= null
        row.updated_at ??= row.created_at
      }
      const found = pair
        ? list.find((r) => r.company_id === row.company_id && r.user_id === row.user_id)
        : jobPair
          ? list.find((r) => r.job_id === row.job_id && r.user_id === row.user_id)
          : row[key] != null && list.find((r) => r[key] === row[key])
      if (found) Object.assign(found, row)
      else list.push(row)
      out.push(found || row)
    }
    if ((req.headers.accept ?? '').includes('vnd.pgrst.object')) return send(201, out[0])
    return send(201, out)
  }
  if (req.method === 'DELETE') {
    req.resume()
    tables[table] = (tables[table] ?? []).filter((r) => !rows.includes(r))
    return send(200, rows)
  }
  if (req.method !== 'GET') {
    req.resume()
    return send(201, [])
  }
  let out = rows.map((r) => project(r, url.searchParams.get('select')))
  // 한도를 켰을 때만: 나눠 받기(offset·limit)를 따르고, 한 번에 maxRows줄까지만 (운영처럼 말없이 잘림)
  if (maxRows && req.headers.accept?.includes('vnd.pgrst.object') !== true) {
    const off = Number(url.searchParams.get('offset')) || 0
    const lim = url.searchParams.has('offset') ? Number(url.searchParams.get('limit')) || maxRows : maxRows
    out = out.slice(off, off + Math.min(lim, maxRows))
  }
  if ((req.headers.accept ?? '').includes('vnd.pgrst.object')) {
    return out.length === 1 ? send(200, out[0]) : send(406, { code: 'PGRST116', message: 'not single' })
  }
  send(200, out)
})
// 127.0.0.1에서만 엶: 시험 포트(5432x)는 운영체제가 바깥 연결에 잠깐 빌려 주는 번호 범위라,
// 모든 주소(0.0.0.0)로 열면 다른 바깥 연결이 그 번호를 쓰는 동안 '이미 쓰는 포트'로 뜨지 못하는 일이 있었음
server.listen(PORT, '127.0.0.1', () => console.log(`mock supabase 127.0.0.1:${PORT} latency ${LAT}ms scenario ${SCENARIO}`))
