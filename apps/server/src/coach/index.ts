export { createCoachService, type CoachService, type CoachServiceOptions } from './service.ts';
/** The conversation file format (015) is owned here; History (030) reads conversations through this parser. */
export { type ConversationRecord, readConversationText } from './conversationFile.ts';
export { COACH_FOLDER } from './store.ts';
