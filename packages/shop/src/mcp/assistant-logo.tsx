import { cn } from "@plaspool/ui";

export function AssistantLogo({ id, className }: { id: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/assistants/${id}.svg`} alt="" width={24} height={24} className={cn("h-6 w-6 shrink-0", className)} />;
}
