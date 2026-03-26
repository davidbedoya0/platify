-- ============================================================
-- MIGRACIÓN: Actualizaciones de balance + categoría "No Identificado"
-- Ejecutar en el SQL Editor de Supabase
-- ============================================================

-- Tabla de actualizaciones de balance
CREATE TABLE balance_updates (
  id                          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id                  UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  balance                     NUMERIC NOT NULL,
  date                        DATE NOT NULL,
  unidentified_transaction_id UUID REFERENCES transactions(id) ON DELETE SET NULL,
  notes                       TEXT,
  created_at                  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_balance_updates_account ON balance_updates(account_id);
CREATE INDEX idx_balance_updates_date ON balance_updates(date);

-- RLS permisivo (MVP)
ALTER TABLE balance_updates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all" ON balance_updates FOR ALL USING (true) WITH CHECK (true);

-- Categoría "No Identificado" para gastos no rastreados
INSERT INTO categories (name, type, icon, color)
VALUES ('No Identificado', 'expense', '❓', '#9ca3af')
ON CONFLICT DO NOTHING;
