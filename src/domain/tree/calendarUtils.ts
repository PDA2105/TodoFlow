import { UI_TEXT } from '../../constants/i18n';
import type { TodoStatus } from '../entities/TodoItem';

const ONE_DAY_MS = 86_400_000;

/**
 * Returns 7 local Date objects (Monday through Sunday) for the requested week offset.
 */
export function getWeekDays(weekOffset = 0, now = Date.now()): Date[] {
  const base = new Date(now);
  const day = base.getDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;

  const monday = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + diffToMonday + weekOffset * 7,
    0,
    0,
    0,
    0
  );

  return Array.from({ length: 7 }, (_, i) => {
    return new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
  });
}

/**
 * Returns UTC millisecond timestamp for 18:00:00 local time on the given date.
 */
export function setLocalTime1800(date: Date): number {
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 18, 0, 0, 0);
  return target.getTime();
}

export interface DeadlineBadgeInfo {
  text: string;
  tone: 'overdue' | 'due_soon' | 'normal';
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatLocal24hClock(now: number): string {
  const d = new Date(now);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatLocalDateVi(now: number): string {
  const d = new Date(now);
  const weekdayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const wd = weekdayNames[d.getDay()] ?? '';
  return `${wd}, ${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function formatDeadlineBadge(
  deadline: number | null,
  status: TodoStatus,
  now: number,
  includeSeconds = false
): DeadlineBadgeInfo | null {
  if (deadline === null) {
    return null;
  }

  if (status === 'done') {
    const d = new Date(deadline);
    return {
      text: `${pad2(d.getHours())}:${pad2(d.getMinutes())} ${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`,
      tone: 'normal',
    };
  }

  const diff = deadline - now;
  if (diff <= 0) {
    const overdueMs = Math.abs(diff);
    const days = Math.floor(overdueMs / ONE_DAY_MS);
    if (days >= 1) {
      return { text: `${UI_TEXT.deadline.overduePrefix} ${days} ngày`, tone: 'overdue' };
    }
    const hours = Math.floor(overdueMs / 3_600_000);
    if (hours >= 1) {
      return { text: `${UI_TEXT.deadline.overduePrefix} ${hours} giờ`, tone: 'overdue' };
    }
    const mins = Math.max(1, Math.floor(overdueMs / 60_000));
    return { text: `${UI_TEXT.deadline.overduePrefix} ${mins} phút`, tone: 'overdue' };
  }

  if (diff <= ONE_DAY_MS) {
    const totalSeconds = Math.floor(diff / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (includeSeconds) {
      return {
        text: `${UI_TEXT.deadline.remainingPrefix} ${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`,
        tone: 'due_soon',
      };
    }

    return {
      text: `${UI_TEXT.deadline.remainingPrefix} ${pad2(hours)} giờ ${pad2(minutes)} phút`,
      tone: 'due_soon',
    };
  }

  const d = new Date(deadline);
  return {
    text: `${pad2(d.getHours())}:${pad2(d.getMinutes())} ${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`,
    tone: 'normal',
  };
}
