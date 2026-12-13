-- Welcome email, joining letter and ID card: a stable member number for the card,
-- and a stamp so the welcome email is only ever sent once per person.
alter table members add column if not exists member_no serial;
alter table members add column if not exists welcome_sent_at timestamptz;
