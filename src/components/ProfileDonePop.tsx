'use client'

// ✏️ 정기 개선 2026-12-07 08:35: 새 파일 — 내 정보 '정보 채우기'에서 방금 채운 칸을 알려 줌 (예전: 채워도 막대만 그대로 · 다 채우면 칸이 말없이 사라짐)
import { useEffect, useState } from 'react'

/**
 * 내 정보 '정보 채우기': 지난번에 이 휴대폰으로 본 뒤 새로 채운 항목만 알려 줌 (한 번만 — 다음에 열면 그냥 보통 화면)
 * - 아직 다 안 채웠으면: 막대에서 방금 찬 칸이 잠깐 초록(1.2초) + 제목 아래 '✓ 방금 채웠어요 · 급여 계좌' 한 줄 (0.25초 톡)
 * - 마지막 칸까지 채웠으면: 사라지던 칸 자리에 '✓ 정보를 다 채웠어요' 작은 카드 (0.25초 톡)
 * 사람마다 따로 기억 (이 휴대폰에만 · 항목 이름만 저장, 값은 저장하지 않음) · 처음 보는 사람은 기억만 하고 표시 없음
 * 움직임 줄이기면 톡·색 바뀜 없이 글만
 */
export default function ProfileDonePop({
  userId,
  done,
  total,
  labels,
  why,
}: {
  userId: string
  /** 지금 채운 항목 key */
  done: string[]
  /** 항목 수 (다 채웠는지 보려고) */
  total: number
  /** key → 화면에 보이는 이름 (얼굴 사진 · 급여 계좌 …) */
  labels: Record<string, string>
  /** 다 채웠을 때 아래 작은 줄 (확정·급여가 빨라져요) */
  why: string
}) {
  const doneKey = done.join(',')
  const [fresh, setFresh] = useState<string[]>([])
  const all = done.length >= total
  useEffect(() => {
    const now = doneKey ? doneKey.split(',') : []
    const storeKey = `hw_profile_done:${userId}`
    let prev: string[] | null = null
    try {
      const v = localStorage.getItem(storeKey)
      prev = v === null ? null : v.split(',').filter(Boolean)
      localStorage.setItem(storeKey, doneKey)
    } catch {
      return
    }
    if (!prev) return
    const got = now.filter((k) => !prev!.includes(k))
    // 화면을 그린 뒤에 알려 줌 (저장해서 다시 그려질 때도 그때 새로 찬 칸만)
    const show = setTimeout(() => setFresh(got), 0)
    if (!got.length || now.length >= total) return () => clearTimeout(show)
    // 막대: 칸은 왼쪽부터 채운 수만큼 차 있음 → 오른쪽 끝에서 방금 찬 수만큼을 잠깐 초록으로
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return () => clearTimeout(show)
    const fills = [...document.querySelectorAll<HTMLElement>('[data-profile-fill]')].slice(-got.length)
    for (const el of fills) {
      el.setAttribute('data-profile-fill-fresh', '')
      el.style.transition = 'background-color 0.3s ease'
      el.style.backgroundColor = 'var(--color-emerald-500)'
    }
    const back = setTimeout(() => {
      for (const el of fills) el.style.backgroundColor = ''
    }, 1200)
    return () => {
      clearTimeout(show)
      clearTimeout(back)
    }
  }, [userId, doneKey, total])

  if (!fresh.length) return null
  if (all) {
    return (
      <section className="card flex animate-pop items-center gap-3 p-4 ring-emerald-100 [animation-duration:250ms] motion-reduce:animate-none" data-profile-done>
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-50 text-lg font-bold text-emerald-600">
          ✓
        </span>
        <span className="min-w-0 flex-1">
          <b className="block truncate">정보를 다 채웠어요</b>
          <span className="block truncate text-xs text-sub">{why}</span>
        </span>
      </section>
    )
  }
  return (
    <p className="flex min-w-0 animate-pop items-center gap-1 text-sm font-semibold text-emerald-700 [animation-duration:250ms] motion-reduce:animate-none" role="status" data-profile-fresh>
      <span aria-hidden>✓</span>
      <span className="shrink-0">방금 채웠어요</span>
      <span className="min-w-0 truncate font-normal text-sub">· {fresh.map((k) => labels[k] ?? k).join(' · ')}</span>
    </p>
  )
}
