-- LOCAL ONLY: a known Admin login for development and tests. Never run this on the cloud project.

-- ---------------------------------------------------------------- the first Admin (local only)
-- Test credentials for the local stack: admin@lantern.test / admin-password-123.
-- On the cloud project, sign up normally, then run:
--   update public.profiles set role = 'admin' where email = '<your email>';
do $$
declare
  v_id uuid := '00000000-0000-4000-8000-000000000001';
begin
  if not exists (select 1 from auth.users where id = v_id) then
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', 'admin@lantern.test',
      extensions.crypt('admin-password-123', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_id, v_id::text,
            json_build_object('sub', v_id::text, 'email', 'admin@lantern.test', 'email_verified', true),
            'email', now(), now(), now());
  end if;
  update public.profiles set role = 'admin' where id = v_id;
end $$;
