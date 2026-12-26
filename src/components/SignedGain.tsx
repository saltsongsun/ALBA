'use client'

// ✏️ 정기 개선 2026-12-26 04:35: 새 부품 — 공고 서류 탭 '서명 완료 n / m건' 아래에 지난번 본 뒤 새로 서명한 사람
import { useEffect, useState } from 'react'

/**
 * 공고 서류 탭: 이 휴대폰으로 지난번에 이 공고 서류 탭을 본 뒤 새로 서명한 서류가 있으면
 * 막대 아래 한 줄 '+2건 새로 서명 · 김하나 · 이둘 외 1명' (칩 0.25초 톡 · 줄 0.25초 올라옴)
 * 막대: 아직 차오르는 중이면 지난번 칸에서 지금 칸까지 0.3초 · 이미 다 찼으면 초록 테두리가 0.3초 한 번 퍼짐
 * 회사·공고마다 따로 기억 (이 휴대폰에만 · 서명한 서류 번호만 저장 — 이름·내용은 저장 안 함) · 처음 보는 공고는 기억만 하고 표시 없음
 * 움직임 줄이기면 톡·막대 움직임 없이 글만
 * 새로 서명한 게 없으면 아무것도 그리지 않음 (위 '서명 완료' 줄·막대 칸 간격과 모양은 예전 그대로) · 줄은 div (옆 p 개수 그대로)
 */
export default function SignedGain({
  companyId,
  jobId,
  signed,
  total,
}: {
  companyId: string
  jobId: string
  /** 이 공고에서 서명 끝난 서류 (무효 제외) — id와 서명한 사람 이름 */
  signed: { id: string; name: string }[]
  total: number
}) {
  const [gain, setGain] = useState<{ n: number; names: string[] } | null>(null)
  const idsKey = signed.map((d) => d.id).join(',')
  useEffect(() => {
    const ids = idsKey ? idsKey.split(',') : []
    const storeKey = `hw_docs_seen:${companyId}:${jobId}`
    let prev: string[] | null = null
    try {
      const v = localStorage.getItem(storeKey)
      prev = v === null ? null : v.split(',').filter(Boolean)
      localStorage.setItem(storeKey, ids.slice(0, 300).join(','))
    } catch {
      return
    }
    if (!prev) return
    const fresh = signed.filter((d) => !prev!.includes(d.id))
    if (!fresh.length) return
    const names = [...new Set(fresh.map((d) => d.name).filter(Boolean))]
    setGain({ n: fresh.length, names })
    // 막대 (서명 진행) — 한 화면에 하나뿐인 공고 서류 탭 막대
    const bar = document.querySelector<HTMLElement>('[data-signed-bar]')
    const fill = bar?.firstElementChild as HTMLElement | null | undefined
    if (!bar || !fill || total <= 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const before = Math.max(0, Math.min(1, (ids.length - fresh.length) / total))
    const now = Math.max(0, Math.min(1, ids.length / total))
    const running = fill.getAnimations().filter((a) => a.playState === 'running' || a.pending)
    if (running.length) {
      // 아직 0에서 차오르는 중: 지난번 칸부터 지금 칸까지 (0.3초)
      running.forEach((a) => a.cancel())
      fill.animate([{ transform: `scaleX(${before})` }, { transform: `scaleX(${now})` }], { duration: 300, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' })
    } else {
      // 이미 다 그려졌으면 되돌아가 보이지 않게 테두리만 한 번 (0.3초)
      bar.animate([{ boxShadow: '0 0 0 0 rgb(16 185 129 / 0.55)' }, { boxShadow: '0 0 0 5px rgb(16 185 129 / 0)' }], { duration: 300, easing: 'ease-out' })
    }
    // signed는 idsKey로 충분히 바뀜을 앎
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId, jobId, idsKey, total])
  if (!gain) return null
  const shown = gain.names.slice(0, 2)
  const more = gain.names.length - shown.length
  return (
    <div
      className="flex min-w-0 animate-[rise_0.25s_ease-out_both] items-center gap-1.5 text-xs text-emerald-700 motion-reduce:animate-none"
      data-signed-gain={gain.n}
      title="이 휴대폰으로 지난번에 서류 탭을 본 뒤 새로 서명했어요"
    >
      <b className="inline-block shrink-0 animate-pop whitespace-nowrap rounded-full bg-emerald-50 px-1.5 py-px font-bold [animation-duration:250ms] motion-reduce:animate-none">
        +{gain.n}건 새로 서명
      </b>
      {shown.length > 0 && (
        <span className="min-w-0 truncate font-semibold" data-signed-gain-names>
          {shown.join(' · ')}
          {more > 0 && ` 외 ${more}명`}
        </span>
      )}
    </div>
  )
}
