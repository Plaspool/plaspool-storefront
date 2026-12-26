import { Suspense } from "react";
import type { Metadata } from "next";
import { ConnectAssistant } from "@plaspool/shop";

export const metadata: Metadata = { title: "Connect an assistant", robots: { index: false } };

export default function ConnectPage() {
  return (
    <Suspense fallback={null}>
      <ConnectAssistant />
    </Suspense>
  );
}
