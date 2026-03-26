-- ============================================================
-- PLATIFY — Schema completo para Supabase (PostgreSQL)
-- Ejecutar en el SQL Editor de Supabase
-- ============================================================

-- Extensión para generar UUIDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABLAS
-- ============================================================

-- Cuentas y contenedores de dinero
CREATE TABLE accounts (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            TEXT NOT NULL,
  type            TEXT NOT NULL CHECK (type IN ('bank', 'digital', 'cash', 'credit_card', 'savings')),
  initial_balance NUMERIC NOT NULL DEFAULT 0,
  currency        TEXT NOT NULL DEFAULT 'COP',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Categorías de gastos e ingresos
CREATE TABLE categories (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name       TEXT NOT NULL,
  type       TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  icon       TEXT NOT NULL DEFAULT '📦',
  color      TEXT NOT NULL DEFAULT '#64748b',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transacciones (todos los movimientos)
CREATE TABLE transactions (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  amount         NUMERIC NOT NULL CHECK (amount > 0),
  type           TEXT NOT NULL CHECK (type IN ('income', 'expense', 'transfer')),
  category_id    UUID REFERENCES categories(id) ON DELETE SET NULL,
  account_id     UUID NOT NULL REFERENCES accounts(id),
  to_account_id  UUID REFERENCES accounts(id),
  debt_id        UUID REFERENCES debts(id) ON DELETE SET NULL,
  description    TEXT,
  date           DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);
-- MIGRACIÓN: ALTER TABLE transactions ADD COLUMN debt_id UUID REFERENCES debts(id) ON DELETE SET NULL;

-- Gastos fijos recurrentes
CREATE TABLE fixed_expenses (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  amount      NUMERIC NOT NULL,
  category_id UUID REFERENCES categories(id),
  account_id  UUID REFERENCES accounts(id),
  frequency   TEXT NOT NULL DEFAULT 'monthly' CHECK (frequency IN ('monthly', 'biweekly', 'weekly', 'yearly')),
  start_date  DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date    DATE,
  is_active   BOOLEAN DEFAULT TRUE,
  notes       TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Ingresos con tipología
CREATE TABLE incomes (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          TEXT NOT NULL,
  amount        NUMERIC NOT NULL,
  type          TEXT NOT NULL CHECK (type IN ('fixed', 'expected', 'occasional')),
  certainty     TEXT NOT NULL DEFAULT 'confirmed' CHECK (certainty IN ('confirmed', 'planned')),
  category_id   UUID REFERENCES categories(id),
  account_id    UUID REFERENCES accounts(id),
  frequency     TEXT DEFAULT 'monthly' CHECK (frequency IN ('monthly', 'biweekly', 'weekly', 'yearly')),
  expected_date DATE,
  start_date    DATE,
  end_date      DATE,
  notes         TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Deudas
CREATE TABLE debts (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name             TEXT NOT NULL,
  original_amount  NUMERIC NOT NULL,
  current_balance  NUMERIC NOT NULL,
  interest_rate    NUMERIC DEFAULT 0,
  min_payment      NUMERIC DEFAULT 0,
  direction        TEXT NOT NULL DEFAULT 'owed' CHECK (direction IN ('owed', 'receivable')),
  creditor         TEXT,
  is_active        BOOLEAN DEFAULT TRUE,
  start_date       DATE,
  notes            TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- Planes de pago para deudas
CREATE TABLE debt_payment_plans (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  debt_id          UUID NOT NULL REFERENCES debts(id) ON DELETE CASCADE,
  name             TEXT NOT NULL,
  strategy         TEXT NOT NULL CHECK (strategy IN ('fixed_payment', 'fixed_term', 'minimum')),
  monthly_payment  NUMERIC,
  target_months    INTEGER,
  target_date      DATE,
  is_selected      BOOLEAN DEFAULT FALSE,
  notes            TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- Pagos reales a deudas
CREATE TABLE debt_payments (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  debt_id         UUID NOT NULL REFERENCES debts(id),
  plan_id         UUID REFERENCES debt_payment_plans(id),
  amount          NUMERIC NOT NULL,
  principal       NUMERIC NOT NULL DEFAULT 0,
  interest        NUMERIC NOT NULL DEFAULT 0,
  account_id      UUID REFERENCES accounts(id),
  date            DATE NOT NULL DEFAULT CURRENT_DATE,
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Metas de ahorro
CREATE TABLE savings_goals (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name           TEXT NOT NULL,
  target_amount  NUMERIC NOT NULL,
  current_amount NUMERIC NOT NULL DEFAULT 0,
  target_date    DATE,
  account_id     UUID REFERENCES accounts(id),
  icon           TEXT DEFAULT '🎯',
  color          TEXT DEFAULT '#22c55e',
  is_completed   BOOLEAN DEFAULT FALSE,
  notes          TEXT,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

-- Aportes a metas de ahorro
CREATE TABLE savings_contributions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  savings_goal_id UUID NOT NULL REFERENCES savings_goals(id) ON DELETE CASCADE,
  amount          NUMERIC NOT NULL,
  from_account_id UUID REFERENCES accounts(id),
  date            DATE NOT NULL DEFAULT CURRENT_DATE,
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Inversiones
CREATE TABLE investments (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name             TEXT NOT NULL,
  type             TEXT NOT NULL CHECK (type IN ('cdt', 'fund', 'stocks', 'crypto', 'real_estate', 'other')),
  initial_amount   NUMERIC NOT NULL DEFAULT 0,
  current_value    NUMERIC NOT NULL DEFAULT 0,
  expected_rate    NUMERIC,
  institution      TEXT,
  start_date       DATE,
  maturity_date    DATE,
  is_active        BOOLEAN DEFAULT TRUE,
  notes            TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- Movimientos de inversión
CREATE TABLE investment_movements (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  investment_id   UUID NOT NULL REFERENCES investments(id) ON DELETE CASCADE,
  type            TEXT NOT NULL CHECK (type IN ('deposit', 'withdrawal', 'valuation')),
  amount          NUMERIC NOT NULL,
  account_id      UUID REFERENCES accounts(id),
  date            DATE NOT NULL DEFAULT CURRENT_DATE,
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Presupuestos mensuales (múltiples por mes, uno marcado como principal)
CREATE TABLE budgets (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  month        DATE NOT NULL,
  name         TEXT NOT NULL DEFAULT 'Principal',
  is_principal BOOLEAN NOT NULL DEFAULT false,
  notes        TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Solo un presupuesto principal por mes
CREATE UNIQUE INDEX idx_budgets_principal_month ON budgets (month) WHERE is_principal = true;
CREATE INDEX idx_budgets_month ON budgets(month);

-- MIGRACIÓN: Si ya existen presupuestos, marcarlos como principales
-- UPDATE budgets SET is_principal = true, name = 'Principal';

-- Líneas del presupuesto
CREATE TABLE budget_items (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  budget_id        UUID NOT NULL REFERENCES budgets(id) ON DELETE CASCADE,
  type             TEXT NOT NULL CHECK (type IN ('fixed_expense', 'debt_payment', 'savings', 'leisure', 'income', 'other')),
  label            TEXT NOT NULL,
  amount           NUMERIC NOT NULL,
  fixed_expense_id UUID REFERENCES fixed_expenses(id),
  debt_id          UUID REFERENCES debts(id),
  debt_plan_id     UUID REFERENCES debt_payment_plans(id),
  savings_goal_id  UUID REFERENCES savings_goals(id),
  income_id        UUID REFERENCES incomes(id),
  category_id      UUID REFERENCES categories(id),
  notes            TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- Actualizaciones de balance (para tracking de gastos no identificados)
CREATE TABLE balance_updates (
  id                          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id                  UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  balance                     NUMERIC NOT NULL,
  date                        DATE NOT NULL,
  unidentified_transaction_id UUID REFERENCES transactions(id) ON DELETE SET NULL,
  notes                       TEXT,
  created_at                  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TRIGGER: updated_at automático
-- ============================================================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_accounts_updated_at BEFORE UPDATE ON accounts FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_transactions_updated_at BEFORE UPDATE ON transactions FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_debts_updated_at BEFORE UPDATE ON debts FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_savings_goals_updated_at BEFORE UPDATE ON savings_goals FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_investments_updated_at BEFORE UPDATE ON investments FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_budgets_updated_at BEFORE UPDATE ON budgets FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================
-- ÍNDICES
-- ============================================================

CREATE INDEX idx_transactions_date ON transactions(date DESC);
CREATE INDEX idx_transactions_type ON transactions(type);
CREATE INDEX idx_transactions_category ON transactions(category_id);
CREATE INDEX idx_transactions_account ON transactions(account_id);
CREATE INDEX idx_debt_payments_debt ON debt_payments(debt_id);
CREATE INDEX idx_savings_contributions_goal ON savings_contributions(savings_goal_id);
CREATE INDEX idx_investment_movements_inv ON investment_movements(investment_id);
CREATE INDEX idx_budget_items_budget ON budget_items(budget_id);
CREATE INDEX idx_balance_updates_account ON balance_updates(account_id);
CREATE INDEX idx_balance_updates_date ON balance_updates(date);

-- ============================================================
-- FUNCIONES
-- ============================================================

-- Calcula el saldo actual de una cuenta
CREATE OR REPLACE FUNCTION get_account_balance(p_account_id UUID)
RETURNS NUMERIC AS $$
DECLARE
  v_balance NUMERIC;
BEGIN
  SELECT
    a.initial_balance
    + COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.account_id = p_account_id AND t.type = 'income'), 0)
    - COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.account_id = p_account_id AND t.type = 'expense'), 0)
    - COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.account_id = p_account_id AND t.type = 'transfer'), 0)
    + COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.to_account_id = p_account_id AND t.type = 'transfer'), 0)
  INTO v_balance
  FROM accounts a
  WHERE a.id = p_account_id;

  RETURN COALESCE(v_balance, 0);
END;
$$ LANGUAGE plpgsql;

-- Crea una transferencia entre cuentas
CREATE OR REPLACE FUNCTION create_transfer(
  p_from_account UUID,
  p_to_account UUID,
  p_amount NUMERIC,
  p_description TEXT DEFAULT NULL,
  p_date DATE DEFAULT CURRENT_DATE
)
RETURNS UUID AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO transactions (amount, type, account_id, to_account_id, description, date)
  VALUES (p_amount, 'transfer', p_from_account, p_to_account, p_description, p_date)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$ LANGUAGE plpgsql;

-- Genera tabla de amortización (sistema francés)
CREATE OR REPLACE FUNCTION get_debt_amortization(p_debt_id UUID, p_plan_id UUID)
RETURNS TABLE (
  cuota_num INT,
  fecha DATE,
  cuota_total NUMERIC,
  interes NUMERIC,
  capital NUMERIC,
  saldo NUMERIC
) AS $$
DECLARE
  v_balance NUMERIC;
  v_rate NUMERIC;
  v_monthly_rate NUMERIC;
  v_payment NUMERIC;
  v_strategy TEXT;
  v_target_months INT;
  v_cuota INT := 0;
  v_interes NUMERIC;
  v_capital NUMERIC;
  v_fecha DATE;
BEGIN
  -- Obtener datos de la deuda
  SELECT d.current_balance, d.interest_rate, d.min_payment
  INTO v_balance, v_rate, v_payment
  FROM debts d WHERE d.id = p_debt_id;

  -- Obtener datos del plan
  SELECT pp.strategy, pp.monthly_payment, pp.target_months
  INTO v_strategy, v_payment, v_target_months
  FROM debt_payment_plans pp WHERE pp.id = p_plan_id;

  v_monthly_rate := COALESCE(v_rate, 0) / 100.0 / 12.0;

  -- Calcular cuota según estrategia
  IF v_strategy = 'fixed_term' AND v_target_months > 0 THEN
    IF v_monthly_rate > 0 THEN
      v_payment := v_balance * (v_monthly_rate * POWER(1 + v_monthly_rate, v_target_months)) /
                   (POWER(1 + v_monthly_rate, v_target_months) - 1);
    ELSE
      v_payment := v_balance / v_target_months;
    END IF;
  ELSIF v_strategy = 'minimum' THEN
    SELECT d.min_payment INTO v_payment FROM debts d WHERE d.id = p_debt_id;
  END IF;

  IF v_payment IS NULL OR v_payment <= 0 THEN
    RETURN;
  END IF;

  v_fecha := CURRENT_DATE;

  WHILE v_balance > 0.5 AND v_cuota < 600 LOOP
    v_cuota := v_cuota + 1;
    v_fecha := v_fecha + INTERVAL '1 month';
    v_interes := ROUND(v_balance * v_monthly_rate);

    IF v_payment <= v_interes AND v_strategy != 'fixed_term' THEN
      -- Pago no cubre intereses
      cuota_num := v_cuota;
      fecha := v_fecha;
      cuota_total := ROUND(v_payment);
      interes := v_interes;
      capital := 0;
      saldo := ROUND(v_balance);
      RETURN NEXT;
      EXIT;
    END IF;

    v_capital := LEAST(v_payment - v_interes, v_balance);
    v_balance := GREATEST(v_balance - v_capital, 0);

    cuota_num := v_cuota;
    fecha := v_fecha;
    cuota_total := ROUND(v_interes + v_capital);
    interes := v_interes;
    capital := ROUND(v_capital);
    saldo := ROUND(v_balance);
    RETURN NEXT;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Resumen de presupuesto mensual vs ejecución
CREATE OR REPLACE FUNCTION get_monthly_budget_summary(p_month DATE)
RETURNS TABLE (
  budget_item_id UUID,
  label TEXT,
  type TEXT,
  budgeted NUMERIC,
  executed NUMERIC,
  difference NUMERIC
) AS $$
DECLARE
  v_month_start DATE;
  v_month_end DATE;
BEGIN
  v_month_start := DATE_TRUNC('month', p_month);
  v_month_end := (DATE_TRUNC('month', p_month) + INTERVAL '1 month' - INTERVAL '1 day')::DATE;

  RETURN QUERY
  SELECT
    bi.id AS budget_item_id,
    bi.label,
    bi.type,
    bi.amount AS budgeted,
    COALESCE(
      CASE
        WHEN bi.type = 'income' THEN
          (SELECT SUM(t.amount) FROM transactions t
           WHERE t.type = 'income'
           AND t.date BETWEEN v_month_start AND v_month_end
           AND (bi.category_id IS NULL OR t.category_id = bi.category_id))
        ELSE
          (SELECT SUM(t.amount) FROM transactions t
           WHERE t.type = 'expense'
           AND t.date BETWEEN v_month_start AND v_month_end
           AND (bi.category_id IS NULL OR t.category_id = bi.category_id))
      END,
      0
    ) AS executed,
    bi.amount - COALESCE(
      CASE
        WHEN bi.type = 'income' THEN
          (SELECT SUM(t.amount) FROM transactions t
           WHERE t.type = 'income'
           AND t.date BETWEEN v_month_start AND v_month_end
           AND (bi.category_id IS NULL OR t.category_id = bi.category_id))
        ELSE
          (SELECT SUM(t.amount) FROM transactions t
           WHERE t.type = 'expense'
           AND t.date BETWEEN v_month_start AND v_month_end
           AND (bi.category_id IS NULL OR t.category_id = bi.category_id))
      END,
      0
    ) AS difference
  FROM budget_items bi
  JOIN budgets b ON b.id = bi.budget_id
  WHERE b.month = v_month_start;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- ROW LEVEL SECURITY
-- Para el MVP: políticas permisivas.
-- TODO: Para multi-usuario, agregar columna user_id a cada tabla
-- y cambiar las políticas a: USING (auth.uid() = user_id)
-- ============================================================

ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE fixed_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE incomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE debts ENABLE ROW LEVEL SECURITY;
ALTER TABLE debt_payment_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE debt_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE investments ENABLE ROW LEVEL SECURITY;
ALTER TABLE investment_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE balance_updates ENABLE ROW LEVEL SECURITY;

-- Políticas permisivas (MVP sin autenticación)
CREATE POLICY "allow_all" ON accounts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all" ON categories FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all" ON transactions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all" ON fixed_expenses FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all" ON incomes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all" ON debts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all" ON debt_payment_plans FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all" ON debt_payments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all" ON savings_goals FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all" ON savings_contributions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all" ON investments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all" ON investment_movements FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all" ON budgets FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all" ON budget_items FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all" ON balance_updates FOR ALL USING (true) WITH CHECK (true);

-- ============================================================
-- SEED: Categorías por defecto
-- ============================================================

-- Categorías de gasto
INSERT INTO categories (name, type, icon, color) VALUES
  ('Alimentación', 'expense', '🍽️', '#f97316'),
  ('Transporte', 'expense', '🚗', '#3b82f6'),
  ('Vivienda', 'expense', '🏠', '#8b5cf6'),
  ('Servicios', 'expense', '💡', '#eab308'),
  ('Salud', 'expense', '🏥', '#ef4444'),
  ('Entretenimiento', 'expense', '🎬', '#ec4899'),
  ('Ropa', 'expense', '👕', '#14b8a6'),
  ('Educación', 'expense', '📚', '#6366f1'),
  ('Tecnología', 'expense', '💻', '#06b6d4'),
  ('Otros', 'expense', '📦', '#64748b');

-- Categorías de ingreso
INSERT INTO categories (name, type, icon, color) VALUES
  ('Salario', 'income', '💰', '#22c55e'),
  ('Freelance', 'income', '💼', '#10b981'),
  ('Inversiones', 'income', '📈', '#3b82f6'),
  ('Regalos', 'income', '🎁', '#f59e0b'),
  ('Otros', 'income', '📦', '#64748b');

-- Categoría para gastos no identificados (ajustes de balance)
INSERT INTO categories (name, type, icon, color) VALUES
  ('No Identificado', 'expense', '❓', '#9ca3af');
