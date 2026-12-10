-- Serialize all attempts to create or promote an ADMIN and reject a second ADMIN.
-- Prisma schema cannot express this trigger; it is intentionally maintained in SQL.
CREATE OR REPLACE FUNCTION "enforce_single_admin_account"()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW."role" = 'ADMIN' THEN
        -- Use the same transaction-scoped lock in the bootstrap service and database guard.
        PERFORM pg_advisory_xact_lock(7312026121004::bigint);

        IF EXISTS (
            SELECT 1
            FROM "User"
            WHERE "role" = 'ADMIN'
              AND "id" IS DISTINCT FROM NEW."id"
        ) THEN
            RAISE EXCEPTION 'Lexigraph permits exactly one ADMIN account.'
                USING ERRCODE = '23505',
                      CONSTRAINT = 'User_single_admin_account';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER "User_single_admin_account"
BEFORE INSERT OR UPDATE OF "role" ON "User"
FOR EACH ROW
EXECUTE FUNCTION "enforce_single_admin_account"();
