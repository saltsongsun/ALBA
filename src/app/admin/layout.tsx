import Icon from '@/components/Icon'
import type { Metadata } from 'next'
import Link from 'next/link'
import TopLink from '@/components/TopLink'
import LogoutButton from '@/components/LogoutButton'
import { otherCompaniesTodo, unreadForAdmins } from '@/lib/data'
import { db } from '@/lib/db'
import { adminRoomUnreadTotal } from '@/lib/room'
import { requireAdmin } from '@/lib/session'
import { isOpsOwner } from '@/lib/owner'
import AdminNav from './AdminNav'
import { CompanySwitcher } from '@/components/company'
import PrevCompany from '@/components/PrevCompany' // ✏️ 정기 개선 2026-12-31 23:35: 방금 본 회사로 한 번에 (새로 추가)
import Logo from '@/components/Logo'
import AdminTabBar from './AdminTabBar'
import { APP_NAME } from '@/lib/brand'
import AppBadge from '@/components/AppBadge'
// ✏️ 정기 개선 2026-11-30 12:36: 다른 창에서 회사를 바꾸면 이 창에 알림 + 저장 막기
import CompanyTabGuard from '@/components/CompanyTabGuard'

export const metadata: Metadata = { title: { default: '관리자', template: `%s · ${APP_NAME} 관리자` } }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin()
  // 대표 관리자에게는 승인을 기다리는 관리자 가입 신청 수도 (회사 설정 옆에 표시)
  const owner = admin.isSuper || admin.companies.find((c) => c.id === admin.companyId)?.role === 'owner'
  const [unread, joinWait, roomUnread, reports, others] = await Promise.all([
    unreadForAdmins(admin.companyId),
    owner
      ? db()
          .from('company_join_requests')
          .select('user_id', { count: 'exact', head: true })
          .eq('company_id', admin.companyId)
          .then((r) => (r.error ? 0 : (r.count ?? 0)))
      : 0,
    // 단체방 안 읽은 메시지 (이 관리자 기준)
    adminRoomUnreadTotal(admin.companyId, admin.id).catch(() => 0),
    // 최고 관리자: 아직 처리 안 한 커뮤니티 신고 수 (커뮤니티 관리 옆에 표시)
    admin.isSuper
      ? db()
          .from('community_reports')
          .select('id', { count: 'exact', head: true })
          .is('resolved_at', null)
          .then((r) => (r.error ? 0 : (r.count ?? 0)))
      : 0,
    // 여러 회사를 맡았으면 다른 회사의 새 문의·확정 대기 지원자 (회사 고르기에 표시 · 못 읽어도 화면은 그대로)
    admin.companies.length > 1 ? otherCompaniesTodo(admin.companies, admin.companyId).catch(() => []) : Promise.resolve([]),
  ])
  return (
    <>
      <header data-app-header data-vv="pin" className="no-print scroll-shadow sticky top-0 z-20 border-b border-black/[0.05] bg-white/75 backdrop-blur-xl backdrop-saturate-[1.8]">
        {/* 한 줄: 로고 · 회사(여럿이면 고르기) · 근무자 화면 · 로그아웃 */}
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <TopLink href="/admin" aria-label={`${APP_NAME} 관리자 홈`} className="flex shrink-0 items-center gap-2 text-[17px] font-extrabold whitespace-nowrap">
              <Logo mono />
              <span className="hidden sm:inline">
                {APP_NAME} <span className="text-sm font-semibold text-mute">관리자</span>
              </span>
            </TopLink>
            {admin.companies.length > 1 ? (
              // ✏️ 정기 개선 2026-12-31 23:35: <>…</>로 묶고 뒤에 PrevCompany 더함 (예전: CompanySwitcher 하나만 · CompanySwitcher는 그대로)
              <>
              <CompanySwitcher companies={admin.companies} current={admin.companyId} unread={Object.fromEntries(others.map((o) => [o.id, o.n]))} waiting={Object.fromEntries(others.map((o) => [o.id, o.waiting]))}
                lapsed={Object.fromEntries(others.map((o) => [o.id, o.lapsed]))}
                unsigned={Object.fromEntries(others.map((o) => [o.id, o.unsigned]))}
                join={Object.fromEntries(others.map((o) => [o.id, o.join]))}
                events={Object.fromEntries(others.filter((o) => o.today || o.tomorrow).map((o) => [o.id, o.today ? `오늘 행사 ${o.today}` : `내일 행사 ${o.tomorrow}`]))}
              />
              {/* ✏️ 정기 개선 2026-12-31 23:35 (새로 추가): 회사 고르기 옆 '방금 본 회사로 한 번에' 단추 — 회사를 바꾼 뒤에만 보임 (내 회사 목록 안에서만 · 서버가 다시 확인) */}
              <PrevCompany companies={admin.companies} current={admin.companyId} />
              </>
            ) : (
              <p className="min-w-0 truncate text-[15px] font-bold">
                <Icon name="building" className="text-mute" /> {admin.companyName}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-0.5 text-sm whitespace-nowrap">
            <span className="hidden text-mute lg:inline">{admin.name}</span>
            {/* 휴대폰에서는 아래 탭 '더보기' 안에 */}
            {/* 근무자 화면으로 바꿈 (관리자는 접속하면 관리자 화면부터라, 이 버튼으로 들어온 동안만 근무자 화면) */}
            <a href="/api/view?to=worker" className="hidden rounded-lg px-2 py-1.5 font-semibold hover:bg-bg sm:inline" data-to-worker>
              근무자 화면
            </a>
            <LogoutButton className="rounded-lg px-2 py-1.5 text-mute hover:bg-bg" />
          </div>
        </div>
        {/* 넓은 화면은 위쪽 메뉴, 휴대폰은 아래 탭 (AdminTabBar) */}
        <AdminNav unread={unread + roomUnread} joinWait={joinWait} isSuper={admin.isSuper} ops={isOpsOwner(admin)} reports={reports} />
        <AppBadge count={unread + roomUnread} />
      </header>
      {/* 아래 여백 = 아래 탭 높이 + 16px (키보드가 올라와 탭이 숨으면 함께 줄어 입력칸이 키보드 바로 위에) */}
      <main className="mx-auto max-w-6xl px-4 pt-5 pb-[calc(var(--tabbar-space)+16px)] sm:pb-20">{children}</main>
      <AdminTabBar unread={unread + roomUnread} joinWait={joinWait} isSuper={admin.isSuper} ops={isOpsOwner(admin)} reports={reports} />
      {/* ✏️ 정기 개선 2026-11-30 12:36: 여러 회사를 맡았으면 — 다른 창(탭)에서 회사를 바꿨을 때 이 창의 옛 회사 화면에서 저장하지 않게 */}
      {admin.companies.length > 1 && <CompanyTabGuard id={admin.companyId} name={admin.companyName} at={Date.now()} />}
    </>
  )
}
