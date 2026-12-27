import { useEffect, useRef, useState } from "react";

type User = { email: string; name?: string };

// The button at the right of the header, and the panel it opens. Cloudflare Access does the
// sign-in and serves the /cdn-cgi/access addresses, which don't exist when running locally.
export default function UserMenu() {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/cdn-cgi/access/get-identity")
      .then((response) => (response.ok ? (response.json() as Promise<User>) : null))
      .then((identity: User | null) => setUser(identity?.email ? identity : null))
      .catch(() => setUser(null)); // locally, the app's own page comes back instead
  }, []);

  // Clicking anywhere else closes it.
  useEffect(() => {
    if (!open) return;
    function closeIfOutside(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", closeIfOutside);
    return () => document.removeEventListener("pointerdown", closeIfOutside);
  }, [open]);

  const initial = (user?.name || user?.email)?.charAt(0).toUpperCase() ?? "?";

  return (
    <div
      ref={container}
      className="relative shrink-0"
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <button
        type="button"
        className="size-9 rounded-full border border-gray-300 bg-gray-100 font-semibold text-accent-400 hover:border-accent-400"
        aria-label={user ? `Signed in as ${user.email}` : "Account"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {initial}
      </button>

      {open && (
        <div className="absolute top-full right-0 z-10 mt-1 w-64 rounded-md border border-gray-200 bg-gray-50 p-1 text-sm shadow-lg">
          {user ? (
            <>
              <div className="px-3 py-2 break-words">
                {user.name && <p className="font-medium">{user.name}</p>}
                <p className="text-gray-500">{user.email}</p>
              </div>
              <a href="/cdn-cgi/access/logout" className="block rounded-md border-t border-gray-200 px-3 py-2 hover:bg-gray-100">
                Sign out
              </a>
            </>
          ) : (
            <p className="px-3 py-2 text-gray-500">No one is signed in. Sign-in only works on the deployed site.</p>
          )}
        </div>
      )}
    </div>
  );
}
