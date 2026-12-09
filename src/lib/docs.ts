import type { CompanySettings, Job } from './types'
import { phoneFmt, won } from './format'
import { headcountTbd, shows } from './jobFields'
import { breakDescription, taxDescription } from './pay'
import { fmtDateLong, fmtDateRange, hhmm, kstDate } from './time'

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
  return `${hhmm(job.start_time)} ~ ${overnight ? '다음날 ' : ''}${hhmm(job.end_time)}`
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
    근무시간: scheduleText(job),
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

export function scheduleSummary(job: Job): string {
  return `${fmtDateRange(job.start_date, job.end_date)} ${scheduleText(job)}`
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
    job.location_name ? `■ 장소: ${job.location_name}` : null,
    `■ 급여: ${pay}${job.allowance > 0 ? ` + ${job.allowance_label || '수당'} ${won(job.allowance)}` : ''}`,
    shows(job, 'headcount') ? `■ 인원: ${headcountTbd(job) ? '미정' : `${job.headcount}명`}` : null,
    job.task ? `■ 업무: ${job.task}` : null,
    job.dress_code ? `■ 복장: ${job.dress_code}` : null,
    ...(job.conditions ?? []).map((c) => `■ ${c.label}: ${c.value}`),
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
