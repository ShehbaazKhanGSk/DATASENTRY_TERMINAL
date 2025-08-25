import { DataSentryTerminal } from '@/components/data-sentry-terminal';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
      <DataSentryTerminal />
    </main>
  );
}
