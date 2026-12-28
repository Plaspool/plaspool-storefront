import { notFound } from "next/navigation";
import { AccountPrintsPage, metadataWhenVisible, printsVisible } from "@plaspool/shop";

export const generateMetadata = metadataWhenVisible({ title: "Your 3D prints", robots: { index: false } });
export const dynamic = "force-dynamic";

export default async function Page() {
  if (!(await printsVisible())) notFound();
  return <AccountPrintsPage />;
}
