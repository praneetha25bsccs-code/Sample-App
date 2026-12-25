export const PACKING_ROOMS = [
  'Kitchen',
  'Bedroom',
  'Living Room',
  'Bathroom',
  'Dining Room',
  'Office',
  'Other',
];

/**
 * Normalizes a box label for consistent comparison and deduplication.
 *
 * @param {string} label
 * @returns {string}
 */
export function normalizeBoxLabel(label) {
  return String(label || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase();
}

/**
 * Generates the next unique sequential box label (`BOX-001`, `BOX-002`, ...).
 *
 * @param {Array<{ boxLabel?: string }>} items
 * @returns {string}
 */
export function generateNextBoxLabel(items = []) {
  const usedNumbers = new Set();

  for (const item of items) {
    const normalized = normalizeBoxLabel(item?.boxLabel);
    const match = /^BOX-(\d+)$/.exec(normalized);
    if (match) {
      usedNumbers.add(Number(match[1]));
    }
  }

  let candidate = 1;
  while (usedNumbers.has(candidate)) {
    candidate += 1;
  }

  return `BOX-${String(candidate).padStart(3, '0')}`;
}

/**
 * Validates whether a box label can be assigned to an item in [room].
 * Multiple items may share the same box label inside the same room,
 * but reusing a box label in a different room is rejected as a conflict.
 *
 * @param {Array<{ boxLabel?: string, room?: string }>} items
 * @param {string} rawLabel
 * @param {string} room
 * @returns {{ ok: boolean, normalizedLabel: string, error: string }}
 */
export function validateBoxLabel(items, rawLabel, room) {
  const normalizedLabel = normalizeBoxLabel(rawLabel);

  if (!normalizedLabel) {
    return {
      ok: false,
      normalizedLabel: '',
      error: 'Box label or number is required.',
    };
  }

  const conflict = (items || []).find(
    (item) =>
      normalizeBoxLabel(item?.boxLabel) === normalizedLabel &&
      item?.room &&
      item.room !== room
  );

  if (conflict) {
    return {
      ok: false,
      normalizedLabel,
      error: `Box "${normalizedLabel}" is already assigned to ${conflict.room}. Use a unique label or select ${conflict.room}.`,
    };
  }

  return {
    ok: true,
    normalizedLabel,
    error: '',
  };
}

/**
 * Groups packing items by unique normalized box label.
 *
 * @param {Array<object>} items
 * @returns {Array<{ key: string, boxLabel: string, room: string, fragile: boolean, packed: boolean, totalQuantity: number, items: Array<object> }>}
 */
export function groupItemsByBox(items = []) {
  const map = new Map();

  for (const item of items) {
    const key = normalizeBoxLabel(item?.boxLabel) || 'UNLABELLED';
    const qty = Math.max(1, Number(item?.quantity) || 1);

    if (!map.has(key)) {
      map.set(key, {
        key,
        boxLabel: key,
        room: item.room || 'Other',
        fragile: Boolean(item.fragile),
        items: [],
        totalQuantity: 0,
        packedCount: 0,
      });
    }

    const box = map.get(key);
    box.items.push(item);
    box.totalQuantity += qty;
    if (item.fragile) {
      box.fragile = true;
    }
    if (item.packed) {
      box.packedCount += 1;
    }
  }

  return Array.from(map.values())
    .map((box) => ({
      key: box.key,
      boxLabel: box.boxLabel,
      room: box.room,
      fragile: box.fragile,
      packed: box.items.length > 0 && box.packedCount === box.items.length,
      totalQuantity: box.totalQuantity,
      items: box.items,
    }))
    .sort((a, b) => a.boxLabel.localeCompare(b.boxLabel, undefined, { numeric: true }));
}

/**
 * Groups packing items room-wise while omitting empty rooms.
 *
 * @param {Array<object>} items
 * @returns {Array<{ room: string, totalQuantity: number, boxCount: number, packedBoxes: number, data: Array<object> }>}
 */
export function groupItemsByRoom(items = []) {
  const map = new Map();

  for (const item of items) {
    const room = item?.room || 'Other';
    if (!map.has(room)) {
      map.set(room, []);
    }
    map.get(room).push(item);
  }

  const orderedRooms = [
    ...PACKING_ROOMS.filter((room) => map.has(room)),
    ...Array.from(map.keys()).filter((room) => !PACKING_ROOMS.includes(room)),
  ];

  return orderedRooms.map((room) => {
    const roomItems = map.get(room) || [];
    const boxes = groupItemsByBox(roomItems);
    const totalQuantity = roomItems.reduce(
      (sum, item) => sum + Math.max(1, Number(item?.quantity) || 1),
      0
    );

    return {
      room,
      totalQuantity,
      boxCount: boxes.length,
      packedBoxes: boxes.filter((box) => box.packed).length,
      data: roomItems,
    };
  });
}

/**
 * Calculates accurate packing statistics by summing item quantities
 * and deduplicating boxes by normalized label.
 *
 * @param {Array<object>} items
 * @returns {{ totalItems: number, totalQuantity: number, packedQuantity: number, totalBoxes: number, packedBoxes: number }}
 */
export function getPackingStats(items = []) {
  const boxes = groupItemsByBox(items);
  let totalQuantity = 0;
  let packedQuantity = 0;

  for (const item of items) {
    const qty = Math.max(1, Number(item?.quantity) || 1);
    totalQuantity += qty;
    if (item?.packed) {
      packedQuantity += qty;
    }
  }

  return {
    totalItems: items.length,
    totalQuantity,
    packedQuantity,
    totalBoxes: boxes.length,
    packedBoxes: boxes.filter((box) => box.packed).length,
  };
}
