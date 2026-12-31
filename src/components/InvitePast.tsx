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
  /**
   * ✏️ 정기 개선 2027-01-01 06:35 (새로 추가): 같은 시간에 이미 '확정'된 근무 (이 회사 → 없으면 내가 함께 맡은 다른 회사 · 이 공고는 뺌)
   * all: 이 공고의 남은 날이 모두 겹침 · when: '1/2(토) 09:00~18:00' · title: 이 회사 공고 제목 (다른 회사는 null) · co: 다른 회사 짧은 이름 (이 회사면 null)
   */
  busy?: { all: boolean; when: string; title: string | null; co: string | null } | null
  /** ✏️ 정기 개선 2027-01-01 07:35 (새로 추가): 마지막 알림 뒤 근무자가 '🙅 이번엔 어려워요'로 답한 날 '오늘' / 'M/D' (이 회사·이 공고 · 없으면 답 없음) */
  declined?: string | null
}

/** 예전에 일한 근무자를 골라 새 공고 모집을 앱 알림·단체 문자로 (노쇼 없는 사람을 기본으로 고름) */
export default function InvitePast({ jobId, jobTitle, company = '', link, workers }: { jobId: string; jobTitle: string; company?: string; link: string; workers: PastWorker[] }) {
  const [state, action] = useActionState(inviteToJob.bind(null, jobId), null)
  const [onlyReliable, setOnlyReliable] = useState(true)
  // ✏️ 정기 개선 2027-01-01 04:35: 이 공고를 이미 알린 사람은 처음 고를 때 뺌 (두 번 알리지 않게 · 직접 체크하면 다시 보낼 수 있음) — 예전: workers.filter((w) => w.noShow === 0 && !w.dismissed)
  // ✏️ 정기 개선 2027-01-01 06:35: 같은 시간에 이미 확정돼 남은 날이 모두 겹치는 사람도 처음엔 뺌 (올 수 없으니까 · 직접 체크하면 보낼 수 있음) — 예전: … && !w.invited).map((w) => w.id)))
  // ✏️ 정기 개선 2027-01-01 07:35: '이번엔 어려워요'로 답한 사람도 처음엔 뺌 (직접 체크하면 다시 보낼 수 있음) — 예전: … && !w.invited && !w.busy?.all).map((w) => w.id)))
  const [picked, setPicked] = useState(() => new Set(workers.filter((w) => w.noShow === 0 && !w.dismissed && !w.invited && !w.busy?.all && !w.declined).map((w) => w.id)))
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
  // ✏️ 정기 개선 2027-01-01 07:35: '이번엔 어려워요'로 답한 사람은 아래 따로 셈 (겹쳐 세지 않음) — 예전: … w.invited && w.noShow === 0 && !w.dismissed && !sentNow.has(w.id)).length
  const skipped = workers.filter((w) => w.invited && !w.declined && w.noShow === 0 && !w.dismissed && !sentNow.has(w.id)).length
  // ✏️ 정기 개선 2027-01-01 07:35 — 새로 추가: '이번엔 어려워요'라고 답해서 뺀 사람 수
  const declinedSkipped = workers.filter((w) => w.declined && w.noShow === 0 && !w.dismissed && !sentNow.has(w.id)).length
  // ✏️ 정기 개선 2027-01-01 06:35 — 새로 추가: 같은 시간 확정이라 뺀 사람 수 (이미 알린 사람은 위 줄에서 셈 · 겹쳐 세지 않음)
  const busySkipped = workers.filter((w) => w.busy?.all && !w.invited && w.noShow === 0 && !w.dismissed && !sentNow.has(w.id)).length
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
      {/* ✏️ 정기 개선 2027-01-01 06:35 — 새로 추가: 같은 시간에 이미 확정된 사람도 뺐다는 한 줄 (위 줄 글은 그대로) */}
      {busySkipped > 0 && (
        <p className="text-xs text-mute" data-busy-note>
          ⛔ 같은 시간에 이미 확정된 {busySkipped}명도 뺐어요
        </p>
      )}
      {/* ✏️ 정기 개선 2027-01-01 07:35 — 새로 추가: 근무자가 '이번엔 어려워요'로 답해서 뺐다는 한 줄 */}
      {declinedSkipped > 0 && (
        <p className="text-xs text-mute" data-declined-note>
          🙅 이번엔 어렵다고 답한 {declinedSkipped}명도 뺐어요
        </p>
      )}
      <ul className="max-h-80 divide-y divide-line overflow-y-auto rounded-xl ring-1 ring-line">
        {shown.map((w) => (
          // ✏️ 정기 개선 2027-01-01 06:35: 고른 줄은 옅은 파란 바탕 (0.15초 · 움직임 줄이기면 바로) — 예전: <li key={w.id}>
          <li key={w.id} className="transition-colors duration-150 motion-reduce:transition-none has-checked:bg-brand-50">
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
                ) : w.declined ? (
                  // ✏️ 정기 개선 2027-01-01 07:35 — 새로 추가: 알림에 '이번엔 어려워요'로 답함 (회색 · 톡 0.25초 · 움직임 줄이기면 없음)
                  <span className="self-start rounded-full bg-bg px-1.5 text-[11px] font-semibold leading-4 whitespace-nowrap text-sub ring-1 ring-line animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none" data-declined={w.declined} title={`이 공고 모집 알림에 ${w.declined === '오늘' ? '오늘' : w.declined + '에'} '이번엔 어려워요'라고 답했어요`}>
                    🙅 {w.declined} 어려움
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
            {/* ✏️ 정기 개선 2027-01-01 06:35 — 새로 추가: 같은 시간 확정 줄 (줄 전체 폭 · 이름 칸 아래에 맞춤 · 한 줄 말줄임 + 전체 글은 title)
                  이 회사: 빨강 '⛔ 같은 시간 확정 · 날짜 시간 · 공고' / 내 다른 회사: 주황 '⚠ 둘째 확정과 겹침 · 날짜 시간' / 일부 날만 겹치면 앞에 '일부 날' · 톡 0.25초 (움직임 줄이기면 없음) */}
            {w.busy && (() => {
              const b = w.busy
              const text = `${b.all ? '' : '일부 날 '}${b.co ? `${b.co} 확정과 겹침` : '같은 시간 확정'} · ${b.when}${b.title ? ` · ${b.title}` : ''}`
              return (
                <p
                  className={`-mt-1.5 truncate pr-3 pb-2 pl-[88px] text-xs font-semibold animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none ${b.co || !b.all ? 'text-amber-700' : 'text-rose-600'}`}
                  data-busy={b.all ? 'all' : 'some'}
                  data-busy-co={b.co ? '' : undefined}
                  title={`${text}${b.all ? ' — 이 공고 날짜에 올 수 없어 처음엔 체크를 뺐어요' : ''}`}
                >
                  {b.co || !b.all ? '⚠ ' : '⛔ '}
                  {text}
                </p>
              )
            })()}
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
            {/* ✏️ 정기 개선 2027-01-01 06:35: 고른 사람 수가 바뀌면 숫자만 톡 (글은 그대로) — 예전: 앱으로 알리기 ({chosen.length}명) */}
            {/* 버튼이 flex라 글을 한 span으로 묶어 글자가 띄어지지 않게 (innerText 그대로) */}
            <span>앱으로 알리기 (<CountPop n={chosen.length} />명)</span>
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

/** ✏️ 정기 개선 2027-01-01 06:35 — 새로 추가: 숫자가 바뀔 때만 톡 0.2초 (처음 그릴 때는 안 함 · 움직임 줄이기면 없음) */
function CountPop({ n }: { n: number }) {
  const first = useRef(true)
  const [k, setK] = useState(0)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    setK((x) => x + 1)
  }, [n])
  return (
    <span key={k} className={k ? 'inline-block animate-[pop_0.2s_var(--ease-spring)_both] motion-reduce:animate-none' : undefined} data-count-pop={k || undefined}>
      {n}
    </span>
  )
}
