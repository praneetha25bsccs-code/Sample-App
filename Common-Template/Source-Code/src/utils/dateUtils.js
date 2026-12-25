import theme from '../theme.js';

const { colors } = theme;

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Returns a new Date set to local midnight (00:00:00.000) for the given date.
 * Handles date-only strings (`YYYY-MM-DD`) in local time to avoid UTC
 * midnight shifting a calendar day backward in negative UTC offsets.
 *
 * @param {Date | string | number} date - Date instance, ISO string, YYYY-MM-DD, or timestamp.
 * @returns {Date | null} Start-of-day Date, or null if input is invalid.
 *
 * @example
 * startOfDay('2026-12-24');
 * // => Date representing 2026-12-24 00:00:00.000 local time
 */
export function startOfDay(date) {
  if (date === null || date === undefined || date === '') {
    return null;
  }

  if (typeof date === 'string') {
    const match = DATE_ONLY_REGEX.exec(date.trim());
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]) - 1;
      const day = Number(match[3]);
      const localDate = new Date(year, month, day, 0, 0, 0, 0);
      return Number.isNaN(localDate.getTime()) ? null : localDate;
    }
  }

  const parsed = date instanceof Date ? new Date(date.getTime()) : new Date(date);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  parsed.setHours(0, 0, 0, 0);
  return parsed;
}

/**
 * Calculates whole calendar days from [referenceDate] to [dueDate],
 * comparing both dates at start of day using UTC calendar fields after
 * normalizing to local midnight (immune to DST 23h/25h transitions).
 *
 * @param {Date | string | number} dueDate - Target due date.
 * @param {Date | string | number} [referenceDate=new Date()] - Comparison date.
 * @returns {number | null} Integer day difference, or null if invalid.
 *
 * @example
 * daysLeft('2026-12-27T12:00:00.000Z', '2026-12-24T09:00:00.000Z'); // => 3
 * daysLeft('2026-12-24T23:59:00.000Z', '2026-12-24T01:00:00.000Z'); // => 0
 * daysLeft('2026-12-22T12:00:00.000Z', '2026-12-24T09:00:00.000Z'); // => -2
 */
export function daysLeft(dueDate, referenceDate = new Date()) {
  const due = startOfDay(dueDate);
  const ref = startOfDay(referenceDate);
  if (!due || !ref) {
    return null;
  }
  const dueUtc = Date.UTC(due.getFullYear(), due.getMonth(), due.getDate());
  const refUtc = Date.UTC(ref.getFullYear(), ref.getMonth(), ref.getDate());
  return Math.round((dueUtc - refUtc) / MS_PER_DAY);
}

/**
 * Returns true if the task is incomplete and its due date is strictly before
 * the start of [referenceDate]. Completed tasks are never overdue.
 *
 * @param {{ dueDate?: string | Date | null, completed?: boolean }} task
 * @param {Date | string | number} [referenceDate=new Date()]
 * @returns {boolean}
 *
 * @example
 * isOverdue({ dueDate: '2026-12-22', completed: false }, '2026-12-24'); // => true
 * isOverdue({ dueDate: '2026-12-22', completed: true }, '2026-12-24');  // => false
 * isOverdue({ dueDate: '2026-12-24', completed: false }, '2026-12-24'); // => false
 */
export function isOverdue(task, referenceDate = new Date()) {
  if (!task || task.completed) {
    return false;
  }
  const diff = daysLeft(task.dueDate, referenceDate);
  return diff !== null && diff < 0;
}

/**
 * Returns true if the task's due date falls on the same calendar day as
 * [referenceDate] (compared at start of day).
 *
 * @param {{ dueDate?: string | Date | null, completed?: boolean }} task
 * @param {Date | string | number} [referenceDate=new Date()]
 * @returns {boolean}
 *
 * @example
 * isDueToday({ dueDate: '2026-12-24T18:00:00Z' }, '2026-12-24T08:00:00Z'); // => true
 * isDueToday({ dueDate: '2026-12-25T08:00:00Z' }, '2026-12-24T08:00:00Z'); // => false
 */
export function isDueToday(task, referenceDate = new Date()) {
  if (!task || !task.dueDate) {
    return false;
  }
  const diff = daysLeft(task.dueDate, referenceDate);
  return diff === 0;
}

/**
 * Formats a human-friendly due date label compared at start of day.
 *
 * @param {Date | string | number} dueDate - Target due date.
 * @param {object} [options]
 * @param {boolean} [options.completed=false] - Whether the task is completed.
 * @param {Date | string | number} [options.referenceDate=new Date()] - Comparison date.
 * @returns {string}
 *
 * @example
 * formatDueLabel('2026-12-24', { referenceDate: '2026-12-24' }); // => 'Due today'
 * formatDueLabel('2026-12-25', { referenceDate: '2026-12-24' }); // => 'Due tomorrow'
 * formatDueLabel('2026-12-27', { referenceDate: '2026-12-24' }); // => '3 days left'
 * formatDueLabel('2026-12-22', { referenceDate: '2026-12-24' }); // => '2 days overdue'
 * formatDueLabel('2026-12-23', { referenceDate: '2026-12-24' }); // => '1 day overdue'
 */
export function formatDueLabel(dueDate, options = {}) {
  const { completed = false, referenceDate = new Date() } = options;
  const due = startOfDay(dueDate);
  if (!due) {
    return 'No due date';
  }

  if (completed) {
    const shortDate = due.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
    return `Completed · ${shortDate}`;
  }

  const diff = daysLeft(due, referenceDate);
  if (diff === null) {
    return 'No due date';
  }
  if (diff === 0) {
    return 'Due today';
  }
  if (diff === 1) {
    return 'Due tomorrow';
  }
  if (diff > 1) {
    return `${diff} days left`;
  }
  const overdueDays = Math.abs(diff);
  return overdueDays === 1 ? '1 day overdue' : `${overdueDays} days overdue`;
}

/**
 * Resolves the visual status styling for a task card using theme tokens.
 *
 * @param {{ dueDate?: string | Date | null, completed?: boolean }} task
 * @param {Date | string | number} [referenceDate=new Date()]
 * @returns {{ status: 'completed' | 'overdue' | 'today' | 'upcoming', color: string, lightBg: string, darkText: string, badgeLabel: string | null }}
 *
 * @example
 * getStatusColor({ completed: true });
 * // => { status: 'completed', color: '#16804B', ... }
 */
export function getStatusColor(task, referenceDate = new Date()) {
  if (task?.completed) {
    return {
      status: 'completed',
      color: colors.success,
      lightBg: colors.successLight,
      darkText: colors.successDark,
      badgeLabel: null,
    };
  }

  if (isOverdue(task, referenceDate)) {
    return {
      status: 'overdue',
      color: colors.danger,
      lightBg: colors.dangerLight,
      darkText: colors.dangerDark,
      badgeLabel: 'OVERDUE',
    };
  }

  if (isDueToday(task, referenceDate)) {
    return {
      status: 'today',
      color: colors.warning,
      lightBg: colors.warningLight,
      darkText: colors.warningDark,
      badgeLabel: 'TODAY',
    };
  }

  return {
    status: 'upcoming',
    color: colors.primary,
    lightBg: colors.primaryLight,
    darkText: colors.primary,
    badgeLabel: null,
  };
}

function compareByEarliestDueDate(a, b) {
  const timeA = startOfDay(a?.dueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
  const timeB = startOfDay(b?.dueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
  if (timeA !== timeB) {
    return timeA - timeB;
  }
  return (a?.title || '').localeCompare(b?.title || '');
}

/**
 * Groups tasks into timeline sections (`Overdue`, `Due Today`, `Upcoming`, `Completed`),
 * sorts each section by earliest due date, and omits empty sections.
 *
 * @param {Array<object>} tasks
 * @param {Date | string | number} [referenceDate=new Date()]
 * @returns {Array<{ key: 'overdue' | 'today' | 'upcoming' | 'completed', title: string, color: string, data: Array<object> }>}
 */
export function groupTasks(tasks, referenceDate = new Date()) {
  const buckets = {
    overdue: [],
    today: [],
    upcoming: [],
    completed: [],
  };

  for (const task of tasks || []) {
    if (task.completed) {
      buckets.completed.push(task);
    } else if (isOverdue(task, referenceDate)) {
      buckets.overdue.push(task);
    } else if (isDueToday(task, referenceDate)) {
      buckets.today.push(task);
    } else {
      buckets.upcoming.push(task);
    }
  }

  const sections = [
    {
      key: 'overdue',
      title: 'Overdue',
      color: colors.danger,
      data: buckets.overdue.sort(compareByEarliestDueDate),
    },
    {
      key: 'today',
      title: 'Due Today',
      color: colors.warning,
      data: buckets.today.sort(compareByEarliestDueDate),
    },
    {
      key: 'upcoming',
      title: 'Upcoming',
      color: colors.primary,
      data: buckets.upcoming.sort(compareByEarliestDueDate),
    },
    {
      key: 'completed',
      title: 'Completed',
      color: colors.success,
      data: buckets.completed.sort(compareByEarliestDueDate),
    },
  ];

  return sections.filter((section) => section.data.length > 0);
}
