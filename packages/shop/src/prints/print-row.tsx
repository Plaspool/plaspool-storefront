import { ChevronRight } from "lucide-react";
import { cn } from "@plaspool/ui";
import { formatStamp } from "../account/stamp";
import { Link } from "../components/link";
import { STAGE_LABEL, type Print } from "./prints-api";

const WAITING_ON_YOU = ["awaiting_file", "quoted"];

export function PrintRow({ print }: { print: Print & { link: string } }) {
  return (
    <li>
      <Link
        href={`/print/${print.link}`}
        className="-mx-3 flex items-center gap-4 rounded-lg px-3 py-4 transition-colors hover:bg-brand-soft/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-foreground">{print.spec.name}</span>
          <span className="block truncate text-sm text-muted-foreground">
            {print.spec.quantity} x {print.spec.colour} {print.spec.material} · {formatStamp(print.createdAt)}
          </span>
        </span>
        <span className="shrink-0 text-right text-sm">
          <span
            className={cn(
              "block",
              WAITING_ON_YOU.includes(print.status) ? "font-semibold text-foreground" : "text-muted-foreground",
            )}
          >
            {STAGE_LABEL[print.status]}
          </span>
          {print.quote && <span className="block font-mono tabular-nums text-foreground">{print.quote.text}</span>}
        </span>
        <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
      </Link>
    </li>
  );
}
