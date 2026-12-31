import type { CompanySettings, DocKind, Job } from './types' // ✏️ 정기 개선 2026-12-09 11:35: DocKind 추가 (서식 점검) · 예전: CompanySettings, Job
import { phoneFmt, won } from './format'
import { headcountTbd, shows } from './jobFields'
import { breakDescription, taxDescription } from './pay'
import { fmtDateLong, fmtDateRange, hhmm, kstDate } from './time'
import { dayTimesText } from './dayTimes' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간) (새로 추가)
import { END_OPEN_DOC_NOTE, isEndOpen, withoutEndOpen } from './endOpen' // ✏️ 사용자 요청 2026-12-29 (끝나는 시간 모르는 공고) (새로 추가)

export type DocPerson = {
  name: string
  phone: string
  birth_date: string | null
  address: string | null
}

export function wageText(job: Job): string {
  if (job.pay_type === 'daily') return `일급 ${won(job.daily_wage)}`
  return `시급 ${won(job.hourly_wage)} (실제 근로시간 × 시급)`
}

export function scheduleText(job: Job): string {
  const overnight = job.end_time <= job.start_time
  // ✏️ 사용자 요청 2026-12-29 (끝나는 시간 모르는 공고): '10:00 ~ 끝날 때까지 (예정 18:00)' — 예정 종료도 꼭 보임 (그 밖의 공고는 예전 그대로)
  if (isEndOpen(job)) return `${hhmm(job.start_time)} ~ 끝날 때까지 (예정 ${overnight ? '다음날 ' : ''}${hhmm(job.end_time)})`
  return `${hhmm(job.start_time)} ~ ${overnight ? '다음날 ' : ''}${hhmm(job.end_time)}`
}

/** ✏️ 사용자 요청 2026-12-29 (끝나는 시간 모르는 공고 · 새로 추가): 계약서 '근무시간' — '10:00 ~ 행사 종료 시까지 (예정 종료 18:00) · 실제 종료가 예정과 다르면 출퇴근 기록에 따라 …'
 *  근로기준법 제17조: 계약서에 근로시간을 적어야 하므로 종료를 비우지 않고 예정 종료를 적음 · 그 밖의 공고는 scheduleText 그대로 */
function docScheduleText(job: Job): string {
  if (!isEndOpen(job)) return scheduleText(job)
  const overnight = job.end_time <= job.start_time
  return `${hhmm(job.start_time)} ~ 행사 종료 시까지 (예정 종료 ${overnight ? '다음날 ' : ''}${hhmm(job.end_time)})${END_OPEN_DOC_NOTE}`
}

/** ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜마다 시간이 다르면 ' (단, 12/25(목) 10:00 ~ 15:00, …)' — 없으면 '' (새로 추가) */
export function dayTimesNote(job: Pick<Job, 'start_date' | 'end_date' | 'start_time' | 'end_time' | 'day_times'>): string {
  const text = dayTimesText(job)
  return text ? ` (단, ${text})` : ''
}

export function buildDocVars(
  job: Job,
  person: DocPerson,
  settings: CompanySettings,
  signedOn: string = kstDate(),
): Record<string, string> {
  const place = [job.location_name, job.address].filter(Boolean).join(' / ')
  const manager = [job.manager_name, phoneFmt(job.manager_phone)].filter(Boolean).join(' ')
  return {
    근로자명: person.name,
    성명: person.name,
    생년월일: person.birth_date ? fmtDateLong(person.birth_date) : '',
    연락처: phoneFmt(person.phone),
    주소: person.address ?? '',
    회사명: settings.company_name,
    대표자: settings.ceo_name ?? '',
    사업자번호: settings.business_no ?? '',
    회사주소: settings.company_address ?? '',
    회사연락처: settings.company_phone ?? '',
    행사명: job.event_name || job.title,
    공고명: job.title,
    업무내용: job.task || '행사 운영 보조',
    근무장소: place || '공고 참조',
    근무기간: `${fmtDateLong(job.start_date)}${job.end_date !== job.start_date ? ` ~ ${fmtDateLong(job.end_date)}` : ''}`,
    // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜마다 다른 시간도 계약서에 적음 · 예전: 근무시간: scheduleText(job),
    // ✏️ 사용자 요청 2026-12-29 (끝나는 시간 모르는 공고): docScheduleText — 그 공고만 '행사 종료 시까지 (예정 종료 …)' + 기록대로 지급 (예전: scheduleText(job) + dayTimesNote(job))
    근무시간: docScheduleText(job) + dayTimesNote(job),
    휴게시간: breakDescription(job),
    임금: wageText(job),
    용역대금: wageText(job).replace(/^시급/, '시간당').replace(/^일급/, '1일'),
    수당: job.allowance > 0 ? `${job.allowance_label || '수당'} 1일 ${won(job.allowance)}` : '없음',
    가산수당: job.premium_enabled
      ? '1일 8시간 초과 연장근로 및 22시~06시 야간근로에 대해 통상임금의 50% 가산 지급'
      : '해당 없음 (상시 4인 이하 사업장 또는 일급제)',
    공제내역: taxDescription(job),
    지급일: job.pay_day || '근무 종료 후 정산하여 지급',
    복장: job.dress_code || '공고 참조',
    준비물: job.supplies || '없음',
    담당자: manager || settings.contact_name || '현장 담당자',
    작성일: fmtDateLong(signedOn),
  }
}

export function renderTemplate(body: string, vars: Record<string, string>): string {
  // 채워 넣는 값(이름·주소 등)에 줄바꿈이 섞여 계약서에 조항이 끼어들지 않게 한 줄로
  return body.replace(/\{\{\s*([^}\s]+)\s*\}\}/g, (m, key: string) => (key in vars ? String(vars[key]).replace(/[\r\n\t]+/g, ' ') : m))
}

// ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜마다 시간이 다르면 짧게 ' (날짜마다 시간 다름)' (알림·공유 글이 길어지지 않게 · 예전엔 기본 시간만)
export function scheduleSummary(job: Job): string {
  return `${fmtDateRange(job.start_date, job.end_date)} ${scheduleText(job)}${dayTimesText(job) ? ' (날짜마다 시간 다름)' : ''}`
}

/** 단톡방에 붙여넣을 모집 문구 */
export function recruitText(job: Job, url: string, companyName: string): string {
  const pay =
    job.pay_type === 'daily' ? `일급 ${won(job.daily_wage)}` : `시급 ${won(job.hourly_wage)}`
  const lines = [
    `📢 [${companyName}] 행사 알바 모집`,
    '',
    `■ ${job.title}`,
    job.event_name ? `■ 행사: ${job.event_name}` : null,
    `■ 일정: ${scheduleSummary(job)}`,
    // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 모집 글에는 다른 날 시간을 한 줄로 (없으면 줄 없음 · 새로 추가)
    dayTimesText(job) ? `■ 날짜별 시간: ${dayTimesText(job)}` : null,
    job.location_name ? `■ 장소: ${job.location_name}` : null,
    `■ 급여: ${pay}${job.allowance > 0 ? ` + ${job.allowance_label || '수당'} ${won(job.allowance)}` : ''}`,
    shows(job, 'headcount') ? `■ 인원: ${headcountTbd(job) ? '미정' : `${job.headcount}명`}` : null,
    job.task ? `■ 업무: ${job.task}` : null,
    job.dress_code ? `■ 복장: ${job.dress_code}` : null,
    // ✏️ 사용자 요청 2026-12-29 (끝나는 시간 모르는 공고): '종료 시각' 줄은 위 '일정'에 이미 있어서 뺌 (예전: (job.conditions ?? []).map(…))
    ...withoutEndOpen(job.conditions).map((c) => `■ ${c.label}: ${c.value}`),
    '',
    '👉 지원하기 (간편가입 후 바로 지원)',
    url,
  ]
  return lines.filter((l) => l !== null).join('\n')
}

/**
 * ✏️ 정기 개선 2026-12-09 08:35: 서명 전 확인 카드 — 서식에 실제로 들어 있는 핵심 칸만 (기간·시간·임금(대금)·지급일) · 새로 추가
 * 값은 계약서 본문에 채워 넣는 값(buildDocVars) 그대로라 본문과 다를 수 없음 · line은 그 값이 들어간 본문 한 줄 (눌러서 본문 위치로 갈 때 찾는 글)
 * 서약서처럼 핵심 칸이 하나뿐인 서류는 빈 목록 (카드 안 보임)
 */
export type DocKeyFact = { key: string; label: string; value: string; line: string }
const KEY_FACTS: [key: string, label: string][] = [
  ['근무기간', '기간'],
  ['근무시간', '시간'],
  ['임금', '임금'],
  ['용역대금', '대금'],
  ['지급일', '지급일'],
]
export function docKeyFacts(templateBody: string, vars: Record<string, string>): DocKeyFact[] {
  const lines = templateBody.split('\n')
  const out: DocKeyFact[] = []
  for (const [key, label] of KEY_FACTS) {
    const value = vars[key]
    if (!value) continue
    const re = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`)
    const raw = lines.find((l) => re.test(l))
    if (raw == null) continue
    // 본문 서식(DocBody)과 같게: '- '·'# '·'## ' 앞머리는 빼고 한 줄 글자만
    const line = renderTemplate(raw, vars)
      .trim()
      .replace(/^(- |## |# )/, '')
      .trim()
    out.push({ key, label, value, line })
  }
  return out.length >= 2 ? out : []
}

/**
 * ✏️ 정기 개선 2026-12-09 11:35: 서식 점검 — 근로계약서·용역계약서에 꼭 들어갈 자리채움 칸 · 새로 추가
 * 근로계약서: 기간제법 제17조·근로기준법 제17조가 서면으로 적게 한 것 가운데 앱이 채워 주는 칸 (기간·근로시간·휴게·임금·지급일·장소·업무) + 근로자 이름
 *   (휴일·휴가처럼 앱이 채우지 않는 내용은 서식 글로 적으므로 여기서 보지 않음)
 * 용역계약서: 을 이름·기간·용역 내용·대금·지급일 (나중에 다툼이 생기기 쉬운 칸)
 * line: 빠진 칸을 눌렀을 때 넣을 한 줄 · near: 그 줄을 넣을 조항 제목 (없으면 마지막 조항 · null이면 첫 문단) · alt: 같은 뜻으로 쳐 주는 칸
 * 서약서·동의서·기타는 점검하지 않음 (빈 목록)
 */
export type TplNeed = { key: string; label: string; line: string; near: RegExp | null; alt?: string[] }
const TPL_NEEDS: Partial<Record<DocKind, TplNeed[]>> = {
  contract: [
    { key: '근로자명', label: '이름', line: '근로자: {{근로자명}}', near: null, alt: ['성명'] },
    { key: '근무기간', label: '기간', line: '근로계약기간: {{근무기간}}', near: /기간/ },
    { key: '근무시간', label: '시간', line: '근로시간: {{근무시간}}', near: /시간/ },
    { key: '휴게시간', label: '휴게', line: '휴게시간: {{휴게시간}}', near: /휴게|시간/ },
    { key: '임금', label: '임금', line: '임금: {{임금}}', near: /임금|급여/ },
    { key: '지급일', label: '지급일', line: '임금지급일: {{지급일}}', near: /임금|급여|지급/ },
    { key: '근무장소', label: '장소', line: '근무장소: {{근무장소}}', near: /장소|업무/ },
    { key: '업무내용', label: '업무', line: '업무내용: {{업무내용}}', near: /업무|장소/ },
  ],
  service: [
    { key: '성명', label: '이름', line: '을: {{성명}}', near: null, alt: ['근로자명'] },
    { key: '근무기간', label: '기간', line: '기간: {{근무기간}}', near: /기간|용역|내용/ },
    { key: '업무내용', label: '업무', line: '용역 내용: {{업무내용}}', near: /용역|내용|업무/ },
    { key: '용역대금', label: '대금', line: '용역대금: {{용역대금}}', near: /대금|보수|지급/, alt: ['임금'] },
    { key: '지급일', label: '지급일', line: '지급일: {{지급일}}', near: /대금|보수|지급/ },
  ],
}
export function templateNeeds(kind: DocKind, body: string): { need: TplNeed[]; missing: TplNeed[] } {
  const need = TPL_NEEDS[kind] ?? []
  const has = (k: string) => new RegExp(`\\{\\{\\s*${k}\\s*\\}\\}`).test(body)
  return { need, missing: need.filter((n) => ![n.key, ...(n.alt ?? [])].some(has)) }
}

/**
 * ✏️ 정기 개선 2026-12-09 11:35: '글 전체로 고치기'에서 빠진 칸 넣기 — 알맞은 조항(제목에 near) 끝에 '- 줄' 하나 (없으면 마지막 조항, 조항이 없으면 맨 끝)
 * near가 null(이름)이면 첫 조항 앞(첫 문단 끝)에 문장으로 · 쓴 글의 빈 줄·모양은 그대로 둠 · 새로 추가
 */
export function insertTemplateLine(body: string, line: string, near: RegExp | null): string {
  const ls = body.split('\n')
  const isHead = (l: string) => l.startsWith('## ')
  let at = -1
  if (near) {
    const hit = ls.findIndex((l) => isHead(l) && near.test(l.slice(3)))
    const start = hit >= 0 ? hit : ls.map(isHead).lastIndexOf(true)
    if (start >= 0) {
      let end = ls.findIndex((l, i) => i > start && isHead(l))
      if (end < 0) end = ls.length
      while (end > start + 1 && !ls[end - 1].trim()) end--
      at = end
    }
  } else {
    const first = ls.findIndex(isHead)
    if (first >= 0) {
      at = first
      while (at > 0 && !ls[at - 1].trim()) at--
    }
  }
  const text = near ? `- ${line}` : line
  if (at < 0) return `${body.replace(/\s+$/, '')}\n${text}`
  ls.splice(at, 0, text)
  return ls.join('\n')
}

/**
 * ✏️ 정기 개선 2026-12-09 14:35: 서식 목록에 빠진 꼭 넣을 칸 이름(gaps)만 붙이고 글(body)은 뺌 — 새로 추가
 * (공고 쓰기·고치기 화면에서 '서식에 휴게·지급일 칸이 없어요' 한 줄 · 글 전체를 화면으로 보내지 않게)
 */
export function withTplGaps<T extends { kind: string; body: string | null }>(rows: T[]): (Omit<T, 'body'> & { gaps: string[] })[] {
  return rows.map(({ body, ...t }) => ({ ...t, gaps: templateNeeds(t.kind as DocKind, body ?? '').missing.map((m) => m.label) }))
}

/**
 * ✏️ 정기 개선 2026-12-09 17:35: 근무자 서명 화면 '계약서에 … 내용이 안 보여요' — 새로 추가
 * 서식에 꼭 넣을 칸(templateNeeds)이 빠졌고, 채운 본문에도 그 뜻의 글(휴게·점심, 지급·입금 …)이 아예 없을 때만 (서식에 글로 직접 적었으면 안 띄움)
 * 이름은 보지 않음 (서명란에 이름이 들어감) · 서약서·동의서·기타는 빈 목록
 */
const TERM_SEEN: Record<string, RegExp> = {
  근무기간: /기간|\d{4}[.\-년]/,
  근무시간: /근로시간|근무시간|\d{1,2}:\d{2}/,
  휴게시간: /휴게|쉬는 ?시간|점심|식사/,
  임금: /임금|급여|시급|일급|월급|보수|\d[\d,]*\s?원/,
  용역대금: /대금|보수|\d[\d,]*\s?원/,
  지급일: /지급|입금/,
  근무장소: /장소|근무지/,
  업무내용: /업무|직무|용역/,
}
export function docMissingTerms(kind: DocKind, templateBody: string, renderedBody: string): string[] {
  return templateNeeds(kind, templateBody)
    .missing.filter((n) => TERM_SEEN[n.key] && !TERM_SEEN[n.key].test(renderedBody))
    .map((n) => n.label)
}

/**
 * ✏️ 정기 개선 2026-12-31 16:35: 새로 추가 — 서식에 {{주소}} 칸이 있는데 근무자 주소가 비어 있는지 (서명 전 '내 주소 칸이 비어 있어요' 한 줄용)
 * 근무자가 내 정보에서 직접 고칠 수 있는 칸만 봄 (생년월일·연락처는 가입할 때 들어가 있음)
 */
export function docUsesAddress(templateBody: string): boolean {
  return /\{\{\s*주소\s*\}\}/.test(templateBody)
}
