import { ReviewLinkPage, reviewLinkMetadata } from "@plaspool/shop";

export const metadata = reviewLinkMetadata;

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  return <ReviewLinkPage token={(await params).code} />;
}
