import type { Metadata } from 'next'
import Link from 'next/link'
import { CompanySignupForm, JoinCompanyForm } from '@/components/AuthForms'
import Icon, { type IconName } from '@/components/Icon'
import { getUser } from '@/lib/session'
// ✏️ 정기 개선 2026-11-29 18:36: 근무자·외주 업체 계정으로 열었을 때 '먼저 로그아웃' 안내 옆에 바로 로그아웃 (머리줄의 로그아웃과 같은 버튼)
import LogoutButton from '@/components/LogoutButton'
// ✏️ 정기 개선 2026-12-13 07:35: 이미 관리자로 로그인했으면 '지금 맡은 회사'를 보여 주고, 같은 번호·이름을 또 만들려 하면 그 회사로 바로 가게 (새로 추가)
import { adminCompanies } from '@/lib/session'
import { db } from '@/lib/db'
// ✏️ 정기 개선 2026-12-28 07:35: CompanyLabel은 이제 칩 부품(OwnCompanyChip) 안에서 씀 (예전: import { CompanyLabel } from '@/components/CompanyMark')
import { OwnCompanyChip } from '@/components/OwnCompanySwitch'

export const metadata: Metadata = { title: '회사로 시작하기' }

/**
 * ✏️ 정기 개선 2026-12-13 07:35: 내가 대표·관리자로 있는 회사 (새로 추가)
 * 소속(company_members)된 운영 중인 회사만 — 최고 관리자 권한으로 들어갈 수 있는 남의 회사는 넣지 않음 (adminCompanies의 isSuper=false)
 * 사업자등록번호는 숫자만 (내 회사 것만 · 같은 번호를 또 쓰면 '이미 맡고 있는 회사예요'로 알려 주려고)
 */
// ✏️ 정기 개선 2026-12-30 10:35: 대표자 이름(ceo)도 같이 — 새 회사 칸의 '내 다른 회사와 같은 대표' 칩에 씀 (내 소속 회사 것만 · 예전: id·name·biz만)
async function ownCompanies(userId: string): Promise<{ id: string; name: string; biz: string; ceo: string }[]> {
  const mine = (await adminCompanies(userId, false)).filter((c) => c.role !== 'super')
  if (!mine.length) return []
  const { data } = await db()
    .from('companies')
    .select('id, business_no, ceo_name' /* ✏️ 정기 개선 2026-12-30 10:35: ceo_name 더함 (예전: 'id, business_no') */)
    .in(
      'id',
      mine.map((c) => c.id),
    )
  const rows = (data ?? []) as { id: string; business_no: string | null; ceo_name?: string | null }[]
  const biz = new Map(rows.map((r) => [r.id, (r.business_no ?? '').replace(/\D/g, '')]))
  // ✏️ 정기 개선 2026-12-30 10:35: 회사별 대표자 이름 (앞뒤 빈칸 빼고 · 20자까지)
  const ceo = new Map(rows.map((r) => [r.id, (r.ceo_name ?? '').trim().slice(0, 20)]))
  return mine.map((c) => ({ id: c.id, name: c.name, biz: biz.get(c.id) ?? '', ceo: ceo.get(c.id) ?? '' }))
}

const POINTS: [IconName, string][] = [
  ['megaphone', '공고를 올리면 회원이 휴대폰으로 지원'],
  ['pen', '근로계약서를 앱에서 전자서명'],
  ['clock', '출퇴근·임금명세서·신고자료 자동 정리'],
  ['shield', '자료는 회사마다 따로 관리'],
]

/**
 * 회사 쪽 가입. 두 가지:
 * · 새 회사 등록: 신청하면 바로 관리자 화면 (해피워크 전체 회원 명단은 확인 뒤)
 * · 기존 회사에 합류: 대표 관리자에게 받은 회사 코드로 관리자 가입 신청 → 대표가 승인하면 시작
 */
export default async function StartPage(props: PageProps<'/start'>) {
  const sp = await props.searchParams
  const user = await getUser()
  const code = typeof sp.code === 'string' ? sp.code.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 9) : ''
  const join = sp.tab === 'join' || !!code
  const signedIn = user?.role === 'admin'
  // ✏️ 정기 개선 2026-12-13 07:35: 새 회사 등록 칸을 볼 때만 읽음 (못 읽으면 예전처럼 안내 없이)
  const own = signedIn && user && !join ? await ownCompanies(user.id).catch(() => []) : []
  // 흰 바탕은 아래 따로 둔 막대가 옮겨 다녀서, 글자만 색이 바뀜 (정기 개선 2026-11-23 06:35)
  const tab = (on: boolean) =>
    `relative z-10 flex-1 rounded-xl py-2.5 text-center text-sm font-bold transition-colors duration-200 active:scale-[0.98] ${on ? 'text-ink' : 'text-mute'}`

  return (
    <div className="space-y-5 pt-4">
      <div>
        <h1 className="text-2xl font-extrabold">회사로 시작하기</h1>
        <p className="mt-1 text-sub">행사 인력을 뽑는 회사와 직원을 위한 화면이에요.</p>
      </div>
      {/* 두 칸 고르기: 흰 막대가 고른 칸으로 미끄러져 감 (0.2초 · 움직임 줄이기면 바로) */}
      <nav className="relative flex gap-1 rounded-2xl bg-line/60 p-1" aria-label="가입 방법">
        <span
          aria-hidden
          className={`absolute inset-y-1 left-1 w-[calc(50%-6px)] rounded-xl bg-white shadow-sm transition-transform duration-200 ease-[var(--ease-spring)] ${join ? 'translate-x-[calc(100%+4px)]' : 'translate-x-0'}`}
          data-start-pill
        />
        <Link href="/start" className={tab(!join)} aria-current={!join ? 'page' : undefined}>
          새 회사 등록
        </Link>
        <Link href="/start?tab=join" className={tab(join)} aria-current={join ? 'page' : undefined}>
          기존 회사에 합류
        </Link>
      </nav>

      {/* 칸을 바꾸면 아래 내용이 살짝 올라옴 (0.25초 · 움직임 줄이기면 바로) */}
      <div key={join ? 'join' : 'new'} className="animate-[rise_0.25s_var(--ease-spring)_both] space-y-5" data-start-body>
      {join ? (
        <>
          {/* ✏️ 정기 개선 2026-12-30 11:35: data-join-steps 표시만 추가 — 넣은 코드가 회사와 맞으면 ①에 ✓, ②가 진하게 (globals.css · 예전: 표시 없음) */}
          <ol className="card space-y-2 text-sm" data-join-steps>
            <li>① 대표 관리자에게 <b>회사 코드</b>를 받아요</li>
            <li>② 코드를 넣고 관리자 가입을 신청해요</li>
            <li>③ 대표 관리자가 승인하면 관리자 화면이 열려요</li>
          </ol>
          {user && user.role !== 'admin' && user.memberType === 'vendor' ? (
            // ✏️ 정기 개선 2026-11-29 18:36: 안내 글은 그대로 · 아래에 로그아웃 버튼 (예전: 글만 있어 머리줄에서 찾아야 했음)
            <div className="card space-y-3 text-sm text-sub" data-start-logout="vendor">
              <p>외주 업체 계정으로는 관리자가 될 수 없어요. 로그아웃한 뒤 담당자 번호로 따로 가입해 주세요.</p>
              <LogoutButton className="btn-gray btn-sm" />
            </div>
          ) : (
            <JoinCompanyForm signedIn={!!user} name={user?.name} code={code} worker={!!user && user.role !== 'admin'} />
          )}
        </>
      ) : (
        <>
          {/* 할 수 있는 일 네 줄 (그림 글자 대신 앱의 선 아이콘 · 한 줄에 짧게) */}
          <ul className="card space-y-2.5 text-sm" data-start-points>
            {POINTS.map(([icon, text]) => (
              <li key={text} className="flex items-center gap-2.5">
                <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                  <Icon name={icon} />
                </span>
                <span className="min-w-0">{text}</span>
              </li>
            ))}
          </ul>
          {user && user.role !== 'admin' ? (
            // ✏️ 정기 개선 2026-11-29 18:36: 안내 글은 그대로 · 아래에 로그아웃 버튼 (예전: 글만 있어 머리줄에서 찾아야 했음)
            <div className="card space-y-3 text-sm text-sub" data-start-logout="worker">
              <p>지금은 근무자 계정으로 로그인돼 있어요. 회사 담당자 휴대폰 번호로 따로 가입하려면 먼저 로그아웃해 주세요.</p>
              <LogoutButton className="btn-gray btn-sm" />
            </div>
          ) : (
            <>
              {/* 이미 관리자로 로그인: 새 계정이 아니라 이 계정에 회사를 하나 더 (합류 칸의 '○○님 계정으로 신청해요'와 같은 말투) */}
              {signedIn && user && (
                <p className="text-sm text-sub" data-start-signed>
                  <span className="block">
                    <b className="text-ink">{user.name}</b>님 계정에 회사를 하나 더 만들어요.
                  </span>
                  <span className="block">회사 고르기로 바꿔 가며 써요.</span>
                </p>
              )}
              {/* ✏️ 정기 개선 2026-12-13 07:35: 지금 맡은 회사 — 첫 글자 표시 + 부르는 이름 (3곳까지 · 나머지는 '외 n곳') · 0.25초 올라옴 (움직임 줄이기면 바로) (새로 추가) */}
              {own.length > 0 && (
                <div className="flex animate-[rise_0.25s_var(--ease-spring)_both] flex-wrap items-center gap-1.5 text-sm motion-reduce:animate-none" data-start-own={own.length}>
                  <span className="shrink-0 text-xs font-semibold text-mute">지금 맡은 회사</span>
                  {/* ✏️ 정기 개선 2026-12-28 07:35: 칩을 누르면 그 회사 관리자 화면으로 (OwnCompanyChip · 서버가 다시 확인 · 누르는 동안 도는 표시)
                      예전: <span key={c.id} className="inline-flex min-w-0 max-w-[10rem] rounded-full border border-line bg-white py-1 pl-1 pr-2.5 font-semibold" data-start-own-chip><CompanyLabel name={c.name} markClass="size-5 rounded-full text-[10px]" /></span> (누를 수 없는 글자) */}
                  {own.slice(0, 3).map((c) => (
                    <OwnCompanyChip key={c.id} id={c.id} name={c.name} />
                  ))}
                  {own.length > 3 && <span className="shrink-0 text-xs font-semibold text-sub">외 {own.length - 3}곳</span>}
                </div>
              )}
              <CompanySignupForm signedIn={signedIn} own={own /* ✏️ 정기 개선 2026-12-13 07:35: 같은 번호·이름이면 그 회사로 가기 (예전: 없음) */} />
            </>
          )}
          <p className="hint" data-start-note>
            가입하면 바로 공고를 올리고 지원자를 받아요. 전체 회원 명단은 회사 확인 뒤에 열려요.
          </p>
          <p className="text-center text-sm text-sub">
            이미 우리 회사가 해피워크를 쓰나요?{' '}
            <Link href="/start?tab=join" className="font-semibold text-brand-600">
              회사 코드로 합류 →
            </Link>
          </p>
        </>
      )}
      </div>
    </div>
  )
}
