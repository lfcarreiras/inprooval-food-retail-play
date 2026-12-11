-- Inprooval® Retail Play — Semantic Schema (Multi-Context, Licensing, Realtime & RLS)
-- Target: PostgreSQL 15+ / Supabase

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. MULTI-CONTEXT CATALOG
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.rp_contexts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  round_duration_sec INTEGER NOT NULL DEFAULT 900 CHECK (round_duration_sec > 0),
  target_lists INTEGER NOT NULL DEFAULT 20 CHECK (target_lists > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rp_stations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  context_id UUID NOT NULL REFERENCES public.rp_contexts(id) ON DELETE CASCADE,
  station_code TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role_type TEXT NOT NULL CHECK (role_type IN ('control', 'customer', 'store', 'kitchen', 'logistics', 'admin', 'factory', 'observer')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE (context_id, station_code)
);

CREATE TABLE IF NOT EXISTS public.rp_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  context_id UUID NOT NULL REFERENCES public.rp_contexts(id) ON DELETE CASCADE,
  sku_code TEXT NOT NULL,
  external_code TEXT,
  name TEXT NOT NULL,
  family TEXT NOT NULL,
  unit_price NUMERIC(12, 2) NOT NULL DEFAULT 1000.00,
  max_shelf_qty INTEGER NOT NULL DEFAULT 4 CHECK (max_shelf_qty > 0),
  UNIQUE (context_id, sku_code)
);

CREATE TABLE IF NOT EXISTS public.rp_shopping_lists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  context_id UUID NOT NULL REFERENCES public.rp_contexts(id) ON DELETE CASCADE,
  list_number INTEGER NOT NULL CHECK (list_number >= 1),
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  UNIQUE (context_id, list_number)
);

-- ============================================================================
-- 2. EVENTS, LICENSING & PARTICIPANTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.rp_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  context_id UUID NOT NULL REFERENCES public.rp_contexts(id) ON DELETE RESTRICT,
  event_code TEXT NOT NULL UNIQUE,
  client_name TEXT NOT NULL,
  company_name TEXT NOT NULL DEFAULT '',
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  trainer_pin_hash TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.rp_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.rp_events(id) ON DELETE CASCADE,
  station_code TEXT NOT NULL,
  nickname TEXT NOT NULL CHECK (char_length(trim(nickname)) > 0),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 3. OPERATIONAL ENGINE & REALTIME STATE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.rp_rounds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.rp_events(id) ON DELETE CASCADE,
  round_number SMALLINT NOT NULL CHECK (round_number IN (1, 2)),
  scenario TEXT NOT NULL DEFAULT 'tipico' CHECK (scenario IN ('tipico', 'worst', 'best')),
  status TEXT NOT NULL DEFAULT 'idle' CHECK (status IN ('idle', 'running', 'paused', 'completed')),
  timer_seconds INTEGER NOT NULL DEFAULT 900 CHECK (timer_seconds >= 0),
  simulation_speed SMALLINT NOT NULL DEFAULT 1 CHECK (simulation_speed BETWEEN 1 AND 20),
  listas_concluidas INTEGER NOT NULL DEFAULT 0,
  vendas_reais NUMERIC(14, 2) NOT NULL DEFAULT 0,
  vendas_perdidas NUMERIC(14, 2) NOT NULL DEFAULT 0,
  voc_counts JSONB NOT NULL DEFAULT '{"verde":0,"amarelo":0,"vermelho":0}'::jsonb,
  voe_counts JSONB NOT NULL DEFAULT '{"verde":0,"amarelo":0,"vermelho":0}'::jsonb,
  reflections JSONB NOT NULL DEFAULT '{"q1":"","q2":"","q3":"","q4":""}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (event_id, round_number)
);

CREATE TABLE IF NOT EXISTS public.rp_station_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id UUID NOT NULL REFERENCES public.rp_rounds(id) ON DELETE CASCADE,
  station_code TEXT NOT NULL,
  item_key TEXT NOT NULL,
  qty INTEGER NOT NULL DEFAULT 0 CHECK (qty >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (round_id, station_code, item_key)
);

CREATE TABLE IF NOT EXISTS public.rp_orders_flow (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id UUID NOT NULL REFERENCES public.rp_rounds(id) ON DELETE CASCADE,
  flow_type TEXT NOT NULL CHECK (
    flow_type IN (
      'kanban_loja',
      'entrega_loja',
      'po_entreposto',
      'encomenda_admin',
      'po_fabrica',
      'fatura_admin',
      'entrega_pizzaria',
      'pedido_urgente_pizza'
    )
  ),
  from_station TEXT NOT NULL,
  to_station TEXT NOT NULL,
  item_key TEXT,
  item_name TEXT NOT NULL,
  qty INTEGER NOT NULL DEFAULT 1 CHECK (qty > 0),
  wait_seconds INTEGER NOT NULL DEFAULT 0 CHECK (wait_seconds >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'ready', 'completed', 'cancelled')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rp_waste_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id UUID NOT NULL REFERENCES public.rp_rounds(id) ON DELETE CASCADE,
  observer_station TEXT NOT NULL CHECK (observer_station IN ('observador_1', 'observador_2', 'observador_3', 'observador_4', 'observador_5')),
  participant_id UUID REFERENCES public.rp_participants(id) ON DELETE SET NULL,
  waste_type TEXT NOT NULL CHECK (
    waste_type IN ('espera', 'transporte', 'sobreprocessamento', 'defeitos', 'inventario', 'movimento', 'sobreproducao', 'talento')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rp_telemetry_minutes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id UUID NOT NULL REFERENCES public.rp_rounds(id) ON DELETE CASCADE,
  minute_mark NUMERIC(5, 2) NOT NULL,
  metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rp_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id UUID NOT NULL REFERENCES public.rp_rounds(id) ON DELETE CASCADE,
  target_station TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical')),
  dismissed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rp_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id UUID NOT NULL REFERENCES public.rp_rounds(id) ON DELETE CASCADE,
  actor_station TEXT,
  actor_nickname TEXT,
  event_name TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 4. INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_rp_events_code ON public.rp_events(event_code);
CREATE INDEX IF NOT EXISTS idx_rp_participants_event ON public.rp_participants(event_id, station_code);
CREATE INDEX IF NOT EXISTS idx_rp_inventory_round ON public.rp_station_inventory(round_id, station_code);
CREATE INDEX IF NOT EXISTS idx_rp_orders_round_flow ON public.rp_orders_flow(round_id, flow_type, status);
CREATE INDEX IF NOT EXISTS idx_rp_waste_round ON public.rp_waste_events(round_id, observer_station);
CREATE INDEX IF NOT EXISTS idx_rp_notifications_round ON public.rp_notifications(round_id, target_station, dismissed);

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS) & LICENSE WINDOW GUARD
-- ============================================================================

CREATE OR REPLACE FUNCTION public.rp_is_event_licensed(p_event_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.rp_events e
    WHERE e.id = p_event_id
      AND e.is_active = true
      AND now() BETWEEN e.starts_at AND e.ends_at
  );
$$;

ALTER TABLE public.rp_contexts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rp_stations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rp_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rp_shopping_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rp_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rp_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rp_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rp_station_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rp_orders_flow ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rp_waste_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rp_telemetry_minutes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rp_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rp_audit_logs ENABLE ROW LEVEL SECURITY;

-- Catalog tables: read-only for authenticated/anon clients
CREATE POLICY "rp_contexts_read" ON public.rp_contexts FOR SELECT USING (true);
CREATE POLICY "rp_stations_read" ON public.rp_stations FOR SELECT USING (true);
CREATE POLICY "rp_products_read" ON public.rp_products FOR SELECT USING (true);
CREATE POLICY "rp_shopping_lists_read" ON public.rp_shopping_lists FOR SELECT USING (true);

-- Events: only active licensed events are visible (admin mutations go via service_role on server)
CREATE POLICY "rp_events_read_active" ON public.rp_events
  FOR SELECT USING (is_active = true AND now() BETWEEN starts_at AND ends_at);

-- Participants & Operational tables: scoped to active licensed events via JWT claim 'event_id'
CREATE POLICY "rp_participants_event_access" ON public.rp_participants
  FOR ALL USING (
    event_id = NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'event_id', '')::uuid
    AND public.rp_is_event_licensed(event_id)
  )
  WITH CHECK (
    event_id = NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'event_id', '')::uuid
    AND public.rp_is_event_licensed(event_id)
  );

CREATE POLICY "rp_rounds_event_access" ON public.rp_rounds
  FOR ALL USING (
    event_id = NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'event_id', '')::uuid
    AND public.rp_is_event_licensed(event_id)
  )
  WITH CHECK (
    event_id = NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'event_id', '')::uuid
    AND public.rp_is_event_licensed(event_id)
  );

CREATE POLICY "rp_inventory_round_access" ON public.rp_station_inventory
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.rp_rounds r
      WHERE r.id = round_id
        AND r.event_id = NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'event_id', '')::uuid
        AND public.rp_is_event_licensed(r.event_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.rp_rounds r
      WHERE r.id = round_id
        AND r.event_id = NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'event_id', '')::uuid
        AND public.rp_is_event_licensed(r.event_id)
    )
  );

CREATE POLICY "rp_orders_round_access" ON public.rp_orders_flow
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.rp_rounds r
      WHERE r.id = round_id
        AND r.event_id = NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'event_id', '')::uuid
        AND public.rp_is_event_licensed(r.event_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.rp_rounds r
      WHERE r.id = round_id
        AND r.event_id = NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'event_id', '')::uuid
        AND public.rp_is_event_licensed(r.event_id)
    )
  );

CREATE POLICY "rp_waste_round_access" ON public.rp_waste_events
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.rp_rounds r
      WHERE r.id = round_id
        AND r.event_id = NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'event_id', '')::uuid
        AND public.rp_is_event_licensed(r.event_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.rp_rounds r
      WHERE r.id = round_id
        AND r.event_id = NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'event_id', '')::uuid
        AND public.rp_is_event_licensed(r.event_id)
    )
  );

CREATE POLICY "rp_telemetry_round_access" ON public.rp_telemetry_minutes
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.rp_rounds r
      WHERE r.id = round_id
        AND r.event_id = NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'event_id', '')::uuid
        AND public.rp_is_event_licensed(r.event_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.rp_rounds r
      WHERE r.id = round_id
        AND r.event_id = NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'event_id', '')::uuid
        AND public.rp_is_event_licensed(r.event_id)
    )
  );

CREATE POLICY "rp_notifications_round_access" ON public.rp_notifications
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.rp_rounds r
      WHERE r.id = round_id
        AND r.event_id = NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'event_id', '')::uuid
        AND public.rp_is_event_licensed(r.event_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.rp_rounds r
      WHERE r.id = round_id
        AND r.event_id = NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'event_id', '')::uuid
        AND public.rp_is_event_licensed(r.event_id)
    )
  );

CREATE POLICY "rp_audit_round_access" ON public.rp_audit_logs
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.rp_rounds r
      WHERE r.id = round_id
        AND r.event_id = NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'event_id', '')::uuid
        AND public.rp_is_event_licensed(r.event_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.rp_rounds r
      WHERE r.id = round_id
        AND r.event_id = NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'event_id', '')::uuid
        AND public.rp_is_event_licensed(r.event_id)
    )
  );

-- ============================================================================
-- 6. REALTIME PUBLICATION & DEFAULT CONTEXT SEED
-- ============================================================================

ALTER PUBLICATION supabase_realtime ADD TABLE
  public.rp_rounds,
  public.rp_station_inventory,
  public.rp_orders_flow,
  public.rp_waste_events,
  public.rp_notifications;

INSERT INTO public.rp_contexts (slug, name, description, round_duration_sec, target_lists)
VALUES (
  'retail_play',
  'Inprooval® Retail Play',
  'Simulação operacional end-to-end de retalho e cafetaria (36 SKUs, 20 listas, 15 minutos)',
  900,
  20
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.rp_stations (context_id, station_code, display_name, role_type, sort_order)
SELECT c.id, s.station_code, s.display_name, s.role_type, s.sort_order
FROM public.rp_contexts c
CROSS JOIN (
  VALUES
    ('facilitador', 'Torre de Controlo', 'control', 0),
    ('cliente_1', 'Cliente 1', 'customer', 1),
    ('cliente_2', 'Cliente 2', 'customer', 2),
    ('loja', 'Loja', 'store', 3),
    ('cafetaria', 'Cafetaria', 'store', 4),
    ('pizzaria', 'Pizzaria', 'kitchen', 5),
    ('armazem', 'Armazém', 'logistics', 6),
    ('entreposto', 'Entreposto', 'logistics', 7),
    ('administrativo', 'Técnico Administrativo', 'admin', 8),
    ('fabrica', 'Fábrica', 'factory', 9),
    ('observador_1', 'Observador 1', 'observer', 10),
    ('observador_2', 'Observador 2', 'observer', 11),
    ('observador_3', 'Observador 3', 'observer', 12),
    ('observador_4', 'Observador 4', 'observer', 13),
    ('observador_5', 'Observador 5', 'observer', 14)
) AS s(station_code, display_name, role_type, sort_order)
WHERE c.slug = 'retail_play'
ON CONFLICT (context_id, station_code) DO NOTHING;
