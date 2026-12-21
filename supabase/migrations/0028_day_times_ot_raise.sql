-- ✏️ 사용자 요청 2026-12-21: 칸 2개 추가 (기존 칸·자료는 그대로 · 둘 다 비어 있어도 되는 칸)
--
-- 1) jobs.day_times (날짜별 근무시간)
--    여러 날 공고에서 날짜마다 다른 시작·종료 시각. 기본 시간(start_time·end_time)과 다른 날만 적음.
--    모양: { "2026-12-24": { "start": "09:00", "end": "18:00" }, "2026-12-25": { "start": "10:00", "end": "15:00" } }
--    비어 있으면(null) 예전처럼 모든 날이 기본 시간.
--
-- 2) attendance.ot_raise_minutes (늘린 연장 확인 기다림)
--    근무자가 이미 확인한 연장보다 더 길게 인정하려고 할 때, 근무자가 확인하기 전까지 기다리는 새 연장(분).
--    근무자가 확인하면 ot_minutes로 옮기고 비움 · 거절하면 비움. 기다리는 동안 급여 계산은 예전(ot_minutes) 그대로.

alter table public.jobs add column if not exists day_times jsonb;
alter table public.attendance add column if not exists ot_raise_minutes integer;

comment on column public.jobs.day_times is '날짜별 근무시간 (기본 시간과 다른 날만) — {"YYYY-MM-DD":{"start":"HH:MM","end":"HH:MM"}}';
comment on column public.attendance.ot_raise_minutes is '근무자 확인을 기다리는 늘린 연장(분) — 확인 전에는 급여 계산에 쓰지 않음';
