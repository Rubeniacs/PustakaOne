-- ============================================================================
-- PustakaOne — Allow Login With Either Campus Email or Registered Personal Email
-- ============================================================================

create or replace function public.resolve_login_email(p_email text)
returns text
language plpgsql
security definer
as $$
declare
  v_clean text := lower(trim(coalesce(p_email, '')));
  v_campus text;
begin
  if v_clean = '' then
    return v_clean;
  end if;

  -- If already an Unsri campus email, return directly
  if v_clean like '%@student.unsri.ac.id' or v_clean like '%@unsri.ac.id' then
    return v_clean;
  end if;

  select campus_email into v_campus
  from public.profiles
  where lower(personal_email) = v_clean
  limit 1;

  return coalesce(v_campus, v_clean);
end;
$$;

grant execute on function public.resolve_login_email(text) to anon, authenticated;
