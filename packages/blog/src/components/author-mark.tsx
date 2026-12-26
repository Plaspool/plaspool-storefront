/** The round mark beside a byline: PlaSpool's own logo, or a writer's initials. */
export function AuthorMark({ name, initials }: { name: string; initials: string }) {
  if (name !== "PlaSpool") return <>{initials}</>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/brand/icon.png" alt="" className="author-mark" />
  );
}
