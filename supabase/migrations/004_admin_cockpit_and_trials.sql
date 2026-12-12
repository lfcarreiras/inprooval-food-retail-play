-- 004_admin_cockpit_and_trials.sql
-- Adds trial license metadata, plain password visibility for Admin, and Admin overview RPC.

ALTER TABLE public.rp_events
  ADD COLUMN IF NOT EXISTS license_type TEXT NOT NULL DEFAULT 'workshop' CHECK (license_type IN ('workshop', 'trial')),
  ADD COLUMN IF NOT EXISTS trial_contact_name TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS trial_contact_email TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS trainer_pin_plain TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS participant_pin_plain TEXT DEFAULT '';

DROP FUNCTION IF EXISTS public.rp_upsert_event(TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT, BOOLEAN, SMALLINT, BOOLEAN);

CREATE OR REPLACE FUNCTION public.rp_upsert_event(
  p_event_code TEXT,
  p_client_name TEXT,
  p_starts_at TIMESTAMPTZ,
  p_ends_at TIMESTAMPTZ,
  p_trainer_pin TEXT DEFAULT '2026',
  p_participant_pin TEXT DEFAULT '',
  p_participant_pin_required BOOLEAN DEFAULT false,
  p_active_observers_count SMALLINT DEFAULT 5,
  p_is_locked BOOLEAN DEFAULT false,
  p_license_type TEXT DEFAULT 'workshop',
  p_trial_contact_name TEXT DEFAULT '',
  p_trial_contact_email TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_ctx_id UUID;
  v_evt_id UUID;
  v_trainer_pin TEXT := COALESCE(NULLIF(trim(p_trainer_pin), ''), '2026');
  v_part_pin TEXT := COALESCE(trim(p_participant_pin), '');
BEGIN
  SELECT id INTO v_ctx_id FROM public.rp_contexts WHERE slug = 'retail_play' LIMIT 1;
  IF v_ctx_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Contexto retail_play não encontrado.');
  END IF;

  INSERT INTO public.rp_events (
    context_id,
    event_code,
    client_name,
    starts_at,
    ends_at,
    trainer_pin_hash,
    trainer_pin_plain,
    participant_pin_hash,
    participant_pin_plain,
    participant_pin_required,
    active_observers_count,
    is_locked,
    is_active,
    license_type,
    trial_contact_name,
    trial_contact_email
  )
  VALUES (
    v_ctx_id,
    upper(trim(p_event_code)),
    COALESCE(NULLIF(trim(p_client_name), ''), NULLIF(trim(p_trial_contact_name), ''), 'Workshop Inprooval'),
    p_starts_at,
    p_ends_at,
    encode(digest(v_trainer_pin, 'sha256'), 'hex'),
    v_trainer_pin,
    CASE WHEN v_part_pin <> '' THEN encode(digest(v_part_pin, 'sha256'), 'hex') ELSE NULL END,
    v_part_pin,
    COALESCE(p_participant_pin_required, false),
    GREATEST(1, LEAST(5, COALESCE(p_active_observers_count, 5))),
    COALESCE(p_is_locked, false),
    true,
    CASE WHEN p_license_type = 'trial' THEN 'trial' ELSE 'workshop' END,
    COALESCE(trim(p_trial_contact_name), ''),
    COALESCE(trim(p_trial_contact_email), '')
  )
  ON CONFLICT (event_code) DO UPDATE SET
    client_name = EXCLUDED.client_name,
    starts_at = EXCLUDED.starts_at,
    ends_at = EXCLUDED.ends_at,
    trainer_pin_hash = EXCLUDED.trainer_pin_hash,
    trainer_pin_plain = EXCLUDED.trainer_pin_plain,
    participant_pin_hash = EXCLUDED.participant_pin_hash,
    participant_pin_plain = EXCLUDED.participant_pin_plain,
    participant_pin_required = EXCLUDED.participant_pin_required,
    active_observers_count = EXCLUDED.active_observers_count,
    is_locked = EXCLUDED.is_locked,
    is_active = true,
    license_type = EXCLUDED.license_type,
    trial_contact_name = EXCLUDED.trial_contact_name,
    trial_contact_email = EXCLUDED.trial_contact_email
  RETURNING id INTO v_evt_id;

  RETURN jsonb_build_object('ok', true, 'event_id', v_evt_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.rp_admin_get_overview()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT jsonb_build_object(
    'events', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', e.id,
          'event_code', e.event_code,
          'client_name', e.client_name,
          'company_name', e.company_name,
          'license_type', e.license_type,
          'trial_contact_name', e.trial_contact_name,
          'trial_contact_email', e.trial_contact_email,
          'starts_at', e.starts_at,
          'ends_at', e.ends_at,
          'trainer_pin', COALESCE(NULLIF(e.trainer_pin_plain, ''), '2026'),
          'participant_pin', COALESCE(e.participant_pin_plain, ''),
          'participant_pin_required', e.participant_pin_required,
          'active_observers_count', e.active_observers_count,
          'is_locked', e.is_locked,
          'is_active', e.is_active,
          'created_at', e.created_at,
          'participants', COALESCE((
            SELECT jsonb_agg(
              jsonb_build_object(
                'id', p.id,
                'station_code', p.station_code,
                'nickname', p.nickname,
                'joined_at', p.joined_at
              ) ORDER BY p.joined_at DESC
            )
            FROM public.rp_participants p
            WHERE p.event_id = e.id
          ), '[]'::jsonb),
          'rounds', COALESCE((
            SELECT jsonb_agg(
              jsonb_build_object(
                'id', r.id,
                'round_number', r.round_number,
                'scenario', r.scenario,
                'status', r.status,
                'listas_concluidas', COALESCE((r.state_snapshot->>'listasConcluidas')::int, r.listas_concluidas),
                'vendas_reais', COALESCE((r.state_snapshot->>'vendasReais')::numeric, r.vendas_reais),
                'vendas_perdidas', COALESCE((r.state_snapshot->>'vendasPerdidas')::numeric, r.vendas_perdidas),
                'company_name', COALESCE(r.state_snapshot->>'companyName', e.company_name),
                'state_snapshot', r.state_snapshot,
                'updated_at', r.updated_at
              ) ORDER BY r.round_number ASC
            )
            FROM public.rp_rounds r
            WHERE r.event_id = e.id
          ), '[]'::jsonb)
        ) ORDER BY e.created_at DESC
      )
      FROM public.rp_events e
    ), '[]'::jsonb)
  );
$$;
