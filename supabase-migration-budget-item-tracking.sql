-- Migración: Agregar budget_item_id a transactions para asociación directa
-- con elementos del presupuesto.
--
-- Ejecutar en Supabase SQL Editor.

-- 1. Agregar columna budget_item_id a transactions
ALTER TABLE transactions
ADD COLUMN IF NOT EXISTS budget_item_id UUID REFERENCES budget_items(id) ON DELETE SET NULL;

-- 2. Crear índice para búsquedas rápidas por budget_item_id
CREATE INDEX IF NOT EXISTS idx_transactions_budget_item_id
ON transactions(budget_item_id)
WHERE budget_item_id IS NOT NULL;

-- 3. Índice compuesto para consultas de ejecución de presupuesto por mes
CREATE INDEX IF NOT EXISTS idx_transactions_budget_execution
ON transactions(date, type, category_id, budget_item_id);
