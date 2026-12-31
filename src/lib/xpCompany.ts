import 'server-only'
import { allPages, db } from './db'
import { kstAt } from './time'
import { computeXp, shiftFacts, type XpState } from './xp'
import { reliabilityFor, type Reliability } from './reliability' // ✏️ 사용자 요청 2027-01-01 (점수 넣어 레벨 고도화): 성실 점수 재료 (새로 추가)
import { scoreOf } from './workScore' // ✏️ 사용자 요청 2027-01-01: 성실 점수 (새로 추가)

/** 레벨을 셀 근무자 (내 정보 채움 여부만 봄 · 값 자체는 쓰지 않음) */
export type LevelUser = {
  id: string
  photo_at: string | null
  bank_account_enc: string | null
  emergency_phone?: string | null
  address?: string | null
  careers?: unknown
}

type Att = {
  user_id: string
  job_id: string
  work_date: string
  clock_in: string
  clock_out: string | null
  note: string | null
  sched_start: string | null
  /** 그 공고 시작 시각 (같이 받아 와서 공고를 한 번 더 묻지 않게) */
  job?: { start_time: string | null } | null
}

const CHUNK = 100 // 한 번에 묻는 사람 수 (주소가 너무 길어지지 않게)
/** 예전처럼 못 읽은 쪽은 빈 것으로 (레벨은 덤 · 화면을 막지 않게) */
const all = <T,>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error?: { message: string } | null }>) => allPages<T>(page).catch(() => [] as T[])

const chunks = (ids: string[]) => Array.from({ length: Math.ceil(ids.length / CHUNK) }, (_, i) => ids.slice(i * CHUNK, (i + 1) * CHUNK))

/**
 * 관리자 근무자 명단의 병아리 레벨 (사용자 요청 2026-11-13 "레벨도 근무자명단에 표기").
 * 근무자 본인 화면과 같은 점수 규칙이지만 **이 회사 기록만** 셈: 이 회사 출퇴근 · 이 회사 서류 서명 · 이 회사 후기 + 내 정보 채움.
 * 다른 회사에서 일한 기록은 넣지 않음 (회사별 자료 분리 — 레벨 숫자로 다른 회사 근무량이 드러나지 않게).
 * 저장하지 않고 그때그때 계산 (DB를 바꾸지 않음) · 급여·확정에는 쓰지 않음.
 */
export async function companyLevels(companyId: string, users: LevelUser[]): Promise<Map<string, XpState>> {
  const out = new Map<string, XpState>()
  if (!users.length) return out
  const groups = chunks(users.map((u) => u.id))
  // ✏️ 사용자 요청 2027-01-01 (점수 넣어 레벨 고도화): 성실 점수 재료도 같이 물음 — 이 회사 기록만 (reliabilityFor가 company_id로 거름) · 못 읽으면 점수 없이
  //   예전: const [atts, docs, reviews] = await Promise.all([
  const relP: Promise<Record<string, Reliability>> = reliabilityFor(companyId, users.map((u) => u.id)).catch(() => ({}))
  const [atts, docs, reviews] = await Promise.all([
    Promise.all(
      groups.map((ids) =>
        all<Att>((a, b) =>
          db()
            .from('attendance')
            .select('user_id, job_id, work_date, clock_in, clock_out, note, sched_start, job:jobs(start_time, day_times)') // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
            .eq('company_id', companyId)
            .in('user_id', ids)
            .order('id')
            .range(a, b),
        ),
      ),
    ).then((r) => r.flat()),
    Promise.all(
      groups.map((ids) =>
        all<{ user_id: string; status: string }>((a, b) =>
          db().from('signed_docs').select('user_id, status').eq('company_id', companyId).eq('status', 'signed').in('user_id', ids).order('id').range(a, b),
        ),
      ),
    ).then((r) => r.flat()),
    Promise.all(
      groups.map((ids) =>
        all<{ author_id: string; job_id: string; company_id: string }>((a, b) =>
          db().from('company_reviews').select('author_id, job_id, company_id').eq('company_id', companyId).in('author_id', ids).order('id').range(a, b),
        ),
      ),
    ).then((r) => r.flat()),
  ])
  // 정시 출근은 예정 시작 시각으로 봄 (출퇴근 기록에 따로 정한 시작이 없으면 공고 시작)
  // 공고 시작은 출퇴근 기록과 함께 받아 옴 (기다리는 횟수 한 번 줄임) · 함께 오지 않은 공고만 따로 물어봄
  const starts = new Map<string, string>()
  for (const a of atts) if (a.job?.start_time) starts.set(a.job_id, a.job.start_time)
  const jobIds = [...new Set(atts.filter((a) => !a.sched_start && !starts.has(a.job_id)).map((a) => a.job_id))]
  for (const ids of chunks(jobIds)) {
    const { data } = await db().from('jobs').select('id, start_time, day_times').eq('company_id', companyId).in('id', ids) // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
    for (const j of (data ?? []) as { id: string; start_time: string }[]) starts.set(j.id, j.start_time)
  }
  const attsBy = new Map<string, Att[]>()
  for (const a of atts) (attsBy.get(a.user_id) ?? attsBy.set(a.user_id, []).get(a.user_id)!).push(a)
  const docsBy = new Map<string, number>()
  for (const d of docs) if (d.status === 'signed') docsBy.set(d.user_id, (docsBy.get(d.user_id) ?? 0) + 1)
  // 후기는 공고마다 한 번 (근무자 화면과 같게) · 다른 회사 후기는 세지 않음
  const reviewsBy = new Map<string, Set<string>>()
  for (const r of reviews) if (r.company_id === companyId) (reviewsBy.get(r.author_id) ?? reviewsBy.set(r.author_id, new Set()).get(r.author_id)!).add(r.job_id)
  const rel = await relP // ✏️ 사용자 요청 2027-01-01: 성실 점수 재료 (위에서 함께 물은 것)
  for (const u of users) {
    out.set(
      u.id,
      // ✏️ 사용자 요청 2027-01-01: 레벨 + 성실 점수 (예전: computeXp({...}) 그대로)
      withScore(computeXp({
        shifts: (attsBy.get(u.id) ?? []).map((a) => {
          const start = a.sched_start ?? starts.get(a.job_id)
          return shiftFacts(a, start ? kstAt(a.work_date, start) : null)
        }),
        signedDocs: docsBy.get(u.id) ?? 0,
        reviews: reviewsBy.get(u.id)?.size ?? 0,
        profileComplete: !!(u.photo_at && u.bank_account_enc && u.emergency_phone && u.address && Array.isArray(u.careers) && u.careers.length > 0),
      }), rel[u.id]),
    )
  }
  return out
}

// ✏️ 사용자 요청 2027-01-01 (점수 넣어 레벨 고도화) — 새로 추가: 레벨에 성실 점수를 붙임 (기록이 적으면 null)
const withScore = (x: XpState, r: Reliability | undefined): XpState => ({ ...x, score: scoreOf(r) })
