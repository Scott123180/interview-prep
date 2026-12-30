import { readFile } from 'node:fs/promises';
import type { CoachEvent, OffersView } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { type AiRuntime, createPromptLoader, type JobAi, type LlmConversation } from '../ai/index.ts';
import { BUILT_IN_CONTENT_DIR } from '../content/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { createCoachService, type CoachServiceOptions } from './service.ts';
import { offerView, roleDetail } from './testing.ts';

// The Offers and negotiation mode (024): an offer subject, the offers source, the mode's prompt.

const tempDir = useTempDir();
const OFFERS_ON = { plan: false, roles: null, sessions: false, inbox: false, stories: false, offers: true };
const AI = { provider: 'fake' as const, model: 'x', effort: 'medium' as const };
const VIEW: OffersView = {
  library: true, today: '2027-01-18', open: [offerView()], decided: [], missing: [], roles: [], issues: [], priorities: ['level'], steps: [], mixedCurrencies: false, coach: AI, extraction: AI,
};

async function coachWithOffers(view: OffersView = VIEW) {
  const libraryDir = await tempDir();
  const opened: { promptId: string; system: string }[] = [];
  const sent: string[] = [];
  const conversation: LlmConversation = {
    async *send(message: string) {
      sent.push(message);
      yield 'Ask for one more week.';
    },
    close: async () => undefined,
  };
  const job = { openConversation: (o: { promptId: string; system: string }) => (opened.push(o), conversation), setting: async () => AI } as unknown as JobAi;
  const ai = { forJob: () => job, prompts: createPromptLoader() } as unknown as AiRuntime;
  const options = {
    content: { roots: () => ({ builtInDir: BUILT_IN_CONTENT_DIR, libraryDir }), snapshot: () => ({ questionsById: new Map() }) },
    ai, now: () => Date.parse('2027-01-18T10:00:00.000Z'),
    offers: { view: async () => view },
    roles: { list: async () => ({ roles: [], issues: [], library: true }), get: async (slug: string) => roleDetail(slug, 'Ferrous Pay') },
    history: { list: async () => ({ sessions: [] }), facts: async () => [], attempts: async () => ({ attempts: [] }) },
    plans: { view: async () => ({ plan: null }) },
  } as unknown as CoachServiceOptions;
  return { coach: createCoachService(options), opened, sent };
}

async function drain(events: AsyncIterable<CoachEvent>) {
  for await (const _ of events) void _;
}

describe('coach: Offers and negotiation (024)', () => {
  it('starts a conversation about one offer, on the mode prompt, with the offer terms sent', async () => {
    // Arrange
    const { coach, opened, sent } = await coachWithOffers();
    // Act
    const { id, events } = await coach.start({ mode: 'offers', subject: { kind: 'offer', id: 'ferrous' }, sources: OFFERS_ON, message: 'Draft the extension email.' });
    await drain(events);
    // Assert
    expect(opened[0]!.promptId).toBe('coach/offers');
    expect(opened[0]!.system).toContain('## Mode: Offers and negotiation');
    expect(sent[0]).toContain('## The offer to focus on');
    expect(sent[0]).toContain('base 230,000');
    const view = await coach.get(id);
    expect(view.subject).toEqual({ kind: 'offer', id: 'ferrous', label: 'Ferrous Pay · EM II', missing: false });
    expect(await readFile(view.file, 'utf8')).toMatch(/^offer: ferrous$/m);
  });

  it('starts without a subject, and refuses another kind of subject or an unknown offer', async () => {
    const { coach } = await coachWithOffers();
    const { events } = await coach.start({ mode: 'offers', subject: null, sources: OFFERS_ON, message: 'Compare my offers.' });
    await drain(events);
    await expect(coach.start({ mode: 'offers', subject: { kind: 'question', id: 'q1' }, sources: OFFERS_ON, message: 'Hi' })).rejects.toMatchObject({ code: 'validation_failed', status: 422 });
    await expect(coach.start({ mode: 'offers', subject: { kind: 'offer', id: 'nobody' }, sources: OFFERS_ON, message: 'Hi' })).rejects.toMatchObject({ code: 'not_found', status: 404 });
  });

  it('shows a deleted offer as missing', async () => {
    const live = await coachWithOffers();
    const { id, events } = await live.coach.start({ mode: 'offers', subject: { kind: 'offer', id: 'ferrous' }, sources: OFFERS_ON, message: 'Hi' });
    await drain(events);
    VIEW.open.length = 0;
    try {
      expect((await live.coach.get(id)).subject).toMatchObject({ kind: 'offer', missing: true });
    } finally {
      VIEW.open.push(offerView());
    }
  });

  it('lists open offers on the coach home and in the context summary', async () => {
    const { coach } = await coachWithOffers();
    expect((await coach.home()).offers).toEqual([{ slug: 'ferrous', label: 'Ferrous Pay · EM II' }]);
    const summary = await coach.context({ mode: 'offers', subject: null, sources: OFFERS_ON });
    expect(summary.line).toBe('Sent with your next message: offers and priorities (1 open offer, 1 priority).');
  });
});
