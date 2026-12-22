'use client'

import Icon, { type IconName } from '@/components/Icon' // ✏️ 사용자 요청 2026-12-22: 묶음 버튼 아이콘 (새로 추가)
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react' // ✏️ 사용자 요청 2026-12-22: 펼친 묶음 기억 (새로 추가)

type NavItem = { href: string; label: string; exact?: boolean; group?: boolean }

const ITEMS: NavItem[] = [
  { href: '/admin', label: '대시보드', exact: true },
  { href: '/admin/jobs', label: '공고 · 출퇴근' },
  { href: '/admin/weekly', label: '주간 · 주휴' },
  { href: '/admin/workers', label: '근무자' },
  { href: '/admin/chat', label: '문의' },
  { href: '/admin/reports', label: '정산 · 신고자료' },
  { href: '/admin/vendors', label: '외주' },
  { href: '/admin/docs', label: '서류' },
  { href: '/admin/settings', label: '회사 설정' },
]

/**
 * ✏️ 사용자 요청 2026-12-22 "버튼위주로 하고 누르면 나오는 식으로해서 심플하게 … 상황별로 버튼을 잘 정리해줘" (새로 추가)
 *   넓은 화면 위쪽 메뉴를 묶음 버튼으로: 현장 · 사람 · 돈 · 서류 · 설정 (+ 최상위 관리자는 운영)
 *   지금 보는 화면의 묶음만 펼쳐서 그 안 메뉴가 버튼 옆에 나오고, 다른 묶음은 버튼만 → 누르면 그 묶음이 펼침 (한 번에 하나)
 *   메뉴 이름·주소·차례·숫자(문의·가입 신청·신고)는 그대로 · 닫힌 묶음 버튼에는 안의 숫자를 더해서 보여 줌
 *   예전: 메뉴 9개(최상위 관리자 12개)가 한 줄에 모두 같은 모양으로 나란히 있어서 눈에 잘 안 띄었음
 */
type Group = { key: string; label: string; icon: IconName; hrefs?: string[] }
const GROUPS: Group[] = [
  { key: 'field', label: '현장', icon: 'calendar', hrefs: ['/admin', '/admin/jobs', '/admin/weekly'] },
  { key: 'people', label: '사람', icon: 'users', hrefs: ['/admin/workers', '/admin/chat'] },
  { key: 'money', label: '돈', icon: 'receipt', hrefs: ['/admin/reports', '/admin/vendors'] },
  { key: 'setup', label: '서류 · 설정', icon: 'gear', hrefs: ['/admin/docs', '/admin/settings'] },
  // 최상위 관리자만: ITEMS 뒤에 붙는 운영 메뉴 전부
  { key: 'ops', label: '운영', icon: 'shield' },
]

export default function AdminNav({ unread = 0, joinWait = 0, isSuper = false, ops = false, reports = 0 }: { unread?: number; joinWait?: number; isSuper?: boolean; ops?: boolean; reports?: number }) {
  const path = usePathname()
  // 최상위 관리자는 '운영' 묶음을 칸막이 뒤에 따로 (운영 센터가 먼저)
  const items: NavItem[] = isSuper
    ? [
        ...ITEMS,
        // 운영센터는 관리자 화면 밖 따로 (/ops · 최상위 관리자 한 사람만)
        ...(ops ? [{ href: '/ops', label: '운영센터 ↗', group: true }] : []),
        { href: '/admin/companies', label: '회사 관리', group: !ops },
        { href: '/admin/insights', label: '인사이트' },
        { href: '/admin/community', label: '커뮤니티 관리' },
      ]
    : ITEMS
  // ✏️ 사용자 요청 2026-12-22 (새로 추가): 묶음마다 메뉴 · 지금 화면이 든 묶음 · 펼친 묶음 (화면을 옮기면 그 화면의 묶음으로)
  const on = (it: NavItem) => (it.exact ? path === it.href : path.startsWith(it.href))
  const groups = GROUPS.map((g) => ({ ...g, items: g.hrefs ? items.filter((it) => g.hrefs!.includes(it.href)) : items.slice(ITEMS.length) })).filter((g) => g.items.length > 0)
  const here = groups.find((g) => g.items.some(on))?.key ?? null
  const [open, setOpen] = useState<string | null>(here)
  const [seen, setSeen] = useState(here)
  if (seen !== here) {
    setSeen(here)
    setOpen(here)
  }
  const count = (href: string) => (href === '/admin/chat' ? unread : href === '/admin/community' ? reports : href === '/admin/settings' ? joinWait : 0)
  return (
    // ✏️ 사용자 요청 2026-12-22: items-center 추가 (묶음 상자 높이 맞춤) · data-nav-groups (새로 추가)
    //   예전: className="mx-auto hidden max-w-6xl gap-1 overflow-x-auto px-3 pb-2 text-sm font-semibold sm:flex"
    <nav aria-label="관리자 메뉴" className="mx-auto hidden max-w-6xl items-center gap-1 overflow-x-auto px-3 pb-2 text-sm font-semibold sm:flex" data-nav-groups={open ?? ''}>
      {groups.map((g) => {
        const expanded = open === g.key
        const has = g.items.some(on)
        const sum = g.items.reduce((t, it) => t + count(it.href), 0)
        return (
          // ✏️ 사용자 요청 2026-12-22 (새로 추가): 묶음 한 칸 = 묶음 버튼 + (펼쳤을 때) 그 안 메뉴 · 펼친 묶음은 옅은 바탕 상자 (색 0.2초)
          <div
            key={g.key}
            className={`flex shrink-0 items-center gap-0.5 rounded-xl transition-colors duration-200 motion-reduce:transition-none ${expanded ? 'bg-bg p-0.5' : ''}`}
            data-nav-group={g.key}
            data-nav-here={has ? '' : undefined}
          >
            {g.key === 'ops' && <span aria-hidden className="mx-1 my-1.5 w-px self-stretch shrink-0 bg-line" data-super-group />}
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={`nav-group-${g.key}`}
              onClick={() => setOpen(expanded ? null : g.key)}
              className={`flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 transition duration-150 active:scale-95 motion-reduce:transition-none ${expanded ? 'font-bold text-ink' : has ? 'text-ink hover:bg-bg' : 'text-sub hover:bg-bg'}`}
              data-nav-group-btn={g.key}
            >
              <Icon name={g.icon} className={expanded || has ? 'text-brand-600' : 'text-mute'} />
              {g.label}
              {/* 닫힌 묶음: 지금 화면이 든 묶음이면 점 · 안의 숫자 합 (문의·가입 신청·신고) */}
              {!expanded && has && <span aria-label="지금 보는 화면" className="size-1.5 shrink-0 rounded-full bg-brand-600" data-nav-here-dot />}
              {!expanded && sum > 0 && (
                <span
                  aria-label={`새 소식 ${sum}건`}
                  className={`ml-0.5 inline-grid h-4 min-w-4 animate-pop place-items-center rounded-full px-1 text-[10px] leading-none font-bold text-white motion-reduce:animate-none ${sum - (g.items.some((it) => it.href === '/admin/settings') ? joinWait : 0) > 0 ? 'bg-rose-500' : 'bg-amber-500'}`}
                  data-nav-group-count
                >
                  {sum > 99 ? '99+' : sum}
                </span>
              )}
              {!expanded && (
                <span aria-hidden className="text-mute">
                  ›
                </span>
              )}
            </button>
            {/* 펼친 묶음만 메뉴가 보임 (닫힌 묶음의 메뉴는 숨김 · 펼치면 차례로 0.2초 올라옴 · 움직임 줄이기면 없음) */}
            <span id={`nav-group-${g.key}`} hidden={!expanded} className="contents">
              {g.items.map((it, i) => {
              // ✏️ 사용자 요청 2026-12-22: 칸막이(data-super-group)는 위 '운영' 묶음 앞으로 · 펼친 묶음 바탕 위라서 마우스 올림은 흰색
              //   예전: items.map((it) => { const active = it.exact ? path === it.href : path.startsWith(it.href) … <span key className="contents">{it.group && <span … data-super-group />}
              //   예전 Link className: … ${active ? 'bg-ink text-white shadow-sm' : 'text-sub hover:bg-bg'}
              const active = on(it)
              return (
                <span key={it.href} className="contents">
                  <Link
                    href={it.href}
                    style={{ animationDelay: `${i * 30}ms` }}
                    className={`shrink-0 animate-[rise_0.2s_var(--ease-spring)_both] rounded-lg px-3 py-1.5 transition duration-200 active:scale-95 motion-reduce:animate-none ${active ? 'bg-ink text-white shadow-sm' : 'text-sub hover:bg-white'}`}
                  >
                    {it.label}
                    {/* 안 읽은 근무자 문의 */}
                    {it.href === '/admin/chat' && unread > 0 && (
                      <span className="ml-1 inline-grid h-4 min-w-4 animate-pop place-items-center rounded-full bg-rose-500 px-1 align-[1px] text-[10px] leading-none font-bold text-white">
                        {unread > 99 ? '99+' : unread}
                      </span>
                    )}
                    {/* 처리 안 한 커뮤니티 신고 (최고 관리자) */}
                    {it.href === '/admin/community' && reports > 0 && (
                      <span
                        aria-label={`처리할 신고 ${reports}건`}
                        data-report-badge
                        className="ml-1 inline-grid h-4 min-w-4 animate-pop place-items-center rounded-full bg-rose-500 px-1 align-[1px] text-[10px] leading-none font-bold text-white"
                      >
                        {reports > 99 ? '99+' : reports}
                      </span>
                    )}
                    {/* 관리자 가입 신청 (대표 관리자) */}
                    {it.href === '/admin/settings' && joinWait > 0 && (
                      <span
                        aria-label={`관리자 가입 신청 ${joinWait}명`}
                        className="ml-1 inline-grid h-4 min-w-4 animate-pop place-items-center rounded-full bg-amber-500 px-1 align-[1px] text-[10px] leading-none font-bold text-white"
                      >
                        {joinWait}
                      </span>
                    )}
                  </Link>
                </span>
              )
            })}
            </span>
          </div>
        )
      })}
    </nav>
  )
}
