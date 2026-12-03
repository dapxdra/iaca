update public.profiles set role = 'admin'
where id = (select * from auth.users where email = 'admin@iaca.test');
