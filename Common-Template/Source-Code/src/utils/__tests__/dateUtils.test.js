import {
  daysLeft,
  formatDueLabel,
  getStatusColor,
  groupTasks,
  isDueToday,
  isOverdue,
  startOfDay,
} from '../dateUtils';

describe('dateUtils', () => {
  // Dec 24, 2026 3:30 PM local time
  const ref = new Date(2026, 11, 24, 15, 30, 0);

  describe('startOfDay', () => {
    it('normalizes Date instances to local midnight', () => {
      const result = startOfDay(ref);
      expect(result.getFullYear()).toBe(2026);
      expect(result.getMonth()).toBe(11);
      expect(result.getDate()).toBe(24);
      expect(result.getHours()).toBe(0);
      expect(result.getMinutes()).toBe(0);
      expect(result.getSeconds()).toBe(0);
      expect(result.getMilliseconds()).toBe(0);
    });

    it('parses YYYY-MM-DD strings as local calendar midnight (no UTC day shift)', () => {
      const result = startOfDay('2026-12-24');
      expect(result.getFullYear()).toBe(2026);
      expect(result.getMonth()).toBe(11);
      expect(result.getDate()).toBe(24);
      expect(result.getHours()).toBe(0);
    });

    it('returns null for empty or invalid input', () => {
      expect(startOfDay('')).toBeNull();
      expect(startOfDay(null)).toBeNull();
      expect(startOfDay('not-a-date')).toBeNull();
    });
  });

  describe('daysLeft', () => {
    it('computes calendar day differences regardless of time of day', () => {
      const twoDaysAgoLate = new Date(2026, 11, 22, 23, 59, 59);
      const todayEarly = new Date(2026, 11, 24, 0, 0, 1);
      const tomorrowLate = new Date(2026, 11, 25, 22, 15, 0);
      const threeDaysOut = new Date(2026, 11, 27, 6, 0, 0);

      expect(daysLeft(twoDaysAgoLate, ref)).toBe(-2);
      expect(daysLeft(todayEarly, ref)).toBe(0);
      expect(daysLeft(tomorrowLate, ref)).toBe(1);
      expect(daysLeft(threeDaysOut, ref)).toBe(3);
    });

    it('handles date-only strings accurately', () => {
      expect(daysLeft('2026-12-24', ref)).toBe(0);
      expect(daysLeft('2026-12-25', ref)).toBe(1);
      expect(daysLeft('2026-12-22', ref)).toBe(-2);
    });
  });

  describe('isOverdue & isDueToday', () => {
    it('marks past incomplete tasks as overdue', () => {
      expect(isOverdue({ dueDate: '2026-12-23', completed: false }, ref)).toBe(true);
    });

    it('never marks completed tasks as overdue', () => {
      expect(isOverdue({ dueDate: '2026-12-20', completed: true }, ref)).toBe(false);
    });

    it('does not mark tasks due today as overdue', () => {
      expect(isOverdue({ dueDate: '2026-12-24', completed: false }, ref)).toBe(false);
      expect(isDueToday({ dueDate: '2026-12-24', completed: false }, ref)).toBe(true);
    });
  });

  describe('formatDueLabel', () => {
    it('formats human-friendly labels', () => {
      expect(formatDueLabel('2026-12-24', { referenceDate: ref })).toBe('Due today');
      expect(formatDueLabel('2026-12-25', { referenceDate: ref })).toBe('Due tomorrow');
      expect(formatDueLabel('2026-12-27', { referenceDate: ref })).toBe('3 days left');
      expect(formatDueLabel('2026-12-23', { referenceDate: ref })).toBe('1 day overdue');
      expect(formatDueLabel('2026-12-22', { referenceDate: ref })).toBe('2 days overdue');
      expect(formatDueLabel(null, { referenceDate: ref })).toBe('No due date');
    });

    it('formats completed task labels with short date', () => {
      const label = formatDueLabel('2026-12-22', {
        completed: true,
        referenceDate: ref,
      });
      expect(label).toMatch(/^Completed · /);
    });
  });

  describe('getStatusColor', () => {
    it('returns semantic status metadata and OVERDUE badge', () => {
      expect(getStatusColor({ dueDate: '2026-12-22', completed: false }, ref)).toMatchObject({
        status: 'overdue',
        badgeLabel: 'OVERDUE',
      });
      expect(getStatusColor({ dueDate: '2026-12-24', completed: false }, ref)).toMatchObject({
        status: 'today',
        badgeLabel: 'TODAY',
      });
      expect(getStatusColor({ dueDate: '2026-12-22', completed: true }, ref)).toMatchObject({
        status: 'completed',
      });
      expect(getStatusColor({ dueDate: '2026-12-29', completed: false }, ref)).toMatchObject({
        status: 'upcoming',
      });
    });
  });

  describe('groupTasks', () => {
    it('groups tasks into timeline sections sorted by earliest due date and hides empty sections', () => {
      const tasks = [
        { id: 'u2', title: 'Pack garage', dueDate: '2026-12-30', completed: false },
        { id: 'u1', title: 'Confirm movers', dueDate: '2026-12-25', completed: false },
        { id: 'o2', title: 'Cancel WiFi', dueDate: '2026-12-23', completed: false },
        { id: 'o1', title: 'Book truck', dueDate: '2026-12-20', completed: false },
        { id: 't1', title: 'Change address', dueDate: '2026-12-24', completed: false },
        { id: 'c1', title: 'Buy boxes', dueDate: '2026-12-21', completed: true },
      ];

      const sections = groupTasks(tasks, ref);
      expect(sections.map((s) => s.title)).toEqual([
        'Overdue',
        'Due Today',
        'Upcoming',
        'Completed',
      ]);
      expect(sections[0].data.map((t) => t.id)).toEqual(['o1', 'o2']);
      expect(sections[2].data.map((t) => t.id)).toEqual(['u1', 'u2']);

      const single = groupTasks([tasks[1]], ref);
      expect(single.map((s) => s.title)).toEqual(['Upcoming']);
    });

    it('returns an empty array when given no tasks', () => {
      expect(groupTasks([], ref)).toEqual([]);
    });
  });
});
