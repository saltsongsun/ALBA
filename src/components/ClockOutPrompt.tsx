'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

const LATER = 'clockout-prompt-later'

/**
 * 예정 종료 시각이 지났는데 아직 '근무 중'이면, 어느 화면에서든 맨 위에 '근무 종료를 눌러 주세요' (누르면 내 근무의 근무 종료 버튼으로).
 * 사용자 요청 2026-11-06 "근무종료 안누르고 가는 사람들이 있어서 근무종료 누르게 해줘".
 * 내 근무 화면에는 근무 종료 버튼과 안내가 이미 있어 숨김 · '나중에'를 누르면 이 창(탭)에서 20분 동안 숨김
 */
export default function ClockOutPrompt({
  endText,
  title,
  askedAt = null,
  askedIso = null,
  changeAsk = null,
  jobId = null,
  endOpen = false,
}: {
  /**
   * ✏️ 정기 개선 2026-12-29 17:35 (새로 추가): '행사 끝날 때까지' 공고 — 늦은 게 아니라 끝나는 시간을 몰랐던 것
   * 빨간 상자 첫 줄 '종료 시각(18:00)이 지났어요' → '예정 종료(18:00)가 지났어요' · 둘째 줄 '일이 끝났으면' → '행사가 끝났으면' (나머지·버튼은 그대로)
   */
  endOpen?: boolean
  /**
   * ✏️ 정기 개선 2026-12-24 12:35 (새로 추가): 이 안내가 가리키는 공고 — 상자에 data-clockout-job으로 붙임
   * 홈의 '오늘 근무' 카드가 같은 근무의 종료 안내를 이미 크게 보여 주면, 홈이 이 상자를 숨김 (같은 말이 두 번 안 보이게 · 다른 화면은 그대로)
   */
  jobId?: string | null
  /**
   * ✏️ 정기 개선 2026-12-12 21:35 (새로 추가): 담당자가 이 근무시간을 바꿔 내 답을 기다리면 바뀌는 시간 ('18:30까지로')
   * '근무 종료를 눌러 주세요' 대신 '변경 동의를 기다려요' + 버튼 '변경 답하러 가기' (내 근무의 변경 카드로) · 색은 주황 (재촉이 아니라 답할 일)
   */
  changeAsk?: string | null
  endText: string
  title: string
  /** ✏️ 정기 개선 2026-11-29 08:36: 담당자가 '근무 종료 버튼'을 보낸 시각 (HH:MM · 출근한 뒤 이 공고 안내만) */
  askedAt?: string | null
  /** 그 안내의 시각(ISO) — '나중에'를 누른 뒤에 새로 왔으면 숨김을 풀고 다시 보여 줌 */
  askedIso?: string | null
}) {
  const path = usePathname()
  // 처음엔 숨겨 두고 (저장값을 읽은 뒤 보여서 깜빡이지 않게)
  const [later, setLater] = useState(true)
  // ✏️ 정기 개선 2026-12-11 21:35: '나중에' 뒤의 짧은 한 줄 (보임 → 접히는 중 → 없음)
  const [note, setNote] = useState<false | 'show' | 'leaving'>(false)
  useEffect(() => {
    if (note !== 'show') return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const t1 = setTimeout(() => (reduce ? setNote(false) : setNote('leaving')), 2600)
    return () => clearTimeout(t1)
  }, [note])
  useEffect(() => {
    if (note !== 'leaving') return
    const t2 = setTimeout(() => setNote(false), 250)
    return () => clearTimeout(t2)
  }, [note])
  // 되돌리기: 숨김 기록을 지우고 안내를 다시 보여 줌
  const undo = () => {
    try {
      sessionStorage.removeItem(LATER)
    } catch {}
    setNote(false)
    setLater(false)
  }
  useEffect(() => {
    try {
      const at = Number(sessionStorage.getItem(LATER) ?? 0)
      // ✏️ 정기 개선 2026-11-29 08:36: '나중에' 뒤에 담당자가 새로 근무 종료 버튼을 보냈으면 다시 보임
      setLater(Date.now() - at < 20 * 60_000 && !(askedIso && Date.parse(askedIso) > at))
    } catch {
      setLater(false)
    }
  }, [askedIso])
  // ✏️ 정기 개선 2026-12-11 21:35: '나중에'를 누르면 그 자리에 짧은 한 줄 '20분 뒤에 다시 알려 드려요 · 되돌리기' (2.6초 뒤 접히며 사라짐)
  //   잘못 눌러 숨겼을 때 바로 되돌릴 수 있게 · 언제 다시 뜨는지 알게 (숨기는 규칙·시간은 그대로)
  //   예전: if (later || path === '/me') return null
  if (path === '/me') return null
  if (later) return note ? <LaterNote leaving={note === 'leaving'} onUndo={undo} /> : null
  const hide = () => {
    try {
      sessionStorage.setItem(LATER, String(Date.now()))
    } catch {}
    setLater(true)
    // ✏️ 정기 개선 2026-12-11 21:35: 숨긴 뒤 한 줄 (새로 추가)
    setNote('show')
  }
  return (
    // 화면 맨 위 (내용을 가리지 않게 — 아래에 띄우면 화면 아래쪽 버튼을 덮었음)
    // ✏️ 정기 개선 2026-11-29 08:36: 담당자가 기다리면 테두리를 조금 더 진하게 (색 바뀜 0.2초)
    // ✏️ 정기 개선 2026-12-12 21:35: 변경 답을 기다리면 주황 상자 + 다른 말 (예전: 늘 빨간 상자 '종료 시각이 지났어요 · 일이 끝났으면 근무 종료를 눌러 주세요')
    // 담당자가 근무 종료 버튼을 따로 보냈으면(askedAt) 그 말이 먼저라 예전 빨간 안내 그대로
    changeAsk && !askedAt ? (
      // ✏️ 정기 개선 2026-12-24 12:35: data-clockout-job 더함 (예전: data-clockout-prompt data-clockout-change만)
      <div data-clockout-prompt data-clockout-change data-clockout-job={jobId ?? undefined} className="no-print animate-slide-up mb-4 space-y-2 rounded-2xl bg-amber-50 p-3 pl-4 ring-1 ring-amber-200">
        <div className="min-w-0">
          <p className="text-[14px] font-bold text-amber-900">⏰ 원래 종료 시각({endText})이 지났어요</p>
          <p className="truncate text-[13px] text-amber-900/80">변경 동의를 기다려요 · {changeAsk} 바꿀지 답해 주세요 · {title}</p>
        </div>
        <div className="flex gap-2">
          <Link href="/me#shift-ask" data-track="변경 답하러 가기" className="btn-sm btn flex-1 bg-amber-500 text-white hover:bg-amber-600">
            변경 답하러 가기
          </Link>
          <button type="button" onClick={hide} className="btn-sm btn shrink-0 bg-white text-sub ring-1 ring-amber-200">
            나중에
          </button>
        </div>
      </div>
    ) : (
    // ✏️ 정기 개선 2026-12-24 12:35: data-clockout-job 더함 (예전: data-clockout-prompt만)
    <div data-clockout-prompt data-clockout-job={jobId ?? undefined} className={`no-print animate-slide-up mb-4 space-y-2 rounded-2xl bg-rose-50 p-3 pl-4 ring-1 transition-shadow duration-200 ${askedAt ? 'ring-rose-300' : 'ring-rose-200'}`}>
      <div className="min-w-0">
        {/* ✏️ 정기 개선 2026-12-29 17:35: '행사 끝날 때까지' 공고면 '예정 종료'·'행사가' (예전: 늘 '종료 시각(…)이 지났어요' · '일이 끝났으면') */}
        <p className="text-[14px] font-bold text-rose-700" data-clockout-end-open={endOpen ? '' : undefined}>
          {endOpen ? `⏰ 예정 종료(${endText})가 지났어요` : `⏰ 종료 시각(${endText})이 지났어요`}
        </p>
        <p className="truncate text-[13px] text-rose-900/80">{endOpen ? '행사가' : '일이'} 끝났으면 근무 종료를 눌러 주세요 · {title}</p>
        {/* ✏️ 정기 개선 2026-11-29 08:36: 담당자가 근무 종료 버튼을 보냈으면 그 시각 (내 근무 화면 안내와 같은 말 · 0.25초 톡 · 움직임 줄이기면 없음) */}
        {askedAt && (
          <p className="mt-0.5 animate-pop text-[13px] font-bold text-rose-700 [animation-duration:250ms] motion-reduce:animate-none" data-clockout-asked>
            담당자가 근무 종료를 기다려요 · {askedAt}
          </p>
        )}
      </div>
      <div className="flex gap-2">
        <Link href="/me#clock" data-track="근무 종료하러 가기" className="btn-sm btn flex-1 bg-rose-500 text-white hover:bg-rose-600">
          근무 종료하러 가기
        </Link>
        <button type="button" onClick={hide} className="btn-sm btn shrink-0 bg-white text-sub ring-1 ring-rose-200">
          나중에
        </button>
      </div>
    </div>
    )
  )
}

/**
 * ✏️ 정기 개선 2026-12-11 21:35: '나중에'를 누른 뒤 안내 자리에 남는 한 줄 (새 부품)
 * 0.2초 톡 나타났다가 2.6초 뒤 0.25초 동안 접히며 사라짐 · 움직임 줄이기면 그냥 나타났다 사라짐
 * '되돌리기'를 누르면 안내가 바로 다시 보임 (잘못 눌렀을 때)
 */
function LaterNote({ leaving, onUndo }: { leaving: boolean; onUndo: () => void }) {
  return (
    <div
      className={`no-print grid transition-[grid-template-rows,opacity,margin] duration-[250ms] ease-out motion-reduce:transition-none ${leaving ? 'mb-0 grid-rows-[0fr] opacity-0' : 'mb-4 grid-rows-[1fr] opacity-100'}`}
      data-clockout-later-note={leaving ? 'leaving' : ''}
    >
      {/* 접힐 때 넘친 부분 숨김 — 테두리는 안쪽(ring-inset)이라 안 잘림 */}
      <div className="min-h-0 overflow-hidden">
        <p
          role="status"
          className="flex w-fit max-w-full animate-pop items-center gap-2 rounded-full bg-rose-50 py-1 pr-1 pl-3 text-[13px] font-semibold text-rose-700 ring-1 ring-rose-200 ring-inset [animation-duration:200ms] motion-reduce:animate-none"
        >
          <span className="truncate">⏰ 20분 뒤에 다시 알려 드려요</span>
          <button type="button" onClick={onUndo} className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-rose-600 ring-1 ring-rose-200 transition active:scale-95" data-clockout-undo>
            되돌리기
          </button>
        </p>
      </div>
    </div>
  )
}
