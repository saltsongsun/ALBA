import type { Metadata } from 'next'
import Link from 'next/link'
import Icon from '@/components/Icon'
import Flash from '@/components/Flash'
import Fold from '@/components/Fold'
import JobForm from '@/components/JobForm'
import OneAtATime from '@/components/OneAtATime'
import { ConfirmSubmit, SubmitButton } from '@/components/ui' // ✏️ 정기 개선 2027-01-01 13:35: ConfirmSubmit 더함 (이미 가져온 공고는 두 번 눌러 확인) · 예전: import { SubmitButton } from '@/components/ui'
import { importJobFromCompany } from '@/app/actions/admin'
import { fmtDate, kstDate } from '@/lib/time' // ✏️ 정기 개선 2027-01-02 03:35: kstDate 더함 (새해 최저임금으로 시급 기본값 올려 넣기) · 예전: import { fmtDate } from '@/lib/time'
import { minWageOn } from '@/lib/wage2027' // ✏️ 정기 개선 2027-01-02 03:35: 오늘 기준 최저 시급 (새로 더함)
import { getSettings, hasSeal } from '@/lib/data'
import { db, must } from '@/lib/db'
import { withTplGaps } from '@/lib/docs' // ✏️ 정기 개선 2026-12-09 14:35: 서식에 빠진 꼭 넣을 칸 (새로 추가)
import { contactLabel } from '@/lib/format'
import { requireAdmin } from '@/lib/session'
import { otherCompanyContracts } from '@/lib/otherTemplates'
import { missingSetup } from '@/lib/setup'
import { recentJobValues, recentTimes } from '@/lib/recent-job' // ✏️ 정기 개선 2026-12-30 14:35: recentTimes 더함 (예전: recentJobValues만)
import NewJobCoSwitch from '@/components/NewJobCoSwitch' // ✏️ 정기 개선 2027-01-01 10:35: '다른 회사에 올리나요?' 칩 (새 파일)
import { importedHereOf } from '@/lib/copiedTo' // ✏️ 정기 개선 2027-01-01 13:35: 이미 이 회사로 가져온 공고 (새로 더함)
import { sameDayJobs } from '@/lib/sameDayJobs' // ✏️ 정기 개선 2026-12-18 21:35: 같은 날 다른 행사 (새로 추가)

export const metadata: Metadata = { title: '새 공고' }

// ✏️ 정기 개선 2027-01-01 13:35 (새로 추가): 가져온 공고 상태 글자 (공고 화면 '더보기'의 복사한 회사 줄과 같은 말)
const IMPORT_STATUS: Record<string, string> = { draft: '임시 저장', open: '모집 중', closed: '마감', done: '끝남', cancelled: '취소' }

export default async function NewJobPage(props: PageProps<'/admin/jobs/new'>) {
  const admin = await requireAdmin()
  const sp = await props.searchParams
  // 내가 대표·관리자로 있는 다른 회사 (최고 관리자 권한으로만 보이는 회사는 빼고) — 그 회사 공고로 시작할 수 있게
  const mine = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super')
  // ✏️ 정기 개선 2026-12-18 21:35: sameDay 추가 (이 회사 + 내 다른 회사의 120일 안 행사 · 예전: [settings, sealSet, templates, recent, others, otherTpls])
  const [settings, sealSet, templates, recent0, others, otherTpls, sameDay] = await Promise.all([ // ✏️ 정기 개선 2026-12-30 14:35: recent → recent0 (아래에서 '최근 시간'만 채워 recent로 · 예전: recent)
    getSettings(admin.companyId),
    hasSeal(admin.companyId),
    db()
      .from('doc_templates')
      // ✏️ 정기 개선 2026-12-09 14:35: body도 읽어 빠진 꼭 넣을 칸(gaps)만 넘김 (글 전체는 화면에 안 보냄) · 예전: select('id, title, kind, is_default')
      .select('id, title, kind, is_default, body').eq('company_id', admin.companyId)
      .eq('active', true)
      .order('created_at')
      .then((r) => withTplGaps(must(r) as { id: string; title: string; kind: string; is_default: boolean; body: string }[])),
    // 이 회사가 지난 공고에 쓴 장소·지급일 안내·현장 담당자·추가 조건 (다시 치지 않고 눌러서 넣게 · 못 읽어도 등록은 그대로)
    db()
      .from('jobs')
      // ✏️ 정기 개선 2026-11-27 13:36: early_clamp 함께 읽음 (지난 공고처럼 켜기 칩) · 15:36: gps_required · auto_approve도
      // ✏️ 정기 개선 2026-12-02 13:36: meeting_point · dress_code · supplies도 (집결·복장·준비물 '최근' 칩 · 이 회사 공고만은 그대로)
      // ✏️ 정기 개선 2026-12-25 20:35: title도 읽음 ('일 특징' 최근 칩 설명 · 이 회사 공고만은 그대로) · 예전: select('…, supplies, created_at')
      // ✏️ 정기 개선 2026-12-30 14:35: start_time · end_time도 읽음 ('최근 시간' 칩 · 이 회사 공고만은 그대로) · 예전: select('…, supplies, title, created_at')
      // ✏️ 정기 개선 2027-01-01 16:35: pay_type · hourly_wage · daily_wage · allowance · allowance_label도 읽음 ('최근 급여' 칩 · 이 회사 공고만은 그대로) · 예전: select('…, title, start_time, end_time, created_at')
      .select('location_name, address, lat, lng, gps_radius_m, pay_day, manager_name, manager_phone, conditions, early_clamp, gps_required, auto_approve, meeting_point, dress_code, supplies, title, start_time, end_time, pay_type, hourly_wage, daily_wage, allowance, allowance_label, created_at').eq('company_id', admin.companyId)
      .order('created_at', { ascending: false })
      .limit(20)
      .then(
        (r) => recentJobValues((r.data ?? []) as Parameters<typeof recentJobValues>[0]),
        () => recentJobValues([]),
      ),
    // 내 다른 회사의 최근 공고 6개 (취소한 공고 빼고 · 못 읽어도 화면은 그대로)
    mine.length
      ? db()
          .from('jobs')
          .select('id, title, company_id, start_date, end_date, status, created_at')
          .in('company_id', mine.map((c) => c.id))
          .neq('status', 'cancelled')
          .order('created_at', { ascending: false })
          .limit(6)
          .then(
            (r) => ((r.data ?? []) as { id: string; title: string; company_id: string; start_date: string; end_date: string; status: string }[]).filter((j) => j.status !== 'cancelled' && mine.some((c) => c.id === j.company_id)),
            () => [],
          )
      : Promise.resolve([] as { id: string; title: string; company_id: string; start_date: string; end_date: string; status: string }[]),
    // 내 다른 회사의 계약서 서식 (이 회사에 계약서 서식이 없을 때 공고 쓰기에서 바로 가져오게 · 정기 개선 2026-11-25 12:35)
    otherCompanyContracts(admin),
    sameDayJobs(admin),
  ])
  // ✏️ 정기 개선 2026-12-30 14:35 (새로 추가): 이 회사에 시각이 적힌 지난 공고가 없으면(새 회사) 내 다른 회사(대표·관리자로 있는 곳만 · 최고 관리자로만 보는 회사 빼고) 최근 공고의 시작~종료 시각 2개
  //   시각만 넘김 (제목·회사 이름·사람 정보 없음) · 못 읽으면 칩 없이 그대로
  // ✏️ 정기 개선 2026-12-31 06:35: 이 회사에 장소가 적힌 지난 공고가 없을 때도 같은 내 다른 회사 공고에서 장소 2개 ('최근 장소' 칩 자리에 '내 다른 회사')
  //   장소명·주소·좌표·반경만 넘김 (제목·회사 이름·사람 정보 없음) · 시간과 장소는 따로: 이 회사 값이 있으면 그 값 그대로 · 못 읽으면 칩 없이 그대로
  //   예전: !recent0.times?.length 일 때만 읽고 select('start_time, end_time, conditions, company_id, status, created_at') · times만 채움
  // ✏️ 정기 개선 2027-01-01 13:35 (새로 추가): '내 다른 회사 공고로 시작' 목록의 공고를 이미 이 회사로 가져왔거나 복사해 왔는지 (같은 공고가 겹으로 생기는 실수 막기)
  //   지금 회사(admin.companyId)가 받은 기록만 · 가져온 공고가 지금도 이 회사에 있을 때만 · 못 읽으면 표시 없이 예전처럼
  const importedHere = others.length ? await importedHereOf(others.map((j) => j.id), admin.companyId).catch(() => new Map<string, never>()) : new Map<string, never>()
  const needTimes = !recent0.times?.length
  const needPlaces = !recent0.places.length
  // ✏️ 정기 개선 2026-12-31 07:35 (새로 추가): 지급일 안내·복장·준비물도 이 회사 지난 공고에 없으면 같은 내 다른 회사 공고에서 2개씩 (칸마다 따로 · 글자만 넘김 · 현장 담당자처럼 사람 정보는 안 가져옴)
  const needPay = !recent0.payDays.length
  const needDress = !recent0.dresses?.length
  const needSupply = !recent0.supplyList?.length
  // ✏️ 정기 개선 2027-01-01 16:35 (새로 추가): 급여도 이 회사 지난 공고에 없으면(새 회사) 같은 내 다른 회사 공고에서 2개 (형태·금액·1일 수당만 · 제목·회사 이름·사람 정보 없음)
  const needPays = !recent0.pays?.length
  const recent =
    // ✏️ 정기 개선 2026-12-31 07:35: 지급일·복장·준비물이 없을 때도 읽음 · select에 pay_day, dress_code, supplies 더함 (예전: (needTimes || needPlaces) 일 때만 · select('start_time, end_time, conditions, location_name, address, lat, lng, gps_radius_m, company_id, status, created_at'))
    (needTimes || needPlaces || needPay || needDress || needSupply || needPays) && mine.length // ✏️ 정기 개선 2027-01-01 16:35: needPays 더함
      ? await db()
          .from('jobs')
          // ✏️ 정기 개선 2027-01-01 16:35: 급여 칸(pay_type · hourly_wage · daily_wage · allowance · allowance_label)도 읽음 (이 회사 지난 공고에 급여가 없을 때 '내 다른 회사' 급여 칩 · 금액만 넘김) · 예전: select('…, supplies, company_id, status, created_at')
          .select('start_time, end_time, conditions, location_name, address, lat, lng, gps_radius_m, pay_day, dress_code, supplies, pay_type, hourly_wage, daily_wage, allowance, allowance_label, company_id, status, created_at')
          .in('company_id', mine.map((c) => c.id))
          .neq('status', 'cancelled')
          .order('created_at', { ascending: false })
          .limit(10)
          .then(
            (r) => {
              const rows = ((r.data ?? []) as (Parameters<typeof recentTimes>[0][number] & Parameters<typeof recentJobValues>[0][number] & { company_id: string; status: string })[]).filter((j) => j.status !== 'cancelled' && mine.some((c) => c.id === j.company_id))
              const times = needTimes ? recentTimes(rows, 2) : []
              // ✏️ 정기 개선 2026-12-31 07:35: 같은 줄들에서 한 번만 계산 (예전: needPlaces일 때 recentJobValues(rows).places만)
              const sib = recentJobValues(rows)
              const places = needPlaces ? sib.places.slice(0, 2) : []
              const payDays = needPay ? sib.payDays.slice(0, 2) : []
              const dresses = needDress ? (sib.dresses ?? []).slice(0, 2) : []
              const supplyList = needSupply ? (sib.supplyList ?? []).slice(0, 2) : []
              // ✏️ 정기 개선 2027-01-01 16:35 (새로 추가): 급여 2개 (이 회사 값이 있으면 그 값 그대로)
              const pays = needPays ? (sib.pays ?? []).slice(0, 2) : []
              return {
                ...recent0,
                ...(times.length ? { times, timesOther: true } : {}),
                ...(places.length ? { places, placesOther: true } : {}),
                // ✏️ 정기 개선 2026-12-31 07:35 (새로 추가): 지급일 안내·복장·준비물 (이 회사 값이 있으면 그 값 그대로)
                ...(payDays.length ? { payDays, payDaysOther: true } : {}),
                ...(dresses.length ? { dresses, dressesOther: true } : {}),
                ...(supplyList.length ? { supplyList, supplyOther: true } : {}),
                // ✏️ 정기 개선 2027-01-01 16:35 (새로 추가): 급여
                ...(pays.length ? { pays, paysOther: true } : {}),
              }
            },
            () => recent0,
          )
      : recent0
  // 이 회사의 계약서·명세서에 들어갈 정보가 비어 있으면 올리기 전에 알려 줌 (막지는 않음)
  const missing = missingSetup(settings, sealSet)
  const multi = admin.companies.length > 1
  // ✏️ 정기 개선 2027-01-01 15:35 (새로 추가): 현장 담당자 '나로 채우기' 칩에 쓸 내 이름·번호 — 이 회사 관리자(대표·관리자)로 들어온 경우만 (운영자가 둘러볼 때·번호 없으면 없음 · 회사 설정 '내 이름·번호로 채우기'와 같은 규칙)
  const myRole = admin.companies.find((c) => c.id === admin.companyId)?.role
  const myFill = myRole && myRole !== 'super' && admin.phone ? { name: admin.name, phone: admin.phone } : undefined
  // ✏️ 정기 개선 2027-01-01 10:35 (새로 추가): 방금 위 회사 고르기·아래 칩으로 이 회사로 바꿨는지 (switchCompany 안내 '○○ 화면으로 바꿨어요' · 회사 이름 줄을 한 번 강조할 때만 씀)
  const justSwitched = typeof sp.m === 'string' && sp.m.startsWith(admin.companyName) && sp.m.includes('화면으로 바꿨어요')
  return (
    <div className="mx-auto max-w-3xl">
      <Flash m={sp.m} />
      <Link href="/admin/jobs" className="tap text-sm font-semibold text-sub" transitionTypes={['nav-back']}>
        ← 공고 목록
      </Link>
      <h1 className={`mt-2 text-2xl font-extrabold ${multi ? 'mb-1' : 'mb-4'}`}>새 공고 등록</h1>
      {/* 여러 회사를 맡은 관리자: 어느 회사 공고로 올라가는지 (다른 회사면 위에서 바꾸면 이 화면에 그대로 남음) */}
      {/* ✏️ 정기 개선 2027-01-01 10:35: 다른 회사 칩이 있으면 줄 아래 간격을 좁힘(mb-4 → mb-1.5 · 칩 줄이 mb-4) + 방금 회사를 바꿨으면(안내 '○○ 화면으로 바꿨어요') 회사 이름이 한 번 톡 0.25초 + 연한 파란 바탕 (톡은 움직임 줄이기면 없음 · 글자는 그대로)
          예전: <p className="mb-4 flex min-w-0 items-center gap-1.5 text-sm text-sub" data-job-company> · <b className="min-w-0 truncate font-semibold text-ink">{admin.companyName}</b> */}
      {multi && (
        <p className={`${mine.length ? 'mb-1.5' : 'mb-4'} flex min-w-0 items-center gap-1.5 text-sm text-sub`} data-job-company data-just-switched={justSwitched || undefined}>
          <Icon name="building" className="shrink-0 text-brand-600" />
          <b
            key={justSwitched ? `sw-${admin.companyId}` : undefined}
            className={`min-w-0 truncate font-semibold ${justSwitched ? 'rounded-md bg-brand-50 px-1.5 text-brand-800 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none' : 'text-ink'}`}
          >
            {admin.companyName}
          </b>
          <span className="shrink-0">공고로 올라가요</span>
        </p>
      )}
      {/* ✏️ 정기 개선 2027-01-01 10:35 (새로 추가): 다른 회사에 올릴 거면 그 자리에서 바꾸기 — 내 다른 회사(위 mine: 최고 관리자 권한으로만 보이는 회사 빼고)만 · 서버가 다시 확인 */}
      {multi && <NewJobCoSwitch companies={mine.map((c) => ({ id: c.id, name: c.name }))} />}
      {/* 내 다른 회사 공고로 시작 (정기 개선 2026-11-24 13:35): 내용을 이 회사로 가져와 임시 저장 → 고치기에서 날짜만 바꿈 · 서버가 회사를 다시 확인 */}
      {others.length > 0 && (
        <div className="mb-4" data-import-jobs>
          {/* ✏️ 정기 개선 2026-12-03 13:36: 관리자 홈 '시작하기'의 '내 다른 회사 공고로 시작'에서 오면(?import=1) 펼친 채로 + 테두리 한 번 반짝 */}
          <Fold
            id="import"
            open={sp.import === '1'}
            flash={sp.import === '1'}
            title="내 다른 회사 공고로 시작"
            badge={<span className="text-xs font-semibold text-mute">· {others.length}개</span>}
            summary="내용을 가져와 날짜만 바꿔요"
            className="space-y-1"
          >
            <OneAtATime className="divide-y divide-line">
              {others.map((j, i) => (
                <form
                  key={j.id}
                  action={importJobFromCompany}
                  className="flex animate-[rise_0.25s_var(--ease-spring)_both] items-center gap-3 py-2.5 transition-opacity duration-200"
                  style={{ animationDelay: `${i * 40}ms` }}
                  data-import-job={j.id}
                >
                  <input type="hidden" name="job" value={j.id} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs text-mute">
                      {mine.find((c) => c.id === j.company_id)?.name} · {fmtDate(j.start_date)}
                    </span>
                    <span className="block truncate text-sm font-semibold">{j.title}</span>
                    {/* ✏️ 정기 개선 2027-01-01 13:35 (새로 추가): 이미 이 회사로 가져온 공고면 '✓ 1/1 가져옴 · 2번 · 임시 저장 · 보기 ›' 한 줄 (가져온 공고로 바로 · 임시 저장이면 고치기 화면)
                        같은 회사 공고라 회사 바꾸기 없이 바로 이동 · 나타날 때 0.25초 pop · '또 가져오기?'를 한 번 누르면 이 줄에 테두리 + 짧게 흔들림(globals.css) · 움직임 줄이기면 없음 */}
                    {importedHere.get(j.id) &&
                      (() => {
                        const h = importedHere.get(j.id)!
                        return (
                          <Link
                            href={h.status === 'draft' ? `/admin/jobs/${h.jobId}/edit` : `/admin/jobs/${h.jobId}`}
                            className="mt-1 flex w-fit max-w-full min-w-0 animate-[pop_0.25s_var(--ease-spring)_both] items-center gap-1 rounded-full bg-emerald-50 py-0.5 pr-2 pl-1 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200 transition active:scale-[0.98] motion-reduce:animate-none motion-reduce:transition-none"
                            title={`${h.md}에 이 회사로 가져온 공고${h.count > 1 ? ` (모두 ${h.count}번)` : ''} 보기`}
                            data-imported-line={h.jobId}
                          >
                            <span aria-hidden className="grid size-3.5 shrink-0 place-items-center rounded-full bg-emerald-500 text-[9px] text-white">
                              ✓
                            </span>
                            <span className="min-w-0 truncate">
                              {h.md} 가져옴{h.count > 1 ? ` · ${h.count}번` : ''} · {IMPORT_STATUS[h.status] ?? h.status}
                            </span>
                            <span className="shrink-0 whitespace-nowrap text-emerald-700">보기 ›</span>
                          </Link>
                        )
                      })()}
                  </span>
                  {/* ✏️ 정기 개선 2027-01-01 13:35: 이미 가져온 공고면 두 번 눌러 확인 ('또 가져오기?' · 4초 안에 한 번 더 누르면 예전처럼 가져옴 · 서버 규칙은 그대로) · 아니면 예전 버튼 그대로
                      예전: <SubmitButton className="btn-soft btn-sm shrink-0 whitespace-nowrap" pendingText="가져오는 중…" track="다른 회사 공고 가져오기">가져오기</SubmitButton> 만 */}
                  {importedHere.has(j.id) ? (
                    <ConfirmSubmit className="btn-soft btn-sm shrink-0 whitespace-nowrap" confirmText="또 가져오기?" track="다른 회사 공고 다시 가져오기">
                      가져오기
                    </ConfirmSubmit>
                  ) : (
                    <SubmitButton className="btn-soft btn-sm shrink-0 whitespace-nowrap" pendingText="가져오는 중…" track="다른 회사 공고 가져오기">
                      가져오기
                    </SubmitButton>
                  )}
                </form>
              ))}
            </OneAtATime>
            <p className="text-xs text-mute">원래 공고는 그대로예요 · 지원자·출퇴근은 안 가져와요</p>
          </Fold>
        </div>
      )}
      {missing.length > 0 && (
        <div data-setup-missing className="mb-4 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200/70">
          <p className="font-bold">계약서에 들어갈 회사 정보가 비어 있어요</p>
          <p className="mt-1">
            비어 있는 것: <b>{missing.map((it) => it.label).join(' · ')}</b>
          </p>
          <p className="mt-0.5 text-amber-800">공고는 올릴 수 있지만, 근로계약서·임금명세서에 빈칸으로 나가요.</p>
          {/* 회사 설정의 첫 빈 칸으로 바로 (커서까지) */}
          <Link href={`/admin/settings#${missing[0].key}`} className="mt-2 inline-block font-bold whitespace-nowrap underline underline-offset-2">
            회사 설정에서 채우기 →
          </Link>
        </div>
      )}
      <JobForm
        job={null}
        templates={templates}
        otherTpls={otherTpls}
        // ✏️ 정기 개선 2027-01-02 03:35: 회사 기본 시급이 오늘 최저(2027년 10,700원)보다 낮으면 최저로 올려 넣고, 원래 값은 raisedFrom으로 알려 줌 (저장 규칙·회사 설정은 그대로)
        //   예전: defaults={{ hourly_wage: settings.default_hourly_wage, premium: settings.workplace_5plus }}
        defaults={{
          hourly_wage: Math.max(settings.default_hourly_wage, minWageOn(kstDate())),
          premium: settings.workplace_5plus,
          raisedFrom: settings.default_hourly_wage < minWageOn(kstDate()) ? settings.default_hourly_wage : undefined,
        }}
        recent={recent}
        company={multi ? admin.companyName : undefined}
        fallbackContact={contactLabel(settings)}
        sameDay={sameDay /* ✏️ 정기 개선 2026-12-18 21:35 */}
        me={myFill /* ✏️ 정기 개선 2027-01-01 15:35: 새로 추가 — 현장 담당자 '나로 채우기' */}
      />
    </div>
  )
}
