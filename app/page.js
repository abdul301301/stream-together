"use client";

import dynamic from "next/dynamic";

const App = dynamic(() => import("../src/components/App"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center text-secondary bg-primary h-screen">
      <div className="w-10 h-10 rounded-full border-4 border-neutral-600 border-t-cta animate-spin" />
    </div>
  ),
});

export default function Page() {
  return <App />;
}
