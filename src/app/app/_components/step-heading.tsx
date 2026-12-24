/** Section title that also says when there is nothing left to do in it. */
export function StepHeading({
  id,
  done = false,
  children,
}: {
  id: string;
  done?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3">
      <h2 id={id} className="text-xl font-semibold tracking-tight">
        {children}
      </h2>
      {done && <span className="pill bg-ok-bg text-ok">Done</span>}
    </div>
  );
}
