-- Run after enabling pg_cron in the Supabase project.
select cron.schedule('editorial-publish', '* * * * *', 'select public.publish_due()');
select cron.schedule('editorial-feedback-cleanup', '20 3 * * *', $job$delete from public.feedback_limits where window_start < now() - interval '1 day'$job$);
