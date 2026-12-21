import Icon from './Icon'
import { getJob } from '@/lib/data'
import { db } from '@/lib/db'
import type { Job } from '@/lib/types'
// ✏️ 정기 개선 2026-12-08 08:35: 공고에서 온 가입·로그인 칸에 '어느 회사 · 언제' 한 줄 (회사 이름은 부르는 이름만 화면에 · 법인 표시는 1px 안쪽)
import { companyParts } from './CompanyMark'
import { fmtDate, fmtDateRange, hhmm } from '@/lib/time'
// ✏️ 정기 개선 2026-12-08 11:35: 회사 링크로 온 가입·로그인 칸 '모집 중 n개 · 날짜부터' (오늘 날짜 · 근무 시간이 끝난 공고 빼기)
import { kstDate } from '@/lib/time'
import { workOver } from '@/lib/pay'
// ✏️ 정기 개선 2026-12-08 14:35: 모집이 끝난 공고 링크로 온 가입·로그인 칸에 '모집이 끝난 공고예요' + '이 회사 모집 중 n개 보기 →' (그 회사 공고 모음으로)
import Link from 'next/link'

/**
 * ✏️ 정기 개선 2026-12-08 14:35: 그 회사의 지금 모집 중 공고 수 · 가장 빠른 근무 날 (returnCompany에 있던 셈을 따로 꺼냄 — 공고 칸도 같이 씀)
 *   그 회사 · 아르바이트 공고 · 모집 중 · 안 끝난 공고 (오늘 끝나고 근무 시간도 지났으면 뺌) · except: 셈에서 뺄 공고 (지금 보는 공고)
 *   공개된 공고 정보만 · 못 읽으면 null
 *   예전: returnCompany 안에서만 같은 조회·셈을 함
 */
async function companyOpenJobs(companyId: string, except?: string): Promise<{ open: number; first: string | null } | null> {
  const today = kstDate()
  const rows = await Promise.resolve(
    db().from('jobs').select('id, start_date, end_date, start_time, end_time, day_times').eq('company_id', companyId).eq('audience', 'worker').eq('status', 'open').gte('end_date', today), // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
  ).then(
    (r) => (r.error ? null : ((r.data ?? []) as (Pick<Job, 'id' | 'start_date' | 'end_date' | 'start_time' | 'end_time'>)[])),
    () => null,
  )
  if (!rows) return null
  // 끝난 날짜 확인은 여기서도 한 번 더 (DB 조건이 빠져도 지난 공고를 세지 않게)
  const live = rows.filter((j) => j.id !== except && j.start_date && j.end_date && j.end_date >= today && !(j.end_date === today && workOver(j, j.end_date)))
  const first = live.map((j) => (j.start_date > today ? j.start_date : today)).sort()[0] ?? null
  return { open: live.length, first }
}

/**
 * ✏️ 정기 개선 2026-12-08 14:35: 공고가 지금 지원할 수 없는 상태인지 (취소 · 마감·완료 · 근무가 다 끝남) — 가입·로그인 칸에 알리려고
 *   예전: 없음 (마감된 공고로 와도 '가입하면 이 공고로 돌아가요'만 보임)
 */
function jobEnded(j: Pick<Job, 'status' | 'end_date' | 'start_time' | 'end_time'>): 'cancelled' | 'closed' | null {
  if (j.status === 'cancelled') return 'cancelled'
  if (j.status === 'closed' || j.status === 'done') return 'closed'
  const today = kstDate()
  if (j.end_date && (j.end_date < today || (j.end_date === today && workOver(j, j.end_date)))) return 'closed'
  return null
}

/**
 * 가입·로그인 뒤 돌아갈 주소(next)가 공고 화면이면 그 공고 (공개된 공고만 · 못 읽으면 없음).
 * 공고를 보다가 가입·로그인으로 넘어온 사람에게 '끝나면 이 공고로 돌아간다'를 보여 주려고
 */
// ✏️ 정기 개선 2026-12-08 14:35: 돌려주는 값에 ended(취소·마감) · coOpen(마감됐을 때 그 회사 모집 중 공고 수 · 회사를 쓰는 중일 때만) 더함
//   예전: Promise<(Job & { companyName: string | null }) | null>
export async function returnJob(next: string): Promise<(Job & { companyName: string | null; ended: 'cancelled' | 'closed' | null; coOpen: number | null }) | null> {
  const id = /^\/jobs\/([0-9a-f-]{36})(?:[?#]|$)/i.exec(next)?.[1]
  if (!id) return null
  const j = await getJob(id).then(
    (j) => (j && j.status !== 'draft' ? j : null),
    () => null,
  )
  if (!j) return null
  // ✏️ 정기 개선 2026-12-08 08:35: 공고를 올린 회사 이름 (공개 공고 화면에 이미 보이는 이름 · 그 공고의 회사 하나만 읽음 · 못 읽으면 없이)
  //   여러 회사 링크를 받는 근무자가 주민번호·계좌를 넣기 전에 '어느 회사 공고로 가입하는지' 알게
  //   예전: getJob 결과(공고)만 그대로 돌려줌
  // ✏️ 정기 개선 2026-12-08 14:35: 회사 이름과 함께 '쓰는 중인 회사인지'(active)도 읽음 + 마감된 아르바이트 공고면 그 회사 모집 중 공고 수를 같이 셈
  //   예전: const companyName = j.company_id ? await ...select('company_name')... : null / return { ...j, companyName }
  const ended = jobEnded(j)
  const [co, openNow] = await Promise.all([
    j.company_id
      ? Promise.resolve(db().from('companies').select('company_name, active').eq('id', j.company_id).maybeSingle()).then(
          (r) => r.data as { company_name: string | null; active: boolean | null } | null,
          () => null,
        )
      : Promise.resolve(null),
    ended && j.company_id && j.audience === 'worker' ? companyOpenJobs(j.company_id, j.id) : Promise.resolve(null),
  ])
  const companyName = co?.company_name?.trim() || null
  // 회사 공고 모음(/?co=)은 쓰는 중인 회사만 열리니, 쉬는 회사면 '모집 중 n개 보기'를 내지 않음
  const coOpen = openNow && co && co.active !== false ? openNow.open : null
  return { ...j, companyName, ended, coOpen }
}

/** 공고 제목 + 한 줄 ('가입하면 이 공고로 돌아가요') */
// ✏️ 정기 개선 2026-12-08 08:35: 제목 아래 '회사 · 날짜 시간' 한 줄 (예: '테스트 · 12/8(화) 09:00~18:00' · 며칠짜리는 날짜만)
//   회사 이름은 부르는 이름만 화면에 ('주식회사'는 1px 안쪽 · 읽어 주기·길게 누르기는 전체 이름) · 길면 한 줄로 줄임
//   나타날 때 0.25초 살짝 올라옴 (움직임 줄이기면 없음)
//   예전: <p className="mb-5 flex items-center gap-2.5 rounded-2xl bg-brand-50 px-3.5 py-2.5 text-brand-800" ...> 안에 제목과 안내 문구 두 줄만
export function ReturnJobChip({
  job,
  text,
  name,
}: {
  // ✏️ 정기 개선 2026-12-08 14:35: company_id · ended · coOpen 더 받음 (예전: ... & { companyName?: string | null })
  job: Pick<Job, 'id' | 'title'> &
    Partial<Pick<Job, 'start_date' | 'end_date' | 'start_time' | 'end_time' | 'company_id'>> & {
      companyName?: string | null
      ended?: 'cancelled' | 'closed' | null
      coOpen?: number | null
    }
  text: string
  name: 'signup' | 'login'
}) {
  const co = job.companyName ? companyParts(job.companyName) : null
  const end = job.end_date || job.start_date
  const time = job.start_time ? `${hhmm(job.start_time)}${job.end_time ? `~${hhmm(job.end_time)}` : ''}` : ''
  const when = !job.start_date || !end ? '' : job.start_date === end ? `${fmtDate(job.start_date)} ${time}`.trim() : fmtDateRange(job.start_date, end)
  const legal = (t: string) =>
    t ? (
      <span className="inline-block size-px -mr-px overflow-hidden whitespace-pre" data-legal>
        {t}
      </span>
    ) : null
  return (
    <p
      className="mb-5 flex animate-rise items-center gap-2.5 rounded-2xl bg-brand-50 px-3.5 py-2.5 text-brand-800 [animation-duration:250ms] motion-reduce:animate-none"
      {...{ [`data-${name}-for`]: job.id }}
    >
      <Icon name="bag" className="shrink-0 text-brand-600" />
      <span className="min-w-0">
        <b className="block truncate text-sm">{job.title}</b>
        {(co || when) && (
          <span className="block truncate text-xs font-semibold text-brand-800" data-return-meta>
            {co && (
              <span title={job.companyName ?? undefined} data-return-co={co.core.trim()}>
                {legal(co.pre)}
                {co.core}
                {legal(co.post)}
              </span>
            )}
            {co && when ? ' · ' : ''}
            {when && <span data-return-when>{when}</span>}
          </span>
        )}
        {/* ✏️ 정기 개선 2026-12-08 14:35: 지금 지원할 수 없는 공고면 한 줄 ('모집이 끝난 공고예요' / '취소된 공고예요' · 주황 · 0.25초 톡 · 움직임 줄이기면 없음)
              + 그 회사에 모집 중 공고가 있으면 '이 회사 모집 중 n개 보기 →' (그 회사 공고 모음으로 · 거기서 골라 가입)
              가입하기 전에 '끝난 공고에 가입하는 건가?'를 알게 · 여러 회사 링크를 받는 근무자가 같은 회사 다른 공고로 바로
              예전: 마감·취소된 공고여도 제목·회사·날짜와 '가입하면 이 공고로 돌아가요'만 보임 */}
        {job.ended && (
          <span
            className="mt-0.5 block animate-pop truncate text-xs font-bold text-amber-700 [animation-duration:250ms] motion-reduce:animate-none"
            data-return-ended={job.ended}
          >
            {job.ended === 'cancelled' ? '취소된 공고예요' : '모집이 끝난 공고예요'}
          </span>
        )}
        {job.ended && job.company_id && typeof job.coOpen === 'number' && job.coOpen > 0 && (
          <Link
            href={`/?co=${job.company_id}`}
            className="tap -mx-1 my-0.5 block w-fit max-w-full rounded-lg px-1 py-1 text-xs font-bold text-brand-700 underline decoration-brand-300 underline-offset-2"
            data-return-co-open={job.coOpen}
            data-track={`${name === 'signup' ? '가입' : '로그인'} 칸: 마감 공고 → 회사 공고 모음`}
          >
            이 회사 모집 중 {job.coOpen}개 보기 →
          </Link>
        )}
        <span className="block text-xs text-brand-700">{text}</span>
      </span>
    </p>
  )
}

/**
 * 가입·로그인 뒤 돌아갈 주소(next)가 회사 공고 모음(/?co=회사)이면 그 회사 (쓰는 중인 회사만 · 못 읽으면 없음).
 * 회사가 단톡방에 올린 링크로 들어온 사람에게 '끝나면 이 회사 공고로 돌아간다'를 보여 주려고
 */
export async function returnCompany(next: string): Promise<{ id: string; name: string; open?: number | null; first?: string | null } | null> {
  const id = /^\/\?(?:[^#]*&)?co=([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:[&#]|$)/i.exec(next)?.[1]
  if (!id) return null
  const co = await Promise.resolve(db().from('companies').select('id, company_name').eq('id', id).eq('active', true).maybeSingle()).then(
    (r) => {
      const c = r.data as { id: string; company_name: string | null } | null
      return c?.company_name ? { id: c.id, name: c.company_name } : null
    },
    () => null,
  )
  if (!co) return null
  // ✏️ 정기 개선 2026-12-08 11:35: 그 회사의 지금 모집 중 공고 수 · 가장 빠른 근무 날 (가입·로그인 칸 '모집 중 n개 · 12/10(목)부터')
  //   공고 모음 링크 미리보기(홈 generateMetadata)와 같은 기준: 그 회사 · 아르바이트 공고 · 모집 중 · 안 끝난 공고 (오늘 끝나고 근무 시간도 지났으면 뺌)
  //   공개된 공고 정보만 · 못 읽으면 줄 없이 (예전 그대로)
  //   예전: 회사 id·이름만 돌려줌 (return Promise.resolve(...companies...).then(... { id, name } ...))
  // ✏️ 정기 개선 2026-12-08 14:35: 같은 셈을 companyOpenJobs로 꺼내 공고 칸과 같이 씀 (셈 기준은 그대로)
  //   예전: 여기서 jobs를 직접 읽고 live·first를 셈
  const stat = await companyOpenJobs(co.id)
  if (!stat) return co
  return { ...co, open: stat.open, first: stat.first }
}

/** 회사 이름 + 한 줄 ('가입하면 이 회사 공고로 돌아가요') */
// ✏️ 정기 개선 2026-12-08 11:35: 회사 이름 아래 '모집 중 2개 · 12/10(목)부터' 한 줄 (없으면 '지금 모집 중인 공고는 없어요' 흐린 글씨)
//   회사 단톡방 링크로 온 사람이 가입 전에 '지금 지원할 공고가 있는지'를 알게 · 공고 카드와 같은 날짜 모양 · 오늘·내일은 말로
//   나타날 때 0.25초 살짝 올라옴 (움직임 줄이기면 없음) · 공고 수를 못 읽으면 줄 없이 예전 그대로
//   예전: <p className="mb-5 flex items-center gap-2.5 rounded-2xl bg-brand-50 px-3.5 py-2.5 text-brand-800" ...> 안에 회사 이름과 안내 문구 두 줄만
export function ReturnCompanyChip({
  company,
  text,
  name,
}: {
  company: { id: string; name: string; open?: number | null; first?: string | null }
  text: string
  name: 'signup' | 'login'
}) {
  const today = kstDate()
  const tomorrow = kstDate(new Date(Date.now() + 86_400_000))
  const from = !company.first ? '' : company.first <= today ? '오늘' : company.first === tomorrow ? '내일' : fmtDate(company.first)
  return (
    <p
      className="mb-5 flex animate-rise items-center gap-2.5 rounded-2xl bg-brand-50 px-3.5 py-2.5 text-brand-800 [animation-duration:250ms] motion-reduce:animate-none"
      {...{ [`data-${name}-co`]: company.id }}
    >
      <Icon name="building" className="shrink-0 text-brand-600" />
      <span className="min-w-0">
        <b className="block truncate text-sm">{company.name}</b>
        {typeof company.open === 'number' &&
          (company.open > 0 ? (
            <span className="block truncate text-xs font-semibold text-brand-800" data-return-open={company.open}>
              모집 중 {company.open}개{from ? ` · ${from}부터` : ''}
            </span>
          ) : (
            <span className="block truncate text-xs text-sub" data-return-open="0">
              지금 모집 중인 공고는 없어요
            </span>
          ))}
        <span className="block text-xs text-brand-700">{text}</span>
      </span>
    </p>
  )
}
