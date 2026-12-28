import { Suspense } from "react";
import type { Metadata } from "next";
import { ConnectAssistant, printsVisible } from "@plaspool/shop";

export const metadata: Metadata = { title: "Connect an assistant", robots: { index: false } };

export default async function ConnectPage() {
  const showPrints = await printsVisible();
  return (
    <Suspense fallback={null}>
      <ConnectAssistant showPrints={showPrints} />
    </Suspense>
  );
}
