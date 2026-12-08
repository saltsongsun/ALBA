import Icon from './Icon'
import { getJob } from '@/lib/data'
import { db } from '@/lib/db'
import type { Job } from '@/lib/types'
// ✏️ 정기 개선 2026-12-08 08:35: 공고에서 온 가입·로그인 칸에 '어느 회사 · 언제' 한 줄 (회사 이름은 부르는 이름만 화면에 · 법인 표시는 1px 안쪽)
import { companyParts } from './CompanyMark'
import { fmtDate, fmtDateRange, hhmm } from '@/lib/time'

/**
 * 가입·로그인 뒤 돌아갈 주소(next)가 공고 화면이면 그 공고 (공개된 공고만 · 못 읽으면 없음).
 * 공고를 보다가 가입·로그인으로 넘어온 사람에게 '끝나면 이 공고로 돌아간다'를 보여 주려고
 */
export async function returnJob(next: string): Promise<(Job & { companyName: string | null }) | null> {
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
  const companyName = j.company_id
    ? await Promise.resolve(db().from('companies').select('company_name').eq('id', j.company_id).maybeSingle()).then(
        (r) => (r.data as { company_name: string | null } | null)?.company_name?.trim() || null,
        () => null,
      )
    : null
  return { ...j, companyName }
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
  job: Pick<Job, 'id' | 'title'> & Partial<Pick<Job, 'start_date' | 'end_date' | 'start_time' | 'end_time'>> & { companyName?: string | null }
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
        <span className="block text-xs text-brand-700">{text}</span>
      </span>
    </p>
  )
}

/**
 * 가입·로그인 뒤 돌아갈 주소(next)가 회사 공고 모음(/?co=회사)이면 그 회사 (쓰는 중인 회사만 · 못 읽으면 없음).
 * 회사가 단톡방에 올린 링크로 들어온 사람에게 '끝나면 이 회사 공고로 돌아간다'를 보여 주려고
 */
export async function returnCompany(next: string): Promise<{ id: string; name: string } | null> {
  const id = /^\/\?(?:[^#]*&)?co=([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:[&#]|$)/i.exec(next)?.[1]
  if (!id) return null
  return Promise.resolve(db().from('companies').select('id, company_name').eq('id', id).eq('active', true).maybeSingle()).then(
    (r) => {
      const c = r.data as { id: string; company_name: string | null } | null
      return c?.company_name ? { id: c.id, name: c.company_name } : null
    },
    () => null,
  )
}

/** 회사 이름 + 한 줄 ('가입하면 이 회사 공고로 돌아가요') */
export function ReturnCompanyChip({ company, text, name }: { company: { id: string; name: string }; text: string; name: 'signup' | 'login' }) {
  return (
    <p className="mb-5 flex items-center gap-2.5 rounded-2xl bg-brand-50 px-3.5 py-2.5 text-brand-800" {...{ [`data-${name}-co`]: company.id }}>
      <Icon name="building" className="shrink-0 text-brand-600" />
      <span className="min-w-0">
        <b className="block truncate text-sm">{company.name}</b>
        <span className="block text-xs text-brand-700">{text}</span>
      </span>
    </p>
  )
}
