import { Navigate, Route, Routes } from 'react-router';
import { SoloAttemptScreen, SoloScreen } from './solo/index.ts';
import { QuestionBankScreen, QuestionDetailScreen, QuestionFormScreen } from './questionBank/index.ts';
import { FeedbackScreen } from './feedback/index.ts';
import { HistoryScreen, SessionScreen } from './history/index.ts';
import { InboxScreen } from './inbox/index.ts';
import { CatchUpScreen, IntakeScreen, PlanScreen } from './plan/index.ts';
import { LiveSessionScreen, PracticeScreen } from './practice/index.ts';
import { LoopScreen } from './loops/index.ts';
import { OfferFormScreen, OffersScreen } from './offers/index.ts';
import { ImportScreen } from './questionImport/index.ts';
import { RoleFormScreen, RoleScreen, RolesScreen } from './roles/index.ts';
import { SettingsScreen } from './settings/index.ts';
import { TodayScreen } from './today/index.ts';
import { CoachScreen } from './coach/index.ts';
import { StoryBankScreen, StoryEditorScreen } from './stories/index.ts';
import { AppLayout, destinations, NotFound, PlaceholderScreen } from './shell/index.ts';

const placeholders = destinations.filter((d) => d.milestone !== null);

export function App() {
  return (
    <Routes>
      {/* Live interviews run in focus mode, without the app navigation (README, FR-012). */}
      <Route path="/live/:id" element={<LiveSessionScreen />} />
      <Route path="/solo/:questionId" element={<SoloScreen />} />
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/today" replace />} />
        {placeholders.map((d) => (
          <Route key={d.id} path={d.path} element={<PlaceholderScreen destination={d} />} />
        ))}
        <Route path="/today" element={<TodayScreen />} />
        <Route path="/question-bank" element={<QuestionBankScreen />} />
        <Route path="/question-bank/new" element={<QuestionFormScreen />} />
        <Route path="/question-bank/import" element={<ImportScreen />} />
        <Route path="/question-bank/questions/:id" element={<QuestionDetailScreen />} />
        <Route path="/question-bank/questions/:id/edit" element={<QuestionFormScreen />} />
        <Route path="/practice" element={<PracticeScreen />} />
        <Route path="/feedback/:id" element={<FeedbackScreen />} />
        <Route path="/loops/:id" element={<LoopScreen />} />
        <Route path="/history" element={<HistoryScreen />} />
        <Route path="/history/solo/:id" element={<SoloAttemptScreen />} />
        <Route path="/history/:id" element={<SessionScreen />} />
        <Route path="/roles" element={<RolesScreen />} />
        <Route path="/roles/new" element={<RoleFormScreen />} />
        <Route path="/roles/:slug" element={<RoleScreen />} />
        <Route path="/roles/:slug/edit" element={<RoleFormScreen />} />
        <Route path="/offers" element={<OffersScreen />} />
        <Route path="/offers/:role/edit" element={<OfferFormScreen />} />
        <Route path="/inbox" element={<InboxScreen />} />
        <Route path="/plan" element={<PlanScreen />} />
        <Route path="/plan/start" element={<IntakeScreen />} />
        <Route path="/plan/catch-up" element={<CatchUpScreen />} />
        <Route path="/story-bank" element={<StoryBankScreen />} />
        <Route path="/story-bank/new" element={<StoryEditorScreen />} />
        <Route path="/story-bank/:slug" element={<StoryEditorScreen />} />
        <Route path="/coach/:id?" element={<CoachScreen />} />
        <Route path="/settings" element={<SettingsScreen />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
