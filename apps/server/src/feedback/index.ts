// Public interface of the feedback module (feature 007). Other server code imports from here only.
export { createFeedbackService, type FeedbackService, type FeedbackServiceOptions } from './service.ts';
export { FEEDBACK_FILE, type FeedbackRead, readFeedbackText } from './feedbackFile.ts';
