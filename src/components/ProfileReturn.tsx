'use client'

// ✏️ 정기 개선 2026-12-07 11:35: 새 파일 — 공고의 '급여 계좌를 등록해 주세요'로 내 정보에 온 근무자: 계좌를 저장하면 화면 위에 '✓ 급여 계좌 등록 끝 · 공고로 →' (예전: 저장 뒤 지원한 공고로 돌아갈 길을 직접 찾아야 했음)
import Link from 'next/link'
import { useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'

const noSubscribe = () => () => {}

/**
 * 계좌 칸은 화면 아래쪽이라, 저장한 자리에서도 보이게 머리글 바로 아래에 띄움 (0.25초 내려옴 · 움직임 줄이기면 바로).
 * 누르면 그 공고로 (?acct=1 → 공고 화면의 계좌 안내 자리에 '✓ 등록됨' 한 줄). × 로 닫을 수 있음.
 * 화면 전환 효과(transform) 안에서는 fixed가 그 상자 기준이 되므로 body에 붙임
 */
// ✏️ 정기 개선 2026-12-31 16:35: href·go 추가 (서류 화면에서 주소 채우러 온 경우 '서류로 →' · 안 주면 예전과 같게 공고로)
// (예전: export default function ProfileReturn({ jobId, title, label }: { jobId: string; title: string; label: string }) {)
export default function ProfileReturn({ jobId, title, label, href, go }: { jobId: string; title: string; label: string; href?: string; go?: string }) {
  const client = useSyncExternalStore(noSubscribe, () => true, () => false)
  const [closed, setClosed] = useState(false)
  if (!client || closed) return null
  return createPortal(
    <div data-vv="pin" className="no-print pointer-events-none fixed inset-x-0 top-[calc(3.5rem+env(safe-area-inset-top)+10px)] z-30 px-3">
      <div
        role="status"
        className="pointer-events-auto mx-auto flex max-w-md animate-slide-down items-center gap-1 rounded-2xl bg-emerald-600 py-1 pr-1 pl-3 text-white shadow-lg shadow-emerald-600/25 [animation-duration:250ms] motion-reduce:animate-none"
        data-profile-return="done"
      >
        {/* ✏️ 정기 개선 2026-12-31 16:35: href가 있으면 그곳으로 (예전: 늘 `/jobs/${jobId}?acct=1`) */}
        <Link href={href ?? `/jobs/${jobId}?acct=1`} className="flex min-w-0 flex-1 items-center gap-2.5 py-1.5 transition active:scale-[0.98]" data-profile-return-go>
          <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-white/20 text-sm font-bold">
            ✓
          </span>
          <span className="min-w-0 flex-1">
            <b className="block truncate text-sm">{label} 등록 끝</b>
            <span className="block truncate text-xs text-white/85">{title}</span>
          </span>
          {/* ✏️ 정기 개선 2026-12-31 16:35: go 글자가 있으면 그것 (예전: 늘 '공고로 →') */}
          <span className="shrink-0 text-sm font-bold whitespace-nowrap">{go ?? '공고로 →'}</span>
        </Link>
        <button type="button" onClick={() => setClosed(true)} aria-label="닫기" className="grid size-9 shrink-0 place-items-center rounded-xl text-lg text-white/80 transition active:scale-90" data-profile-return-close>
          ×
        </button>
      </div>
    </div>,
    document.body,
  )
}
