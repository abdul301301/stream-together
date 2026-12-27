"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import * as Sentry from "@sentry/react";

const App = dynamic(() => import("../src/components/App"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center text-secondary bg-primary h-screen">
      <div className="w-10 h-10 rounded-full border-4 border-neutral-600 border-t-cta animate-spin" />
    </div>
  ),
});

export default function Page() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
    Sentry.init({
      dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
      integrations: [
        Sentry.browserTracingIntegration(),
        Sentry.replayIntegration(),
      ],
      tracesSampleRate: 1.0,
      tracePropagationTargets: ["localhost", process.env.NEXT_PUBLIC_BASE_URL],
      replaysSessionSampleRate: 0.1,
      replaysOnErrorSampleRate: 1.0,
      environment: process.env.NODE_ENV,
    });
  }, []);

  return <App />;
}
