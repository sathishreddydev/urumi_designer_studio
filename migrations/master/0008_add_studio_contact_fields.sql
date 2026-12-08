-- Contact details shown on the /portal landing page
ALTER TABLE tenant_registry_studios
  ADD COLUMN IF NOT EXISTS whatsapp         text,
  ADD COLUMN IF NOT EXISTS phone            text,
  ADD COLUMN IF NOT EXISTS email            text,
  ADD COLUMN IF NOT EXISTS instagram_handle text;
