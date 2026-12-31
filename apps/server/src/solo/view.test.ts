import { describe, expect, it } from 'vitest';
import { offeredLevel } from './view.ts';

const LEVELS = [{ id: 'senior', name: 'Senior' }, { id: 'staff', name: 'Staff' }, { id: 'senior-em', name: 'Senior EM' }];

describe('offeredLevel ("Only my level")', () => {
  it('offers the target level when some problem is tagged with it', () => {
    expect(offeredLevel(LEVELS, [{ levels: ['staff'] }], 'staff')).toEqual({ id: 'staff', name: 'Staff' });
  });

  it('offers no level when no problem carries it, so an EM-only plan does not empty the list', () => {
    expect(offeredLevel(LEVELS, [{ levels: ['senior', 'staff'] }, { levels: [] }], 'senior-em')).toBeNull();
  });

  it('offers no level without a plan or for an unknown id', () => {
    expect(offeredLevel(LEVELS, [{ levels: ['staff'] }], undefined)).toBeNull();
    expect(offeredLevel(LEVELS, [{ levels: ['nope'] }], 'nope')).toBeNull();
  });
});
