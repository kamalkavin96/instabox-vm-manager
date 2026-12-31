-- Optional manual migration when Hibernate schema updates are disabled.
-- Run against the existing Infrastructure Manager database before deploying.
-- This is additive and idempotent; it does not change existing service records.
ALTER TABLE aiven_services ADD COLUMN IF NOT EXISTS notes TEXT;
