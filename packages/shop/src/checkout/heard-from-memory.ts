const KEY = "plaspool.heard-from";
const DAY = 86_400_000;
const MAX_REMINDERS = 3;

/** Only this browser's memory. The API still has the final say on who has answered. */
interface Memory {
  done?: boolean;
  /** Lets a guest, who has no session, be reminded about the order they paid for. */
  payment?: string;
  reminders?: number;
  next?: number;
}

function read(): Memory | null {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    return value && typeof value === "object" ? (value as Memory) : null;
  } catch {
    return null;
  }
}

function write(memory: Memory) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    /* Blocked storage means no reminders, which is the quiet way to fail. */
  }
}

/** Not again for 2 to 6 days, at random. */
export function askAgainLater(payment?: string, reminders = read()?.reminders ?? 0) {
  write({ payment: payment ?? read()?.payment, reminders, next: Date.now() + (2 + Math.random() * 4) * DAY });
}

export function rememberAnswered() {
  write({ done: true });
}

export function isWaiting(): boolean {
  return (read()?.next ?? 0) > Date.now();
}

export function dueReminder(): { payment?: string; reminders: number } | null {
  const memory = read();
  if (!memory || memory.done || isWaiting()) return null;
  const reminders = (memory.reminders ?? 0) + 1;
  return reminders > MAX_REMINDERS ? null : { payment: memory.payment, reminders };
}
