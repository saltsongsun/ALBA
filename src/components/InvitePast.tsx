'use client'

import { smsHead } from '@/lib/format'
// ✏️ 정기 개선 2027-01-01 04:35: useEffect·useRef 추가 (보낸 사람 '✓ 방금 알림') — 예전: import { useActionState, useMemo, useState } from 'react'
import { useActionState, useEffect, useMemo, useRef, useState } from 'react'
import { inviteToJob } from '@/app/actions/chat'
import Avatar from './Avatar'
import Fold from './Fold'
import LevelBadge from './LevelBadge'
import type { WorkScore } from '@/lib/workScore' // ✏️ 사용자 요청 2027-01-01: 성실 점수 모양 (새로 추가)
import { GroupContact } from './GroupContact'
import { FormMessage, keepInputs, SubmitButton } from './ui'

export type PastWorker = {
  id: string
  name: string
  phone: string
  photo_at: string | null
  days: number
  late: number
  noShow: number
  dismissed?: number
  avg: number | null
  /** 병아리 레벨 (이 회사 기록으로 셈 · 전문가는 없음) */
  // ✏️ 사용자 요청 2027-01-01 (점수 넣어 레벨 고도화): 성실 점수도 (예전: lv?: { level: number; stage: { name: string } } | null)
  lv?: { level: number; stage: { name: string }; score?: WorkScore | null } | null
  /** ✏️ 정기 개선 2027-01-01 04:35 (새로 추가): 이 공고를 이미 앱으로 알린 날 '오늘' / 'M/D' (없으면 아직 안 알림) */
  invited?: string | null
}

/** 예전에 일한 근무자를 골라 새 공고 모집을 앱 알림·단체 문자로 (노쇼 없는 사람을 기본으로 고름) */
export default function InvitePast({ jobId, jobTitle, company = '', link, workers }: { jobId: string; jobTitle: string; company?: string; link: string; workers: PastWorker[] }) {
  const [state, action] = useActionState(inviteToJob.bind(null, jobId), null)
  const [onlyReliable, setOnlyReliable] = useState(true)
  // ✏️ 정기 개선 2027-01-01 04:35: 이 공고를 이미 알린 사람은 처음 고를 때 뺌 (두 번 알리지 않게 · 직접 체크하면 다시 보낼 수 있음) — 예전: workers.filter((w) => w.noShow === 0 && !w.dismissed)
  const [picked, setPicked] = useState(() => new Set(workers.filter((w) => w.noShow === 0 && !w.dismissed && !w.invited).map((w) => w.id)))
  // ✏️ 정기 개선 2027-01-01 04:35 — 새로 추가: 앱으로 알리기가 끝나면 보낸 사람 줄에 '✓ 방금 알림' (톡 0.25초) + 체크 풀기
  const sending = useRef<string[]>([])
  const [sentNow, setSentNow] = useState<Set<string>>(() => new Set())
  useEffect(() => {
    // 서버가 실제로 보낸 사람만 (이 회사 근무자가 아니거나 이미 지원한 사람은 서버가 뺌)
    const ids = state?.sent ? sending.current.filter((id) => state.sent!.includes(id)) : sending.current
    if (!state?.ok || !ids.length) return
    sending.current = []
    setSentNow((s) => new Set([...s, ...ids]))
    setPicked((s) => new Set([...s].filter((id) => !ids.includes(id))))
  }, [state])
  // 방금 보낸 사람은 '이미 알린' 수에 넣지 않음 (그 줄은 '✓ 방금 알림'으로 보임)
  const skipped = workers.filter((w) => w.invited && w.noShow === 0 && !w.dismissed && !sentNow.has(w.id)).length
  const reliable = workers.filter((w) => w.noShow === 0 && !w.dismissed).length
  const shown = useMemo(() => workers.filter((w) => !onlyReliable || (w.noShow === 0 && !w.dismissed)), [workers, onlyReliable])
  const chosen = shown.filter((w) => picked.has(w.id))
  const toggle = (id: string) =>
    setPicked((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const allOn = chosen.length === shown.length

  return (
    <Fold title="📣 이전 근무자에게 모집 알리기" summary={`근무한 적 있는 ${workers.length}명 · 노쇼 없는 ${reliable}명`}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" className="size-5 accent-brand-600" checked={onlyReliable} onChange={(e) => setOnlyReliable(e.target.checked)} />
          노쇼 없는 사람만
        </label>
        <button
          type="button"
          className="font-semibold text-brand-600"
          onClick={() => setPicked((s) => (allOn ? new Set([...s].filter((id) => !shown.some((w) => w.id === id))) : new Set([...s, ...shown.map((w) => w.id)])))}
        >
          {allOn ? '모두 해제' : '모두 선택'}
        </button>
      </div>
      {/* ✏️ 정기 개선 2027-01-01 04:35 — 새로 추가: 이미 알린 사람은 빼고 골랐다는 한 줄 */}
      {skipped > 0 && (
        <p className="text-xs text-mute" data-invited-note>
          📣 이 공고를 이미 알린 {skipped}명은 빼고 골랐어요
        </p>
      )}
      <ul className="max-h-80 divide-y divide-line overflow-y-auto rounded-xl ring-1 ring-line">
        {shown.map((w) => (
          <li key={w.id}>
            <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5">
              <input type="checkbox" className="size-5 shrink-0 accent-brand-600" checked={picked.has(w.id)} onChange={() => toggle(w.id)} />
              <Avatar id={w.id} name={w.name} photoAt={w.photo_at} size="sm" zoom={false} />
              {/* ✏️ 정기 개선 2027-01-01 04:35: 이름 줄 아래에 알림 칩을 두려고 감싸는 span 새로 추가 (이름·레벨 줄은 그대로) */}
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex min-w-0 flex-1 items-center gap-1.5">
                  <span className="min-w-0 truncate font-semibold">{w.name}</span>
                  <LevelBadge x={w.lv} />
                </span>
                {/* ✏️ 정기 개선 2027-01-01 04:35 — 새로 추가: 방금 보냄(초록 · 톡 0.25초) / 전에 알림(회색 '📣 12/30 알림') */}
                {sentNow.has(w.id) ? (
                  <span className="self-start rounded-full bg-emerald-50 px-1.5 text-[11px] font-semibold leading-4 whitespace-nowrap text-emerald-700 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none" data-invited="now">
                    ✓ 방금 알림
                  </span>
                ) : w.invited ? (
                  <span className="self-start rounded-full bg-bg px-1.5 text-[11px] font-semibold leading-4 whitespace-nowrap text-mute ring-1 ring-line" data-invited={w.invited} title={`이 공고 모집을 ${w.invited === '오늘' ? '오늘' : w.invited + '에'} 앱으로 알렸어요`}>
                    📣 {w.invited} 알림
                  </span>
                ) : null}
              </span>
              <span className="shrink-0 text-xs text-mute">
                근무 {w.days}일{w.avg != null && ` · ★${w.avg.toFixed(1)}`}
                {w.late > 0 && ` · 지각 ${w.late}`}
                {w.noShow > 0 && <b className="text-rose-600"> · 노쇼 {w.noShow}</b>}
                {!!w.dismissed && <b className="text-rose-600"> · 귀가 조치 {w.dismissed}</b>}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {/* ✏️ 정기 개선 2027-01-01 04:35: onSubmit 추가 (보내는 사람 기억 → '✓ 방금 알림') — 예전: <form action={action} onReset={keepInputs} className="space-y-2"> */}
      <form
        action={action}
        onReset={keepInputs}
        onSubmit={() => {
          sending.current = chosen.map((w) => w.id)
        }}
        className="space-y-2"
      >
        {chosen.map((w) => (
          <input key={w.id} type="hidden" name="uid" value={w.id} />
        ))}
        <FormMessage state={state} />
        <div className="flex flex-wrap gap-2">
          <SubmitButton className="btn-primary btn-sm" pendingText="보내는 중…">
            앱으로 알리기 ({chosen.length}명)
          </SubmitButton>
          <GroupContact
            copy={false}
            className="btn-soft btn-sm"
            phones={chosen.map((w) => w.phone)}
            label={`문자로 보내기 (${chosen.length}명)`}
            body={`${smsHead(company, jobTitle)} 새 모집이 열렸어요! 지원하기: ${link}`}
          />
        </div>
      </form>
      <p className="hint">앱 알림은 근무자 &lsquo;문의&rsquo;에 공고 링크와 함께 들어가요. 이미 지원한 사람은 빼고 보내요.</p>
    </Fold>
  )
}
