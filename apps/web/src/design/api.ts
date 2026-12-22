import { DesignSavedSchema, type DesignSaveRequest, DiagramResponseSchema } from '@interview-prep/shared';
import { jsonBody, request } from '../api/request.ts';

/** Client for the system design API (specs/020-system-design-round/contracts/api.md). */
const sessionUrl = (id: string) => `/api/sessions/${encodeURIComponent(id)}`;

export const saveDesign = (id: string, body: DesignSaveRequest) => request(DesignSavedSchema, `${sessionUrl(id)}/design`, jsonBody('PUT', body));
export const getDiagram = (id: string) => request(DiagramResponseSchema, `${sessionUrl(id)}/diagram`);
