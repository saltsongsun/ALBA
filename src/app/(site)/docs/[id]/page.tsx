import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import DocSheet from '@/components/DocSheet'
import Flash from '@/components/Flash'
import { PrintButton } from '@/components/ui'
import { JumpToSign, ReadProgress, SignForm } from '@/components/worker'
import { getJob, getSettings } from '@/lib/data'
import { db } from '@/lib/db'
import { buildDocVars, docKeyFacts, docMissingTerms, docUsesAddress, renderTemplate, type DocKeyFact, type DocPerson } from '@/lib/docs' // ✏️ 정기 개선 2026-12-09 17:35: docMissingTerms 추가 · 예전: buildDocVars, docKeyFacts, renderTemplate, type DocKeyFact, type DocPerson
// ✏️ 정기 개선 2026-12-31 16:35: 위 줄에 docUsesAddress 추가 (예전: docMissingTerms 다음에 renderTemplate)
import { phoneFmt } from '@/lib/format'
import { dateList, fmtDate, kstDate, kstDateTime } from '@/lib/time'
import { parseChanges, signalOf } from '@/lib/signals'
import { canManageCompany, requireUser } from '@/lib/session'
import type { CompanySnapshot, DocTemplate, SignedDoc } from '@/lib/types'
import { isUuid } from '@/lib/validate'
import DocGuard from '@/components/DocGuard'
import { viewerMark } from '@/lib/watermark'
import { canOpenJobDocs, docInquiryHref } from '@/lib/doc-access'
import { Fragment } from 'react'
import Icon from '@/components/Icon'
// ✏️ 정기 개선 2026-12-09 08:35: 회사 줄 첫 글자 표시 · 서명 전 확인 카드 — 새로 추가
import { CompanyLabel } from '@/components/CompanyMark'
import DocKeyFacts from '@/components/DocKeyFacts'
import DotWrap from '@/components/DotWrap' // ✏️ 정기 개선 2026-12-31 17:35 (새로 추가): '·' 목록 줄바꿈
import DocTextSize from '@/components/DocTextSize' // ✏️ 정기 개선 2026-12-31 21:35 (새로 추가): 계약서 글자 크기

export const metadata: Metadata = { title: '서류' }

/** ✏️ 정기 개선 2026-12-09 17:35: 받침이 있으면 '이', 없으면 '가' ('휴게가' · '지급일이') — 새로 추가 */
const josaIGa = (w: string) => {
  const c = (w.at(-1) ?? '').charCodeAt(0) - 0xac00
  return c >= 0 && c < 11172 && c % 28 !== 0 ? '이' : '가'
}

export default async function DocPage(props: PageProps<'/docs/[id]'>) {
  const { id } = await props.params
  const sp = await props.searchParams
  // 로그인 확인과 서류 조회를 함께 하고, 본인·관리자 여부는 아래에서 확인
  const [user, doc] = await Promise.all([
    requireUser(`/docs/${id}`),
    isUuid(id)
      ? db()
          .from('signed_docs')
          .select('*, worker:users(name, phone, birth_date, address)')
          .eq('id', id)
          .maybeSingle()
          .then((r) => r.data as (SignedDoc & { worker: DocPerson | null }) | null)
      : null,
  ])
  // 본인 서류이거나, 그 서류 회사의 관리자만 (다른 회사 관리자는 못 봄)
  const admin = !!doc && doc.user_id !== user.id && (await canManageCompany(user, doc.company_id))
  if (!doc || (doc.user_id !== user.id && !admin)) notFound()
  const worker = doc.worker
  if (!worker) notFound()
  // 근무자: 근무가 확정된 동안만 열 수 있음. 지원 취소·확정 되돌림·행사 취소면 (이미 서명했어도) 담당자에게 문의
  // ✏️ 정기 개선 2026-12-09 08:35: 내 근무 날(available_dates)도 함께 읽어 둠 — 서명 전 확인 카드의 '내 근무 날' (예전: .select('status')만 · 막는 규칙은 그대로)
  let myDates: string[] | null = null
  if (!admin) {
    let blocked = doc.status === 'void'
    if (!blocked) {
      const { data: app } = await db().from('applications').select('status, available_dates').eq('job_id', doc.job_id).eq('user_id', doc.user_id).maybeSingle()
      const a = app as { status: string; available_dates: string[] | null } | null
      blocked = !canOpenJobDocs(a?.status)
      myDates = Array.isArray(a?.available_dates) ? a.available_dates : null
    }
    if (blocked) {
      return (
        <div className="space-y-4">
          <Link href="/me" className="tap text-sm font-semibold text-sub" transitionTypes={['nav-back']}>
            ← 내 근무
          </Link>
          <div className="card px-6 py-12 text-center">
            <p className="text-3xl" aria-hidden>
              🔒
            </p>
            <p className="mt-2 font-bold">관리자에게 문의해 주세요</p>
            <p className="mt-1 text-sm text-balance text-sub">
              지원을 취소했거나 근무 확정이 취소돼 <span className="whitespace-nowrap">이 서류는 열 수 없어요.</span>
            </p>
            <p className="text-sm text-balance text-sub">서류가 필요하면 담당자에게 요청해 주세요.</p>
            <Link href={docInquiryHref(doc.job_id)} className="btn-primary mt-5">
              💬 담당자에게 문의
            </Link>
          </div>
        </div>
      )
    }
  }

  let body = doc.body ?? ''
  let company: CompanySnapshot | null = doc.company_snapshot
  let seal = doc.seal_image
  // ✏️ 정기 개선 2026-12-09 08:35: 서명 전 확인 카드 (서명 전 · 본인 서류만) — 새로 추가
  let facts: DocKeyFact[] = []
  let myDays: string | null = null
  // ✏️ 정기 개선 2026-12-09 17:35: 근로·용역계약서에 꼭 들어갈 내용(휴게·지급일 …)이 서식에도 본문 글에도 없으면 서명 전에 알려 줌 (본인 서류 · 서명 전만) — 새로 추가
  let missingTerms: string[] = []
  // ✏️ 정기 개선 2026-12-31 16:35: 서식에 {{주소}} 칸이 있는데 내 주소가 비었는지 · 내 정보에서 채우고 돌아왔는지 (본인 서류 · 서명 전만) — 새로 추가
  let addrBlank = false
  let addrJustIn = false
  // 공고는 서명 전 서식 채우기와 근무자 화면 위 '어느 회사 · 어느 공고 서류인지' 줄에 씀 (관리자가 서명된 서류를 볼 때는 안 읽음)
  const jobP = doc.status !== 'signed' || doc.user_id === user.id ? getJob(doc.job_id) : Promise.resolve(null)
  if (doc.status !== 'signed') {
    const [job, settings, { data: tpl }] = await Promise.all([
      jobP,
      getSettings(doc.company_id, { seal: true }),
      doc.template_id ? db().from('doc_templates').select('*').eq('id', doc.template_id).maybeSingle() : { data: null },
    ])
    if (!job || !tpl) {
      body = '# 서식을 찾을 수 없습니다\n\n담당자에게 문의해 주세요.'
    } else {
      // ✏️ 정기 개선 2026-12-09 08:35: 채울 값을 한 번 만들어 본문과 확인 카드가 같이 씀 (예전: renderTemplate((tpl as DocTemplate).body, buildDocVars(job, worker, settings)) — 본문은 그대로)
      const vars = buildDocVars(job, worker, settings)
      body = renderTemplate((tpl as DocTemplate).body, vars)
      if (doc.user_id === user.id) {
        facts = docKeyFacts((tpl as DocTemplate).body, vars)
        missingTerms = docMissingTerms((tpl as DocTemplate).kind, (tpl as DocTemplate).body, body) // ✏️ 정기 개선 2026-12-09 17:35: 새로 추가
        // ✏️ 정기 개선 2026-12-31 16:35: 새로 추가 — 서명할 때 다시 채우므로(signDoc) 주소를 넣고 오면 본문에도 바로 들어감
        if (docUsesAddress((tpl as DocTemplate).body)) {
          addrBlank = !worker.address?.trim()
          addrJustIn = !addrBlank && sp.addr === '1'
        }
        // 여러 날 공고에서 일부 날만 골랐으면 그날들 (모든 날이면 표시 없음)
        const all = dateList(job.start_date, job.end_date)
        const picked = (myDates ?? []).filter((d) => all.includes(d)).sort()
        if (all.length > 1 && picked.length > 0 && picked.length < all.length) {
          myDays = picked.slice(0, 3).map(fmtDate).join(' · ') + (picked.length > 3 ? ` 외 ${picked.length - 3}일` : '')
        }
      }
    }
    company = settings
    seal = settings.seal_image
  }

  const mine = doc.user_id === user.id
  // 서명한 뒤에 이 공고의 '🔔 일정 변경' 알림을 그 근무자에게 보냈으면: 바뀌기 전 내용으로 서명한 서류 (근무자 · 담당자 모두 — 정기 개선 2026-11-22 06:35)
  const changedAfter =
    doc.status === 'signed' && doc.signed_at
      ? await db()
          .from('messages')
          .select('created_at, body, thread_user_id, job_id')
          .eq('company_id', doc.company_id)
          .eq('job_id', doc.job_id)
          .eq('thread_user_id', doc.user_id)
          .eq('from_admin', true)
          .order('created_at', { ascending: false })
          .limit(100)
          .then((r) =>
            ((r.data ?? []) as { created_at: string; body: string; thread_user_id: string; job_id: string | null }[])
              .filter((m) => m.thread_user_id === doc.user_id && m.job_id === doc.job_id && m.created_at > doc.signed_at! && signalOf(m.body) === 'change')
              .reduce<{ created_at: string; body: string } | null>((a, m) => (!a || m.created_at > a.created_at ? m : a), null),
          )
      : null
  const changedRows = changedAfter ? parseChanges(changedAfter.body).slice(0, 3) : []
  // 근무자 화면: 어느 회사 · 어느 공고 서류인지 한 줄 (여러 회사 서류가 모두 '근로계약서'여도 서명 전에 바로 알게)
  const jobTitle = mine ? ((await jobP)?.title ?? null) : null
  const companyName = company?.company_name || null
  // ✏️ 정기 개선 2026-12-07 02:35: 다른 회사 서류를 서명하고 넘어왔으면 (서명 직후 ?cc=1) 회사 이름 옆에 '다른 회사' 표시 — 새로 추가
  const fromOtherCompany = mine && doc.status === 'pending' && sp.cc === '1'
  // 서명할 서류가 여러 건이면 몇 번째인지 (같은 공고 먼저, 만든 순서)
  const queue =
    doc.status === 'pending' && mine
      ? (
          (
            // ✏️ 정기 개선 2026-12-07 02:35: company_id도 함께 (회사가 바뀌는 칸 사이를 띄우고 '회사 n곳' 표시용 · 예전: 'id, job_id, created_at, status')
            await db().from('signed_docs').select('id, job_id, created_at, status, company_id').eq('user_id', user.id).eq('status', 'pending')
          ).data as { id: string; job_id: string; created_at: string; status: string; company_id: string | null }[] | null ?? []
        )
          .filter((d) => d.status === 'pending')
          .sort((a, b) => Number(b.job_id === doc.job_id) - Number(a.job_id === doc.job_id) || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
      : []
  const pos = queue.findIndex((d) => d.id === doc.id)
  // ✏️ 정기 개선 2026-12-07 02:35: 서명할 서류가 몇 곳 회사 것인지 (2곳 이상일 때만 표시)
  const queueCompanies = new Set(queue.map((d) => d.company_id ?? '')).size
  const Guard = admin ? Fragment : DocGuard
  return (
    <div className="space-y-4">
      <Flash m={sp.m} />
      <div className="no-print flex items-center justify-between">
        <Link href={mine ? '/me' : `/admin/jobs/${doc.job_id}?tab=docs`} className="tap text-sm font-semibold text-sub" transitionTypes={['nav-back']}>
          ← 돌아가기
        </Link>
        {doc.status === 'signed' ? (
          <span className="flex items-center gap-2">
            {/* 관리자: PDF 파일로 내려받기 (인쇄·보관) */}
            {admin && (
              <a href={`/admin/docs/pdf?id=${doc.id}`} download className="btn-gray" data-doc-pdf data-track="서류 PDF (서류 화면)">
                PDF 받기
              </a>
            )}
            {/* 근무자: 인쇄는 자주 쓰지 않으니 흰 버튼으로 조용히 (담당자 화면은 예전 그대로) — 정기 개선 2026-11-22 06:35 */}
            {mine ? (
              <PrintButton
                className="btn-white btn-sm gap-1"
                label={
                  <>
                    <Icon name="printer" /> PDF 저장
                  </>
                }
              />
            ) : (
              <PrintButton />
            )}
          </span>
        ) : (
          // 몇 번째인지는 바로 아래 진행 막대에 있어 여기서는 '서명 대기'만 (같은 숫자를 두 번 보이지 않게)
          <span className="badge bg-amber-50 text-amber-700">서명 대기</span>
        )}
      </div>
      {mine && (companyName || jobTitle) && (
        // ✏️ 정기 개선 2026-12-06 23:35: 글자 크게 보기에서는 공고 이름이 밀려 잘리면 아랫줄로 (두 줄까지) — 보통 글자 크기에서는 예전처럼 한 줄
        // ✏️ 정기 개선 2026-12-07 02:35: 다른 회사 서류로 넘어왔으면 이 줄을 옅은 노란 바탕으로 (예전: 바탕 없음 — 같은 회사면 지금도 그대로)
        <p
          className={`no-print flex min-w-0 items-center gap-1.5 text-sm text-sub ${fromOtherCompany ? 'rounded-lg bg-amber-50 px-2 py-1 ring-1 ring-amber-200' : ''}`}
          data-doc-for
          data-lg-wrap-row
          data-doc-for-other={fromOtherCompany ? '' : undefined}
        >
          {/* ✏️ 정기 개선 2026-12-09 08:35: 건물 그림 + 전체 이름 → 첫 글자 표시 + 부르는 이름 (법인 표시는 1px 안쪽 · 길게 누르면 전체 이름 · 표시는 열 때 톡 0.25초, 움직임 줄이기면 바로)
              예전: <Icon name="building" className="shrink-0 text-mute" /> + <b className="max-w-[60%] shrink-0 truncate font-semibold text-ink">{companyName}</b> */}
          {!companyName && <Icon name="building" className="shrink-0 text-mute" />}
          {/* 회사 이름이 길어도 공고 이름이 조금은 보이게 (회사는 60%까지, 넘치면 이름만 줄임) */}
          {companyName && (
            <b className="flex max-w-[60%] min-w-0 shrink-0 font-semibold text-ink">
              <CompanyLabel name={companyName} markClass="size-4 rounded text-[10px] animate-pop [animation-duration:250ms] motion-reduce:animate-none" />
            </b>
          )}
          {/* ✏️ 정기 개선 2026-12-07 02:35: '다른 회사' 작은 표시 — 열 때 톡 (0.25초 · 움직임 줄이기면 바로) · 새로 추가 */}
          {companyName && fromOtherCompany && (
            <span className="badge shrink-0 animate-pop bg-amber-100 text-amber-800 [animation-duration:250ms] motion-reduce:animate-none" data-doc-other-company>
              다른 회사
            </span>
          )}
          {companyName && jobTitle && (
            <span aria-hidden className="shrink-0">
              ·
            </span>
          )}
          {jobTitle && (
            <span className="min-w-0 truncate" data-lg-wrap data-doc-for-title>
              {jobTitle}
            </span>
          )}
        </p>
      )}
      {/* 근무자: 서명한 서류는 맨 위에 언제 서명했는지 한 줄 (맨 아래 작은 글씨까지 내리지 않아도 바로 확인) — 정기 개선 2026-11-21 07:35 */}
      {mine && doc.status === 'signed' && doc.signed_at && (
        <p className="no-print flex items-center gap-1.5 text-sm font-semibold text-emerald-700" data-doc-signed>
          <span aria-hidden className="grid size-5 shrink-0 animate-pop place-items-center rounded-full bg-emerald-100 text-xs">
            ✓
          </span>
          {kstDateTime(doc.signed_at)}에 서명했어요
        </p>
      )}
      {/* 서명한 뒤에 일정이 바뀜: 이 서류는 바뀌기 전 내용 (근무자: 다시 서명 요청이 오면 새 서류에 · 담당자: 공고 서류 탭에서 재서명) */}
      {changedAfter && (
        <div className="no-print animate-slide-down space-y-1.5 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200" data-doc-changed>
          <p className="font-bold">
            서명한 뒤에 일정이 바뀌었어요 <span className="font-normal text-amber-800">· {fmtDate(kstDate(changedAfter.created_at))}</span>
          </p>
          {changedRows.length > 0 && (
            <ul className="space-y-0.5 text-xs" data-doc-changed-rows>
              {changedRows.map((r, i) => (
                <li key={r.label} className="flex min-w-0 gap-1.5">
                  <span className="shrink-0 font-semibold">{r.label}</span>
                  <span className="min-w-0 truncate">
                    <s className="text-amber-700/70">{r.from}</s> →{' '}
                    {/* 바뀐 값은 차례로 톡 (0.25초 · 움직임 줄이기면 바로) */}
                    <b className="inline-block animate-[pop_0.25s_ease-out_both]" style={{ animationDelay: `${0.1 + i * 0.08}s` }}>
                      {r.to}
                    </b>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs break-keep">
            {mine ? (
              '이 서류는 바뀌기 전 내용이에요. 담당자가 다시 서명을 부탁하면 새 서류에 서명해 주세요.'
            ) : (
              <>
                이 서류는 바뀌기 전 내용이에요.{' '}
                <Link href={`/admin/jobs/${doc.job_id}?tab=docs#doc-stale`} className="font-semibold whitespace-nowrap underline" data-doc-changed-admin>
                  공고 서류 탭에서 재서명 →
                </Link>
              </>
            )}
          </p>
        </div>
      )}
      {/* 서명할 서류가 여러 건이면 몇 번째인지 */}
      {queue.length > 1 && pos >= 0 && (
        <div className="no-print flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-2.5 text-sm text-brand-700">
          <span className="font-bold">
            서명할 서류 {pos + 1}/{queue.length}
          </span>
          {/* ✏️ 정기 개선 2026-12-07 02:35: 여러 회사 서류가 섞여 있으면 '회사 n곳' (한 회사면 예전 그대로 표시 없음) */}
          {queueCompanies > 1 && (
            <span className="-ml-1 shrink-0 text-xs font-semibold whitespace-nowrap text-brand-600" data-doc-queue-companies>
              · 회사 {queueCompanies}곳
            </span>
          )}
          <span className="flex flex-1 gap-1" aria-hidden>
            {queue.map((d, i) => (
              // 지금 서류 칸은 열 때 왼쪽부터 짧게 차오름 (0.3초 · 동작 줄이기면 바로)
              <span
                key={d.id}
                // ✏️ 정기 개선 2026-12-07 02:35: 앞 칸과 회사가 다르면 조금 더 띄워 회사별로 묶여 보이게 (예전: 모든 칸 같은 간격)
                className={`h-1.5 flex-1 rounded-full ${i < pos ? 'bg-brand-600' : i === pos ? 'origin-left animate-[grow_0.3s_ease-out_0.1s_both] bg-brand-500' : 'bg-white'} ${i > 0 && (d.company_id ?? '') !== (queue[i - 1].company_id ?? '') ? 'ml-1.5' : ''}`}
                data-doc-step={i < pos ? 'done' : i === pos ? 'now' : 'next'}
                data-doc-step-company-start={i > 0 && (d.company_id ?? '') !== (queue[i - 1].company_id ?? '') ? '' : undefined}
              />
            ))}
          </span>
        </div>
      )}
      {/* ✏️ 정기 개선 2026-12-09 08:35: 서명 전에 기간·시간·임금·지급일 먼저 (누르면 본문의 그 줄로) — 새로 추가 · 핵심 칸이 2개 미만인 서류(서약서 등)는 없음 */}
      {doc.status === 'pending' && mine && facts.length > 0 && <DocKeyFacts facts={facts} myDays={myDays} inquiryHref={docInquiryHref(doc.job_id)} />}
      {/* ✏️ 정기 개선 2026-12-09 17:35: 계약서에 휴게·지급일 같은 꼭 적을 내용이 안 보이면 서명 전에 한 줄 (서명은 막지 않음 · 담당자 문의로) — 새로 추가
          열 때 살짝 톡 (0.25초 · 움직임 줄이기면 없음) */}
      {doc.status === 'pending' && mine && missingTerms.length > 0 && (
        <Link
          href={docInquiryHref(doc.job_id)}
          className="no-print flex animate-pop items-start gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200/70 transition [animation-duration:250ms] active:scale-[0.98] motion-reduce:animate-none motion-reduce:transition-none"
          data-doc-missing-terms={missingTerms.join(',')}
        >
          <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-amber-100 text-xs font-black text-amber-700">
            !
          </span>
          <span className="min-w-0 flex-1 space-y-0.5">
            <b className="block text-balance break-keep" data-doc-missing-head>
              {missingTerms.length <= 3 ? `계약서에 ${missingTerms.join('·')}${josaIGa(missingTerms[missingTerms.length - 1])} 안 보여요` : '계약서에 근무 조건이 거의 없어요'}
            </b>
            {/* ✏️ 정기 개선 2026-12-31 17:35: 넘치면 칸 이름 사이에서만 줄 바꿈 ('·'는 앞 칸에 붙음 · 글자 그대로 · 예전: {missingTerms.join('·')}) */}
            {missingTerms.length > 3 && <span className="block text-xs break-keep text-amber-800">안 보이는 것: <DotWrap items={missingTerms} /></span>}
            <span className="block text-xs font-bold text-amber-700" data-doc-missing-ask>
              서명 전에 담당자에게 물어보기 ›
            </span>
          </span>
        </Link>
      )}
      {/* ✏️ 정기 개선 2026-12-31 16:35: 서식에 근무자 주소 칸이 있는데 내 주소가 비어 있으면 서명 전에 한 줄 → 내 정보 주소 칸으로 (서명은 막지 않음) — 새로 추가
          채우고 저장하면 내 정보 화면 위 '✓ 주소 등록 끝 · 서류로 →'로 돌아옴 · 돌아오면 '✓ 내 주소가 계약서에 들어갔어요' (톡 0.25초 · 움직임 줄이기면 없음) */}
      {doc.status === 'pending' && mine && addrBlank && (
        <Link
          href={`/me/profile?doc=${doc.id}#address`}
          className="no-print flex animate-pop items-center gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200/70 transition [animation-duration:250ms] active:scale-[0.98] motion-reduce:animate-none motion-reduce:transition-none"
          data-doc-addr-blank
        >
          <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-amber-100 text-xs font-black text-amber-700">
            !
          </span>
          <span className="min-w-0 flex-1">
            <b className="block truncate">계약서의 내 주소 칸이 비어 있어요</b>
            <span className="block text-xs font-bold text-amber-700">채우고 돌아오기 ›</span>
          </span>
        </Link>
      )}
      {doc.status === 'pending' && mine && addrJustIn && (
        <p className="no-print flex items-center gap-1.5 text-sm font-semibold text-emerald-700" data-doc-addr-in>
          <span aria-hidden className="grid size-5 shrink-0 animate-pop place-items-center rounded-full bg-emerald-100 text-xs [animation-duration:250ms] motion-reduce:animate-none">
            ✓
          </span>
          내 주소가 계약서에 들어갔어요
        </p>
      )}
      {doc.status === 'void' && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">무효 처리된 서류예요.</p>}
      {/* ✏️ 정기 개선 2026-12-31 21:35: 내 서류면 계약서 위 오른쪽에 '계약서 글자 가 / 가' (본문만 14.5px → 17px · 이 휴대폰에만 · 인쇄 제외) — 새로 추가 */}
      {mine && doc.status !== 'void' && <DocTextSize />}
      {/* 근무자 화면: 복사·저장 막기 + 열람 일시·열람자 워터마크 */}
      <Guard>
      <DocSheet
        watermark={viewerMark(user)}
        docId={doc.id}
        body={body}
        company={company ?? { company_name: '', ceo_name: null, business_no: null, company_address: null, company_phone: null }}
        seal={seal}
        worker={{ name: worker.name, birth_date: worker.birth_date, phone: phoneFmt(worker.phone) }}
        signature={doc.signature}
        signedAt={doc.signed_at}
        signedIp={doc.signed_ip}
        parties={doc.kind === 'service' ? 'service' : 'labor'}
      />
      </Guard>
      {doc.status === 'pending' && mine && (
        <>
          <SignForm docId={doc.id} title={doc.title} userId={user.id} />
          <JumpToSign />
          <ReadProgress />
        </>
      )}
    </div>
  )
}
