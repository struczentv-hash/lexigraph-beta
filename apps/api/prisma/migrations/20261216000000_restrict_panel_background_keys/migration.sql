-- Restrict panel preference keys to the two registered UI surfaces.
-- Remove unsupported legacy/custom keys before installing the stricter invariant.
DELETE FROM "BackgroundPreference"
WHERE "scope" = 'PANEL'::"BackgroundScope"
  AND "scopeKey" NOT IN ('page-content', 'content-card');

ALTER TABLE "BackgroundPreference"
  DROP CONSTRAINT "BackgroundPreference_scope_key_check";

ALTER TABLE "BackgroundPreference"
  ADD CONSTRAINT "BackgroundPreference_scope_key_check" CHECK (
    ("scope" = 'APPLICATION'::"BackgroundScope" AND "scopeKey" = '')
    OR ("scope" = 'WORKSPACE'::"BackgroundScope" AND "scopeKey" IN ('VOCABULARY', 'GRAPH', 'IMPORT'))
    OR ("scope" = 'PANEL'::"BackgroundScope" AND "scopeKey" IN ('page-content', 'content-card'))
  );
