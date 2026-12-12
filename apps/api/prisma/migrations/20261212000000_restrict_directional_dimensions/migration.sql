-- Restrict active MeaningBond Directional Attributes to the approved INTENSITY, FORMALITY, and SPECIFICITY dimensions.
-- Re-adding the CHECK constraint validates existing rows; the migration intentionally
-- fails rather than silently deleting or rewriting previously stored attributes.

CREATE OR REPLACE FUNCTION "is_valid_directional_attributes"(value jsonb)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  item jsonb;
  seen_dimensions text[] := ARRAY[]::text[];
BEGIN
  IF value IS NULL THEN
    RETURN TRUE;
  END IF;

  IF jsonb_typeof(value) <> 'array' THEN
    RETURN FALSE;
  END IF;

  FOR item IN SELECT jsonb_array_elements(value)
  LOOP
    IF jsonb_typeof(item) <> 'object'
      OR (item - 'dimension' - 'relation') <> '{}'::jsonb
      OR NOT (item ? 'dimension')
      OR NOT (item ? 'relation')
      OR jsonb_typeof(item->'dimension') <> 'string'
      OR jsonb_typeof(item->'relation') <> 'string'
      OR item->>'dimension' NOT IN ('INTENSITY', 'FORMALITY', 'SPECIFICITY')
      OR item->>'relation' NOT IN (
        'A_LESS_THAN_B',
        'A_GREATER_THAN_B',
        'A_EQUAL_TO_B'
      )
    THEN
      RETURN FALSE;
    END IF;

    IF item->>'dimension' = ANY(seen_dimensions) THEN
      RETURN FALSE;
    END IF;

    seen_dimensions := array_append(seen_dimensions, item->>'dimension');
  END LOOP;

  RETURN TRUE;
END;
$$;

ALTER TABLE "MeaningBond"
  DROP CONSTRAINT "MeaningBond_directional_attributes_shape_check";

ALTER TABLE "MeaningBond"
  ADD CONSTRAINT "MeaningBond_directional_attributes_shape_check"
  CHECK ("directionalAttributes" IS NULL OR "is_valid_directional_attributes"("directionalAttributes"));
