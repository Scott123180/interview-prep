import { destinations, useDocumentTitle } from '../shell/index.ts';
import { AiSection } from './AiSection.tsx';
import { LibrarySection } from './LibrarySection.tsx';
import { SpeechSection } from './SpeechSection.tsx';
import { VoicesSection } from './VoicesSection.tsx';
import { CodeRunnerSection } from './CodeRunnerSection.tsx';
import { PrivacySection } from './PrivacySection.tsx';

const settings = destinations.find((d) => d.id === 'settings')!;

export function SettingsScreen() {
  useDocumentTitle(settings.label);
  return (
    <section className="screen" aria-labelledby="screen-title">
      <h1 id="screen-title">{settings.label}</h1>
      <p className="lead">{settings.purpose}</p>
      <AiSection />
      <SpeechSection />
      <VoicesSection />
      <CodeRunnerSection />
      <PrivacySection />
      <LibrarySection />
    </section>
  );
}
