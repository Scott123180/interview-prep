import { OfferDeletedSchema, OfferFormSchema, OfferSchema, OffersViewSchema, type OfferStatus, PrioritiesAnswerSchema, type Priority } from '@interview-prep/shared';
import { jsonBody, request } from '../api/request.ts';
import type { toInput } from './offerForm.ts';

/** Client for the offers API (specs/024-offers/contracts/api.md). */

const offerUrl = (role: string) => `/api/offers/${encodeURIComponent(role)}`;

export const getOffers = () => request(OffersViewSchema, '/api/offers');
export const getOfferForm = (role: string) => request(OfferFormSchema, offerUrl(role));
export const saveOffer = (role: string, input: ReturnType<typeof toInput>) => request(OfferSchema, offerUrl(role), jsonBody('PUT', input));
export const setOfferStatus = (role: string, status: OfferStatus) => request(OfferSchema, `${offerUrl(role)}/status`, jsonBody('PUT', { status }));
export const deleteOffer = (role: string) => request(OfferDeletedSchema, offerUrl(role), { method: 'DELETE' });
export const savePriorities = (priorities: Priority[]) => request(PrioritiesAnswerSchema, '/api/priorities', jsonBody('PUT', { priorities }));
