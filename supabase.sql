CREATE TABLE IF NOT EXISTS cuotaplan_salas (
  codigo TEXT PRIMARY KEY,
  eventos JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE cuotaplan_salas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Acceso por codigo compartido" ON cuotaplan_salas;
CREATE POLICY "Acceso por codigo compartido"
  ON cuotaplan_salas
  FOR ALL
  USING (true)
  WITH CHECK (true);

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE cuotaplan_salas;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
