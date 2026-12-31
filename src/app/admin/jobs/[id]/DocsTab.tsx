import Link from 'next/link'
import { smsHead } from '@/lib/format'
import { issueDocsNow, nudgeWorkers, rerequestDoc, rerequestDocs, setContractReceived, setContractReceivedSelected, voidDoc } from '@/app/actions/admin'
import { docsAutoAt, docsDue } from '@/lib/data'
import { PickAll, PickBar } from '@/components/BulkApprove'
import { GroupContact } from '@/components/GroupContact'
import Empty from '@/components/Empty'
import HashFlash from '@/components/HashFlash'
import { ConfirmSubmit, SubmitButton } from '@/components/ui'
import { kstDate, kstDateTime } from '@/lib/time'
import { nudgeAgo } from '@/lib/nudge'
import { parseChanges } from '@/lib/signals'
import type { Job, SignedDoc } from '@/lib/types'
import type { AppRow, WorkerLite } from './page'
import { contractNameOf } from '@/lib/members'
// ✏️ 정기 개선 2026-11-30 06:36: '서명 안 한 n명' 칸의 이름 전화 칩
import Icon from '@/components/Icon'
import SignedGain from '@/components/SignedGain' // ✏️ 정기 개선 2026-12-26 04:35 (새로 추가): 지난번 본 뒤 새로 서명한 서류
import DotWrap from '@/components/DotWrap' // ✏️ 정기 개선 2026-12-31 17:35 (새로 추가): '기간·시간·…'이 넘칠 때 '·'가 줄 맨 앞에 혼자 가지 않게

// 계약서 '받음' 여러 명 한 번에 표시하는 폼 (체크칸이 form 속성으로 묶임)
const RCV_FORM = 'rcv-pick'

type DocLite = Pick<SignedDoc, 'id' | 'user_id' | 'template_id' | 'title' | 'status' | 'signed_at' | 'created_at'>

export default function DocsTab({
  job,
  approved,
  docs,
  templates,
  users,
  origin,
  lastNudge = null,
  company = '',
  missing = [],
  gaps = [],
  changes = new Map(),
  flashKey = '',
  worked = new Set(),
  addrBlank = [], // ✏️ 정기 개선 2026-12-31 17:35 (새로 추가)
}: {
  job: Job
  approved: AppRow[]
  docs: DocLite[]
  templates: { id: string; title: string }[]
  users: Map<string, WorkerLite>
  origin: string
  /** 이 공고에 마지막으로 보낸 '서명 요청' 앱 알림 시각 (없으면 null) */
  lastNudge?: string | null
  /** 문자 머리에 회사 이름 */
  company?: string
  /** 계약서에 들어갈 회사 정보 중 빈 것 (회사 설정 순서 · 종이·앱 계약서만) */
  missing?: readonly { key: string; label: string }[]
  /** ✏️ 정기 개선 2026-12-09 14:35: 이 공고가 앱으로 받는 계약서(근로·용역) 서식에 빠진 꼭 넣을 칸 (서식마다 · 새로 추가) */
  gaps?: readonly { id: string; kind: string; missing: string[] }[]
  /** 근무자마다 이 공고로 마지막에 보낸 '🔔 일정 변경' 알림 (우리 회사 문의함) */
  changes?: Map<string, { at: string; body: string }>
  /** 화면 위 안내 글(m) — 바뀌면 '서명 안 한' 칸 번쩍을 다시 */
  flashKey?: string
  /** 이 공고에 출근 기록이 있는 사람 — 서명 안 하고 일했으면 빨갛게 (근로계약서는 일하기 전에 줘야 해서) */
  worked?: Set<string>
  /** ✏️ 정기 개선 2026-12-31 17:35 (새로 추가): 서식에 {{주소}} 칸이 있는 서명 전 서류인데 주소가 빈 사람 (이 회사·이 공고 서류만 · 주소 값은 안 옴) */
  addrBlank?: string[]
}) {
  const live = docs.filter((d) => d.status !== 'void')
  const voided = docs.filter((d) => d.status === 'void')
  const people = [...new Set([...approved.map((a) => a.user_id), ...live.map((d) => d.user_id)])]
  const cols = templates.length
    ? templates
    : [...new Map(live.map((d) => [d.template_id ?? d.title, { id: d.template_id ?? d.title, title: d.title }])).values()]
  const signedCount = live.filter((d) => d.status === 'signed').length
  const unsigned = [...new Set(live.filter((d) => d.status === 'pending').map((d) => d.user_id))]
  // 서명 안 한 사람 중 이미 일한 사람 (출근 기록 있음) — 먼저 받아야 할 사람 (정기 개선 2026-11-23 20:35)
  const workedUnsigned = unsigned.filter((u) => worked.has(u)).length
  // ✏️ 정기 개선 2026-12-31 17:35 (새로 추가): 주소 칸 빈 사람 (서명 안 한 사람 중에서만 · 칩 '주소' 표)
  const addrSet = new Set(addrBlank.filter((u) => unsigned.includes(u)))
  // 마지막 '서명 요청' 알림 때 (방금 · n분 전 · 오늘 14:02) — 30분 안이면 다시 보낼 때 한 번 더 확인
  const ago = nudgeAgo(lastNudge)
  // 서명한 뒤에 '🔔 일정 변경'을 받은 사람의 서류: 바뀌기 전 내용으로 서명됨 → 재서명할지 확인 (정기 개선 2026-11-22 02:35 · 자동으로 무효 처리하지 않음)
  const staleOf = (d: DocLite) => {
    const c = d.status === 'signed' && d.signed_at ? changes.get(d.user_id) : undefined
    return c && c.at > d.signed_at! ? c : null
  }
  const stale = live.filter((d) => staleOf(d))
  const lastStale = stale.map((d) => staleOf(d)!).reduce<{ at: string; body: string } | null>((a, c) => (!a || c.at > a.at ? c : a), null)
  const staleRows = lastStale ? parseChanges(lastStale.body).slice(0, 2) : []
  const staleNames = [...new Set(stale.map((d) => users.get(d.user_id)?.name).filter(Boolean))] as string[]

  // 근로계약서를 종이·다른 서비스(모두싸인 등)로 받는 공고: 사람마다 받았는지 기록
  const outside = job.contract_method !== 'app'
  const contractName = contractNameOf(job.audience)
  const notReceived = approved.filter((a) => !a.contract_received_at)
  // 안 받은 사람이 둘 이상이면 골라서 한 번에 '받음'
  const pickRcv = notReceived.length > 1

  // 아직 서명이 다 끝나지 않았는데 계약서에 들어갈 회사 정보가 비어 있으면: 서명 전에 채우게 (서명된 서류는 그때 정보 그대로 남음)
  // (앱 서명: 서류가 모두 서명됨 · 종이: 확정자 계약서를 모두 받음)
  const allDone = outside ? approved.length > 0 && notReceived.length === 0 : live.length > 0 && signedCount === live.length
  const showMissing = missing.length > 0 && !allDone
  // 서명 서류는 모집이 끝난 뒤에 보냄 (사용자 요청 2026-11-24): 아직 서류가 없는 확정자 수 (마감·근무 전날에 자동 · '지금 보내기'로 먼저)
  const hasDoc = new Set(live.map((d) => d.user_id))
  // 끝나지 않은 공고만 (예전 공고의 옛 기록은 건드리지 않음)
  const noDoc = templates.length > 0 && job.status !== 'cancelled' && job.end_date >= kstDate() ? approved.filter((a) => !hasDoc.has(a.user_id)).length : 0
  const due = docsDue(job)
  const autoAt = docsAutoAt(job)
  // 보낼 때가 지났는데(마감함·근무 전날 저녁 지남) 아직 서류가 없는 확정자: 저녁 작업이 놓쳤을 때 — 바로 보내게
  const waitingDocs = noDoc
  const missingLabels = missing.map((m) => m.label).join(' · ')
  // ✏️ 정기 개선 2026-12-09 14:35: 서식에 꼭 넣을 칸이 빠졌으면 '고치기' (끝나지 않은 공고 · 아직 서명 받을 서류가 있거나 더 보낼 수 있을 때만)
  // 서명 전 서류는 열 때 지금 서식으로 그려져서, 고치면 기다리는 서류에도 들어감 · 이미 서명한 서류는 그대로 · 새로 추가
  const pendingDocs = live.filter((d) => d.status === 'pending').length
  const showGaps =
    gaps.length > 0 && !['done', 'cancelled'].includes(job.status) && job.end_date >= kstDate() && (pendingDocs > 0 || noDoc > 0 || job.status === 'open' || live.length === 0)

  return (
    <div className="space-y-4">
      {showMissing && (
        <Link
          href={`/admin/settings?job=${job.id}#${missing[0].key}`}
          className="flex animate-pop items-center gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200/70 transition active:scale-[0.98] motion-reduce:transition-none"
          data-docs-missing={missing.map((m) => m.key).join(' ')}
        >
          <span className="min-w-0 flex-1">
            {/* 둘까지는 이름을 한 줄에, 셋 이상이면 'n곳'만 크게 두고 이름은 아래 작게 */}
            <b className="block truncate" data-docs-missing-head>
              {missing.length <= 2 ? `계약서에 ${missingLabels} 빈칸` : `계약서에 회사 정보 ${missing.length}곳이 빈칸`}
            </b>
            <span className="block text-xs text-pretty text-amber-800" data-docs-missing-sub>
              {missing.length <= 2 ? `${outside ? '출력' : '서명'} 전에 채우면 계약서에 들어가요` : missingLabels}
            </span>
          </span>
          <span className="shrink-0 font-bold whitespace-nowrap">채우기 ›</span>
        </Link>
      )}
      {/* ✏️ 정기 개선 2026-12-09 14:35: 계약서 서식에 꼭 넣을 칸(기간·시간·휴게·임금·지급일·장소·업무 / 용역: 기간·업무·대금·지급일)이 빠졌을 때 — 누르면 서식의 빠진 칸 상자로 (저장하면 이 탭으로 돌아옴) · 새로 추가 */}
      {showGaps &&
        gaps.slice(0, 2).map((g) => {
          const few = g.missing.length <= 2
          const name = g.kind === 'service' ? '용역계약서' : '근로계약서'
          return (
            <Link
              key={g.id}
              href={`/admin/docs/${g.id}?job=${job.id}&need=1`}
              className="flex animate-pop items-center gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200/70 transition [animation-duration:250ms] active:scale-[0.98] motion-reduce:animate-none motion-reduce:transition-none"
              data-tpl-gap={g.id}
            >
              <span className="min-w-0 flex-1">
                <b className="block truncate" title={`${name} 서식에 없는 칸: ${g.missing.join(', ')}`} data-tpl-gap-head>
                  {few ? `서식에 ${g.missing.join('·')} 칸이 없어요` : `서식에 꼭 넣을 칸 ${g.missing.length}개가 없어요`}
                </b>
                <span className="block text-xs text-pretty text-amber-800" data-tpl-gap-sub>
                  {/* ✏️ 정기 개선 2026-12-31 17:35: 칸 이름이 넘치면 '·'를 앞 칸에 붙여 끊음 — 360px에서 '·업무'만 다음 줄로 가던 것 (글자는 그대로 · 예전: g.missing.join('·')) */}
                  {name} · {few ? (pendingDocs > 0 ? '고치면 서명 기다리는 서류에도 들어가요' : '보내기 전에 고치면 계약서에 들어가요') : <DotWrap items={g.missing} />}
                </span>
              </span>
              <span className="shrink-0 font-bold whitespace-nowrap">고치기 ›</span>
            </Link>
          )
        })}
      {outside && (
        <>
        <section className="card space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-bold">📝 {contractName} · {job.contract_method === 'paper' ? '종이(서면)로 받기' : '다른 서비스(모두싸인 등)'}</h3>
              <p className="text-sm text-sub">
                받음 <b className="text-ink">{approved.length - notReceived.length}</b> / 확정 {approved.length}명
                {job.contract_url && (
                  <>
                    {' · '}
                    <a href={job.contract_url} target="_blank" rel="noreferrer" className="font-semibold text-brand-600 underline">
                      서명 링크 열기
                    </a>
                  </>
                )}
              </p>
            </div>
            {notReceived.length > 0 && (
              <form action={nudgeWorkers.bind(null, job.id, 'contract', null)}>
                <ConfirmSubmit className="btn-soft btn-sm" confirmText={`${notReceived.length}명에게 보낼까요?`}>
                  안 받은 {notReceived.length}명 앱 안내
                </ConfirmSubmit>
              </form>
            )}
          </div>
          {/* 종이로 받을 때: 공고·근무자 정보를 미리 채운 계약서를 한 번에 인쇄 */}
          {job.contract_method === 'paper' && (
            <div className="flex flex-wrap gap-1.5">
              {approved.length > 0 && (
                <Link href={`/print/contract/${job.id}`} className="chip-primary">
                  📄 확정 {approved.length}명 계약서 출력
                </Link>
              )}
              <Link href={`/print/contract/${job.id}?blank=1`} className="chip">
                빈 계약서 출력
              </Link>
            </div>
          )}
          {approved.length === 0 ? (
            <p className="text-sm text-mute">확정된 사람이 없어요.</p>
          ) : (
            <ul className="divide-y divide-line">
              {pickRcv && (
                <li className="flex items-center justify-between gap-2 pb-1.5 text-sm font-bold text-sub">
                  안 받은 {notReceived.length}명
                  <PickAll form={RCV_FORM} label="모두 고르기" />
                </li>
              )}
              {approved.map((a) => (
                // 고르면 줄이 파랗게
                <li key={a.id} className="-mx-2 flex items-center justify-between gap-2 rounded-lg px-2 py-2.5 transition-colors has-checked:bg-brand-50" data-rcv-row>
                  <span className="flex min-w-0 items-center">
                    {pickRcv && !a.contract_received_at && (
                      <label className="mr-1 grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg" aria-label={`${a.user.name} 고르기`}>
                        <input type="checkbox" name="rcv" value={a.id} form={RCV_FORM} className="size-[18px] accent-brand-600" />
                      </label>
                    )}
                    <span className="min-w-0">
                    <span className="font-semibold">{a.user.name}</span>
                    {a.contract_received_at && <span className="ml-2 text-xs text-mute">{kstDateTime(a.contract_received_at)} 받음</span>}
                    {job.contract_method === 'paper' && !a.contract_received_at && (
                      <Link href={`/print/contract/${job.id}?u=${a.user_id}`} className="ml-2 text-xs font-semibold text-brand-600">
                        출력
                      </Link>
                    )}
                    </span>
                  </span>
                  <form action={setContractReceived.bind(null, a.id, !a.contract_received_at)}>
                    <SubmitButton className={a.contract_received_at ? 'badge bg-emerald-50 text-emerald-700' : 'chip-primary h-8 px-3 text-xs'} pendingText="…">
                      {a.contract_received_at ? '받음 ✓' : '받음으로 표시'}
                    </SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <p className="hint">
            {job.audience === 'expert'
              ? '용역계약서는 일을 시작하기 전에 주고받아 주세요. 받은 계약서는 보관해 주세요.'
              : '근로계약서는 근무 시작 전에 줘야 해요(근로기준법 제17조). 받은 계약서는 3년 동안 보관해 주세요.'}
          </p>
        </section>
        {/* 고른 사람을 한 번에 '받음'으로 */}
        {pickRcv && (
          <PickBar formId={RCV_FORM} action={setContractReceivedSelected.bind(null, job.id)} label="선택 {n}명 받음으로" confirm="{n}명 받음으로 표시할까요?" short="받음" />
        )}
        </>
      )}
      {/* 모집 중: 확정자에게 서류는 아직 안 감 — 마감하면(또는 근무 전날 저녁) 자동으로 · 먼저 보내려면 '지금 보내기'
          보낼 때가 지났는데 아직 없으면(저녁 작업이 놓침) 주황으로 '서류가 아직 안 갔어요' */}
      {waitingDocs > 0 && (
        <div id="docs-waiting" className={`flex scroll-mt-24 items-center gap-3 rounded-xl px-3.5 py-2.5 ${due ? 'bg-amber-50 ring-1 ring-amber-200' : 'bg-bg'}`} data-docs-waiting={due ? 'late' : ''}>
          {/* 대시보드 '서류 아직 안 보냄'에서 오면 '지금 보내기'가 번쩍 */}
          <HashFlash id="docs-waiting" />
          <p className="min-w-0 flex-1 text-sm">
            {due ? (
              <>
                <b className="block font-semibold text-amber-900">확정 {waitingDocs}명 · 서류가 아직 안 갔어요</b>
                <span className="block text-xs text-amber-800">근무 전에 서명하게 지금 보내 주세요</span>
              </>
            ) : (
              <>
                {/* 360px에서 한 줄로 (예전 '서류는 모집 마감 때 보내요'는 '때 보내요'만 다음 줄로 떨어짐) — 정기 개선 2026-11-25 02:35 */}
                <b className="block font-semibold">확정 {waitingDocs}명 · 마감 때 서류가 가요</b>
                {/* 마감을 안 해도 저절로 가는 때를 날짜로 ('오늘 저녁 6시' · '11/26(목) 저녁 6시') — 360px에서 한 줄 (정기 개선 2026-11-25 02:35) */}
                <span className="block text-xs text-mute" data-docs-auto-at={autoAt ?? ''}>
                  늦어도 {autoAt ?? '근무 전날 저녁'}엔 가요
                </span>
              </>
            )}
          </p>
          <form action={issueDocsNow.bind(null, job.id)}>
            <SubmitButton className="btn-white btn-sm shrink-0 whitespace-nowrap" pendingText="보내는 중…" track="서류 지금 보내기">
              지금 보내기
            </SubmitButton>
          </form>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* 서명 진행: 숫자 아래 얇은 막대가 0에서 차오름 (다 받으면 ✓) */}
        <div className="min-w-0 flex-1 basis-40 space-y-1.5">
          <p className="text-sm text-sub">
            서명 완료 <b className="text-ink">{signedCount}</b> / {live.length}건
            {live.length > 0 && signedCount === live.length && <b className="ml-1 inline-block animate-pop text-emerald-600">✓ 모두</b>}
          </p>
          {live.length > 0 && (
            <div
              className="h-1.5 max-w-48 overflow-hidden rounded-full bg-line"
              role="progressbar"
              aria-label="서명 진행"
              aria-valuenow={Math.round((signedCount / live.length) * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              data-signed-bar={`${signedCount}/${live.length}`}
            >
              <div
                className={`h-full origin-left animate-grow rounded-full [animation-delay:0ms] [animation-duration:300ms] ${signedCount === live.length ? 'bg-emerald-500' : 'bg-brand-500'}`}
                style={{ transform: `scaleX(${signedCount / live.length})` }}
              />
            </div>
          )}
          {/* ✏️ 정기 개선 2026-12-26 04:35 (새로 추가): 지난번에 이 탭을 본 뒤 새로 서명한 서류 '+2건 새로 서명 · 이름' (이 휴대폰 기억 · 칩 0.25초 톡 · 막대 0.3초 · 움직임 줄이기면 글만) */}
          {live.length > 0 && (
            <SignedGain
              companyId={job.company_id}
              jobId={job.id}
              signed={live.filter((d) => d.status === 'signed').map((d) => ({ id: d.id, name: users.get(d.user_id)?.name ?? '' }))}
              total={live.length}
            />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {/* 이 공고의 서명 완료 서류를 한 PDF로 (인쇄·보관) · 전체 목록은 '서류' 메뉴 */}
          {signedCount > 0 && (
            <a href={`/admin/docs/pdf?job=${job.id}&status=signed`} download className="btn-white btn-sm" data-job-docs-pdf>
              서명 완료 {signedCount}건 PDF
            </a>
          )}
          <Link href={`/admin/jobs/${job.id}/edit#docs`} className="btn-white btn-sm">
            필요 서류 바꾸기
          </Link>
        </div>
      </div>
      {/* 서명 안 한 사람에게 연락: 누구에게(서명 안 한 n명)는 한 번만 쓰고 버튼은 짧게 · 마지막 앱 알림 때를 옆에 (같은 알림을 금방 또 보내지 않게) */}
      {unsigned.length > 0 && (
        <div id="unsigned" className="card scroll-mt-24 space-y-2.5 p-3.5" data-unsigned-tools>
          {/* 대시보드 '서명 안 함'으로 왔으면 '앱 알림' 버튼이 화면 가운데에서 번쩍 */}
          {/* 같은 화면에서 일괄 재서명 뒤 돌아왔을 때도 다시 번쩍 (안내 글이 바뀌면 새로 그림) */}
          <HashFlash key={flashKey} id="unsigned" />
          <p className="flex items-baseline justify-between gap-2 text-sm">
            <b className="shrink-0">
              서명 안 한 {unsigned.length}명
              {workedUnsigned > 0 && (
                <span className="inline-block animate-[pop_0.25s_var(--ease-spring)_both] font-bold text-rose-600" data-unsigned-worked>
                  &nbsp;· 일함 {workedUnsigned}
                </span>
              )}
            </b>
            {ago && (
              <span className={`min-w-0 truncate text-xs ${ago.recent ? 'font-semibold text-amber-700' : 'text-mute'} ${ago.when === '방금' ? 'inline-block animate-pop' : ''}`} data-last-nudge={ago.recent ? 'recent' : 'old'}>
                앱 알림 {ago.when} 보냄
              </span>
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <form action={nudgeWorkers.bind(null, job.id, 'sign', null)}>
              <ConfirmSubmit className="btn-soft btn-sm" confirmText={ago ? ago.confirm(unsigned.length) : `${unsigned.length}명에게 보낼까요?`}>
                앱 알림
              </ConfirmSubmit>
            </form>
            <GroupContact
              phones={unsigned.map((u) => users.get(u)?.phone)}
              label="문자"
              // 근무가 이미 시작됐으면 '근무 전에'가 아니라 '아직 서명 안 함'으로 (앱 알림과 같은 말 — 정기 개선 2026-11-23 14:35)
              body={`${smsHead(company, job.title)} ${job.start_date <= kstDate() ? '근로계약서 등 서류에 아직 서명하지 않았어요. 앱에서 서명해 주세요.' : '근무 전에 근로계약서 등 서류에 서명해 주세요.'}\n${origin}/me`}
              className="btn-white btn-sm"
              copyClassName="btn-white btn-sm"
            />
          </div>
          {/* ✏️ 정기 개선 2026-11-30 06:36: 5명까지는 누가 안 했는지 이름으로 · 누르면 바로 전화 (이미 일한 사람 먼저 · 빨간 테두리)
              하나씩 톡 0.25초 (앞에서부터 조금씩 늦게 · 움직임 줄이기면 없음) — 대시보드 '종료 안 누름' 전화 칩과 같은 모양 */}
          {unsigned.length <= 5 && (
            <div className="flex flex-wrap items-center gap-1.5" data-unsigned-call>
              {[...unsigned]
                .sort((a, b) => Number(worked.has(b)) - Number(worked.has(a)))
                .map((id, i) => {
                  const u = users.get(id)
                  return u?.phone ? (
                    <a
                      key={id}
                      href={`tel:${u.phone}`}
                      className={`chip animate-pop gap-1 py-1 text-xs [animation-duration:250ms] motion-reduce:animate-none ${worked.has(id) ? 'text-rose-700 ring-rose-200' : ''} ${addrSet.has(id) ? 'after:rounded-full after:bg-amber-100 after:px-1.5 after:text-[10px] after:font-bold after:text-amber-800 after:content-[attr(data-unsigned-call-addr)]' : ''}`}
                      style={{ animationDelay: `${i * 40}ms` }}
                      aria-label={`${u.name}에게 전화`}
                      data-unsigned-call-worked={worked.has(id) ? '' : undefined}
                      // ✏️ 정기 개선 2026-12-31 17:35 (새로 추가): 계약서 주소 칸이 빈 사람은 이름 뒤 작은 '주소' 표 (::after라 글자·전화 이름은 그대로 · className 끝 after: 묶음도 이때만 · 예전: 표 없음)
                      data-unsigned-call-addr={addrSet.has(id) ? '주소' : undefined}
                      title={addrSet.has(id) ? '계약서 주소 칸이 비어 있어요' : undefined}
                    >
                      <Icon name="phone" className="text-emerald-600" /> {u.name}
                    </a>
                  ) : null
                })}
            </div>
          )}
          {/* ✏️ 정기 개선 2026-12-31 17:35 (새로 추가): 계약서 서식에 {{주소}} 칸이 있는데 주소가 빈 사람 — 한 줄 + 주소 채우기 안내 문자
              이름은 위 전화 칩에 '주소' 표로 (5명까지 · 되풀이 안 함) · 칩이 없으면(6명 이상) 첫 이름 외 n명 · 톡 0.25초 (움직임 줄이기면 없음)
              근무자가 서류를 열면 '주소 채우고 돌아오기'가 떠요 (2026-12-31 16:35) · 서명할 때 그때 주소가 계약서에 들어감 */}
          {addrBlank.length > 0 && (
            <div
              className="flex animate-pop items-center gap-2 rounded-xl bg-amber-50 py-1.5 pr-1.5 pl-3 text-xs text-amber-900 ring-1 ring-amber-200/70 [animation-duration:250ms] motion-reduce:animate-none"
              data-unsigned-addr={addrBlank.length}
            >
              <span className="min-w-0 flex-1 truncate" title="근무자가 서류를 열면 ‘주소 채우고 돌아오기’가 떠요 · 서명할 때 주소가 계약서에 들어가요">
                <b>📍 계약서 주소 빈 사람 {addrBlank.length}명</b>
                {unsigned.length > 5 && users.get(addrBlank[0])?.name && (
                  <span data-unsigned-addr-names>
                    {' '}· {users.get(addrBlank[0])?.name}
                    {addrBlank.length > 1 ? ` 외 ${addrBlank.length - 1}명` : ''}
                  </span>
                )}
              </span>
              <GroupContact
                phones={addrBlank.map((u) => users.get(u)?.phone)}
                label="주소 안내 문자"
                body={`${smsHead(company, job.title)} 근로계약서에 주소가 들어가요. 앱 '내 정보'에서 주소를 채운 뒤 서명해 주세요.\n${origin}/me/profile#address`}
                copy={false}
                ack
                className="shrink-0 rounded-lg bg-white px-2.5 py-1 font-bold whitespace-nowrap text-amber-800 ring-1 ring-amber-200 transition active:scale-95 motion-reduce:transition-none"
              />
            </div>
          )}
        </div>
      )}
      {stale.length > 0 && (
        <div id="doc-stale" className="animate-slide-down scroll-mt-24 space-y-1 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200" data-doc-stale={stale.length}>
          {/* 서류 메뉴 '일정 바뀜 ›'으로 왔으면 이 칸으로 옮겨 번쩍 */}
          <HashFlash id="doc-stale" />
          <p className="font-bold">서명한 뒤 일정이 바뀐 서류 {stale.length}건</p>
          {staleRows.length > 0 && (
            <ul className="space-y-0.5 text-xs" data-doc-stale-changes>
              {staleRows.map((r) => (
                <li key={r.label} className="flex min-w-0 gap-1.5">
                  <span className="shrink-0 font-semibold">{r.label}</span>
                  <span className="min-w-0 truncate">
                    <s className="text-amber-700/70">{r.from}</s> → <b>{r.to}</b>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs break-keep">
            <span className="font-semibold">{staleNames.slice(0, 3).join(', ')}{staleNames.length > 3 ? ` 외 ${staleNames.length - 3}명` : ''}</span> · 서류에 들어간 내용이 바뀌었으면 {stale.length > 1 ? '한 번에 다시 받거나 표에서' : '표에서'} &lsquo;재서명&rsquo;을 눌러 주세요.
          </p>
          {/* 둘 이상이면 한 번에 (사람이 많을 때 하나씩 누르지 않게) — 정기 개선 2026-11-22 10:35 */}
          {stale.length > 1 && (
            <form action={rerequestDocs.bind(null, job.id, stale.map((d) => d.id))} className="pt-1" data-doc-stale-all>
              <ConfirmSubmit className="btn-white btn-sm w-full text-amber-800" confirmText={`${stale.length}건 모두 다시 받을까요?`}>
                바뀐 {stale.length}건 모두 재서명 요청
              </ConfirmSubmit>
            </form>
          )}
        </div>
      )}
      {cols.length === 0 ? (
        <Empty icon="📄" title="서명받을 서류가 없어요">
          <Link href={`/admin/jobs/${job.id}/edit#docs`} className="font-semibold text-brand-600" data-empty-next="docs">
            {contractNameOf(job.audience)} 등 서류 지정하기 →
          </Link>
        </Empty>
      ) : (
        <div className="card overflow-hidden p-0">
        <div className="fade-r overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>이름</th>
                {cols.map((c) => (
                  <th key={c.id}>{c.title}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {people.map((uid) => (
                <tr key={uid}>
                  <td className="font-semibold whitespace-nowrap">{users.get(uid)?.name}</td>
                  {cols.map((c) => {
                    const d = live.find((x) => x.user_id === uid && (x.template_id ?? x.title) === c.id)
                    if (!d) return <td key={c.id} className="text-xs text-mute">-</td>
                    return (
                      <td key={c.id} className="text-xs">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {d.status === 'signed' ? (
                            <Link href={`/docs/${d.id}`} className="badge bg-emerald-50 text-emerald-700">
                              서명 {kstDateTime(d.signed_at!)}
                            </Link>
                          ) : worked.has(uid) ? (
                            // 서명 전인데 이미 일함 (출근 기록 있음) → 빨갛게
                            <Link href={`/docs/${d.id}`} className="badge whitespace-nowrap bg-rose-50 text-rose-700" data-doc-worked>
                              서명 대기 · 일함
                            </Link>
                          ) : (
                            <Link href={`/docs/${d.id}`} className="badge bg-amber-50 text-amber-700">
                              서명 대기
                            </Link>
                          )}
                          {d.status === 'signed' && staleOf(d) && (
                            <span className="badge bg-amber-50 text-amber-700" title="서명한 뒤 일정 변경 알림을 보냈어요" data-doc-stale-cell>
                              일정 바뀜
                            </span>
                          )}
                          {d.status === 'signed' ? (
                            <form action={rerequestDoc.bind(null, d.id)}>
                              <ConfirmSubmit className={`text-xs font-semibold underline ${staleOf(d) ? 'text-amber-700' : 'text-sub'}`} confirmText="재서명 요청?">
                                재서명
                              </ConfirmSubmit>
                            </form>
                          ) : (
                            <form action={voidDoc.bind(null, d.id)}>
                              <ConfirmSubmit className="text-xs font-semibold text-sub underline" confirmText="요청 취소?">
                                취소
                              </ConfirmSubmit>
                            </form>
                          )}
                        </div>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </div>
      )}
      {voided.length > 0 && (
        <details className="text-sm text-sub">
          <summary className="cursor-pointer">무효 처리된 서류 {voided.length}건</summary>
          <ul className="mt-2 space-y-1">
            {voided.map((d) => (
              <li key={d.id}>
                <Link href={`/docs/${d.id}`} className="underline">
                  {users.get(d.user_id)?.name} · {d.title}
                </Link>{' '}
                {d.signed_at && `(서명 ${kstDateTime(d.signed_at)})`}
              </li>
            ))}
          </ul>
        </details>
      )}
      {/* 보관 안내: 한 줄로 · 자세한 건 접어 둠 (정기 개선 2026-11-22 02:35 · 예전 세 문장을 쉬운 말로) */}
      <details className="text-xs text-mute" data-docs-note>
        <summary className="tap cursor-pointer font-semibold">서명한 서류는 그때 내용 그대로 보관돼요</summary>
        <p className="mt-1 animate-[slide-down_0.25s_ease-out_both] break-keep">
          공고 조건이 바뀌었다면 &lsquo;재서명&rsquo;으로 이전 서류를 무효로 하고 새로 서명을 받아요. 근로계약서는 근로관계가 끝난 뒤 3년 동안 보관해야 해요.
        </p>
      </details>
    </div>
  )
}
