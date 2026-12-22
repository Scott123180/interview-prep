// Public interface of the inbox module (feature 010). Other server code imports from here only.
export { createInbox, type Inbox, type InboxOptions } from './service.ts';
export { inboxWatchSource } from './watch.ts';
