/**
 * 화면을 불러오는 동안 보여 주는 회색 자리 (실제 화면과 같은 모양이라, 눌렀을 때 바로 넘어간 것처럼 느껴짐).
 * 전체가 천천히 숨 쉬듯 밝아졌다 흐려짐(.skeleton, globals.css — 투명도만 바꿔 가벼움). '움직임 줄이기' 설정이면 멈춤
 */
const bar = 'rounded bg-line/70'

/** back: 위에 '← 돌아가기' 줄과 설명 두 줄이 있는 화면 (함께 일한 사람·회사 후기 등) */
export default function Skeleton({ cards = 3, hero = false, back = false }: { cards?: number; hero?: boolean; back?: boolean }) {
  return (
    <div aria-busy="true" aria-label="불러오는 중" className="skeleton space-y-4">
      {back && <div className={`h-4 w-20 ${bar}`} />}
      {hero && <div className="h-36 rounded-3xl bg-line/70" />}
      {back ? (
        <div className="space-y-2">
          <div className={`h-7 w-36 ${bar}`} />
          <div className={`h-4 w-full ${bar}`} />
          <div className={`h-4 w-2/3 ${bar}`} />
        </div>
      ) : (
        <div className={`h-6 w-40 ${bar}`} />
      )}
      {Array.from({ length: cards }, (_, i) => (
        <div key={i} className="card space-y-3">
          <div className={`h-4 w-24 ${bar}`} />
          <div className={`h-5 w-3/4 ${bar}`} />
          <div className="h-4 w-1/2 rounded bg-line/60" />
        </div>
      ))}
    </div>
  )
}

/** 공고 목록 (홈): 인사 카드 · 날짜 칩 · 공고 카드 */
export function JobListSkeleton() {
  return (
    <div aria-busy="true" aria-label="공고 불러오는 중" className="skeleton space-y-4" data-skeleton="jobs">
      <div className="card flex items-center gap-3 py-3.5">
        <div className="min-w-0 flex-1 space-y-2">
          <div className={`h-5 w-36 ${bar}`} />
          <div className={`h-4 w-52 max-w-full ${bar}`} />
        </div>
      </div>
      <div className={`h-6 w-32 ${bar}`} />
      <div className="flex gap-1.5 overflow-hidden">
        {[16, 20, 16, 22].map((w, i) => (
          <div key={i} className="h-8 shrink-0 rounded-full bg-line/70" style={{ width: `${w * 4}px` }} />
        ))}
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="card space-y-2.5">
          <div className="flex gap-1.5">
            <div className="h-5 w-12 rounded-full bg-line/70" />
            <div className={`h-5 w-28 ${bar}`} />
          </div>
          <div className={`h-5 w-4/5 ${bar}`} />
          <div className={`h-3.5 w-28 ${bar}`} />
          <div className={`h-4 w-3/5 ${bar}`} />
          <div className="flex items-end justify-between pt-1">
            <div className={`h-6 w-32 ${bar}`} />
            <div className={`h-4 w-16 ${bar}`} />
          </div>
          <div className="h-1.5 rounded-full bg-line/60" />
        </div>
      ))}
    </div>
  )
}

/** 공고 화면: 제목 카드 · 급여 상자 · 항목 줄 · 지도 */
export function JobDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="공고 불러오는 중" className="skeleton space-y-4" data-skeleton="job">
      <div className="card space-y-3">
        <div className="flex gap-1.5">
          <div className="h-5 w-12 rounded-full bg-line/70" />
          <div className={`h-5 w-36 ${bar}`} />
        </div>
        <div className={`h-7 w-11/12 ${bar}`} />
        <div className={`h-7 w-2/3 ${bar}`} />
        <div className={`h-4 w-32 ${bar}`} />
        <div className="space-y-2 rounded-2xl bg-bg p-4">
          <div className={`h-4 w-24 ${bar}`} />
          <div className={`h-7 w-44 ${bar}`} />
          <div className={`h-3.5 w-56 max-w-full ${bar}`} />
        </div>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex gap-6 border-b border-line py-2.5 last:border-0">
            <div className={`h-4 w-10 shrink-0 ${bar}`} />
            <div className={`h-4 flex-1 ${bar}`} />
          </div>
        ))}
        <div className="h-52 rounded-2xl bg-line/60" />
      </div>
    </div>
  )
}

/** 문의 대화: 말풍선이 왼쪽·오른쪽으로 번갈아 */
export function ChatSkeleton() {
  return (
    <div aria-busy="true" aria-label="대화 불러오는 중" className="skeleton space-y-4" data-skeleton="chat">
      <div className="flex items-center justify-between">
        <div className={`h-7 w-16 ${bar}`} />
        <div className="h-9 w-24 rounded-full bg-line/70" />
      </div>
      <div className={`h-4 w-64 max-w-full ${bar}`} />
      <div className="space-y-3 pt-2">
        {['w-48', 'w-40', 'w-56', 'w-32'].map((w, i) => (
          <div key={i} className={`flex ${i % 2 ? 'justify-end' : 'justify-start'}`}>
            <div className={`h-11 ${w} max-w-[78%] rounded-2xl bg-line/70`} />
          </div>
        ))}
      </div>
      <div className="h-14 rounded-3xl bg-line/60" />
    </div>
  )
}

/** 문의 목록 (아래 탭 '문의'): 제목 · 대화방 줄 (동그란 그림 + 이름·마지막 메시지) */
export function InboxSkeleton() {
  return (
    <div aria-busy="true" aria-label="문의 불러오는 중" className="skeleton space-y-4" data-skeleton="inbox">
      <div className="space-y-2">
        <div className={`h-7 w-16 ${bar}`} />
        <div className={`h-4 w-64 max-w-full ${bar}`} />
      </div>
      <div className="card divide-y divide-line p-0">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3.5">
            <div className="size-12 shrink-0 rounded-[18px] bg-line/70" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex justify-between gap-3">
                <div className={`h-4 w-32 ${bar}`} />
                <div className={`h-3.5 w-10 ${bar}`} />
              </div>
              <div className={`h-4 w-4/5 ${bar}`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** 지난 근무: 합계 숫자 · 월별 카드 */
export function HistorySkeleton() {
  return (
    <div aria-busy="true" aria-label="지난 근무 불러오는 중" className="skeleton space-y-4" data-skeleton="history">
      <div className={`h-4 w-16 ${bar}`} />
      <div className={`h-7 w-28 ${bar}`} />
      <div className="card grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2">
            <div className={`h-3.5 w-10 ${bar}`} />
            <div className={`h-6 w-16 ${bar}`} />
          </div>
        ))}
      </div>
      {[0, 1].map((i) => (
        <div key={i} className="card space-y-3">
          <div className="flex justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-2">
              <div className={`h-5 w-3/4 ${bar}`} />
              <div className={`h-4 w-1/2 ${bar}`} />
            </div>
            <div className={`h-6 w-20 ${bar}`} />
          </div>
          <div className="flex gap-2">
            <div className="h-8 w-20 rounded-xl bg-line/60" />
            <div className="h-8 w-20 rounded-xl bg-line/60" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** 커뮤니티 글 목록: 제목 · 검색 · 말머리 칩 · 글 카드 */
export function CommunitySkeleton() {
  return (
    <div aria-busy="true" aria-label="커뮤니티 불러오는 중" className="skeleton space-y-4" data-skeleton="community">
      <div className="flex items-end justify-between">
        <div className="space-y-2">
          <div className={`h-7 w-28 ${bar}`} />
          <div className={`h-4 w-44 ${bar}`} />
        </div>
        <div className="h-9 w-20 rounded-xl bg-line/70" />
      </div>
      <div className="h-11 rounded-xl bg-line/60" />
      <div className="flex gap-2 overflow-hidden">
        {[14, 16, 16, 16, 22].map((w, i) => (
          <div key={i} className="h-9 shrink-0 rounded-full bg-line/70" style={{ width: `${w * 4}px` }} />
        ))}
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="card space-y-2.5 p-4">
          <div className="h-5 w-14 rounded-full bg-line/70" />
          <div className={`h-5 w-3/4 ${bar}`} />
          <div className={`h-4 w-full ${bar}`} />
          <div className="flex justify-between">
            <div className={`h-3.5 w-24 ${bar}`} />
            <div className={`h-3.5 w-14 ${bar}`} />
          </div>
        </div>
      ))}
    </div>
  )
}

/** 커뮤니티 글 하나: 말머리 · 제목 · 내용 · 좋아요 줄 · 댓글 */
export function PostSkeleton() {
  return (
    <div aria-busy="true" aria-label="글 불러오는 중" className="skeleton space-y-4" data-skeleton="post">
      <div className={`h-4 w-16 ${bar}`} />
      <div className="card space-y-3">
        <div className="h-5 w-14 rounded-full bg-line/70" />
        <div className={`h-6 w-4/5 ${bar}`} />
        <div className={`h-4 w-28 ${bar}`} />
        <div className="space-y-2 pt-1">
          <div className={`h-4 w-full ${bar}`} />
          <div className={`h-4 w-11/12 ${bar}`} />
          <div className={`h-4 w-2/3 ${bar}`} />
        </div>
        <div className="flex justify-between border-t border-line pt-3">
          <div className="h-9 w-24 rounded-full bg-line/70" />
          <div className={`h-4 w-16 ${bar}`} />
        </div>
      </div>
      <div className={`h-5 w-16 ${bar}`} />
      {[0, 1].map((i) => (
        <div key={i} className="space-y-2 rounded-2xl bg-white px-4 py-3 ring-1 ring-line">
          <div className={`h-3.5 w-24 ${bar}`} />
          <div className={`h-4 w-3/4 ${bar}`} />
        </div>
      ))}
    </div>
  )
}

/** 내 정보: '← 내 근무' · 정보 채우기 목록 · 사진·이름 카드 · 계좌·연락 정보 칸 */
export function ProfileSkeleton() {
  return (
    <div aria-busy="true" aria-label="내 정보 불러오는 중" className="skeleton space-y-4" data-skeleton="profile">
      <div className={`h-4 w-20 ${bar}`} />
      <div className="card space-y-3">
        <div className={`h-5 w-28 ${bar}`} />
        <div className="h-1.5 rounded-full bg-line/60" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-12 rounded-xl bg-line/50" />
        ))}
      </div>
      <div className="card flex items-center gap-4">
        <div className="size-20 shrink-0 rounded-full bg-line/70" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className={`h-6 w-24 ${bar}`} />
          <div className={`h-4 w-40 max-w-full ${bar}`} />
          <div className="h-8 w-24 rounded-xl bg-line/60" />
        </div>
      </div>
      <div className="card space-y-3">
        <div className={`h-5 w-36 ${bar}`} />
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-1.5">
            <div className={`h-3.5 w-14 ${bar}`} />
            <div className="h-11 rounded-[14px] bg-line/50" />
          </div>
        ))}
      </div>
    </div>
  )
}

/** 관리자 공고 화면: '← 공고 목록' · 제목 카드(상태·제목·일정·버튼) · 탭 · 지원자 카드 */
export function AdminJobSkeleton() {
  return (
    <div aria-busy="true" aria-label="공고 불러오는 중" className="skeleton space-y-4" data-skeleton="admin-job">
      <div className={`h-4 w-20 ${bar}`} />
      <div className="card space-y-3">
        <div className="flex gap-1.5">
          <div className="h-5 w-12 rounded-full bg-line/70" />
          <div className={`h-5 w-36 ${bar}`} />
        </div>
        <div className={`h-7 w-11/12 ${bar}`} />
        <div className={`h-7 w-2/3 ${bar}`} />
        <div className={`h-4 w-48 max-w-full ${bar}`} />
        <div className={`h-4 w-40 max-w-full ${bar}`} />
        <div className="flex flex-wrap gap-2 pt-1">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-8 w-20 rounded-xl bg-line/60" />
          ))}
        </div>
      </div>
      <div className="flex gap-4 border-b border-line pb-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`h-5 w-14 ${bar}`} />
        ))}
      </div>
      {[0, 1].map((i) => (
        <div key={i} className="card space-y-3">
          <div className="flex items-center gap-3">
            <div className="size-12 shrink-0 rounded-full bg-line/70" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className={`h-5 w-28 ${bar}`} />
              <div className={`h-4 w-40 max-w-full ${bar}`} />
            </div>
          </div>
          <div className="h-16 rounded-xl bg-line/50" />
          <div className="grid grid-cols-2 gap-2">
            <div className="h-11 rounded-2xl bg-line/60" />
            <div className="h-11 rounded-2xl bg-line/50" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** 관리자 문의 목록: 제목 · 찾기 칸 · 단체방 카드 · 전체/안 읽음 칩 · 대화 줄 */
export function AdminInboxSkeleton() {
  return (
    <div aria-busy="true" aria-label="문의 불러오는 중" className="skeleton space-y-4" data-skeleton="admin-inbox">
      <div className="flex items-center justify-between">
        <div className={`h-7 w-16 ${bar}`} />
        <div className="h-8 w-28 rounded-full bg-line/70" />
      </div>
      <div className="h-11 rounded-2xl bg-line/60" />
      <div className="card flex items-center gap-3 py-3.5">
        <div className="size-11 shrink-0 rounded-full bg-line/70" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className={`h-4 w-3/4 ${bar}`} />
          <div className={`h-3.5 w-1/3 ${bar}`} />
        </div>
      </div>
      <div className="flex gap-1.5">
        <div className="h-8 w-16 rounded-full bg-line/70" />
        <div className="h-8 w-20 rounded-full bg-line/60" />
      </div>
      <div className="space-y-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card flex items-center gap-3 py-3.5">
            <div className="size-11 shrink-0 rounded-full bg-line/70" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex justify-between gap-3">
                <div className={`h-4 w-32 ${bar}`} />
                <div className={`h-3.5 w-10 ${bar}`} />
              </div>
              <div className={`h-4 w-4/5 ${bar}`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** 관리자 근무자 명단: 명단 탭 · 제목 · 찾기 칸 · 칩 · 사람 카드 (동그란 사진 + 이름·번호·한 줄) */
export function RosterSkeleton() {
  return (
    <div aria-busy="true" aria-label="명단 불러오는 중" className="skeleton space-y-4" data-skeleton="roster">
      <div className="h-12 rounded-2xl bg-line/60" />
      {/* 제목 '근무자 n명' + 오른쪽 정렬 고르기 (그려질 때 자리가 그대로) */}
      <div className="flex items-center justify-between gap-2">
        <div className={`h-7 w-28 ${bar}`} />
        <div className="h-8 w-[9.5rem] rounded-full bg-line/70" data-skeleton-sort />
      </div>
      <div className="flex gap-2">
        <div className="h-11 flex-1 rounded-2xl bg-line/60" />
        <div className="h-11 w-24 rounded-2xl bg-line/70" />
      </div>
      <div className="flex gap-2 overflow-hidden">
        {['w-14', 'w-20', 'w-28', 'w-14'].map((w, i) => (
          <div key={i} className={`h-8 ${w} shrink-0 rounded-full bg-line/70`} />
        ))}
      </div>
      <div className="space-y-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card space-y-3 p-4">
            <div className="flex items-center gap-3">
              <div className="size-14 shrink-0 rounded-full bg-line/70" />
              <div className="min-w-0 flex-1 space-y-2">
                {/* 이름 + 레벨 배지 자리 */}
                <div className="flex items-center gap-1.5">
                  <div className={`h-5 w-20 ${bar}`} />
                  <div className="h-5 w-10 rounded-full bg-line/70" />
                </div>
                <div className={`h-3.5 w-16 ${bar}`} />
              </div>
            </div>
            <div className="flex gap-2">
              <div className={`h-8 w-28 ${bar}`} />
              <div className="h-8 w-16 rounded-lg bg-line/60" />
              <div className="h-8 w-16 rounded-lg bg-line/60" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}


/** 전문가·외주 홈: 보라색 큰 카드 자리 · 견적 요청 줄 */
export function ProHomeSkeleton() {
  return (
    <div aria-busy="true" aria-label="불러오는 중" className="skeleton space-y-5" data-skeleton="pro">
      <div className="h-44 rounded-3xl bg-line/70" />
      <div className={`h-6 w-36 ${bar}`} />
      {[0, 1].map((i) => (
        <div key={i} className="card flex items-center justify-between gap-3 p-4">
          <div className="min-w-0 flex-1 space-y-2">
            <div className={`h-3.5 w-24 ${bar}`} />
            <div className={`h-5 w-3/5 ${bar}`} />
            <div className={`h-4 w-2/5 ${bar}`} />
          </div>
          <div className={`h-4 w-16 shrink-0 ${bar}`} />
        </div>
      ))}
    </div>
  )
}

/** 견적·대금: 제목 · 받을/받은 대금 두 칸 · 견적 요청 줄 · 대금 줄 */
export function ProMoneySkeleton() {
  const rows = (n: number) => (
    <div className="card divide-y divide-line py-1">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex items-center justify-between gap-3 py-3">
          <div className="min-w-0 flex-1 space-y-2">
            <div className={`h-3.5 w-20 ${bar}`} />
            <div className={`h-5 w-1/2 ${bar}`} />
            <div className={`h-3.5 w-3/5 ${bar}`} />
          </div>
          <div className="shrink-0 space-y-2">
            <div className={`ml-auto h-5 w-20 ${bar}`} />
            <div className="ml-auto h-5 w-14 rounded-full bg-line/70" />
          </div>
        </div>
      ))}
    </div>
  )
  return (
    <div aria-busy="true" aria-label="불러오는 중" className="skeleton space-y-5" data-skeleton="pro-money">
      <div className="space-y-2">
        <div className={`h-7 w-32 ${bar}`} />
        <div className={`h-4 w-4/5 ${bar}`} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="h-[68px] rounded-2xl bg-line/70" />
        <div className="h-[68px] rounded-2xl bg-line/60" />
      </div>
      <div className={`h-6 w-28 ${bar}`} />
      {rows(1)}
      <div className={`h-6 w-16 ${bar}`} />
      {rows(2)}
    </div>
  )
}

/** 서류(서명) 화면: 돌아가기·상태 줄 · 회사 · 공고 줄 · 서류 종이 · 서명 칸 (서명하러 들어갈 때 빈 화면 대신 같은 모양) */
export function DocSkeleton() {
  return (
    <div aria-busy="true" aria-label="서류 불러오는 중" className="skeleton space-y-4" data-skeleton="doc">
      <div className="flex items-center justify-between">
        <div className={`h-4 w-16 ${bar}`} />
        <div className="h-6 w-16 rounded-full bg-line/60" />
      </div>
      <div className={`h-4 w-3/5 ${bar}`} />
      <div className="card space-y-3 px-5 py-6">
        <div className={`mx-auto h-6 w-28 ${bar}`} />
        <div className={`mx-auto h-4 w-32 ${bar}`} />
        {[0.95, 0.8, 0.9, 0.7, 0.85, 0.6].map((w, i) => (
          <div key={i} className={`h-3.5 ${bar}`} style={{ width: `${w * 100}%` }} />
        ))}
      </div>
      <div className="card space-y-3">
        <div className={`h-5 w-24 ${bar}`} />
        <div className="h-36 rounded-2xl border-2 border-dashed border-line" />
        <div className={`h-4 w-4/5 ${bar}`} />
        <div className="h-12 rounded-2xl bg-line/60" />
      </div>
    </div>
  )
}

/** 회사 설정: 제목 · 관리자(초대 코드) · 회사 정보 칸들 · 직인 · 운영 기본값 (대시보드 모양 대신 같은 모양) */
export function SettingsSkeleton() {
  const field = (w = 'w-full') => (
    <div className="space-y-1.5">
      <div className={`h-3.5 w-16 ${bar}`} />
      <div className={`h-12 ${w} rounded-xl bg-line/50`} />
    </div>
  )
  return (
    <div aria-busy="true" aria-label="회사 설정 불러오는 중" className="skeleton space-y-4" data-skeleton="settings">
      <div className={`h-7 w-28 ${bar}`} />
      <div className="card space-y-3">
        <div className="flex justify-between">
          <div className={`h-5 w-16 ${bar}`} />
          <div className={`h-4 w-8 ${bar}`} />
        </div>
        <div className="h-28 rounded-2xl bg-line/40" />
      </div>
      <div className="card space-y-4">
        <div className="space-y-2">
          <div className={`h-5 w-32 ${bar}`} />
          <div className={`h-3.5 w-3/4 ${bar}`} />
        </div>
        {field()}
        <div className="grid grid-cols-2 gap-3">
          {field()}
          {field()}
        </div>
        {field()}
      </div>
      <div className="card flex items-center gap-4">
        <div className="size-24 shrink-0 rounded-2xl border-2 border-dashed border-line" />
        <div className="flex-1 space-y-2">
          <div className={`h-8 w-24 ${bar}`} />
          <div className={`h-3.5 w-full ${bar}`} />
          <div className={`h-3.5 w-2/3 ${bar}`} />
        </div>
      </div>
      <div className="h-12 w-28 rounded-2xl bg-line/60" />
    </div>
  )
}


/** 관리자 공고 목록: 제목 + 새 공고 버튼 · 공고 모음 링크 한 줄 · 탭 · 찾기 칸 · 공고 카드(배지 · 제목 · 일정 · 인원 막대) — 대시보드 모양 대신 */
export function AdminJobListSkeleton() {
  return (
    <div aria-busy="true" aria-label="공고 불러오는 중" className="skeleton space-y-4" data-skeleton="admin-jobs">
      <div className="flex items-center justify-between gap-3">
        <div className={`h-7 w-32 ${bar}`} />
        <div className="h-11 w-32 rounded-2xl bg-line/70" />
      </div>
      <div className="card flex items-center gap-2 px-4 py-3">
        <div className="size-5 shrink-0 rounded-md bg-line/70" />
        <div className="min-w-0 flex-1">
          <div className={`h-4 w-28 ${bar}`} />
        </div>
        <div className="h-8 w-11 shrink-0 rounded-full bg-line/60" />
        <div className="h-8 w-20 shrink-0 rounded-full bg-line/70" />
      </div>
      <div className="flex gap-1">
        {[20, 17, 17].map((w, i) => (
          <div key={i} className="h-8 rounded-lg bg-line/50" style={{ width: `${w * 4}px` }} />
        ))}
      </div>
      <div className="h-10 rounded-xl bg-line/50" />
      {/* 휴대폰·태블릿: 공고 카드 · 넓은 화면(1024px~): 표 한 장 */}
      <div className="space-y-2 lg:hidden">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card space-y-2 p-4">
            <div className="flex gap-1.5">
              <div className="h-5 w-14 rounded-full bg-line/70" />
              <div className="h-5 w-12 rounded-full bg-line/50" />
            </div>
            <div className={`h-5 w-3/4 ${bar}`} />
            <div className={`h-4 w-1/2 ${bar}`} />
            <div className="flex items-center gap-2 pt-1">
              <div className="h-1.5 min-w-0 flex-1 rounded-full bg-line/70" />
              <div className={`h-3.5 w-16 ${bar}`} />
              <div className={`h-3.5 w-8 ${bar}`} />
            </div>
          </div>
        ))}
      </div>
      <div className="card hidden space-y-4 lg:block">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-4">
            <div className={`h-4 w-2/5 ${bar}`} />
            <div className={`h-4 w-1/5 ${bar}`} />
            <div className="h-1.5 flex-1 rounded-full bg-line/60" />
            <div className="h-5 w-14 rounded-full bg-line/70" />
          </div>
        ))}
      </div>
    </div>
  )
}

/** 공고 쓰기·고치기: 돌아가기 줄 · 제목 · 모집 대상 두 칸 · 펼친 '기본 정보' · 접힌 칸들 · 아래 등록 버튼 (대시보드 모양 대신 같은 모양) */
export function JobFormSkeleton() {
  return (
    <div aria-busy="true" aria-label="공고 불러오는 중" className="skeleton mx-auto max-w-3xl space-y-3" data-skeleton="job-form">
      <div className={`h-4 w-20 ${bar}`} />
      <div className={`mb-4 h-7 w-36 ${bar}`} />
      <div className="grid grid-cols-2 gap-2">
        {[0, 1].map((i) => (
          <div key={i} className="space-y-1.5 rounded-2xl border-2 border-line px-4 py-3">
            <div className={`h-5 w-4/5 ${bar}`} />
            <div className={`h-3 w-3/5 ${bar}`} />
          </div>
        ))}
      </div>
      <div className="card space-y-4">
        <div className={`h-5 w-20 ${bar}`} />
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-1.5">
            <div className={`h-3.5 w-16 ${bar}`} />
            <div className={`${i === 2 ? 'h-24' : 'h-12'} rounded-xl bg-line/50`} />
          </div>
        ))}
      </div>
      {[28, 20, 24, 32].map((w, i) => (
        <div key={i} className="card flex items-center gap-3 px-5 py-4">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className={`h-5 ${bar}`} style={{ width: `${w * 4}px` }} />
            <div className={`h-3.5 w-2/3 ${bar}`} />
          </div>
          <div className="size-5 shrink-0 rounded-md bg-line/50" />
        </div>
      ))}
      <div className="h-[52px] rounded-2xl bg-line/70" />
    </div>
  )
}

/** 기간을 넘기는 줄 (‹ 이번 달 · 2026년 11월 ›) — 정산·주간 화면 맨 위 */
function PeriodNav() {
  return (
    <div className="card flex items-center justify-between py-3">
      <div className="size-6 rounded bg-line/50" />
      <div className="flex flex-col items-center gap-1.5">
        <div className={`h-3 w-12 ${bar}`} />
        <div className={`h-5 w-32 ${bar}`} />
      </div>
      <div className="size-6 rounded bg-line/50" />
    </div>
  )
}

/** 정산·신고자료: 제목 · 달 넘기기 · 지급총액 카드(큰 숫자 + 공제 3칸) · 신고자료 목록 — 대시보드 모양 대신 */
export function ReportsSkeleton() {
  return (
    <div aria-busy="true" aria-label="정산 불러오는 중" className="skeleton space-y-4" data-skeleton="reports">
      <div className={`h-7 w-36 ${bar}`} />
      <PeriodNav />
      <div className="card space-y-4">
        <div className="flex items-end justify-between">
          <div className="space-y-2">
            <div className={`h-3.5 w-14 ${bar}`} />
            <div className={`h-8 w-28 ${bar}`} />
          </div>
          <div className={`h-4 w-20 ${bar}`} />
        </div>
        <div className="grid grid-cols-3 gap-2 border-t border-line pt-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <div className={`h-3 w-12 ${bar}`} />
              <div className={`h-4 w-10 ${bar}`} />
            </div>
          ))}
        </div>
      </div>
      <div className="card space-y-3">
        <div className={`h-5 w-28 ${bar}`} />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center justify-between gap-3 rounded-xl bg-line/25 px-3 py-3">
            <div className="flex-1 space-y-1.5">
              <div className={`h-4 w-2/3 ${bar}`} />
              <div className={`h-3 w-1/3 ${bar}`} />
            </div>
            <div className={`h-4 w-10 ${bar}`} />
          </div>
        ))}
      </div>
    </div>
  )
}

/** 주간 근무·주휴: 제목 · 주 넘기기 · 예상 인건비/주휴수당 두 칸 · 근무자 줄(이름 · 시간 막대) — 대시보드 모양 대신 */
export function WeeklySkeleton() {
  return (
    <div aria-busy="true" aria-label="주간 근무 불러오는 중" className="skeleton space-y-4" data-skeleton="weekly">
      <div className={`h-7 w-36 ${bar}`} />
      <PeriodNav />
      <div className="grid grid-cols-2 gap-3">
        {[0, 1].map((i) => (
          <div key={i} className="card space-y-2">
            <div className={`h-3.5 w-16 ${bar}`} />
            <div className={`h-7 w-24 ${bar}`} />
          </div>
        ))}
      </div>
      <div className="card space-y-4">
        <div className={`h-5 w-20 ${bar}`} />
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2">
            <div className="flex justify-between">
              <div className={`h-4 w-16 ${bar}`} />
              <div className="h-5 w-16 rounded-full bg-line/50" />
            </div>
            <div className={`h-3 w-1/2 ${bar}`} />
            <div className="h-1.5 w-full rounded-full bg-line/40" />
          </div>
        ))}
      </div>
    </div>
  )
}

/** 근무자 한 사람 (관리자): '← 근무자 목록' · 사진·이름·배지 카드 · 정보 줄(휴대폰·생년월일·주소·계좌) · 접힌 칸들 — 일반 카드 모양 대신 */
export function WorkerDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="근무자 불러오는 중" className="skeleton space-y-4" data-skeleton="worker">
      <div className={`h-4 w-24 ${bar}`} />
      <div className="card space-y-4">
        <div className="flex items-center gap-4">
          <div className="size-24 shrink-0 rounded-full bg-line/60" />
          <div className="flex-1 space-y-2.5">
            <div className={`h-6 w-28 ${bar}`} />
            <div className="flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-5 w-12 rounded-full bg-line/50" />
              ))}
            </div>
            <div className="h-8 w-24 rounded-xl bg-line/50" />
          </div>
        </div>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-4">
            <div className={`h-4 w-16 shrink-0 ${bar}`} />
            <div className={`h-4 w-32 ${bar}`} />
          </div>
        ))}
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="card flex items-center justify-between">
          <div className="space-y-2">
            <div className={`h-5 w-20 ${bar}`} />
            <div className={`h-3.5 w-36 ${bar}`} />
          </div>
          <div className="size-5 rounded bg-line/50" />
        </div>
      ))}
    </div>
  )
}

/** 내 근무 (근무자): 날짜·인사 + '내 정보' · '오늘의 근무' 큰 카드(회사 · 제목 · 시간 · 버튼) · 이번 주 7칸 — 일반 카드 두 개 대신 */
export function MeSkeleton() {
  return (
    <div aria-busy="true" aria-label="내 근무 불러오는 중" className="skeleton space-y-4" data-skeleton="me">
      <div className="flex items-end justify-between">
        <div className="space-y-2">
          <div className={`h-3.5 w-16 ${bar}`} />
          <div className={`h-7 w-44 ${bar}`} />
        </div>
        <div className="h-9 w-20 rounded-xl bg-line/50" />
      </div>
      <div className={`h-5 w-24 ${bar}`} />
      <div className="card space-y-3">
        <div className={`h-3.5 w-40 ${bar}`} />
        <div className={`h-6 w-3/4 ${bar}`} />
        <div className={`h-4 w-1/2 ${bar}`} />
        <div className="flex gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-8 w-16 rounded-xl bg-line/50" />
          ))}
        </div>
        <div className="h-14 w-full rounded-2xl bg-line/60" />
      </div>
      <div className={`h-5 w-28 ${bar}`} />
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="h-[62px] rounded-xl bg-line/40" />
        ))}
      </div>
    </div>
  )
}

/** 긴급 투입 QR: '← 출퇴근' · 가운데 카드(제목 · 일정 · 큰 정사각형 QR · 안내 두 줄 · 버튼 둘) — 공고 화면 모양 대신 */
export function QrSkeleton() {
  return (
    <div aria-busy="true" aria-label="QR 불러오는 중" className="skeleton space-y-4" data-skeleton="qr">
      <div className={`h-4 w-20 ${bar}`} />
      <div className="card mx-auto flex max-w-md flex-col items-center gap-3">
        <div className={`h-4 w-24 ${bar}`} />
        <div className={`h-6 w-3/4 ${bar}`} />
        <div className={`h-4 w-1/2 ${bar}`} />
        <div className="aspect-square w-full max-w-72 rounded-2xl bg-line/50" />
        <div className={`h-4 w-5/6 ${bar}`} />
        <div className={`h-3.5 w-2/3 ${bar}`} />
        <div className="flex gap-2">
          <div className="h-10 w-24 rounded-xl bg-line/50" />
          <div className="h-10 w-24 rounded-xl bg-line/50" />
        </div>
      </div>
    </div>
  )
}

/** 관리자 '서류' 메뉴: 제목 · 두 칸 탭 · 찾기 · 거르기 두 개 · 상태 칩 · PDF 받기 카드 · 공고별 묶음 (그려질 때 자리가 그대로) */
export function AdminDocsSkeleton() {
  return (
    <div aria-busy="true" aria-label="서류 불러오는 중" className="skeleton space-y-4" data-skeleton="admin-docs">
      <div className={`h-8 w-16 ${bar}`} />
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-line/40 p-1">
        <div className="h-9 rounded-xl bg-line/80" />
        <div className="h-9 rounded-xl" />
      </div>
      <div className="h-11 rounded-2xl bg-line/60" />
      <div className="grid grid-cols-2 gap-2">
        <div className="h-11 rounded-2xl bg-line/60" />
        <div className="h-11 rounded-2xl bg-line/60" />
      </div>
      <div className="flex gap-2 overflow-hidden">
        {['w-16', 'w-24', 'w-24'].map((w, i) => (
          <div key={i} className={`h-9 ${w} shrink-0 rounded-full bg-line/70`} />
        ))}
      </div>
      <div className="card flex items-center gap-3">
        <div className="size-11 shrink-0 rounded-xl bg-line/70" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className={`h-4 w-24 ${bar}`} />
          <div className={`h-3.5 w-36 ${bar}`} />
        </div>
        <div className="h-10 w-20 shrink-0 rounded-xl bg-line/70" />
      </div>
      {[3, 2].map((rows, g) => (
        <div key={g} className="card space-y-0 overflow-hidden p-0">
          <div className="flex items-center gap-3 px-4 py-3.5">
            <div className="min-w-0 flex-1 space-y-2">
              <div className={`h-5 w-4/5 ${bar}`} />
              <div className={`h-3.5 w-2/5 ${bar}`} />
            </div>
            <div className="h-9 w-16 shrink-0 rounded-full bg-line/60" />
          </div>
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="flex items-center gap-3 border-t border-line/70 px-4 py-3">
              <div className="min-w-0 flex-1 space-y-2">
                <div className={`h-4 w-32 ${bar}`} />
                <div className={`h-3.5 w-28 ${bar}`} />
              </div>
              <div className="h-9 w-12 shrink-0 rounded-full bg-line/60" />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

/** 대금 시트 연동 기록: 제목 · 연결 카드(상태 · 마지막 연동 · 버튼) · 날짜별 연동 줄(점 · 시각 · 결과 한 줄) */
export function LedgerSkeleton() {
  return (
    <div aria-busy="true" aria-label="대금 시트 연동 기록 불러오는 중" className="skeleton mx-auto max-w-3xl space-y-4" data-skeleton="ledger">
      <div className="space-y-2">
        <div className={`h-3.5 w-16 ${bar}`} />
        <div className={`h-7 w-48 ${bar}`} />
        <div className={`h-3.5 w-64 max-w-full ${bar}`} />
      </div>
      <div className="card space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1.5">
            <div className={`h-5 w-32 ${bar}`} />
            <div className={`h-3 w-48 ${bar}`} />
          </div>
          <div className={`h-6 w-14 rounded-full ${bar}`} />
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className={`h-3.5 ${i === 2 ? 'w-2/3' : 'w-5/6'} ${bar}`} />
        ))}
        <div className="flex items-center gap-2">
          <div className={`h-3 flex-1 ${bar}`} />
          <div className={`h-11 w-32 rounded-xl ${bar}`} />
        </div>
      </div>
      <div className={`h-5 w-12 ${bar}`} />
      {[0, 1, 2].map((i) => (
        <div key={i} className="card flex items-start gap-2 py-3">
          <div className={`mt-1.5 size-2 rounded-full ${bar}`} />
          <div className="flex-1 space-y-1.5">
            <div className={`h-4 w-32 ${bar}`} />
            <div className={`h-3.5 w-4/5 ${bar}`} />
          </div>
        </div>
      ))}
    </div>
  )
}

/** 현장 긴급 투입 (QR로 들어온 화면): 공고 카드(긴급 · 제목 · 회사 · 일정 · 시급) + 합류 카드 — 현장 데이터가 느려도 바로 모양이 보이게 */
export function JoinSkeleton() {
  return (
    <div aria-busy="true" aria-label="긴급 투입 불러오는 중" className="skeleton space-y-4" data-skeleton="join">
      <div className="card space-y-2.5 text-center">
        <div className="mx-auto h-4 w-24 rounded bg-rose-500/15" />
        <div className={`mx-auto h-6 w-3/4 ${bar}`} />
        <div className={`mx-auto h-4 w-28 ${bar}`} />
        <div className={`mx-auto h-4 w-1/2 ${bar}`} />
        <div className={`mx-auto h-5 w-32 ${bar}`} />
      </div>
      <div className="card space-y-3">
        <div className={`mx-auto h-5 w-2/3 ${bar}`} />
        <div className={`mx-auto h-4 w-5/6 ${bar}`} />
        <div className="h-12 rounded-2xl bg-line/60" />
      </div>
    </div>
  )
}

/** 외주 관리: 제목 · 지급할 금액 칸(금액 + 짧은 칩 셋) · 탭 세 개 · 새 견적 요청 접힌 줄 · 견적 요청 카드 */
export function VendorsSkeleton() {
  return (
    <div aria-busy="true" aria-label="외주 관리 불러오는 중" className="skeleton space-y-5" data-skeleton="vendors">
      <div className="space-y-2">
        <div className={`h-7 w-28 ${bar}`} />
        <div className={`h-4 w-60 max-w-full ${bar}`} />
      </div>
      <div className="card space-y-2.5 px-4 py-3.5">
        <div className="flex items-baseline justify-between gap-3">
          <div className={`h-3 w-16 ${bar}`} />
          <div className={`h-6 w-28 ${bar}`} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['w-24', 'w-20', 'w-24'].map((w, i) => (
            <div key={i} className={`h-6 ${w} rounded-full bg-line/60`} />
          ))}
        </div>
      </div>
      <div className="flex border-b border-line">
        {['w-16', 'w-16', 'w-8'].map((w, i) => (
          <div key={i} className={`-mb-px border-b-2 px-4 py-3 ${i === 0 ? 'border-line' : 'border-transparent'}`}>
            <div className={`h-4 ${w} ${bar}`} />
          </div>
        ))}
      </div>
      <div className="space-y-3">
        <div className="card flex items-center justify-between gap-3 py-3.5">
          <div className={`h-4 w-28 ${bar}`} />
          <div className={`size-4 rounded ${bar}`} />
        </div>
        {[0, 1].map((i) => (
          <div key={i} className="card space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className={`h-5 ${i ? 'w-1/2' : 'w-2/3'} ${bar}`} />
              <div className={`h-5 w-16 shrink-0 rounded-full ${bar}`} />
            </div>
            <div className={`h-4 w-3/5 ${bar}`} />
            <div className="h-3 w-2/5 rounded bg-line/60" />
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * ✏️ 정기 개선 2026-11-28 03:36: 외주 업체 한 곳을 여는 동안 (예전: 일반 카드 네 개가 떴다가 업체 화면으로 바뀜)
 * 실제 화면과 같은 순서: ← 업체 목록 · 업체 카드(이름·배지 · 담당 줄 · 번호·전화·문자 · 계좌 줄 · 받은 견적/지급 완료/미지급 세 줄) · 정보 수정(접힘) · 대금 지급 · 견적 이력
 */
export function VendorDetailSkeleton() {
  const rows = (n: number) => (
    <div className="card divide-y divide-line py-1">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex items-center justify-between gap-2 py-2.5">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className={`h-4 ${i ? 'w-1/3' : 'w-2/5'} ${bar}`} />
            <div className="h-3 w-1/2 rounded bg-line/50" />
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <div className={`h-4 w-20 ${bar}`} />
            <div className="h-4 w-12 rounded-full bg-line/50" />
          </div>
        </div>
      ))}
    </div>
  )
  return (
    <div aria-busy="true" aria-label="업체 불러오는 중" className="skeleton space-y-4" data-skeleton="vendor">
      <div className={`h-4 w-20 ${bar}`} />
      <div className="card space-y-2.5">
        <div className="flex items-center gap-2">
          <div className={`h-7 w-32 ${bar}`} />
          <div className="h-5 w-12 rounded-full bg-line/50" />
        </div>
        <div className={`h-4 w-3/5 ${bar}`} />
        <div className="flex items-center gap-1.5">
          <div className={`h-4 w-28 ${bar}`} />
          <div className="h-8 w-14 rounded-lg bg-line/50" />
          <div className="h-8 w-14 rounded-lg bg-line/50" />
        </div>
        <div className={`h-4 w-1/2 ${bar}`} />
        <div className="divide-y divide-line rounded-xl bg-bg px-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center justify-between gap-3 py-2.5">
              <div className={`h-4 w-16 ${bar}`} />
              <div className={`h-4 w-24 ${bar}`} />
            </div>
          ))}
        </div>
      </div>
      <div className="card flex items-center justify-between">
        <div className="space-y-2">
          <div className={`h-5 w-20 ${bar}`} />
          <div className={`h-3.5 w-40 ${bar}`} />
        </div>
        <div className="size-5 rounded bg-line/50" />
      </div>
      <div className="space-y-2">
        <div className={`h-5 w-16 ${bar}`} />
        {rows(2)}
      </div>
      <div className="space-y-2">
        <div className={`h-5 w-16 ${bar}`} />
        {rows(2)}
      </div>
    </div>
  )
}

/**
 * ✏️ 정기 개선 2026-11-27 03:36: 커뮤니티 글쓰기·글 고치기를 불러오는 동안 (예전: 글 목록 카드·글 보기 모양이 잠깐 떴다가 쓰기 칸으로 바뀜)
 * 실제 화면과 같은 순서: ← 돌아가기 · 제목 · (글쓰기만) 별명 안내 · 말머리 5칸(3+2) · 제목 칸 · 내용 칸 · 이모티콘 줄 · 올리기 버튼
 */
export function PostWriteSkeleton({ note = true }: { note?: boolean }) {
  return (
    <div aria-busy="true" aria-label="글쓰기 불러오는 중" className="skeleton space-y-4" data-skeleton="post-write">
      <div className={`h-4 w-20 ${bar}`} />
      <div className={`h-7 w-24 ${bar}`} />
      {note && <div className="h-11 rounded-2xl bg-line/60" />}
      <div className="card space-y-4">
        <div className="space-y-2">
          <div className={`h-4 w-12 ${bar}`} />
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-10 rounded-xl bg-line/70" />
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <div className={`h-4 w-10 ${bar}`} />
          <div className="h-11 rounded-xl bg-line/60" />
        </div>
        <div className="space-y-2">
          <div className={`h-4 w-10 ${bar}`} />
          <div className="h-40 rounded-xl bg-line/60" />
        </div>
        <div className="h-14 rounded-2xl bg-line/50" />
        <div className="h-12 rounded-xl bg-line/70" />
      </div>
    </div>
  )
}

/**
 * ✏️ 정기 개선 2026-11-29 10:36: 최고 관리자 '회사 관리'를 여는 동안 그 화면 모양 (예전: 관리자 공통 카드 네 개)
 * 실제 화면과 같은 순서: 제목 · 설명 두 줄 · (확인 기다리는 회사) 노란 안내 · 회사 카드 둘(이름+꼬리표 · 대표·번호·담당 두 줄 · 버튼 셋 · 숫자 칸 셋 · 관리자 줄 · 입력 칸) · 새 회사 만들기
 */
export function CompaniesSkeleton() {
  const company = (i: number) => (
    <div key={i} className="card space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-2">
          <div className="flex items-center gap-1.5">
            <div className={`h-6 ${i ? 'w-28' : 'w-32'} ${bar}`} />
            <div className="h-5 w-12 rounded-full bg-line/50" />
          </div>
          <div className={`h-4 w-40 ${bar}`} />
          <div className="h-4 w-32 rounded bg-line/50" />
        </div>
      </div>
      <div className="flex gap-1.5">
        <div className="h-9 w-20 rounded-full bg-line/50" />
        <div className="h-9 w-20 rounded-full bg-line/70" />
        <div className="h-9 w-20 rounded-full bg-line/50" />
      </div>
      <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-bg p-2">
        {[0, 1, 2].map((k) => (
          <div key={k} className="flex flex-col items-center gap-1.5 py-0.5">
            <div className="h-3 w-12 rounded bg-line/50" />
            <div className={`h-5 w-10 ${bar}`} />
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <div className={`h-4 w-20 ${bar}`} />
        <div className="h-10 rounded-xl bg-bg" />
        <div className="h-11 rounded-xl bg-line/40" />
      </div>
    </div>
  )
  return (
    <div aria-busy="true" aria-label="회사 목록 불러오는 중" className="skeleton space-y-4" data-skeleton="companies">
      <div className="space-y-2">
        <div className={`h-7 w-28 ${bar}`} />
        <div className={`h-4 w-full ${bar}`} />
        <div className={`h-4 w-3/4 ${bar}`} />
      </div>
      <div className="h-24 rounded-2xl bg-amber-100/60" />
      {[0, 1].map(company)}
      <div className="card space-y-3">
        <div className={`h-5 w-32 ${bar}`} />
        {[0, 1, 2].map((k) => (
          <div key={k} className="space-y-1.5">
            <div className="h-3.5 w-24 rounded bg-line/50" />
            <div className="h-11 rounded-xl bg-line/40" />
          </div>
        ))}
        <div className="h-11 w-28 rounded-xl bg-line/70" />
      </div>
    </div>
  )
}

/**
 * ✏️ 정기 개선 2026-11-30 08:36: 견적 비교(견적 요청 한 건)를 여는 동안 그 화면 모양 (예전: 관리자 공통 카드)
 * ← 목록 · 요청 카드(제목+상태 · 마감 줄 · 내용 칸 · 버튼 둘) · '견적 비교' 줄 + 막대 · 견적 카드 둘(업체 · 금액 · 메모 · 버튼)
 */
export function QuoteCompareSkeleton() {
  const quote = (i: number) => (
    <div key={i} className="card space-y-3 p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1.5">
          <div className={`h-5 ${i ? 'w-24' : 'w-28'} ${bar}`} />
          <div className="h-3.5 w-20 rounded bg-line/50" />
        </div>
        <div className="h-5 w-14 rounded-full bg-line/50" />
      </div>
      <div className={`h-8 w-36 ${bar}`} />
      <div className="h-3.5 w-44 rounded bg-line/50" />
      <div className="h-9 rounded-xl bg-bg" />
      <div className="flex gap-2">
        <div className="h-9 w-24 rounded-full bg-line/70" />
        <div className="h-9 w-32 rounded-full bg-line/50" />
      </div>
    </div>
  )
  return (
    <div aria-busy="true" aria-label="견적 비교 불러오는 중" className="skeleton space-y-4" data-skeleton="quote-compare">
      <div className={`h-4 w-28 ${bar}`} />
      <div className="card space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className={`h-7 w-40 ${bar}`} />
          <div className="h-6 w-20 rounded-full bg-line/50" />
        </div>
        <div className={`h-4 w-full ${bar}`} />
        <div className={`h-4 w-2/3 ${bar}`} />
        <div className="h-11 rounded-xl bg-bg" />
        <div className="flex gap-2">
          <div className="h-9 w-20 rounded-full bg-line/50" />
          <div className="h-9 w-20 rounded-full bg-line/50" />
        </div>
      </div>
      <div className="flex items-center justify-between">
        <div className={`h-5 w-40 ${bar}`} />
        <div className={`h-4 w-24 ${bar}`} />
      </div>
      <div className="-mt-2 h-1.5 rounded-full bg-line" />
      {[0, 1].map(quote)}
    </div>
  )
}

/**
 * ✏️ 정기 개선 2026-11-30 10:36: 근무자 '후기 남기기'를 여는 동안 그 화면 모양 (예전: 일반 카드 둘)
 * ← 지난 근무 · 제목 · 회사 이름 · 공고 이름 · 별명 안내 한 줄 · 카드(별점 다섯 · 후기 칸 · 빠른 문구 둘 · 버튼)
 */
export function ReviewSkeleton() {
  return (
    <div aria-busy="true" aria-label="후기 불러오는 중" className="skeleton space-y-4" data-skeleton="review">
      <div className="space-y-2">
        <div className={`h-4 w-20 ${bar}`} />
        <div className={`h-7 w-28 ${bar}`} />
        <div className={`h-4 w-32 ${bar}`} />
        <div className={`h-4 w-56 ${bar}`} />
      </div>
      <div className="h-12 rounded-2xl bg-line/40" />
      <div className="card space-y-3">
        <div className={`h-4 w-10 ${bar}`} />
        <div className="flex gap-2">
          {[0, 1, 2, 3, 4].map((k) => (
            <div key={k} className="size-10 rounded-full bg-line/50" />
          ))}
        </div>
        <div className={`h-4 w-10 ${bar}`} />
        <div className="h-28 rounded-xl bg-line/40" />
        <div className="flex gap-2">
          <div className="h-9 w-32 rounded-full bg-line/50" />
          <div className="h-9 w-32 rounded-full bg-line/50" />
        </div>
        <div className="h-12 rounded-xl bg-line/70" />
      </div>
    </div>
  )
}

/**
 * ✏️ 정기 개선 2026-12-07 05:35: 관리자 홈 (새로 추가 · 예전엔 /admin 전체가 일반 카드 4장 모양)
 * 실제 화면과 같은 순서: 'M/D(요일) 현황' 제목 + 자동 갱신 한 줄 · 오른쪽 '+ 새 공고 등록' 버튼 · 확인할 일 카드(동그란 아이콘 + 두 줄 + 오른쪽 숫자, 세 줄) · 숫자 칸 2×2 · '오늘 진행 행사' 제목 + 카드
 * 다른 관리자 화면(운영 센터·인사이트·커뮤니티 등)은 예전처럼 일반 카드 모양 (app/admin/loading.tsx에서 주소로 고름)
 */
export function AdminHomeSkeleton() {
  return (
    <div aria-busy="true" aria-label="현황 불러오는 중" className="skeleton space-y-4" data-skeleton="admin-home">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <div className={`h-7 w-36 ${bar}`} />
          <div className={`h-3.5 w-28 ${bar}`} />
        </div>
        <div className="h-11 w-32 shrink-0 rounded-2xl bg-line/60" />
      </div>
      <div className="card space-y-1 p-4">
        <div className="mb-2 flex items-center gap-2">
          <div className="size-5 rounded-full bg-line/60" />
          <div className={`h-5 w-20 ${bar}`} />
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-3 py-2">
            <div className="size-8 shrink-0 rounded-full bg-line/50" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className={`h-4 ${i === 1 ? 'w-2/3' : 'w-1/2'} ${bar}`} />
              <div className={`h-3 w-4/5 ${bar}`} />
            </div>
            <div className={`h-4 w-8 shrink-0 ${bar}`} />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3" data-skeleton-stats>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card space-y-3 p-4">
            <div className={`h-4 w-20 ${bar}`} />
            <div className="flex items-center justify-between">
              <div className={`h-7 w-8 ${bar}`} />
              <div className="size-9 rounded-full bg-line/50" />
            </div>
          </div>
        ))}
      </div>
      <div className={`h-5 w-28 ${bar}`} />
      <div className="card space-y-3">
        <div className={`h-5 w-3/4 ${bar}`} />
        <div className={`h-4 w-1/2 ${bar}`} />
        <div className="h-12 rounded-2xl bg-line/50" />
      </div>
    </div>
  )
}

/**
 * ✏️ 정기 개선 2026-12-07 14:35: 관리자 승인 대기 (/start/wait) — 제목 두 줄 · 신청한 회사 카드 (회사 · 기다린 시간 · 단계 · 알리기 칩)
 * 예전: 불러오는 동안 앞 화면이 그대로 멈춰 있었음
 */
export function JoinWaitSkeleton() {
  return (
    <div aria-busy="true" aria-label="불러오는 중" className="skeleton space-y-5 pt-4" data-skeleton="join-wait">
      <div className="space-y-2">
        <div className={`h-7 w-52 max-w-full ${bar}`} />
        <div className={`h-4 w-64 max-w-full ${bar}`} />
      </div>
      <div className="card space-y-3 p-4">
        <div className="flex items-center gap-3">
          <div className="size-11 shrink-0 rounded-full bg-line/70" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className={`h-5 w-32 ${bar}`} />
            <div className={`h-4 w-40 max-w-full ${bar}`} />
          </div>
          <div className="h-8 w-16 shrink-0 rounded-xl bg-line/60" />
        </div>
        <div className="flex items-center gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-2 flex-1 rounded-full bg-line/60" />
          ))}
        </div>
        <div className="flex gap-2">
          <div className="h-7 w-32 rounded-full bg-line/60" />
          <div className="h-7 w-20 rounded-full bg-line/60" />
        </div>
      </div>
      <div className="h-16 rounded-2xl bg-line/50" />
    </div>
  )
}

/**
 * ✏️ 정기 개선 2026-12-29 12:35 — 새 부분: 인사이트 (/admin/insights, 최고 관리자만) 여는 동안 그 화면 모양
 *   제목·설명 두 줄 + 기간 칸(7·30·90일) · 비교 기준 칸 · 나눠 보기 카드 3장(숫자 3칸) · 요일 7칸 막대 · 화면 표 몇 줄
 *   반짝임은 공통 .skeleton (움직임 줄이기면 멈춤) · 360px에서 옆으로 안 밀림
 *   예전: 다른 관리자 화면과 같은 일반 카드 네 개 (<Skeleton cards={4} />)
 */
export function InsightsSkeleton() {
  return (
    <div aria-busy="true" aria-label="인사이트 불러오는 중" className="skeleton space-y-4" data-skeleton="insights">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <div className={`h-7 w-28 ${bar}`} />
          <div className={`h-3.5 w-56 max-w-full ${bar}`} />
        </div>
        <div className="flex gap-1 rounded-xl bg-white p-1 ring-1 ring-line">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`h-7 w-11 rounded-lg ${i === 1 ? 'bg-line/80' : 'bg-line/40'}`} />
          ))}
        </div>
      </div>
      <div className="flex gap-1 rounded-2xl bg-white p-1 ring-1 ring-line">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`h-8 flex-1 rounded-xl ${i === 0 ? 'bg-line/80' : 'bg-line/40'}`} />
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" data-skeleton-segs>
        {[0, 1, 2].map((i) => (
          <div key={i} className="card space-y-3 p-4">
            <div className={`h-4 ${i === 1 ? 'w-24' : 'w-32'} ${bar}`} />
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map((j) => (
                <div key={j} className="space-y-1.5">
                  <div className={`h-3 w-10 ${bar}`} />
                  <div className={`h-5 w-12 ${bar}`} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="card space-y-3 p-4">
        <div className={`h-4 w-40 max-w-full ${bar}`} />
        <div className="grid grid-cols-7 items-end gap-1.5">
          {[40, 65, 55, 80, 100, 70, 45].map((h, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <div className="w-full rounded-t-md bg-line/60" style={{ height: `${h * 0.56}px` }} />
              <div className={`h-3 w-4 ${bar}`} />
            </div>
          ))}
        </div>
      </div>
      <div className="card space-y-2.5 p-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center justify-between gap-3">
            <div className={`h-4 ${i % 2 ? 'w-1/3' : 'w-1/2'} ${bar}`} />
            <div className={`h-4 w-10 shrink-0 ${bar}`} />
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * ✏️ 정기 개선 2026-12-29 21:35 — 새로 추가: 운영센터(/ops) 회색 자리 — 실제 화면과 같은 순서 (제목 · 지금 할 일 · 숫자 칸 2×2 · 날마다 방문 막대 7칸 · 회사별 활동 · 메뉴 3칸)
 * 예전: 운영센터에는 로딩 자리가 없어서, 누르고 나서 화면이 바뀔 때까지 아무 표시가 없었음 · 숨 쉬듯 밝아짐은 다른 회색 자리와 같음(.skeleton · 움직임 줄이기면 멈춤)
 */
export function OpsSkeleton() {
  return (
    <div aria-busy="true" aria-label="운영센터 불러오는 중" className="skeleton space-y-4" data-skeleton="ops">
      <div className="space-y-2">
        <div className={`h-7 w-28 ${bar}`} />
        <div className={`h-3.5 w-36 ${bar}`} />
      </div>
      <div className="card space-y-3 px-4 py-3" data-skeleton-ops-todo>
        {[0, 1].map((i) => (
          <div key={i} className="flex items-center gap-2.5">
            <div className="size-2 shrink-0 rounded-full bg-line/80" />
            <div className={`h-4 ${i ? 'w-1/2' : 'w-2/3'} ${bar}`} />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-skeleton-ops-tiles>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card min-w-0 space-y-2 px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <div className={`h-3.5 w-14 ${bar}`} />
              <div className="size-7 shrink-0 rounded-full bg-line/60" />
            </div>
            <div className={`h-7 w-12 ${bar}`} />
            <div className={`h-3 w-4/5 ${bar}`} />
          </div>
        ))}
      </div>
      <div className="card space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className={`h-4 w-24 ${bar}`} />
          <div className={`h-3 w-14 ${bar}`} />
        </div>
        <div className="grid h-28 grid-cols-7 items-end gap-1.5" data-skeleton-ops-bars>
          {[45, 60, 40, 75, 55, 85, 100].map((h, i) => (
            <div key={i} className="flex h-full min-w-0 flex-col items-center justify-end gap-1">
              <div className={`w-full rounded-t-md ${i === 6 ? 'bg-line' : 'bg-line/60'}`} style={{ height: `${Math.round(h * 0.72)}px` }} />
              <div className={`h-3 w-4 ${bar}`} />
            </div>
          ))}
        </div>
      </div>
      <div className="card space-y-3 p-4">
        <div className={`h-4 w-24 ${bar}`} />
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center justify-between gap-3">
            <div className={`h-4 ${i === 1 ? 'w-1/3' : 'w-2/5'} ${bar}`} />
            <div className={`h-3 w-28 shrink-0 ${bar}`} />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col items-center gap-1.5 rounded-xl bg-white px-1 py-2.5 ring-1 ring-line">
            <div className="size-5 rounded-md bg-line/70" />
            <div className={`h-3 w-12 ${bar}`} />
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * ✏️ 정기 개선 2026-12-29 22:35 — 새로 추가: '회사로 시작하기'(/start) 회색 자리 — 실제 화면과 같은 순서
 * (제목 두 줄 · '새 회사 등록 | 기존 회사에 합류' 두 칸 · 할 수 있는 일 네 줄 카드 · 입력 칸 세 개와 버튼 · 안내 한 줄)
 * 예전: 이 화면에는 로딩 자리가 없어서, 첫 화면 '회사로 시작하기'를 누른 뒤 화면이 바뀔 때까지 아무 표시가 없었음
 * 숨 쉬듯 밝아짐은 다른 회색 자리와 같음(.skeleton · 움직임 줄이기면 멈춤) · 흰 막대는 왼쪽 칸(처음 보이는 '새 회사 등록')에
 */
export function StartSkeleton() {
  return (
    <div aria-busy="true" aria-label="회사로 시작하기 불러오는 중" className="skeleton space-y-5 pt-4" data-skeleton="start">
      <div className="space-y-2">
        <div className={`h-7 w-40 ${bar}`} />
        <div className={`h-4 w-4/5 ${bar}`} />
      </div>
      <div className="flex gap-1 rounded-2xl bg-line/60 p-1" data-skeleton-start-tabs>
        <div className="grid h-10 flex-1 place-items-center rounded-xl bg-white shadow-sm">
          <div className={`h-3.5 w-20 ${bar}`} />
        </div>
        <div className="grid h-10 flex-1 place-items-center">
          <div className="h-3.5 w-24 rounded bg-white/70" />
        </div>
      </div>
      <div className="card space-y-2.5" data-skeleton-start-points>
        {['w-3/4', 'w-2/3', 'w-4/5', 'w-1/2'].map((w, i) => (
          <div key={i} className="flex items-center gap-2.5">
            <div className="size-8 shrink-0 rounded-xl bg-line/60" />
            <div className={`h-4 ${w} ${bar}`} />
          </div>
        ))}
      </div>
      <div className="card space-y-4" data-skeleton-start-form>
        {['w-16', 'w-24', 'w-20'].map((w, i) => (
          <div key={i} className="space-y-1.5">
            <div className={`h-3.5 ${w} ${bar}`} />
            <div className="h-11 rounded-xl bg-line/50" />
          </div>
        ))}
        <div className="h-12 rounded-xl bg-line/80" />
      </div>
      <div className={`h-3.5 w-full ${bar}`} />
    </div>
  )
}

/**
 * ✏️ 정기 개선 2026-12-30 00:35 — 새로 추가: 관리자 '커뮤니티 관리'(/admin/community) 회색 자리 — 실제 화면과 같은 순서
 * (제목·설명 두 줄 + 오른쪽 '커뮤니티 보기' 버튼 · 운영 스위치 두 줄 카드(이름·켜짐 배지·한 줄 설명 | 버튼) · '처리할 신고 n건' 한 줄 · 신고 글 카드 두 개)
 * 예전: 이 화면도 모든 관리자 화면 공통 <Skeleton cards={4} />(카드 네 개)라 열리는 동안 모양이 달랐음
 * 숨 쉬듯 밝아짐은 다른 회색 자리와 같음(.skeleton · 움직임 줄이기면 멈춤)
 */
export function AdminCommunitySkeleton() {
  return (
    <div aria-busy="true" aria-label="커뮤니티 관리 불러오는 중" className="skeleton space-y-4" data-skeleton="admin-community">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <div className={`h-7 w-36 ${bar}`} />
          <div className={`h-3.5 w-full max-w-72 ${bar}`} />
        </div>
        <div className="h-9 w-24 shrink-0 rounded-xl bg-white ring-1 ring-line" />
      </div>
      <div className="card divide-y divide-line p-0" data-skeleton-community-switches>
        {[0, 1].map((i) => (
          <div key={i} className="flex items-center gap-3 p-4">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <div className={`h-4 ${i ? 'w-20' : 'w-24'} ${bar}`} />
                <div className="h-5 w-10 rounded-full bg-line/60" />
              </div>
              <div className={`h-3 ${i ? 'w-3/5' : 'w-4/5'} ${bar}`} />
            </div>
            <div className="h-9 w-14 shrink-0 rounded-xl bg-line/60" />
          </div>
        ))}
      </div>
      <div className={`h-4 w-44 ${bar}`} />
      {[0, 1].map((i) => (
        <div key={i} className="card space-y-2.5" data-skeleton-community-item>
          <div className="flex items-center gap-1.5">
            <div className="h-5 w-10 rounded-full bg-line/60" />
            <div className="h-5 w-12 rounded-full bg-line/60" />
            <div className={`ml-auto h-3 w-20 ${bar}`} />
          </div>
          <div className={`h-4 ${i ? 'w-1/2' : 'w-2/3'} ${bar}`} />
          <div className={`h-3.5 w-full ${bar}`} />
          <div className={`h-3.5 w-4/5 ${bar}`} />
          <div className="flex items-center gap-2 pt-0.5">
            <div className="h-8 w-20 rounded-xl bg-line/60" />
            <div className={`ml-auto h-4 w-16 ${bar}`} />
          </div>
        </div>
      ))}
    </div>
  )
}
