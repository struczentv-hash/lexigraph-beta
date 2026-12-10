-- Preserve the sole ADMIN after the initial bootstrap.
-- The same transaction-scoped advisory lock serializes creation, demotion, and deletion.
CREATE OR REPLACE FUNCTION "enforce_single_admin_account"()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW."role" = 'ADMIN' THEN
            PERFORM pg_advisory_xact_lock(7312026121004::bigint);

            IF EXISTS (SELECT 1 FROM "User" WHERE "role" = 'ADMIN') THEN
                RAISE EXCEPTION 'Lexigraph permits only one ADMIN account.'
                    USING ERRCODE = '23505',
                          CONSTRAINT = 'User_single_admin_account';
            END IF;
        END IF;
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        IF NEW."role" = 'ADMIN' THEN
            PERFORM pg_advisory_xact_lock(7312026121004::bigint);

            IF EXISTS (
                SELECT 1 FROM "User"
                WHERE "role" = 'ADMIN' AND "id" IS DISTINCT FROM NEW."id"
            ) THEN
                RAISE EXCEPTION 'Lexigraph permits only one ADMIN account.'
                    USING ERRCODE = '23505',
                          CONSTRAINT = 'User_single_admin_account';
            END IF;
        ELSIF OLD."role" = 'ADMIN' AND NEW."role" <> 'ADMIN' THEN
            PERFORM pg_advisory_xact_lock(7312026121004::bigint);

            IF NOT EXISTS (
                SELECT 1 FROM "User"
                WHERE "role" = 'ADMIN' AND "id" <> OLD."id"
            ) THEN
                RAISE EXCEPTION 'The sole ADMIN account cannot be demoted.'
                    USING ERRCODE = '23514',
                          CONSTRAINT = 'User_last_admin_required';
            END IF;
        END IF;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        IF OLD."role" = 'ADMIN' THEN
            PERFORM pg_advisory_xact_lock(7312026121004::bigint);

            IF NOT EXISTS (
                SELECT 1 FROM "User"
                WHERE "role" = 'ADMIN' AND "id" <> OLD."id"
            ) THEN
                RAISE EXCEPTION 'The sole ADMIN account cannot be deleted.'
                    USING ERRCODE = '23514',
                          CONSTRAINT = 'User_last_admin_required';
            END IF;
        END IF;
        RETURN OLD;
    END IF;

    RAISE EXCEPTION 'Unsupported operation for single-ADMIN enforcement.';
END;
$$;

DROP TRIGGER IF EXISTS "User_single_admin_account" ON "User";

CREATE TRIGGER "User_single_admin_account"
BEFORE INSERT OR UPDATE OF "role" OR DELETE ON "User"
FOR EACH ROW
EXECUTE FUNCTION "enforce_single_admin_account"();
