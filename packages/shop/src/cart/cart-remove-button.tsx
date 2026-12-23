"use client";

import { Loader2, Trash2 } from "lucide-react";
import { Button, cn } from "@plaspool/ui";

/**
 * The one Remove control, rendered by both the drawer row and the `/cart` row.
 *
 * ═══ WHY IT SAYS "Removing…" ═══
 * Removing is a write to the server, and the line leaves the list only when
 * that write lands. Disabling alone made the click look ignored — every other
 * cart write already answers with motion (`QuantityStepper`'s skeleton, the
 * add buttons' spinner), so Remove does too, in the same vocabulary: spinner
 * in, sentence changed, `aria-busy`, repeat taps locked.
 */
export interface CartRemoveButtonProps {
  /** The line's descriptor, so the accessible name says WHAT is being removed. */
  descriptor: string;
  onRemove: () => void;
  /** A write for THIS line is in flight. */
  pending?: boolean;
  className?: string;
}

export function CartRemoveButton({ descriptor, onRemove, pending = false, className }: CartRemoveButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={onRemove}
      disabled={pending}
      aria-busy={pending || undefined}
      aria-label={`Remove ${descriptor} from cart`}
      className={cn(
        "h-auto w-fit gap-1.5 px-2 py-1 text-xs text-muted-foreground focus-visible:ring-brand focus-visible:ring-offset-background",
        className,
      )}
    >
      {pending ? (
        <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />
      ) : (
        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
      )}
      {pending ? "Removing…" : "Remove"}
    </Button>
  );
}
