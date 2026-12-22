import { describe, expect, it } from 'vitest';
import { parseModelList, parseUsage } from './models.ts';

describe('parseModelList', () => {
  it('groups `agy models` entries into families with their efforts', () => {
    const listing = [
      'Fetching available models...',
      'gemini-helium-high\tGemini Helium (High)',
      'gemini-helium-xhigh\tGemini Helium (XHigh)',
      'gemini-helium-low\tGemini Helium (Low)',
      '',
      'gemini-4-hydrogen-medium\tGemini Hydrogen (Medium)',
      'gemini-4-hydrogen-low\tGemini Hydrogen (Low)',
      'some-model-without-effort\tSome Model',
    ];
    expect(parseModelList(listing)).toEqual([
      { id: 'gemini-helium', label: 'Gemini Helium', efforts: ['low', 'high', 'xhigh'] },
      { id: 'gemini-4-hydrogen', label: 'Gemini Hydrogen', efforts: ['low', 'medium'] },
    ]);
  });
});

describe('parseUsage', () => {
  it('reads a signed-in account with quota left', () => {
    expect(parseUsage(['Gemini Models\tWeekly Limit Remaining\t100%\t2026-12-26T21:49:32Z'])).toEqual({ signedIn: true, limitedUntil: null });
  });

  it('reports a used-up limit with its reset time', () => {
    const usage = parseUsage(['Gemini Models\tWeekly Limit Remaining\t40%\t2026-12-26T21:49:32Z', 'Gemini Models\tFive Hour Limit Remaining\t0%\t2026-12-21T22:36:26Z']);
    expect(usage).toEqual({ signedIn: true, limitedUntil: '2026-12-21T22:36:26Z' });
  });

  it('treats output without usage rows as signed out', () => {
    expect(parseUsage(['You are not logged into Antigravity.'])).toEqual({ signedIn: false, limitedUntil: null });
  });
});
