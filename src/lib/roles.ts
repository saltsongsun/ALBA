// ✏️ 사용자 요청 2026-12-22 (새 파일): 한 행사 안의 '역할'별 공고 · 지원 · 역할 제안
//   예) 같은 축제에 설치 인력(아침 일찍 · 시급 다름)과 운영 인력(낮~밤)을 따로 뽑기
//   DB 칸을 새로 만들지 않음: 역할마다 공고를 하나씩 두고(시급·시간·인원·출퇴근·서류·정산이 모두 그 공고 기준 그대로),
//   공고의 '추가 조건'(jobs.conditions) 안 '역할' 한 줄 + 같은 행사명(event_name)으로 한 행사로 묶어 보여 줌
//   → 예전 공고(역할 줄 없음)는 절대로 묶이지 않음 · 급여 계산·출퇴근 규칙은 바뀌지 않음
import type { JobCondition } from './types'

export const ROLE_LABEL = '역할'
/** 역할 이름 글자 수 (칩에 한 줄로 보이게) */
export const ROLE_MAX = 12
/** 역할 이름을 빨리 고르는 칩 (직접 써도 됨) */
export const ROLE_SUGGEST = ['설치', '운영', '철수', '안내', '음향', '조명', '주차', '물품'] as const

type RoleJob = {
  id: string
  company_id: string
  audience?: string | null
  event_name?: string | null
  start_date: string
  end_date: string
  conditions?: JobCondition[] | null
}

/** 역할 이름 다듬기: 괄호·줄바꿈 빼고 공백 하나로 · 최대 12자 */
export const cleanRole = (s: string | null | undefined) =>
  String(s ?? '')
    .replace(/[\r\n()[\]<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, ROLE_MAX)

/** 공고의 역할 이름 (없으면 null) */
export function roleOf(job: { conditions?: JobCondition[] | null }): string | null {
  const all = Array.isArray(job.conditions) ? job.conditions : []
  const v = cleanRole(all.find((c) => c?.label === ROLE_LABEL)?.value)
  return v || null
}

/** 추가 조건을 '역할'과 나머지로 나눔 (조건 목록에 같은 줄을 두 번 보이지 않게) */
export function splitRole(conditions: JobCondition[] | null | undefined): { role: string | null; rest: JobCondition[] } {
  const all = Array.isArray(conditions) ? conditions : []
  return { role: roleOf({ conditions: all }), rest: all.filter((c) => c?.label !== ROLE_LABEL) }
}

/** 역할 줄을 넣거나(바꾸거나) 뺌 · 다른 줄 순서는 그대로 · 조건은 최대 15줄 */
export function withRole(conditions: JobCondition[] | null | undefined, role: string | null): JobCondition[] {
  const rest = (Array.isArray(conditions) ? conditions : []).filter((c) => c?.label !== ROLE_LABEL)
  const r = cleanRole(role)
  return r ? [...rest.slice(0, 14), { label: ROLE_LABEL, value: r }] : rest.slice(0, 15)
}

/** 행사 묶음 열쇠: 행사명 앞뒤·가운데 공백을 정리하고 영문 대소문자 구분 없이 */
export const eventKey = (name: string | null | undefined) => String(name ?? '').replace(/\s+/g, ' ').trim().toLowerCase()

/**
 * 같은 행사의 다른 역할 공고인지: 같은 회사 · 같은 모집 대상 · 둘 다 역할 줄이 있음 · 같은 행사명(비어 있지 않음) · 날짜가 겹침
 * (회사가 다르면 절대 묶지 않음 — 회사별 자료 분리)
 */
export function isSibling(a: RoleJob, b: RoleJob): boolean {
  if (a.id === b.id || a.company_id !== b.company_id) return false
  if ((a.audience ?? 'worker') !== (b.audience ?? 'worker')) return false
  if (!roleOf(a) || !roleOf(b)) return false
  const k = eventKey(a.event_name)
  if (!k || k !== eventKey(b.event_name)) return false
  return a.start_date <= b.end_date && b.start_date <= a.end_date
}

/** 이 공고와 같은 행사의 역할 공고들 (이 공고 포함) — 시작 시각 → 역할 이름 순 */
export function eventRoles<T extends RoleJob & { start_time?: string }>(job: T, candidates: T[]): T[] {
  if (!roleOf(job)) return []
  const list = [job, ...candidates.filter((c) => isSibling(job, c))]
  const seen = new Set<string>()
  return list
    .filter((j) => (seen.has(j.id) ? false : (seen.add(j.id), true)))
    .sort((x, y) => (x.start_date + (x.start_time ?? '')).localeCompare(y.start_date + (y.start_time ?? '')) || (roleOf(x) ?? '').localeCompare(roleOf(y) ?? ''))
}

// ── 지원자 → 담당자: 지원할 때 '다른 역할도 할 수 있어요' · '다른 일 제안' (지원서 한마디 칸 아래 줄로 담음 · 새 칸 없음)
export const ALSO_HEAD = '🙋 다른 역할도 가능:'
export const IDEA_HEAD = '💡 제안:'

/** 지원서 한마디 + 다른 역할 + 제안 → 한 글 (최대 300자 · 한마디가 길면 한마디를 줄임) */
export function joinApplyMessage(message: string | null, also: string[], idea: string | null): string | null {
  const extra = [also.length ? `${ALSO_HEAD} ${also.join(', ')}` : '', idea ? `${IDEA_HEAD} ${idea}` : ''].filter(Boolean).join('\n')
  const base = (message ?? '').trim()
  if (!extra) return base || null
  const room = 300 - extra.length - 1
  const head = room > 0 ? base.slice(0, room).trim() : ''
  return (head ? `${head}\n${extra}` : extra).slice(0, 300)
}

/** 지원서 글 → 한마디 · 같이 할 수 있다고 한 역할 · 제안 (관리자 지원자 카드에 칩으로) */
export function parseApplyMessage(msg: string | null | undefined): { text: string; also: string[]; idea: string | null } {
  const lines = String(msg ?? '').split('\n')
  let also: string[] = []
  let idea: string | null = null
  const rest: string[] = []
  for (const l of lines) {
    if (l.startsWith(ALSO_HEAD)) also = l.slice(ALSO_HEAD.length).split(',').map((s) => cleanRole(s)).filter(Boolean).slice(0, 6)
    else if (l.startsWith(IDEA_HEAD)) idea = l.slice(IDEA_HEAD.length).trim().slice(0, 80) || null
    else rest.push(l)
  }
  return { text: rest.join('\n').trim(), also, idea }
}

// ── 담당자 → 지원자: '다른 역할 제안' (문의함 글 · job_id = 제안하는 역할 공고) → 근무자가 '바꾸기' / '괜찮아요'
export const OFFER_HEAD = '🔁 역할 제안'
export const TAKE_HEAD = '✅ 역할 바꿈'
export const PASS_HEAD = '🙅 역할 제안 괜찮아요'
/** 근무자가 직접 이 머리말로 글을 보내 진짜 답처럼 보이게 하지 못하게 (문의 보내기에서 막음) */
export const isRoleSignal = (body: string) => [OFFER_HEAD, TAKE_HEAD, PASS_HEAD].some((h) => body.split('\n', 1)[0].startsWith(h))
/** ✏️ 정기 개선 2026-12-23 11:35 (새로 추가 · 예전: 없음): '✅ 역할 바꿈' 글에서 예전 역할 → 새 역할 읽기 (takeRoleOffer가 쓰는 글 모양 그대로) */
export function parseTake(body: string): { from: string; to: string } | null {
  const [head, line] = body.split('\n')
  if (!head?.startsWith(TAKE_HEAD) || !line) return null
  const m = line.match(/^‘(.+?)’ → ‘(.+?)’/)
  return m ? { from: m[1], to: m[2] } : null
}
/** 제안은 2주 동안만 (오래된 제안으로 갑자기 바뀌지 않게) */
export const OFFER_DAYS = 14

type Msg = { body: string; from_admin: boolean; created_at: string; job_id?: string | null }

/** 이 역할 공고에 온 마지막 제안이 아직 답 전인지 (그 뒤에 근무자가 바꿈/괜찮아요를 보냈으면 끝) */
export function openOffer<T extends Msg>(msgs: T[], jobId: string, now = Date.now()): T | null {
  const mine = msgs.filter((m) => m.job_id === jobId)
  const offer = mine.filter((m) => m.from_admin && m.body.startsWith(OFFER_HEAD)).sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
  if (!offer) return null
  if (now - new Date(offer.created_at).getTime() > OFFER_DAYS * 86_400_000) return null
  const answered = mine.some((m) => !m.from_admin && (m.body.startsWith(TAKE_HEAD) || m.body.startsWith(PASS_HEAD)) && m.created_at >= offer.created_at)
  return answered ? null : offer
}

// ✏️ 정기 개선 2026-12-23 03:35 (새로 추가 · 예전: 없음): 관리자 지원자 카드에 '보낸 역할 제안'의 지금 상태
//   · 답 기다림 = 14일 안 마지막 제안 뒤에 근무자 답이 없음 (openOffer와 같은 규칙)
//   · 안 바꿈 = 그 제안 뒤에 근무자가 '괜찮아요'를 보냄 · 바꿈(✅)은 지원서가 옮겨 가므로 여기서 안 보임
//   · 같은 회사·같은 지원자 글만 넘겨받아 씀 (부르는 곳에서 회사·사람으로 걸러서 읽음)
export type OfferState = { jobId: string; state: 'wait' | 'pass'; at: string }
export function offerStates<T extends Msg>(msgs: T[], jobIds: string[], now = Date.now()): OfferState[] {
  const out: OfferState[] = []
  for (const id of jobIds) {
    const mine = msgs.filter((m) => m.job_id === id)
    const offer = mine.filter((m) => m.from_admin && m.body.startsWith(OFFER_HEAD)).sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
    if (!offer || now - new Date(offer.created_at).getTime() > OFFER_DAYS * 86_400_000) continue
    const after = mine.filter((m) => !m.from_admin && m.created_at >= offer.created_at)
    if (after.some((m) => m.body.startsWith(TAKE_HEAD))) continue
    const pass = after.filter((m) => m.body.startsWith(PASS_HEAD)).sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
    out.push(pass ? { jobId: id, state: 'pass', at: pass.created_at } : { jobId: id, state: 'wait', at: offer.created_at })
  }
  return out
}
