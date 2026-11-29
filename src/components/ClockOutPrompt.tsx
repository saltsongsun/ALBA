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
}: {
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
  useEffect(() => {
    try {
      const at = Number(sessionStorage.getItem(LATER) ?? 0)
      // ✏️ 정기 개선 2026-11-29 08:36: '나중에' 뒤에 담당자가 새로 근무 종료 버튼을 보냈으면 다시 보임
      setLater(Date.now() - at < 20 * 60_000 && !(askedIso && Date.parse(askedIso) > at))
    } catch {
      setLater(false)
    }
  }, [askedIso])
  if (later || path === '/me') return null
  const hide = () => {
    try {
      sessionStorage.setItem(LATER, String(Date.now()))
    } catch {}
    setLater(true)
  }
  return (
    // 화면 맨 위 (내용을 가리지 않게 — 아래에 띄우면 화면 아래쪽 버튼을 덮었음)
    // ✏️ 정기 개선 2026-11-29 08:36: 담당자가 기다리면 테두리를 조금 더 진하게 (색 바뀜 0.2초)
    <div data-clockout-prompt className={`no-print animate-slide-up mb-4 space-y-2 rounded-2xl bg-rose-50 p-3 pl-4 ring-1 transition-shadow duration-200 ${askedAt ? 'ring-rose-300' : 'ring-rose-200'}`}>
      <div className="min-w-0">
        <p className="text-[14px] font-bold text-rose-700">⏰ 종료 시각({endText})이 지났어요</p>
        <p className="truncate text-[13px] text-rose-900/80">일이 끝났으면 근무 종료를 눌러 주세요 · {title}</p>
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
}
