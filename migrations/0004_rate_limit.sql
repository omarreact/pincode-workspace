-- Better Auth database-backed rate limiting.
-- In-memory limits are per serverless instance and do not stop distributed
-- brute force; a shared table does. Columns stay camelCase and double-quoted.
create table if not exists "rateLimit" (
  "id" text not null primary key,
  "key" text not null unique,
  "count" integer not null,
  "lastRequest" bigint not null
);
