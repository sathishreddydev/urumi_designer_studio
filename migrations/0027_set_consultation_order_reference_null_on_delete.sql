ALTER TABLE "consultations"
  DROP CONSTRAINT IF EXISTS "consultations_converted_order_id_fkey";

ALTER TABLE "consultations"
  ADD CONSTRAINT "consultations_converted_order_id_fkey"
  FOREIGN KEY ("converted_order_id")
  REFERENCES "orders"("id")
  ON DELETE SET NULL;
