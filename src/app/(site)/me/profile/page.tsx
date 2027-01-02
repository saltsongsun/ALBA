import PushLevel from '@/components/PushLevel'
import { myPushLevel } from '@/app/actions/push'
import type { Metadata } from 'next'
import Link from 'next/link'
import Icon from '@/components/Icon'
import CareerForm from '@/components/CareerForm'
import OpenOnHash from '@/components/OpenOnHash'
import ProfileDonePop from '@/components/ProfileDonePop' // ✏️ 정기 개선 2026-12-07 08:35: 방금 채운 항목 알림
import ProfileReturn from '@/components/ProfileReturn' // ✏️ 정기 개선 2026-12-07 11:35: 계좌 저장 뒤 '공고로 돌아가기'
import { isUuid } from '@/lib/validate' // ✏️ 정기 개선 2026-12-07 11:35
import PhotoUpload from '@/components/PhotoUpload'
import PushToggle from '@/components/PushToggle'
import TextSizeToggle from '@/components/TextSizeToggle'
import ThemeToggle from '@/components/ThemeToggle'
import { PinForm, ProfileForm, WithdrawForm } from '@/components/worker'
import { withdrawLeft, type WithdrawLeft } from '@/lib/withdrawLeft' // ✏️ 정기 개선 2027-01-02 22:35 (새로 추가): 회원 탈퇴 칸 남은 확정 근무
import type { Career } from '@/lib/careers'
import { workedCareers, type CareerSuggest } from '@/lib/careerSuggest' // ✏️ 정기 개선 2026-12-18 10:35: 이 앱에서 일한 행사
import { decrypt } from '@/lib/crypto'
import { db } from '@/lib/db'
import { phoneFmt } from '@/lib/format'
import { pushPublicKey } from '@/lib/push'
import { requireUser } from '@/lib/session'
import { changeMemberType } from '@/app/actions/worker'
import { ProInfoForm } from '@/components/pro'
import { ConfirmSubmit } from '@/components/ui'
import { NicknameForm } from '@/components/community'
import LiveNumber from '@/components/LiveNumber'
import { ago, myActivity } from '@/lib/community' // ✏️ 2026-12-03 07:36 ago
import { bizNoFmt, MEMBER_TYPES } from '@/lib/members'
import { companiesSeeingWorker, infoViewsOfWorker } from '@/lib/company' // ✏️ 2026-12-03 07:36 infoViewsOfWorker
import CompanyMark from '@/components/CompanyMark'
import type { MemberType } from '@/lib/types'
import { accountAskers, askersText, unpaidCompanies } from '@/lib/accountAsk' // ✏️ 정기 개선 2026-12-04 22:36: unpaidCompanies 추가
import { companyParts } from '@/components/CompanyMark' // ✏️ 정기 개선 2026-12-04 22:36: 계좌 변경 한 줄에 부르는 이름만
import ProfileJump from '@/components/ProfileJump' // ✏️ 정기 개선 2026-12-24 21:35: '바로 가기' 칩 (새로 추가)

export const metadata: Metadata = { title: '내 정보' }

/**
 * 여러 회사가 함께 쓰는 앱: 내 계좌·연락처·사진을 어느 회사가 보는지 (지원했거나 소속된 회사만 — 관리자 화면과 같은 기준)
 * 접힌 한 줄에 첫 글자·곳 수 · 펼치면 회사 이름 (누르면 그 회사 화면)
 */
// ✏️ 정기 개선 2026-12-03 07:36: views — 목록에 있는 회사가 최근 90일에 '전체 보기'로 연 내 정보 (회사마다 가장 최근 · 못 읽으면 null이라 줄을 숨김)
function SeenBy({ list, views = null }: { list: { id: string; name: string }[]; views?: Map<string, { at: string; fields: string[] }> | null }) {
  const opened = views ? list.flatMap((c) => (views.has(c.id) ? [{ ...c, ...views.get(c.id)! }] : [])).sort((a, b) => b.at.localeCompare(a.at)) : null
  // 접힌 줄: 최근 7일 안에 연 회사 수 (있을 때만 · 주황 짧게)
  const recent7 = opened?.filter((v) => Date.now() - new Date(v.at).getTime() < 7 * 86_400_000).length ?? 0
  return (
    <details id="seen-by" className="group scroll-mt-20 border-t border-line pt-3" data-seen-by>
      <summary className="flex cursor-pointer list-none items-center gap-2 text-sm select-none before:hidden [&::-webkit-details-marker]:hidden">
        <Icon name="shield" className="shrink-0 text-brand-600" />
        <b className="min-w-0 flex-1 truncate">내 정보를 보는 회사</b>
        {/* 첫 글자 겹쳐 보이기 (3곳까지) */}
        {list.length > 0 && (
          <span aria-hidden className="flex shrink-0 -space-x-1.5" data-seen-marks>
            {list.slice(0, 3).map((c) => (
              <CompanyMark key={c.id} name={c.name} className="size-6 rounded-full text-xs ring-2 ring-white" />
            ))}
          </span>
        )}
        {recent7 > 0 && (
          <span className="badge shrink-0 bg-amber-50 text-amber-700" data-seen-recent>
            열람 {recent7}
          </span>
        )}
        <span className="shrink-0 font-semibold text-sub tabular-nums" data-seen-count>
          {list.length}곳
        </span>
        <svg aria-hidden viewBox="0 0 20 20" className="size-4 shrink-0 text-mute transition-transform duration-200 group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="m5 8 5 5 5-5" />
        </svg>
      </summary>
      <p className="mt-2 text-sm text-sub" data-seen-note>
        {list.length ? '지원한 회사 담당자만 볼 수 있어요' : '아직 없어요 · 지원하면 그 회사 담당자만 봐요'}
      </p>
      {list.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {list.map((c, i) => (
            <li key={c.id} className="max-w-full animate-pop" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
              <Link href={`/?co=${c.id}`} className="flex max-w-full items-center gap-1.5 rounded-full bg-bg py-1 pr-3 pl-1 text-sm font-semibold transition active:scale-95" data-seen-co>
                <CompanyMark name={c.name} className="size-6 rounded-full text-xs" />
                <span className="truncate">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {/* ✏️ 정기 개선 2026-12-03 07:36: 가린 정보를 연 기록 (회사 · 본 항목 · 언제) — 하루 안이면 주황, 줄마다 짧게 톡 (움직임 줄이기면 바로) */}
      {opened && list.length > 0 && (
        <div className="mt-3 border-t border-line pt-2.5" data-seen-views>
          <p className="text-xs font-semibold text-mute">가린 정보를 연 기록 · 최근 90일</p>
          {opened.length === 0 ? (
            <p className="mt-1 text-sm text-sub" data-seen-views-none>
              아직 연 회사가 없어요
            </p>
          ) : (
            <ul className="mt-1.5 space-y-2">
              {opened.slice(0, 5).map((v, i) => {
                const fresh = Date.now() - new Date(v.at).getTime() < 86_400_000
                return (
                  <li
                    key={v.id}
                    className="flex animate-pop items-center gap-2 [animation-duration:250ms] motion-reduce:animate-none"
                    style={{ animationDelay: `${i * 40}ms` }}
                    data-seen-view={v.id}
                  >
                    <CompanyMark name={v.name} className="size-6 shrink-0 rounded-full text-xs" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{v.name}</p>
                      <p className="text-xs text-sub" data-seen-view-fields>
                        {v.fields.join(' · ')}
                      </p>
                    </div>
                    <span className={`shrink-0 text-xs whitespace-nowrap tabular-nums ${fresh ? 'font-semibold text-amber-700' : 'text-mute'}`} data-seen-view-when={fresh ? 'fresh' : 'old'}>
                      {ago(v.at)}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </details>
  )
}

// ✏️ 정기 개선 2026-12-07 11:35: props 추가 — 공고에서 '계좌 등록'으로 왔는지(?from=공고) 읽으려고 (예전: ProfilePage())
export default async function ProfilePage(props: PageProps<'/me/profile'>) {
  const user = await requireUser('/me/profile')
  const { data: me } = await db()
    .from('users')
    .select('name, phone, rrn_masked, address, emergency_phone, bank_name, bank_account_enc, account_holder, photo_at, careers, created_at, member_type, specialty, intro, portfolio_url, biz_name, biz_no')
    .eq('id', user.id)
    .single()
  if (!me) return null
  // 커뮤니티 별명 (따로 읽음: 못 읽어도 내 정보 화면은 그대로)
  const type: MemberType = me.member_type === 'expert' || me.member_type === 'vendor' ? me.member_type : 'worker'
  // ✏️ 정기 개선 2026-12-18 10:35: 이 앱에서 일한 행사 (내 근무 기록만 · 업체 계정은 경력 칸이 없어 안 읽음 · 못 읽으면 빈 목록 → 예전 화면 그대로)
  const workedP = type !== 'vendor' ? workedCareers(user.id).catch(() => [] as CareerSuggest[]) : Promise.resolve([] as CareerSuggest[])
  // ✏️ 정기 개선 2027-01-02 22:35: 탈퇴 칸 '확정된 근무 n건이 남아 있어요' (내 지원만 · 못 읽으면 null → 예전 칸 그대로 · 나란히 읽음)
  const leftP = withdrawLeft(user.id).catch(() => null as WithdrawLeft | null)
  // ✏️ 정기 개선 2026-12-04 22:36: owed 추가 (예전: [nickname, activity, seenBy, askers, infoViews])
  const [nickname, activity, seenBy, askers, infoViews, owed] = await Promise.all([ // ✏️ 2026-12-03 07:36 infoViews
    db()
      .from('users')
      .select('nickname')
      .eq('id', user.id)
      .maybeSingle()
      .then((r) => (r.data as { nickname: string | null } | null)?.nickname ?? ''),
    me.member_type === 'vendor' ? { posts: 0, comments: 0, likes: 0 } : myActivity(user.id),
    // 내 정보를 볼 수 있는 회사 (알바만 · 못 읽으면 칸을 숨김 — '아무도 못 봐요'로 잘못 보이지 않게)
    type === 'worker' ? companiesSeeingWorker(user.id).catch(() => null) : null,
    // 계좌 등록을 요청한 회사 (계좌가 없는 알바만 · 못 읽으면 줄을 숨김 — 정기 개선 2026-11-26 05:35)
    type === 'worker' && !me.bank_account_enc ? accountAskers(user.id).catch(() => []) : [],
    // ✏️ 정기 개선 2026-12-03 07:36: 내 가린 정보를 연 기록 (알바만 · 못 읽으면 null → 기록 줄을 숨김)
    type === 'worker' ? infoViewsOfWorker(user.id).catch(() => null) : null,
    // ✏️ 정기 개선 2026-12-04 22:36: 계좌가 있으면 아직 지급 전인 근무가 있는 회사 (계좌를 바꾸는 동안 '저장하면 ○○에 알려요' · 못 읽으면 줄을 숨김)
    me.bank_account_enc ? unpaidCompanies(user.id).catch(() => []) : [],
  ])
  const vendor = type === 'vendor'
  const worked = await workedP // ✏️ 정기 개선 2026-12-18 10:35
  // ✏️ 정기 개선 2026-12-18 10:35: 경력이 비어 있고 일한 행사가 있으면 '정보 채우기' 칸 아래 말을 '일한 행사 n개 넣기'로 (누르면 경력 칸이 펼쳐짐 · 예전: '확정될 때 참고해요'만)
  const careerWhy = worked.length > 0 ? `일한 행사 ${worked.length}개 넣기` : '확정될 때 참고해요'
  // 정보 채우기: 비어 있는 항목을 눌러 바로 그 칸으로 (급여·현장 연락이 빨라지게). 유형마다 다름
  const checks = vendor
    ? [
        { key: 'account', label: '대금 계좌', done: !!me.bank_account_enc, href: '#bank_account', why: '대금을 바로 받아요' },
        { key: 'specialty', label: '분야', done: !!me.specialty, href: '#pro', why: '견적 요청을 받아요' },
        { key: 'intro', label: '한 줄 소개', done: !!me.intro, href: '#pro', why: '업체 고를 때 봐요' },
      ]
    : [
        { key: 'photo', label: '얼굴 사진', done: !!me.photo_at, href: '#photo', why: '담당자가 알아봐요' },
        { key: 'account', label: type === 'expert' ? '대금 계좌' : '급여 계좌', done: !!me.bank_account_enc, href: '#bank_account', why: type === 'expert' ? '대금을 바로 받아요' : '급여를 바로 받아요' },
        { key: 'emergency', label: '비상연락처', done: !!me.emergency_phone, href: '#emergency_phone', why: '급할 때 연락해요' },
        type === 'expert'
          ? { key: 'specialty', label: '전문 분야', done: !!me.specialty, href: '#pro', why: '맞는 의뢰를 받아요' }
          : { key: 'address', label: '주소', done: !!me.address, href: '#address', why: '계약서에 들어가요' },
        { key: 'careers', label: type === 'expert' ? '참여한 행사' : '행사 경력', done: Array.isArray(me.careers) && me.careers.length > 0, href: '#careers', why: careerWhy }, // ✏️ 정기 개선 2026-12-18 10:35: why (예전: '확정될 때 참고해요')
      ]
  const doneN = checks.filter((c) => c.done).length
  // ✏️ 정기 개선 2026-12-24 21:35: '바로 가기' 칩 (새로 추가) — 맨 아래 설정 칸(알림·글자·화면·비밀번호)과 이미 채운 칸(계좌·전문 정보·경력).
  //   아직 빈 칸은 위 '정보 채우기'가 그 칸으로 데려가서 칩에서 뺌 (같은 길을 두 번 안 보이게)
  const filled = (k: string) => checks.find((c) => c.key === k)?.done !== false
  const jump = [
    ...(filled('account') ? [{ id: 'account', label: '계좌·연락처', icon: '💳' }] : []),
    ...(type !== 'worker' && filled('specialty') && filled('intro') ? [{ id: 'pro', label: vendor ? '업체 정보' : '전문 정보', icon: '🎛️' }] : []),
    ...(!vendor && filled('careers') ? [{ id: 'careers', label: type === 'expert' ? '참여한 행사' : '경력', icon: '📝' }] : []),
    { id: 'push', label: '알림', icon: '🔔' },
    { id: 'display', label: '글자·화면', icon: '가' },
    { id: 'pin', label: '비밀번호', icon: '🔒' },
  ]
  // ✏️ 정기 개선 2026-12-07 08:35: 방금 채운 항목 알림에 넘길 값 (항목 이름만 · 값은 넘기지 않음)
  const donePop = {
    userId: user.id,
    done: checks.filter((c) => c.done).map((c) => c.key),
    total: checks.length,
    labels: Object.fromEntries(checks.map((c) => [c.key, c.label])),
    why: `확정·${type === 'expert' || vendor ? '대금이' : '급여가'} 빨라져요`,
  }
  // ✏️ 정기 개선 2026-12-07 11:35: 공고 화면의 '급여 계좌를 등록해 주세요'로 왔으면(?from=공고) 그 공고 — 내가 지원한 공고만 (취소한 지원 빼고 · 남의 공고 번호면 없음 · 못 읽으면 없음)
  const fromId = await props.searchParams.then((sp) => (typeof sp.from === 'string' && isUuid(sp.from) ? sp.from : null))
  const fromJob =
    fromId && !vendor
      ? await Promise.resolve(db().from('applications').select('job:jobs(id, title)').eq('job_id', fromId).eq('user_id', user.id).neq('status', 'cancelled').limit(1)).then(
          (r) => ((r.data?.[0] as { job?: { id: string; title: string } | null } | undefined)?.job ?? null),
          () => null,
        )
      : null
  // ✏️ 정기 개선 2026-12-31 16:35: 서류 화면의 '계약서의 내 주소 칸이 비어 있어요'로 왔으면(?doc=서류) 그 서류 — 내 서명 전 서류만 (남의 서류·서명한 서류 번호면 없음) — 새로 추가
  const docId = await props.searchParams.then((sp) => (typeof sp.doc === 'string' && isUuid(sp.doc) ? sp.doc : null))
  const fromDoc =
    docId && !vendor
      ? await Promise.resolve(db().from('signed_docs').select('id, title').eq('id', docId).eq('user_id', user.id).eq('status', 'pending').maybeSingle()).then(
          (r) => (r.data as { id: string; title: string } | null) ?? null,
          () => null,
        )
      : null
  return (
    <div className="space-y-4">
      <OpenOnHash />
      {/* ✏️ 정기 개선 2026-12-07 11:35: 공고에서 계좌 등록하러 왔고 계좌가 저장됐으면 → 화면 위에 '✓ 급여 계좌 등록 끝 · 공고로 →' (새로 추가) */}
      {fromJob && me.bank_account_enc && <ProfileReturn jobId={fromJob.id} title={fromJob.title} label={checks.find((c) => c.key === 'account')?.label ?? '계좌'} />}
      {/* ✏️ 정기 개선 2026-12-31 16:35: 서류에서 주소 채우러 왔고 주소가 저장됐으면 → '✓ 주소 등록 끝 · 서류로 →' (새로 추가 · 돌아가면 서류에 '✓ 내 주소가 계약서에 들어갔어요') */}
      {fromDoc && me.address?.trim() && <ProfileReturn jobId="" title={fromDoc.title} label="주소" href={`/docs/${fromDoc.id}?addr=1`} go="서류로 →" />}
      <Link href={vendor ? '/pro' : '/me'} className="tap text-sm font-semibold text-sub" transitionTypes={['nav-back']}>
        {/* 아래 탭 이름과 같게 (전문가는 '내 일') */}
        {vendor ? '← 홈' : type === 'expert' ? '← 내 일' : '← 내 근무'}
      </Link>
      {/* ✏️ 정기 개선 2026-12-24 21:35: '바로 가기' 칩 줄 (새로 추가) — 누르면 그 칸으로 내려가 테두리가 짧게 한 번 */}
      <ProfileJump items={jump} />
      {doneN < checks.length && (
        <section className="card space-y-3 ring-brand-100">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold">
              정보 채우기 <span className="tabular-nums text-brand-700">{doneN}/{checks.length}</span>
            </h2>
            <span className="text-xs text-mute">다 채우면 확정·{type === 'expert' ? '대금이' : '급여가'} 빨라져요</span>
          </div>
          {/* ✏️ 정기 개선 2026-12-07 08:35: 지난번 본 뒤 새로 채운 항목이 있으면 '✓ 방금 채웠어요 · 급여 계좌' 한 줄 + 막대의 그 칸이 잠깐 초록 (새로 추가) */}
          <ProfileDonePop {...donePop} />
          {/* 채운 칸이 왼쪽부터 차례로 차오름 (짧게 · '움직임 줄이기'면 바로) */}
          <div className="flex gap-1" aria-hidden data-profile-bar>
            {checks.map((c, i) => (
              <span key={c.key} className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-bg">
                {i < doneN && (
                  <span
                    className="absolute inset-0 origin-left animate-[grow_0.26s_var(--ease-spring)_both] rounded-full bg-brand-600"
                    style={{ animationDelay: `${i * 80}ms` }}
                    data-profile-fill
                  />
                )}
              </span>
            ))}
          </div>
          {/* 빈 항목은 두 칸씩 (위아래로 덜 길게) — 누르면 그 칸으로 */}
          <ul data-profile-checks className="grid grid-cols-2 gap-1.5">
            {checks
              .filter((c) => !c.done)
              .map((c) => (
                <li key={c.key}>
                  <a href={c.href} className="flex h-full items-center gap-1.5 rounded-xl bg-bg px-3 py-2 text-sm transition active:scale-[0.98]">
                    <span className="min-w-0 flex-1">
                      <b className="block truncate">{c.label}</b>
                      <span className="block truncate text-xs text-sub">{c.why}</span>
                    </span>
                    <span aria-hidden className="shrink-0 text-base font-bold text-brand-600">›</span>
                  </a>
                </li>
              ))}
          </ul>
        </section>
      )}
      {/* ✏️ 정기 개선 2026-12-07 08:35: 마지막 칸까지 채우면 (예전: 칸이 말없이 사라짐) 그 자리에 '✓ 정보를 다 채웠어요' 작은 카드 — 그때 한 번만 */}
      {doneN >= checks.length && <ProfileDonePop {...donePop} />}
      {vendor ? (
        <div className="card space-y-1">
          <p className={`badge ${MEMBER_TYPES.vendor.badge}`}>🏢 외주 업체</p>
          <h1 className="text-xl font-extrabold">{me.biz_name ?? me.name}</h1>
          <p className="text-sm text-sub">
            담당 {me.name} · <span className="whitespace-nowrap">{phoneFmt(me.phone)}</span>
            {me.biz_no && <span className="whitespace-nowrap"> · {bizNoFmt(me.biz_no)}</span>}
          </p>
        </div>
      ) : (
        // ✏️ 정기 개선 2026-12-24 21:35: data-target-land 추가 ('정보 채우기'의 '얼굴 사진'으로 내려오면 테두리가 짧게 한 번 · 예전: 없음)
        <div id="photo" className="card scroll-mt-20 space-y-3 bg-[radial-gradient(120%_90%_at_0%_0%,color-mix(in_oklab,var(--color-brand-500)_12%,white),white_65%)]" data-profile-hero data-target-land>
          <PhotoUpload userId={user.id} name={me.name} photoAt={me.photo_at}>
            <h1 className="text-xl font-extrabold">{me.name}</h1>
            {/* 번호 두 줄 (한 줄에 이어 쓰면 휴대폰에서 '·'만 줄 끝에 남아 꺾임) */}
            <p className="mt-0.5 text-sm text-sub tabular-nums" data-profile-ids>
              <span className="block">{phoneFmt(me.phone)}</span>
              <span className="block">{me.rrn_masked ?? '주민번호 미등록'}</span>
            </p>
          </PhotoUpload>
          {/* 어디에 요청하는지 바로: 문의 화면으로 (바꿀 정보 문구를 첫 빠른 답장으로) */}
          <p className="hint">
            이름·주민등록번호·휴대폰 번호를 바꾸려면 담당자에게 요청해 주세요.{' '}
            <Link href="/me/chat?ask=info" className="tap font-semibold whitespace-nowrap text-brand-600" data-ask-info>
              문의하기 →
            </Link>
          </p>
          {seenBy && <SeenBy list={seenBy} views={infoViews} />}
        </div>
      )}
      {/* 가입 유형: 아르바이트 ↔ 전문가 (외주 업체는 사업자라 그대로) */}
      <section id="type" className="card scroll-mt-20 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-bold">가입 유형</h2>
          <span className={`badge ${MEMBER_TYPES[type].badge}`}>
            {MEMBER_TYPES[type].emoji} {MEMBER_TYPES[type].label}
          </span>
        </div>
        <p className="text-sm text-sub">{MEMBER_TYPES[type].desc}</p>
        {!vendor && (
          <form action={changeMemberType.bind(null, type === 'worker' ? 'expert' : 'worker')}>
            <ConfirmSubmit className="btn-gray btn-sm" confirmText={type === 'worker' ? '전문가로 바꿀까요? 알바 공고 대신 전문가 의뢰를 봐요' : '아르바이트로 바꿀까요? 전문가 의뢰 대신 알바 공고를 봐요'}>
              {type === 'worker' ? '🎛️ 전문가로 바꾸기' : '🙋 아르바이트로 바꾸기'}
            </ConfirmSubmit>
          </form>
        )}
      </section>
      {/* 커뮤니티 별명: 게시판·후기에 실명 대신 보임 (외주 업체는 읽기만이라 없음) */}
      {!vendor && (
        <section id="nickname" className="card scroll-mt-20 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold">커뮤니티 별명</h2>
            <Link href="/community" className="tap text-sm font-semibold text-brand-600">
              커뮤니티 →
            </Link>
          </div>
          <p className="text-sm text-sub">게시판 글·댓글과 회사 후기에 이름 대신 이 별명이 보여요.{!nickname && ' 아직 없으면 처음 글을 쓸 때 자동으로 정해져요.'}</p>
          <NicknameForm current={nickname} />
          {/* 내 커뮤니티 활동 (숫자가 0부터 올라감) */}
          {activity.posts + activity.comments > 0 && (
            <dl className="grid grid-cols-3 gap-2 text-center" data-my-activity>
              {(
                [
                  ['쓴 글', activity.posts],
                  ['단 댓글', activity.comments],
                  ['받은 ❤️', activity.likes],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="rounded-xl bg-bg py-2.5">
                  <dd className="text-lg font-extrabold tabular-nums">
                    <LiveNumber value={v} countUp />
                  </dd>
                  <dt className="text-xs text-sub">{k}</dt>
                </div>
              ))}
            </dl>
          )}
        </section>
      )}
      {type !== 'worker' && (
        // ✏️ 정기 개선 2026-12-24 21:35: rounded-[22px] · data-target-land 추가 (바로 가기로 내려오면 카드 모양대로 테두리 한 번 · 예전: className="scroll-mt-20")
        <div id="pro" className="scroll-mt-20 rounded-[22px]" data-target-land>
          <ProInfoForm
            vendor={vendor}
            initial={{
              specialty: me.specialty ?? '',
              intro: me.intro ?? '',
              portfolio_url: me.portfolio_url ?? '',
              biz_name: me.biz_name ?? '',
              biz_no: me.biz_no ?? '',
            }}
          />
        </div>
      )}
      {/* ✏️ 정기 개선 2026-12-24 21:35: rounded-[22px] · data-target-land 추가 (예전: className="scroll-mt-20") */}
      <div id="account" className="scroll-mt-20 rounded-[22px]" data-target-land>
      <ProfileForm
        initial={{
          address: me.address ?? '',
          emergency_phone: me.emergency_phone ?? '',
          bank_name: me.bank_name ?? '',
          bank_account: decrypt(me.bank_account_enc) ?? '',
          account_holder: me.account_holder ?? '',
        }}
        // 급여·계약서에 꼭 필요한 칸 — 비어 있는 동안 노란 테두리 (비상연락처는 선택이라 빼고, 주소는 알바만 계약서에 들어감)
        need={type === 'worker' ? ['bank_account', 'address'] : ['bank_account']}
        // 알바는 본인 명의 계좌로 지급 (예금주가 다른 이름이면 바로 한 줄)
        ownName={type === 'worker' ? me.name : undefined}
        // ✏️ 정기 개선 2026-12-10 09:35: 비상연락처에 내 번호를 쓰면 바로 한 줄 (내 번호는 이 화면에 이미 있는 내 정보 · 예전: 안 넘김)
        ownPhone={me.phone}
        payWord={type === 'worker' ? '급여' : '대금'}
        waiting={askers.length ? askersText(askers) : undefined}
        // ✏️ 정기 개선 2026-12-04 22:36: 지급 전인 회사 · 건수 (계좌를 바꾸는 동안 한 줄 · 좁은 한 줄이라 '주식회사' 같은 말은 빼고 부르는 이름만)
        owed={owed.length ? { to: askersText(owed.map((c) => ({ name: companyParts(c.name).core.trim() }))), n: owed.reduce((k, c) => k + c.n, 0) } : undefined}
      />
      </div>
      {!vendor && (
        // ✏️ 정기 개선 2026-12-24 21:35: rounded-[22px] · data-target-land 추가 (예전: className="scroll-mt-20")
        <div id="careers" className="scroll-mt-20 rounded-[22px]" data-target-land>
          {/* ✏️ 정기 개선 2026-12-18 10:35: suggest 넘김 (예전: <CareerForm initial={(me.careers as Career[] | null) ?? []} />) */}
          <CareerForm initial={(me.careers as Career[] | null) ?? []} suggest={worked} />
        </div>
      )}
      {/* ✏️ 정기 개선 2026-12-24 21:35: data-target-land 추가 (예전: 없음) */}
      <div id="push" className="card scroll-mt-20 space-y-3 p-4" data-push-settings data-target-land>
        <PushToggle publicKey={pushPublicKey()} />
        <PushLevel initial={await myPushLevel()} />
      </div>
      {/* ✏️ 정기 개선 2026-12-24 21:35: id="display" · scroll-mt-20 · data-target-land 추가 (바로 가기 '글자·화면' · 예전: <div className="card divide-y divide-line p-0 [&>*]:p-4">) */}
      <div id="display" className="card scroll-mt-20 divide-y divide-line p-0 [&>*]:p-4" data-target-land>
        <TextSizeToggle />
        <ThemeToggle />
      </div>
      {/* ✏️ 정기 개선 2026-12-24 21:35: 바로 가기 '비밀번호'가 내려올 자리로 감쌈 (예전: <PinForm /> 그대로 · 접힌 칸은 OpenOnHash가 펼침) */}
      <div id="pin" className="scroll-mt-20 rounded-[22px]" data-target-land>
        <PinForm />
      </div>
      {/* ✏️ 정기 개선 2027-01-02 22:35: left 더함 (예전: <WithdrawForm />) */}
      <WithdrawForm left={await leftP} />
    </div>
  )
}
