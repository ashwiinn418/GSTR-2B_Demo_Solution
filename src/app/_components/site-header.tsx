import Link from "next/link";

const PAGES = [
  { id: "home", href: "/#how-it-works", label: "How it works" },
  { id: "tool", href: "/app", label: "Review tool" },
] as const;

/** The same bar on every page, with the current page underlined. */
export function SiteHeader({ current }: { current: (typeof PAGES)[number]["id"] }) {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2 sm:px-6">
        <Link href="/" className="py-2 font-semibold">
          ITC Sign-off
        </Link>
        <nav aria-label="Main" className="flex items-center gap-5 text-sm sm:text-base">
          {PAGES.map(({ id, href, label }) => (
            <Link
              key={id}
              href={href}
              aria-current={id === current ? "page" : undefined}
              className={`py-2 decoration-2 underline-offset-8 hover:text-ink ${
                id === current ? "font-medium underline decoration-brand" : "text-muted"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
