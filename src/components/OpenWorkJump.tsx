'use client'

// ✏️ 정기 개선 2027-01-02 06:35 새 파일: '근무 시작'이 '아직 종료하지 않은 근무'에 막혔을 때 — 그 근무로 바로 가는 한 줄
//   (예: 어제 근무 종료를 안 누르고 가서 오늘 출근이 막힘 · 다른 회사 근무를 아직 안 끝냄)
// · 같은 화면(내 근무)에 그 근무 칸이 있으면: 그 칸으로 부드럽게 내려가/올라가고 둘레가 0.3초 한 번 퍼짐 (화살표는 칸이 있는 쪽)
// · 없으면(문의 채팅 안 근무 버튼 등): 내 근무로 가서 그 칸에 내려앉음 (/me?land=open-work)
// · 날짜가 오늘 전이면 'M/D 근무 종료하러 가기', 오늘이면 '진행 중인 근무 보기' · 서버 문구·막는 규칙은 그대로 (내 기록의 공고·날짜만 받음)
// · 나타날 때 0.2초 올라옴 · 누르면 0.15초 살짝 눌림 · 움직임 줄이기면 바로 이동·퍼짐 없음
// · 같은 칸에 '다른 근무가 아직 진행 중이에요' 안내가 이미 있으면 버튼을 또 만들지 않고 그 안내 둘레만 한 번 퍼짐 (같은 말 두 번 없게)
// ✏️ 정기 개선 2027-01-02 06:35 (배포 후 화면 확인): 접힌 칸 안에서 오른쪽 테두리가 잘려 보여 둘레를 안쪽으로 (ring-inset) ·
//   채팅처럼 아래 입력칸·메뉴에 가리면 나타날 때 한 번 화면 가운데로 (움직임 줄이기면 바로)
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

const kstToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date())

export default function OpenWorkJump({ job, day }: { job: string; day?: string }) {
  const btn = useRef<HTMLElement>(null)
  // 'up' | 'down' = 이 화면에 그 칸이 있음 (그쪽 화살표) · 'me' = 없음 → 내 근무로 · 'hint' = 같은 칸에 안내가 이미 있음 · null = 아직 안 봄 (같은 높이 빈칸)
  const [dir, setDir] = useState<'up' | 'down' | 'me' | 'hint' | null>(null)
  const [today, setToday] = useState('')
  // ✏️ 나타난 버튼·링크 (가려졌는지 보려고)
  const shown = useRef<HTMLElement | null>(null)
  useEffect(() => {
    const el = shown.current
    if (!el || (dir !== 'up' && dir !== 'down' && dir !== 'me')) return
    const r = el.getBoundingClientRect()
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    // 화면 밖이거나 아래 고정 바(입력칸·메뉴)에 가렸을 때만 움직임
    if (r.top >= 0 && r.bottom <= window.innerHeight && hit && el.contains(hit)) return
    el.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [dir])
  useEffect(() => {
    setToday(kstToday())
    const el = document.querySelector<HTMLElement>(`[data-open-work="${CSS.escape(job)}"]`)
    const me = btn.current
    const hint = me?.closest('[data-today-card]')?.querySelector<HTMLElement>('[data-other-open]')
    if (hint) {
      setDir('hint')
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      hint.setAttribute('data-filled', '')
      const t = window.setTimeout(() => hint.removeAttribute('data-filled'), 600)
      return () => window.clearTimeout(t)
    }
    if (!el || !me) return setDir('me')
    setDir(el.getBoundingClientRect().top < me.getBoundingClientRect().top ? 'up' : 'down')
  }, [job])
  const stale = !!day && !!today && day < today
  const [, m, d] = (day ?? '').split('-').map(Number)
  const label = stale ? `${m}/${d} 근무 종료하러 가기` : '진행 중인 근무 보기'
  // ✏️ 예전: ring-1 ring-rose-200 (바깥 둘레 — 접힌 칸 안에서 오른쪽이 잘림) → ring-inset
  const cls =
    'flex w-full animate-rise items-center justify-center gap-1.5 rounded-xl bg-white py-2.5 text-sm font-bold text-rose-700 ring-1 ring-inset ring-rose-200 transition duration-150 [animation-duration:200ms] active:scale-[0.98] motion-reduce:animate-none motion-reduce:transition-none'
  const go = () => {
    const el = document.querySelector<HTMLElement>(`[data-open-work="${CSS.escape(job)}"]`)
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
    if (reduce) return
    // 도착한 뒤 한 번 퍼짐 ([data-filled] = 전역 flash-ring 0.3초 · LandOn과 같은 방식)
    window.setTimeout(() => {
      el.setAttribute('data-filled', '')
      window.setTimeout(() => el.removeAttribute('data-filled'), 600)
    }, 320)
  }
  if (!dir) return <span ref={btn} aria-hidden className="block h-10" />
  if (dir === 'hint') return null
  if (dir !== 'me')
    return (
      <button type="button" ref={(n) => { shown.current = n }} onClick={go} className={cls} data-open-work-jump={dir}>
        <span aria-hidden>{dir === 'up' ? '↑' : '↓'}</span>
        <span className="min-w-0 truncate">{label}</span>
      </button>
    )
  return (
    <Link href="/me?land=open-work" ref={(n) => { shown.current = n }} className={cls} data-open-work-jump="me">
      <span className="min-w-0 truncate">{label}</span>
      <span aria-hidden className="shrink-0">›</span>
    </Link>
  )
}
