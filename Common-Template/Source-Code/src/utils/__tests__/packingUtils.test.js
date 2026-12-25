import {
  generateNextBoxLabel,
  getPackingStats,
  groupItemsByBox,
  groupItemsByRoom,
  normalizeBoxLabel,
  validateBoxLabel,
} from '../packingUtils';

describe('packingUtils', () => {
  const sampleItems = [
    { id: '1', name: 'Dinner plates', quantity: 8, room: 'Kitchen', boxLabel: 'BOX-001', fragile: true, packed: true },
    { id: '2', name: 'Mugs', quantity: 4, room: 'Kitchen', boxLabel: 'box-001', fragile: true, packed: true },
    { id: '3', name: 'Bedsheets', quantity: 3, room: 'Bedroom', boxLabel: 'BOX-002', fragile: false, packed: false },
  ];

  describe('normalizeBoxLabel', () => {
    it('trims, collapses whitespace, and uppercases labels', () => {
      expect(normalizeBoxLabel('  box   001 ')).toBe('BOX 001');
      expect(normalizeBoxLabel('box-002')).toBe('BOX-002');
    });
  });

  describe('generateNextBoxLabel', () => {
    it('returns BOX-001 for an empty inventory', () => {
      expect(generateNextBoxLabel([])).toBe('BOX-001');
    });

    it('skips existing numbered labels and pads to 3 digits', () => {
      expect(generateNextBoxLabel(sampleItems)).toBe('BOX-003');
    });
  });

  describe('validateBoxLabel', () => {
    it('rejects empty labels', () => {
      const result = validateBoxLabel(sampleItems, '   ', 'Kitchen');
      expect(result.ok).toBe(false);
    });

    it('allows sharing a box label within the same room', () => {
      const result = validateBoxLabel(sampleItems, 'box-001', 'Kitchen');
      expect(result.ok).toBe(true);
      expect(result.normalizedLabel).toBe('BOX-001');
    });

    it('rejects reusing an existing box label in a different room', () => {
      const result = validateBoxLabel(sampleItems, 'BOX-001', 'Bedroom');
      expect(result.ok).toBe(false);
      expect(result.error).toMatch(/Kitchen/);
    });
  });

  describe('groupItemsByBox & getPackingStats', () => {
    it('deduplicates boxes case-insensitively and computes accurate quantities', () => {
      const boxes = groupItemsByBox(sampleItems);
      expect(boxes).toHaveLength(2);
      expect(boxes[0]).toMatchObject({
        boxLabel: 'BOX-001',
        room: 'Kitchen',
        fragile: true,
        packed: true,
        totalQuantity: 12,
      });
      expect(boxes[1]).toMatchObject({
        boxLabel: 'BOX-002',
        room: 'Bedroom',
        fragile: false,
        packed: false,
        totalQuantity: 3,
      });

      expect(getPackingStats(sampleItems)).toEqual({
        totalItems: 3,
        totalQuantity: 15,
        packedQuantity: 12,
        totalBoxes: 2,
        packedBoxes: 1,
      });
    });

    it('marks a box unpacked when only some items inside are packed', () => {
      const mixed = [
        { id: '1', name: 'Plates', quantity: 2, room: 'Kitchen', boxLabel: 'BOX-001', packed: true },
        { id: '2', name: 'Bowls', quantity: 2, room: 'Kitchen', boxLabel: 'BOX-001', packed: false },
      ];
      const boxes = groupItemsByBox(mixed);
      expect(boxes[0].packed).toBe(false);
      expect(getPackingStats(mixed).packedBoxes).toBe(0);
    });
  });

  describe('groupItemsByRoom', () => {
    it('organises items in room order and omits empty rooms', () => {
      const sections = groupItemsByRoom(sampleItems);
      expect(sections.map((s) => s.room)).toEqual(['Kitchen', 'Bedroom']);
      expect(sections[0]).toMatchObject({
        room: 'Kitchen',
        totalQuantity: 12,
        boxCount: 1,
        packedBoxes: 1,
      });
      expect(sections[1]).toMatchObject({
        room: 'Bedroom',
        totalQuantity: 3,
        boxCount: 1,
        packedBoxes: 0,
      });
    });
  });
});
