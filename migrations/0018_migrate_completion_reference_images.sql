-- Migrate legacy completion photos before the is_work_photo column is removed.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'reference_images'
      AND column_name = 'is_work_photo'
  ) THEN
    UPDATE reference_images
    SET type = 'COMPLETION'
    WHERE type = 'FABRIC' AND is_work_photo = true;
  END IF;
END $$;
