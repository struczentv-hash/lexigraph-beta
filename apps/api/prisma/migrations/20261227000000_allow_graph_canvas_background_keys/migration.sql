-- The Graph Canvas UI stores shared and per-Workspace backgrounds under WORKSPACE scope.
-- Keep historical migrations immutable and widen the CHECK constraint additively.
ALTER TABLE "BackgroundPreference"
  DROP CONSTRAINT "BackgroundPreference_scope_key_check";

ALTER TABLE "BackgroundPreference"
  ADD CONSTRAINT "BackgroundPreference_scope_key_check" CHECK (
    ("scope" = 'APPLICATION'::"BackgroundScope" AND "scopeKey" = '')
    OR (
      "scope" = 'WORKSPACE'::"BackgroundScope"
      AND (
        "scopeKey" IN ('VOCABULARY', 'GRAPH', 'IMPORT', 'GRAPH_CANVAS')
        OR "scopeKey" ~* '^GRAPH_CANVAS:[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      )
    )
    OR ("scope" = 'PANEL'::"BackgroundScope" AND "scopeKey" IN ('page-content', 'content-card'))
  );
