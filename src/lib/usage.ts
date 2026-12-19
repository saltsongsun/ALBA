/**
 * 화면 이동 기록(자체 분석)에서 쓰는 이름표·모양 정리 — 서버·화면 모두에서 씀
 */

/** 주소에서 번호·id를 빼고 화면 모양만: /jobs/1234-… → /jobs/[id] (쿼리·# 뺌) */
export function screenOf(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.startsWith('/') || raw.startsWith('//') || raw.length > 300) return null
  const path = raw.split(/[?#]/)[0]
  if (/^\/(api|_next)(\/|$)/.test(path)) return null
  const parts = path
    .split('/')
    .filter(Boolean)
    .slice(0, 6)
    // 견적 링크의 비밀값(/quote/…)은 기록에 남기지 않음 (보안 점검 2026-11-25)
    .map((s, i, all) => (i === 1 && all[0] === 'quote' ? '[token]' : /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s) ? '[id]' : /^\d+$/.test(s) ? '[n]' : s.length > 40 || !/^[a-z0-9._-]+$/i.test(s) ? '[x]' : s.toLowerCase()))
  return `/${parts.join('/')}`
}

export const AGE_BANDS = ['10대', '20대', '30대', '40대', '50대 이상'] as const

/** 생년월일 → 나이대 (만 나이) */
export function ageBand(birth: string | null | undefined, now = new Date()): string | null {
  if (!birth || !/^\d{4}-\d{2}-\d{2}/.test(birth)) return null
  const [y, m, d] = birth.slice(0, 10).split('-').map(Number)
  const kst = new Date(now.getTime() + 9 * 3600e3)
  let age = kst.getUTCFullYear() - y
  if (kst.getUTCMonth() + 1 < m || (kst.getUTCMonth() + 1 === m && kst.getUTCDate() < d)) age--
  if (age < 10 || age > 100) return null
  if (age < 20) return '10대'
  if (age < 30) return '20대'
  if (age < 40) return '30대'
  if (age < 50) return '40대'
  return '50대 이상'
}

export const ROLE_LABEL: Record<string, string> = { worker: '근로자', expert: '전문가', vendor: '외주 업체', admin: '관리자', guest: '비회원' }
export const GENDER_LABEL: Record<string, string> = { M: '남자', F: '여자' }

/** 화면 이름 (모르는 화면은 모양 그대로) */
const SCREEN: Record<string, string> = {
  '/': '홈 · 알바 찾기',
  '/jobs/[id]': '공고 보기',
  '/me': '내 근무',
  '/me/profile': '내 정보',
  '/me/history': '지난 근무',
  '/me/chat': '문의 목록',
  '/me/chat/room/[id]': '단체방',
  '/me/calendar/[id]': '달력에 넣기',
  '/me/review/[id]': '후기 쓰기',
  '/docs/[id]': '서류 보기·서명',
  '/community': '커뮤니티',
  '/community/[id]': '커뮤니티 글',
  '/community/new': '커뮤니티 글쓰기',
  '/community/coworkers': '동료',
  '/pro': '전문가 의뢰',
  '/login': '로그인',
  '/signup': '가입',
  '/start': '시작하기',
  '/admin': '대시보드',
  '/admin/jobs': '공고 목록',
  '/admin/jobs/new': '공고 등록',
  '/admin/jobs/[id]': '공고 관리',
  '/admin/jobs/[id]/edit': '공고 수정',
  '/admin/workers': '근무자 명단',
  '/admin/workers/[id]': '근무자 상세',
  '/admin/chat': '문의 (관리자)',
  '/admin/chat/[id]': '1:1 문의 (관리자)',
  '/admin/chat/room/[id]': '단체방 (관리자)',
  '/admin/docs': '서류 (관리자)',
  '/admin/reports': '정산 · 신고',
  '/admin/settings': '회사 설정',
  '/admin/vendors': '외주',
  '/admin/insights': '인사이트',
}
/**
 * ✏️ 정기 개선 2026-12-06 05:35: 이름이 없던 화면도 이름표 — 인사이트·전체 현황에 '/admin/weekly' 같은 주소 대신 이름 (위 이름들은 그대로)
 * 이름은 각 화면 제목과 같은 말 · 주소 모양은 screenOf와 같게 (번호는 [id], 견적 링크 비밀값은 [token])
 */
const SCREEN_MORE: Record<string, string> = {
  '/community/[id]/edit': '커뮤니티 글 고치기',
  '/community/company/[id]': '회사 후기',
  '/community/play': '놀이터',
  '/join/[id]': '긴급 투입',
  '/pro/money': '견적 · 대금',
  '/setup': '처음 설정',
  '/start/wait': '관리자 승인 대기',
  '/quote/[token]': '견적 요청 (외주)',
  '/print/cert/[id]/[id]': '근무확인서',
  '/print/contract/[id]': '종이 근로계약서',
  '/print/payslip/[id]': '임금명세서 한 번에',
  '/print/payslip/[id]/[id]': '임금명세서',
  '/print/roster/[id]': '종이 출석부',
  '/ops': '전체 현황',
  '/admin/ops': '전체 현황',
  '/admin/community': '커뮤니티 관리',
  '/admin/companies': '회사 관리',
  '/admin/docs/[id]': '서식 편집',
  '/admin/jobs/[id]/qr': '긴급 투입 QR',
  '/admin/jobs/poster': '모집 QR',
  '/admin/ledger': '대금 시트 기록',
  '/admin/weekly': '주간 근무 · 주휴',
  '/admin/vendors/[id]': '외주사 정보',
  '/admin/vendors/requests/[id]': '견적 비교',
  '/me/calendar/all': '달력에 모두 넣기', // ✏️ 정기 개선 2026-12-19 04:35: 새 화면 이름 (확정 근무를 한 번에 달력에)
  '/admin/calendar': '행사 달력에 넣기', // ✏️ 정기 개선 2026-12-19 07:35: 새 화면 이름 (진행·예정 행사를 한 번에 달력에)
}
// ✏️ 정기 개선 2026-12-06 05:35: 위 이름 다음에 SCREEN_MORE도 봄 (예전: SCREEN만 · 모르는 화면은 모양 그대로 — 이건 그대로)
export const screenName = (p: string) => (Object.hasOwn(SCREEN, p) ? SCREEN[p] : Object.hasOwn(SCREEN_MORE, p) ? SCREEN_MORE[p] : p)
/** ✏️ 정기 개선 2026-12-06 05:35: 앱에 있는 화면인지 — 아니면 없는 주소로 들어온 기록 (인사이트에서 '없는 주소'로 따로 보이게 · 링크 확인용) */
export const isKnownScreen = (p: string) => Object.hasOwn(SCREEN, p) || Object.hasOwn(SCREEN_MORE, p)

/** 버튼 이름·오류 안내 등 행동 이름표 다듬기 (서버에서 한 번 더): 숫자는 #, 한 줄, 40자까지 */
export function cleanEventLabel(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const s = raw
    .replace(/\s+/g, ' ')
    .replace(/\d/g, '#')
    .replace(/[^\p{L}\p{N}#\s·:/()'?!.,~\[\]_=›-]/gu, '')
    .trim()
    .slice(0, 40)
  return s || null
}
