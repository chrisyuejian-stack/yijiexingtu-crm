-- #169: additive invite trial state. Apply once after 0031.
-- Rollback application code while retaining these tables and the migration ledger.
CREATE TABLE invite_codes (
 id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE COLLATE NOCASE, note TEXT NOT NULL DEFAULT '' CHECK(length(note)<=200),
 trial_months INTEGER NOT NULL DEFAULT 1 CHECK(trial_months BETWEEN 1 AND 3),
 use_limit INTEGER NOT NULL DEFAULT 100 CHECK(use_limit BETWEEN 1 AND 5000), used_count INTEGER NOT NULL DEFAULT 0 CHECK(used_count>=0),
 code_expires_at TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN(0,1)),
 fast_budget INTEGER NOT NULL DEFAULT 30 CHECK(fast_budget BETWEEN 1 AND 100), deep_budget INTEGER NOT NULL DEFAULT 8 CHECK(deep_budget BETWEEN 0 AND 20),
 fast_daily INTEGER NOT NULL DEFAULT 10 CHECK(fast_daily BETWEEN 1 AND 20), deep_daily INTEGER NOT NULL DEFAULT 3 CHECK(deep_daily BETWEEN 0 AND 5),
 staff_seat_limit INTEGER NOT NULL DEFAULT 5 CHECK(staff_seat_limit BETWEEN 1 AND 20), student_seat_limit INTEGER NOT NULL DEFAULT 50 CHECK(student_seat_limit BETWEEN 0 AND 200),
 version INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL,created_by TEXT NOT NULL,updated_at INTEGER NOT NULL,updated_by TEXT NOT NULL
);
CREATE TABLE invite_redemptions (
 id TEXT PRIMARY KEY,code_id TEXT NOT NULL REFERENCES invite_codes(id),tenant_id TEXT NOT NULL UNIQUE REFERENCES tenants(id),
 phone_hmac_platform TEXT NOT NULL,phone_last4 TEXT NOT NULL,idem_hash TEXT NOT NULL UNIQUE,ip TEXT NOT NULL DEFAULT '',created_at INTEGER NOT NULL,
 UNIQUE(code_id,phone_hmac_platform)
);
CREATE INDEX invite_redemptions_phone ON invite_redemptions(phone_hmac_platform,created_at);
CREATE INDEX invite_redemptions_code ON invite_redemptions(code_id,created_at);
CREATE TABLE trial_profiles (
 tenant_id TEXT PRIMARY KEY REFERENCES tenants(id),code_id TEXT NOT NULL REFERENCES invite_codes(id),trial_months INTEGER NOT NULL,expires_at TEXT NOT NULL,
 fast_budget INTEGER NOT NULL,deep_budget INTEGER NOT NULL,fast_used INTEGER NOT NULL DEFAULT 0 CHECK(fast_used>=0),deep_used INTEGER NOT NULL DEFAULT 0 CHECK(deep_used>=0),created_at INTEGER NOT NULL
);
CREATE TABLE trial_onboarding (
 tenant_id TEXT NOT NULL REFERENCES tenants(id),user_id TEXT NOT NULL,step TEXT NOT NULL DEFAULT 'brand' CHECK(step IN('brand','enrol','material','done')),
 steps_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(steps_json)),skipped INTEGER NOT NULL DEFAULT 0 CHECK(skipped IN(0,1)),completed_at INTEGER,version INTEGER NOT NULL DEFAULT 1,updated_at INTEGER NOT NULL,
 PRIMARY KEY(tenant_id,user_id),FOREIGN KEY(tenant_id,user_id) REFERENCES users(tenant_id,id)
);
CREATE TABLE trial_demo_refs (
 tenant_id TEXT NOT NULL REFERENCES tenants(id),entity TEXT NOT NULL CHECK(entity IN('leads','plans','content_items')),entity_id TEXT NOT NULL,created_at INTEGER NOT NULL,
 PRIMARY KEY(tenant_id,entity,entity_id)
);
