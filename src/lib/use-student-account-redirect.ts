import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export type AccountServicePath =
  | "/students/huduma"
  | "/students/mikopo"
  | "/students/misiba"
  | "/students/changamoto";

/** Huhamisha mwanafunzi aliyelogin kwenye huduma ya ndani ya akaunti yake. */
export function useStudentAccountRedirect(
  to: AccountServicePath,
  { requireStudent = false }: { requireStudent?: boolean } = {},
) {
  const navigate = useNavigate();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let alive = true;
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!alive) return;
      if (user?.user_metadata?.registration_number) {
        navigate({ to, replace: true });
        return;
      }
      if (requireStudent) {
        navigate({ to: "/students/login", replace: true });
        return;
      }
      setChecked(true);
    });
    return () => {
      alive = false;
    };
  }, [navigate, requireStudent, to]);

  return checked;
}
