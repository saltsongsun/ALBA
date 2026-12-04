'use client'

// ✏️ 정기 개선 2026-12-04 07:36: 새 파일 — 관리자 홈 '해피워크 시작하기'에서 방금 끝낸 단계를 알려 줌
import { useEffect } from 'react'

/**
 * 관리자 홈 '해피워크 시작하기': 지난번에 이 휴대폰으로 본 뒤 새로 끝난 단계(회사 정보 · 첫 공고 · 관리자 초대)만
 * ✓ 동그라미가 0.25초 톡 · 그 줄이 잠깐 연한 초록 · '완료' → '방금 완료' (한 번만 — 다음에 열면 그냥 '완료')
 * 회사마다 따로 기억 (이 휴대폰에만 · 회사 자료는 저장하지 않고 단계 이름만) · 처음 보는 회사는 기억만 하고 표시 없음
 * 움직임 줄이기면 톡 없이 색과 글만
 */
export default function StartDonePop({ companyId, done }: { companyId: string; done: string[] }) {
  const doneKey = done.join(',')
  useEffect(() => {
    const now = doneKey ? doneKey.split(',') : []
    const storeKey = `hw_start_done:${companyId}`
    let prev: string[] | null = null
    try {
      const v = localStorage.getItem(storeKey)
      prev = v === null ? null : v.split(',').filter(Boolean)
      localStorage.setItem(storeKey, doneKey)
    } catch {
      return
    }
    if (!prev) return
    const fresh = now.filter((k) => !prev!.includes(k))
    if (!fresh.length) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timers: ReturnType<typeof setTimeout>[] = []
    for (const k of fresh) {
      const li = document.querySelector<HTMLElement>(`[data-step-key="${k}"]`)
      if (!li) continue
      li.setAttribute('data-step-fresh', '')
      const desc = li.querySelector<HTMLElement>('[data-step-desc]')
      if (desc) desc.textContent = '방금 완료'
      if (!reduce) li.querySelector<HTMLElement>('[data-step-check]')?.classList.add('animate-pop', '[animation-duration:250ms]')
      const row = li.querySelector<HTMLElement>('a')
      if (row) {
        // 양옆으로 8px 넓혀 둥글게 (-mx-2 + px-2라 글자 자리는 그대로 · '지금 하기' 줄과 같은 모양)
        const tint = ['bg-emerald-50', '-mx-2', 'px-2', 'rounded-xl']
        row.classList.add(...tint)
        timers.push(setTimeout(() => row.classList.remove(...tint), 1200))
      }
    }
    return () => timers.forEach(clearTimeout)
  }, [companyId, doneKey])
  return null
}
