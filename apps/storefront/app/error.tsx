"use client";

import { useEffect } from "react";
import { StoreMaintenance } from "@plaspool/shop";

export default function Error({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return <StoreMaintenance reference={error.digest} />;
}
