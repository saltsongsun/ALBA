'use client'

// ✏️ 정기 개선 2026-11-30 12:36: 새로 만든 파일 — 여러 회사를 맡은 관리자가 창(탭)을 둘 띄워 두었을 때
// 고른 회사는 브라우저에 하나라서, 다른 창에서 회사를 바꾸면 이 창은 옛 회사 화면인 채로 저장하면 '바꾼 회사'에 들어감
// → 이 창 아래에 '다른 창에서 회사를 바꿨어요' 막대 + 그동안 이 화면의 저장(폼 보내기)을 막음 (위 머리글의 회사 고르기·로그아웃은 그대로)
// 서버·권한 규칙은 그대로 (화면에서만 미리 막음)

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { switchCompany } from '@/app/actions/company'

const KEY = 'alba_admin_company'

type Co = { id: string; name: string }

/** 이 화면이 그려진 회사를 알리고, 다른 창이 다른 회사를 알리면 막대를 띄움 */
export default function CompanyTabGuard({ id, name, at }: { id: string; name: string; at: number }) {
  const path = usePathname()
  const [other, setOther] = useState<Co | null>(null)
  // 막힌 저장을 누를 때마다 막대를 한 번 흔듦
  const [tries, setTries] = useState(0)

  useEffect(() => {
    setOther(null)
    try {
      localStorage.setItem(KEY, JSON.stringify({ id, name, t: at }))
    } catch {}
    const read = (raw: string | null) => {
      try {
        const v = raw ? JSON.parse(raw) : null
        if (!v || typeof v.id !== 'string') return
        setOther(v.id === id ? null : { id: v.id, name: String(v.name ?? '') })
      } catch {}
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) read(e.newValue)
    }
    // 휴대폰에서 뒤에 있던 창은 알림을 못 받을 수 있어서, 다시 볼 때 한 번 더 확인
    const onShow = () => {
      if (document.visibilityState !== 'visible') return
      try {
        read(localStorage.getItem(KEY))
      } catch {}
    }
    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', onShow)
    window.addEventListener('focus', onShow)
    return () => {
      window.removeEventListener('storage', onStorage)
      document.removeEventListener('visibilitychange', onShow)
      window.removeEventListener('focus', onShow)
    }
  }, [id, name, at])

  // 막대가 떠 있는 동안: 이 화면의 저장(폼 보내기)을 막음 — 머리글(회사 고르기·로그아웃)과 이 막대의 버튼만 그대로
  useEffect(() => {
    if (!other) return
    const stop = (e: Event) => {
      const f = e.target
      if (!(f instanceof HTMLFormElement) || f.closest('[data-app-header], [data-tab-guard]')) return
      e.preventDefault()
      e.stopImmediatePropagation()
      setTries((n) => n + 1)
      navigator.vibrate?.(30)
    }
    window.addEventListener('submit', stop, true)
    return () => window.removeEventListener('submit', stop, true)
  }, [other])

  if (!other) return null
  // '…보기': 그 회사로 새로 열기 (공고·사람 같은 한 건 화면이면 그 메뉴 목록으로 — 그 회사 것이 아니라서)
  const section = path === '/admin/jobs/new' ? path : (/^\/admin\/[a-z]+/.exec(path)?.[0] ?? '/admin')
  return createPortal(
    <div
      data-vv="pin"
      data-tab-guard={other.id}
      data-tab-guard-tries={tries}
      role="alert"
      className="no-print fixed inset-x-0 bottom-[calc(var(--tabbar-space)+8px)] z-40 px-3 sm:bottom-4"
    >
      <div
        key={tries}
        className={`glass mx-auto max-w-md space-y-2 rounded-[22px] p-3 pl-4 ring-1 ring-amber-300 ${tries ? 'animate-shake' : 'animate-slide-up [animation-duration:250ms]'} motion-reduce:animate-none`}
      >
        <div className="min-w-0">
          <p className="text-[13px] font-bold text-amber-700">다른 창에서 회사를 바꿨어요</p>
          <p className="flex min-w-0 items-center gap-1 text-xs text-sub" data-tab-guard-names>
            <span className="shrink-0">이 화면</span>
            <b className="min-w-0 truncate font-semibold text-ink">{name}</b>
            <span aria-hidden className="shrink-0 text-mute">→</span>
            <span className="shrink-0">지금</span>
            <b className="min-w-0 truncate font-semibold text-ink">{other.name}</b>
          </p>
          <p className="text-xs text-mute">섞이지 않게 이 화면의 저장은 막아 뒀어요</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-primary btn-sm min-w-0 flex-1" onClick={() => window.location.assign(section)} data-tab-guard-open>
            <span className="truncate">{other.name}</span>
            <span className="shrink-0">보기</span>
          </button>
          {/* 이 화면의 회사로 다시 고르기 (그러면 다른 창에 이 막대가 뜸) */}
          <form action={switchCompany} className="min-w-0 flex-1">
            <input type="hidden" name="company" value={id} />
            <input type="hidden" name="back" value={path} />
            <button className="btn-gray btn-sm w-full min-w-0" data-tab-guard-keep>
              <span className="truncate">{name}</span>
              <span className="shrink-0">계속</span>
            </button>
          </form>
        </div>
      </div>
    </div>,
    document.body,
  )
}
