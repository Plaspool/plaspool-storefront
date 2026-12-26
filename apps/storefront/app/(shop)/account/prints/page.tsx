import type { Metadata } from "next";
import { AccountPrintsPage } from "@plaspool/shop";

export const metadata: Metadata = { title: "Your 3D prints", robots: { index: false } };
export const dynamic = "force-dynamic";

export default AccountPrintsPage;
