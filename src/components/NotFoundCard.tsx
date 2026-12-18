import Link from 'next/link'
import BackButton from './BackButton'
import Logo from './Logo'
import NotFoundSuggest, { type NotFoundWho } from './NotFoundSuggest' // ✏️ 정기 개선 2026-12-18 08:35: 비슷한 화면 한 줄 — 새로 추가

// ✏️ 정기 개선 2026-12-18 08:35: 보는 사람에 맞는 버튼 두 개 (관리자·전문가·외주 업체가 근무자용 '모집 중인 알바 · 내 근무'만 보던 것)
//   근무자·로그인 안 한 사람은 예전 그대로
const BUTTONS: Record<NotFoundWho, { home: string; main: { href: string; label: string }; second: { href: string; label: string } }> = {
  worker: { home: '/', main: { href: '/', label: '모집 중인 알바' }, second: { href: '/me', label: '내 근무' } },
  expert: { home: '/pro', main: { href: '/pro', label: '의뢰 찾기' }, second: { href: '/me', label: '내 일' } },
  vendor: { home: '/pro', main: { href: '/pro', label: '홈' }, second: { href: '/pro/money', label: '견적·대금' } },
  admin: { home: '/admin', main: { href: '/admin', label: '관리자 홈' }, second: { href: '/admin/jobs', label: '공고' } },
}

/** 없는 주소·지워진 공고 안내 카드 (app/not-found.tsx · 공고 화면의 not-found.tsx가 함께 씀) */
// ✏️ 정기 개선 2026-12-18 08:35: who 받기 (예전: export default function NotFoundCard() — 버튼은 늘 근무자용)
export default function NotFoundCard({ who = 'worker' }: { who?: NotFoundWho }) {
  const b = BUTTONS[who]
  return (
    <div className="card w-full animate-pop py-7" data-404 data-404-who={who}>
      <Logo className="mx-auto size-14" />
      <h1 className="mt-5 text-xl font-extrabold">찾는 화면이 없어요</h1>
      <p className="mt-2 text-sm text-sub">주소가 바뀌었거나 지워진 공고일 수 있어요.</p>
      {/* ✏️ 정기 개선 2026-12-18 08:35: '혹시 ‘문의’ 화면을 찾나요? 가기 →' (주소로 짐작 · 아래 버튼과 같으면 안 보임) — 새로 추가 */}
      <NotFoundSuggest who={who} skip={[b.main.href, b.second.href]} />
      <div className="mt-6 flex w-full gap-2">
        {/* ✏️ 정기 개선 2026-12-18 08:35: 보는 사람에 맞게 (예전: href="/" 모집 중인 알바 · href="/me" 내 근무 — 근무자는 그대로) */}
        <Link href={b.main.href} className="btn-primary flex-1" data-404-main>
          {b.main.label}
        </Link>
        <Link href={b.second.href} className="btn-gray flex-1" data-404-second>
          {b.second.label}
        </Link>
      </div>
      {/* 보던 화면이 있으면 그리로 (링크를 잘못 눌렀을 때) */}
      {/* ✏️ 정기 개선 2026-12-18 08:35: 돌아갈 곳도 보는 사람 홈으로 (예전: fallback="/") */}
      <BackButton fallback={b.home} className="mt-2 inline-flex min-h-10 items-center px-4 text-sm font-semibold text-sub active:opacity-60">
        ← 보던 화면으로
      </BackButton>
    </div>
  )
}
