import NotFoundCard from '@/components/NotFoundCard'
import type { NotFoundWho } from '@/components/NotFoundSuggest' // ✏️ 정기 개선 2026-12-18 08:35 — 새로 추가
import { isPro } from '@/lib/members' // ✏️ 정기 개선 2026-12-18 08:35 — 새로 추가
import { getUser } from '@/lib/session' // ✏️ 정기 개선 2026-12-18 08:35 — 새로 추가 (누가 보는지만 · 로그인·권한 확인은 그대로)

/** 없는 주소·지워진 공고 (관리자 화면 안의 없는 주소는 admin/not-found.tsx — 메뉴를 그대로 둠 · 공고는 jobs/[id]/not-found.tsx) */
// ✏️ 정기 개선 2026-12-18 08:35: 로그인한 사람의 종류(관리자·전문가·외주 업체·근무자)에 맞는 버튼 + 비슷한 화면 한 줄
//   (예전: export default function NotFound() — 누구에게나 '모집 중인 알바 · 내 근무') · 못 읽으면 근무자용 그대로
export default async function NotFound() {
  const user = await getUser().catch(() => null)
  const who: NotFoundWho = !user ? 'worker' : user.role === 'admin' ? 'admin' : isPro(user.memberType) ? (user.memberType === 'vendor' ? 'vendor' : 'expert') : 'worker'
  return (
    // 근무자 화면 안에서 뜨면 머리글·아래 메뉴가 함께 보이므로 화면 높이를 다 쓰지 않음 (카드가 아래로 밀리지 않게)
    // ✏️ 정기 개선 2026-12-18 08:35: px-4 추가 — 360px에서 카드가 화면 양옆에 붙어 둥근 모서리가 잘려 보이던 것 (예전: className="mx-auto flex min-h-[70dvh] max-w-md …" 옆 여백 없음)
    <main className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center px-4 text-center">
      <NotFoundCard who={who} />
    </main>
  )
}
