'use client'

// ✏️ 정기 개선 2026-12-04 16:36: 새 파일 — 밑줄 탭을 바꾸면 밑줄이 옛 탭에서 새 탭으로 미끄러짐
import { useLayoutEffect, useRef } from 'react'

/** 탭 줄마다 마지막 밑줄 자리 (화면이 다시 그려져도 어디서 왔는지 알 수 있게 · 같은 주소의 같은 줄만) */
const last = new Map<string, { left: number; width: number; at: number }>()

/**
 * 밑줄 탭 줄 안에 넣으면: 다른 탭을 눌렀을 때 밑줄이 옛 탭 자리에서 새 탭 자리로 0.25초 동안 미끄러짐
 * (예전: 밑줄이 뚝 사라졌다가 새 탭에 뚝 나타나 어느 탭으로 바뀌었는지 눈으로 따라가기 어려웠음)
 * · 고른 탭은 aria-current로 찾음 · 탭 줄은 sticky·relative처럼 자리 기준이 되는 칸이어야 함
 * · 처음 열 때·다른 공고로 갔을 때·5초 넘게 지난 뒤에는 움직이지 않음 · 움직임 줄이기면 움직이지 않음
 * · 움직이는 동안만 진짜 밑줄(탭의 border)을 숨기고, 끝나면 이 막대는 사라짐 (평소 모양·색은 그대로)
 */
export default function TabSlide({ group, active }: { group: string; active: string }) {
  const bar = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = bar.current
    const row = el?.parentElement
    const tab = row?.querySelector<HTMLElement>('[aria-current]')
    if (!el || !row || !tab) return
    const to = { left: tab.offsetLeft, width: tab.offsetWidth }
    const key = `${group}|${location.pathname}`
    const prev = last.get(key)
    last.set(key, { ...to, at: Date.now() })
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!prev || reduce || Date.now() - prev.at > 5000 || (Math.abs(prev.left - to.left) < 1 && Math.abs(prev.width - to.width) < 1)) return
    // 탭 아래 끝에 맞춤 (탭 줄 밑선과 겹치는 -mb-px 탭도 같은 자리)
    el.style.top = `${tab.offsetTop + tab.offsetHeight - 2}px`
    el.style.transition = 'none'
    el.style.transform = `translateX(${prev.left}px)`
    el.style.width = `${prev.width}px`
    el.style.opacity = '1'
    row.setAttribute('data-tab-sliding', '')
    void el.offsetWidth
    el.style.transition = 'transform 250ms cubic-bezier(0.2, 0.8, 0.2, 1), width 250ms cubic-bezier(0.2, 0.8, 0.2, 1)'
    el.style.transform = `translateX(${to.left}px)`
    el.style.width = `${to.width}px`
    const hide = () => {
      el.style.transition = 'none'
      el.style.opacity = '0'
    }
    // 다 오면 진짜 밑줄을 다시 켜고, 그 밑줄이 (탭의 색 바뀜 0.2초로) 다 나타날 때까지 막대를 그 위에 둔 뒤 숨김 — 밑줄이 잠깐 비지 않게
    let t2 = 0
    const t1 = window.setTimeout(() => {
      row.removeAttribute('data-tab-sliding')
      t2 = window.setTimeout(hide, 220)
    }, 260)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      row.removeAttribute('data-tab-sliding')
      hide()
    }
  }, [group, active])
  return <span ref={bar} aria-hidden data-tab-slide className="pointer-events-none absolute left-0 h-0.5 bg-ink opacity-0" />
}
