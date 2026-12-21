import { Navigate, Route, Routes } from 'react-router';
import { SettingsScreen } from './settings/index.ts';
import { AppLayout, destinations, NotFound, PlaceholderScreen } from './shell/index.ts';

const placeholders = destinations.filter((d) => d.milestone !== null);

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/today" replace />} />
        {placeholders.map((d) => (
          <Route key={d.id} path={d.path} element={<PlaceholderScreen destination={d} />} />
        ))}
        <Route path="/settings" element={<SettingsScreen />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
