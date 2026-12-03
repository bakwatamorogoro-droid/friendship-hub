import { createFileRoute, redirect } from "@tanstack/react-router";

/**
 * Ufuatiliaji wa zamani (namba ya siri + simu) umebadilishwa kuwa akaunti
 * ya MUMSO Students. Tunaweka redirect ili viungo vya zamani visivunjike.
 */
export const Route = createFileRoute("/fuatilia")({
  beforeLoad: () => {
    throw redirect({ to: "/students" });
  },
  component: () => null,
});
