-- #162: per-user reminder preferences; business deadlines stay on their original records.
-- Upgrade: apply once after 0030. No existing rows are changed.
-- Rollback: revert application code and retain this additive table / migration ledger.
-- No business data needs reverting; dropping the table is only for disposable test DBs.
CREATE TABLE todo_snoozes (
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  user_id TEXT NOT NULL,
  item_key TEXT NOT NULL,
  source_version TEXT NOT NULL,
  until_at TEXT,
  version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY(tenant_id,user_id,item_key),
  FOREIGN KEY(tenant_id,user_id) REFERENCES users(tenant_id,id)
);
