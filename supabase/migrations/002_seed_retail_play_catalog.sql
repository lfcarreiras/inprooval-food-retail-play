-- 002_seed_retail_play_catalog.sql
-- Seeds the 36 SKUs, 20 shopping lists, default event, and adds licensed RPCs for realtime state sync.

ALTER TABLE public.rp_rounds
  ADD COLUMN IF NOT EXISTS state_snapshot JSONB;

-- Licensed RPC to read current event + round snapshot
CREATE OR REPLACE FUNCTION public.rp_get_event_snapshot(p_event_code TEXT)
RETURNS TABLE (
  event_id UUID,
  company_name TEXT,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  state_snapshot JSONB,
  updated_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT
    e.id AS event_id,
    e.company_name,
    e.starts_at,
    e.ends_at,
    r.state_snapshot,
    r.updated_at
  FROM public.rp_events e
  LEFT JOIN public.rp_rounds r
    ON r.event_id = e.id AND r.round_number = 1
  WHERE upper(e.event_code) = upper(trim(p_event_code))
    AND e.is_active = true
    AND now() BETWEEN e.starts_at AND e.ends_at
  LIMIT 1;
$$;

-- Licensed RPC to upsert current round snapshot
CREATE OR REPLACE FUNCTION public.rp_save_event_snapshot(
  p_event_code TEXT,
  p_round_number SMALLINT,
  p_company_name TEXT,
  p_state JSONB
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_event_id UUID;
BEGIN
  SELECT e.id INTO v_event_id
  FROM public.rp_events e
  WHERE upper(e.event_code) = upper(trim(p_event_code))
    AND e.is_active = true
    AND now() BETWEEN e.starts_at AND e.ends_at
  LIMIT 1;

  IF v_event_id IS NULL THEN
    RETURN false;
  END IF;

  IF p_company_name IS NOT NULL THEN
    UPDATE public.rp_events
    SET company_name = p_company_name
    WHERE id = v_event_id;
  END IF;

  INSERT INTO public.rp_rounds (event_id, round_number, state_snapshot, updated_at)
  VALUES (v_event_id, COALESCE(p_round_number, 1), p_state, now())
  ON CONFLICT (event_id, round_number)
  DO UPDATE SET
    state_snapshot = EXCLUDED.state_snapshot,
    updated_at = now();

  RETURN true;
END;
$$;

-- Seed 36 SKUs for retail_play context
INSERT INTO public.rp_products (context_id, sku_code, external_code, name, family, unit_price, max_shelf_qty)
SELECT c.id, p.sku_code, p.external_code, p.name, p.family, 1000.00, 4
FROM public.rp_contexts c
CROSS JOIN (
  VALUES
    ('p1', 'P1', 'Água', 'mercearia_seca'),
    ('p2', '', 'Arroz carolino', 'mercearia_seca'),
    ('p3', 'P2', 'Camisa', 'eletro_vestuario'),
    ('p4', '', 'Leite', 'mercearia_seca'),
    ('p5', '', 'Cerveja', 'mercearia_seca'),
    ('p6', '', 'Esparguete', 'mercearia_seca'),
    ('p7', 'P3', 'Telemovel', 'eletro_vestuario'),
    ('p8', '', 'Massa macarrão', 'mercearia_seca'),
    ('p9', '', 'Arroz agulha', 'mercearia_seca'),
    ('p10', '', 'Iogurte líquido', 'frio_fruta'),
    ('p11', 'P4', 'Maçã', 'frio_fruta'),
    ('p12', '', 'Arroz basmati', 'mercearia_seca'),
    ('p13', 'P5', 'Massa espiral', 'mercearia_seca'),
    ('p14', '', 'Banana', 'frio_fruta'),
    ('p15', '', 'T-shirt', 'eletro_vestuario'),
    ('p16', '', 'Máquina de café', 'eletro_vestuario'),
    ('p17', '', 'Pêssego', 'frio_fruta'),
    ('p18', '', 'Massa integral', 'mercearia_seca'),
    ('p19', 'P6', 'Cola', 'mercearia_seca'),
    ('p20', '', 'Batata frita', 'mercearia_seca'),
    ('p21', '', 'Snacks Fritos', 'mercearia_seca'),
    ('p22', '', 'Máquina fotográfica', 'eletro_vestuario'),
    ('p23', '', 'Camisola', 'eletro_vestuario'),
    ('p24', '', 'Iogurte Skyr', 'frio_fruta'),
    ('p25', 'P7', 'Laranja', 'frio_fruta'),
    ('p26', '', 'Auscultadores', 'eletro_vestuario'),
    ('p27', '', 'Bebida de soja', 'frio_fruta'),
    ('p28', '', 'Abacate', 'frio_fruta'),
    ('p29', '', 'Calções', 'eletro_vestuario'),
    ('p30', '', 'Refrigerante', 'mercearia_seca'),
    ('p31', 'P8', 'Sumo natural', 'frio_fruta'),
    ('p32', '', 'Massa cotovelos', 'mercearia_seca'),
    ('p33', '', 'Casaco', 'eletro_vestuario'),
    ('p34', '', 'Iogurte natural', 'frio_fruta'),
    ('p35', '', 'Batata frita palha', 'mercearia_seca'),
    ('p36', '', 'Micro-ondas', 'eletro_vestuario')
) AS p(sku_code, external_code, name, family)
WHERE c.slug = 'retail_play'
ON CONFLICT (context_id, sku_code) DO UPDATE SET
  name = EXCLUDED.name,
  family = EXCLUDED.family,
  external_code = EXCLUDED.external_code;

-- Seed default active event INP-2026-X1
INSERT INTO public.rp_events (context_id, event_code, client_name, company_name, starts_at, ends_at, trainer_pin_hash, is_active)
SELECT
  c.id,
  'INP-2026-X1',
  'Workshop Inprooval',
  '',
  now() - interval '1 hour',
  now() + interval '365 days',
  encode(digest('2026', 'sha256'), 'hex'),
  true
FROM public.rp_contexts c
WHERE c.slug = 'retail_play'
ON CONFLICT (event_code) DO NOTHING;
