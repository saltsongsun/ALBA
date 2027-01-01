import type { Job, JobCondition } from './types'
import { TRAIT_LABEL } from './traits' // ✏️ 사용자 요청 2026-12-22
import { splitTraits, type TraitKey } from './traits' // ✏️ 정기 개선 2026-12-25 20:35: 지난 공고 '일 특징' 묶음 (새로 추가)
import { isEndOpen, withoutEndOpen } from './endOpen' // ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고) · ✏️ 정기 개선 2026-12-30 14:35: isEndOpen 더함 ('최근 시간' 칩 · 예전: withoutEndOpen만)
import { MIN_WAGE_2027 } from './wage2027' // ✏️ 정기 개선 2027-01-01 16:35: 새로 추가 ('최근 급여' 칩 · 2027년 최저보다 낮은 시급은 빼려고)

/** 새 공고 등록에서 한 번에 넣을 수 있는 '최근 값' (이 회사의 지난 공고에서 — 장소·지급일 안내·현장 담당자) */
export type RecentJobValues = {
  places: { name: string; address: string; lat: number | null; lng: number | null; radius: number | null }[]
  payDays: string[]
  managers: { name: string; phone: string }[]
  /** 가장 최근 공고의 추가 조건 (휴게 시간·식사·교통 등 — 회사마다 거의 같아 한 번에 불러옴) */
  conditions: JobCondition[]
  /** ✏️ 정기 개선 2026-11-27 13:36: 가장 최근 공고의 '일찍 누른 출근은 시작 시각부터 인정' (켰으면 true · 지난 공고가 없으면 null) — 새 공고에서 '똑같이 켜기' 칩만 띄움, 기본값은 그대로 */
  earlyClamp?: boolean | null
  /** ✏️ 정기 개선 2026-11-27 15:36: 가장 최근 공고의 '현장에서만 근무 시작' · '지원하면 바로 확정' (켰으면 true) — 같은 '똑같이 켜기' 칩만, 기본값은 그대로 */
  gpsRequired?: boolean | null
  autoApprove?: boolean | null
  /** ✏️ 정기 개선 2026-12-02 13:36: 이 회사 지난 공고의 집결 장소·복장·준비물 (겹치지 않게 최근 2개씩 · 새 공고에서 눌러서 넣음) */
  meetings?: string[]
  dresses?: string[]
  supplyList?: string[]
  /** ✏️ 정기 개선 2026-12-25 20:35 (새로 추가): 이 회사 지난 공고의 '일 특징' 묶음 (겹치지 않게 최근 2개 · 새 공고에서 눌러서 한 번에 켬)
   *  keys: 특징 키(목록 순서) · detail: '기술 필요' 분야 · title: 그 공고 제목 (칩 설명용) */
  traitSets?: { keys: TraitKey[]; detail: string; title: string }[]
  /** ✏️ 정기 개선 2026-12-30 14:35 (새로 추가): 이 회사 지난 공고의 시작~종료 시각 (겹치지 않게 최근 3개 · open: '행사 끝날 때까지' 공고) — 새 공고에서 눌러서 두 칸에 넣음 */
  times?: RecentTime[]
  /** ✏️ 정기 개선 2026-12-30 14:35 (새로 추가): 이 회사에 지난 공고가 없어 내 다른 회사 공고에서 가져온 시각이면 true (칩 이름만 '내 다른 회사') */
  timesOther?: boolean
  /** ✏️ 정기 개선 2026-12-31 06:35 (새로 추가): 이 회사에 장소가 적힌 지난 공고가 없어 내 다른 회사 공고에서 가져온 장소면 true (칩 이름만 '내 다른 회사') */
  placesOther?: boolean
  /** ✏️ 정기 개선 2026-12-31 07:35 (새로 추가): 이 회사 지난 공고에 지급일 안내·복장·준비물이 없어 내 다른 회사 공고에서 가져온 값이면 true (칩 이름만 '내 다른 회사' · 칸마다 따로) */
  payDaysOther?: boolean
  dressesOther?: boolean
  supplyOther?: boolean
  /** ✏️ 정기 개선 2027-01-01 16:35 (새로 추가): 이 회사 지난 공고의 급여 (형태·금액·1일 수당 · 겹치지 않게 최근 3개 · 새 공고에서 '최근 급여' 칩) */
  pays?: RecentPay[]
  /** ✏️ 정기 개선 2027-01-01 16:35 (새로 추가): 이 회사에 급여가 적힌 지난 공고가 없어 내 다른 회사 공고에서 가져온 급여 ('내 다른 회사' 칩) */
  paysOther?: boolean
}

/** ✏️ 정기 개선 2027-01-01 16:35 (새로 추가): '최근 급여' 칩 하나 (시급제·일급제 · 금액 · 1일 수당과 이름) */
export type RecentPay = { type: 'hourly' | 'daily'; wage: number; allowance: number; label: string }

/** ✏️ 정기 개선 2027-01-01 16:35 (새로 추가): 최근 공고부터 급여가 다른 것만 max개
 *  · 금액이 0이거나 없는 공고는 건너뜀
 *  · 시급은 2027년 최저(10,700원)보다 낮으면 건너뜀 — 이제 새 공고는 모두 2027년 날짜라 저장할 때 서버가 막음 (낮은 칩을 눌러 저장이 안 되는 실수 막기)
 *  · 일급은 근무 시간을 몰라 그대로 (아래 '일급 최저' 안내가 그대로 알려 줌) */
export function recentPays(
  rows: { pay_type?: string | null; hourly_wage?: number | null; daily_wage?: number | null; allowance?: number | null; allowance_label?: string | null; created_at?: string | null }[],
  max = 3,
): RecentPay[] {
  return uniq(
    [...rows]
      .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
      .map((j): RecentPay => {
        const type = j.pay_type === 'daily' ? 'daily' : 'hourly'
        return {
          type,
          wage: Math.round(Number(type === 'daily' ? j.daily_wage : j.hourly_wage) || 0),
          allowance: Math.max(0, Math.round(Number(j.allowance) || 0)),
          label: (j.allowance_label ?? '').trim().slice(0, 20),
        }
      })
      .filter((p) => p.wage > 0 && (p.type === 'daily' || p.wage >= MIN_WAGE_2027)),
    (p) => `${p.type}|${p.wage}|${p.allowance}|${p.allowance ? p.label : ''}`,
    max,
  )
}

/** ✏️ 정기 개선 2026-12-30 14:35 (새로 추가): '최근 시간' 칩 하나 (HH:MM · open이면 종료는 '예정 종료') */
export type RecentTime = { start: string; end: string; open: boolean }

/** ✏️ 정기 개선 2026-12-30 14:35 (새로 추가): 최근 공고부터 시작~종료 시각이 다른 것만 max개 (시각이 비었거나 모양이 틀리면 건너뜀) */
export function recentTimes(rows: { start_time?: string | null; end_time?: string | null; conditions?: JobCondition[] | null; created_at?: string | null }[], max: number): RecentTime[] {
  const hm = (s: string | null | undefined) => {
    const m = /^(\d{2}):(\d{2})/.exec(s ?? '')
    return m ? `${m[1]}:${m[2]}` : ''
  }
  return uniq(
    [...rows]
      .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
      .map((j) => ({ start: hm(j.start_time), end: hm(j.end_time), open: isEndOpen(j) }))
      .filter((t) => t.start && t.end),
    (t) => `${t.start}~${t.end}|${t.open ? 1 : 0}`,
    max,
  )
}

type Row = Pick<Job, 'location_name' | 'address' | 'lat' | 'lng' | 'gps_radius_m' | 'pay_day' | 'manager_name' | 'manager_phone'> & {
  created_at?: string | null
  conditions?: JobCondition[] | null
  /** ✏️ 정기 개선 2026-11-27 13:36 */
  early_clamp?: boolean | null
  /** ✏️ 정기 개선 2026-11-27 15:36 */
  gps_required?: boolean | null
  auto_approve?: boolean | null
  /** ✏️ 정기 개선 2026-12-02 13:36 */
  meeting_point?: string | null
  dress_code?: string | null
  supplies?: string | null
  /** ✏️ 정기 개선 2026-12-25 20:35 (새로 추가): '일 특징' 칩 설명에 쓰는 공고 제목 */
  title?: string | null
  /** ✏️ 정기 개선 2026-12-30 14:35 (새로 추가): '최근 시간' 칩 */
  start_time?: string | null
  end_time?: string | null
  /** ✏️ 정기 개선 2027-01-01 16:35 (새로 추가): '최근 급여' 칩 */
  pay_type?: string | null
  hourly_wage?: number | null
  daily_wage?: number | null
  allowance?: number | null
  allowance_label?: string | null
}

function uniq<T>(list: T[], key: (t: T) => string, max: number): T[] {
  const seen = new Set<string>()
  const out: T[] = []
  for (const it of list) {
    const k = key(it)
    if (!k || seen.has(k)) continue
    seen.add(k)
    out.push(it)
    if (out.length >= max) break
  }
  return out
}

/** 최근 공고부터 훑어 겹치지 않는 값만 (장소 3 · 지급일 2 · 담당자 2) */
export function recentJobValues(rows: Row[]): RecentJobValues {
  const jobs = [...rows].sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? '')).slice(0, 20)
  const t = (s: string | null | undefined) => (s ?? '').trim()
  return {
    places: uniq(
      jobs.filter((j) => t(j.location_name) || t(j.address)),
      (j) => `${t(j.location_name)}|${t(j.address)}`,
      3,
    ).map((j) => ({ name: t(j.location_name), address: t(j.address), lat: j.lat ?? null, lng: j.lng ?? null, radius: j.gps_radius_m ?? null })),
    payDays: uniq(jobs.map((j) => t(j.pay_day)), (s) => s, 2),
    managers: uniq(
      jobs.filter((j) => t(j.manager_name) || t(j.manager_phone)),
      (j) => `${t(j.manager_name)}|${t(j.manager_phone).replace(/\D/g, '')}`,
      2,
    ).map((j) => ({ name: t(j.manager_name), phone: t(j.manager_phone) })),
    conditions:
      jobs
        // ✏️ 사용자 요청 2026-12-22: '일 특징' 줄은 빼고 (공고 만들기 위 칩에서 따로 고름) · 예전: .filter((c) => t(c?.label) && t(c?.value))
        // ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고): '종료 시각: 행사 끝날 때까지' 줄도 빼고 (위 체크에서 따로 고름) · 예전: (Array.isArray(j.conditions) ? j.conditions : [])
        .map((j) => withoutEndOpen(j.conditions).filter((c) => t(c?.label) && t(c?.value) && t(c?.label) !== TRAIT_LABEL).map((c) => ({ label: t(c.label), value: t(c.value) })))
        .find((list) => list.length > 0)
        ?.slice(0, 10) ?? [],
    // ✏️ 정기 개선 2026-11-27 13:36: 가장 최근 공고 하나만 봄 (회사마다 보통 같게 씀)
    earlyClamp: jobs.length ? jobs[0].early_clamp === true : null,
    // ✏️ 정기 개선 2026-11-27 15:36: 같은 가장 최근 공고 하나에서
    gpsRequired: jobs.length ? jobs[0].gps_required === true : null,
    autoApprove: jobs.length ? jobs[0].auto_approve === true : null,
    // ✏️ 정기 개선 2026-12-02 13:36: 최근 공고부터 겹치지 않는 값 2개씩 (빈 값은 건너뜀)
    meetings: uniq(jobs.map((j) => t(j.meeting_point)), (s) => s, 2),
    dresses: uniq(jobs.map((j) => t(j.dress_code)), (s) => s, 2),
    supplyList: uniq(jobs.map((j) => t(j.supplies)), (s) => s, 2),
    // ✏️ 정기 개선 2026-12-25 20:35 (새로 추가): 최근 공고부터 '일 특징' 묶음이 다른 것 2개 (특징이 없는 공고는 건너뜀 · 같은 키·분야면 한 번만)
    traitSets: uniq(
      jobs
        .map((j) => {
          const picked = splitTraits(Array.isArray(j.conditions) ? j.conditions : []).traits
          return { keys: picked.map((p) => p.key), detail: picked.find((p) => p.key === 'skill')?.detail ?? '', title: t(j.title) }
        })
        .filter((x) => x.keys.length > 0),
      (x) => `${x.keys.join(',')}|${x.detail}`,
      2,
    ),
    // ✏️ 정기 개선 2026-12-30 14:35 (새로 추가): 최근 공고부터 시작~종료 시각이 다른 것 3개 (끝날 때까지 공고는 따로 셈)
    times: recentTimes(jobs, 3),
    // ✏️ 정기 개선 2027-01-01 16:35 (새로 추가): 최근 공고부터 급여(형태·금액·1일 수당)가 다른 것 4개 (화면에서 기본 시급과 같은 것을 빼고 3개까지)
    pays: recentPays(jobs, 4),
  }
}
