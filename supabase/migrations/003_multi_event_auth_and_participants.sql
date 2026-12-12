-- 003_multi_event_auth_and_participants.sql
-- Multi-event concurrent auth, license validation, participant registration, and admin event management.

ALTER TABLE public.rp_events
  ADD COLUMN IF NOT EXISTS participant_pin_hash TEXT,
  ADD COLUMN IF NOT EXISTS participant_pin_required BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS active_observers_count SMALLINT NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS is_locked BOOLEAN NOT NULL DEFAULT false;

-- Validate trainer or participant login against an active, licensed event and register participant
CREATE OR REPLACE FUNCTION public.rp_validate_login(
  p_event_code TEXT,
  p_role TEXT,
  p_pin TEXT DEFAULT '',
  p_station_code TEXT DEFAULT '',
  p_nickname TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_evt public.rp_events%ROWTYPE;
BEGIN
  SELECT * INTO v_evt
  FROM public.rp_events
  WHERE upper(event_code) = upper(trim(p_event_code))
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Código de evento não encontrado.');
  END IF;

  IF NOT v_evt.is_active OR v_evt.is_locked THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Este evento encontra-se bloqueado pelo Administrador.');
  END IF;

  IF now() < v_evt.starts_at THEN
    RETURN jsonb_build_object('ok', false, 'error', 'A licença deste evento ainda não iniciou.');
  END IF;

  IF now() > v_evt.ends_at THEN
    RETURN jsonb_build_object('ok', false, 'error', 'A licença deste evento expirou.');
  END IF;

  IF p_role = 'trainer' THEN
    IF encode(digest(COALESCE(p_pin, ''), 'sha256'), 'hex') <> v_evt.trainer_pin_hash THEN
      RETURN jsonb_build_object('ok', false, 'error', 'PIN de Formador incorreto.');
    END IF;
  ELSIF p_role = 'participant' THEN
    IF char_length(trim(COALESCE(p_nickname, ''))) = 0 THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Introduza o seu nickname para entrar.');
    END IF;
    IF v_evt.participant_pin_required THEN
      IF encode(digest(COALESCE(p_pin, ''), 'sha256'), 'hex') <> COALESCE(v_evt.participant_pin_hash, '') THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Password de acesso de participante incorreta.');
      END IF;
    END IF;
    INSERT INTO public.rp_participants (event_id, station_code, nickname)
    VALUES (v_evt.id, COALESCE(NULLIF(trim(p_station_code), ''), 'cliente_1'), trim(p_nickname));
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'event_id', v_evt.id,
    'event_code', v_evt.event_code,
    'client_name', v_evt.client_name,
    'company_name', v_evt.company_name,
    'starts_at', v_evt.starts_at,
    'ends_at', v_evt.ends_at,
    'active_observers_count', v_evt.active_observers_count
  );
END;
$$;

-- Admin RPC to create or update an event in Supabase
CREATE OR REPLACE FUNCTION public.rp_upsert_event(
  p_event_code TEXT,
  p_client_name TEXT,
  p_starts_at TIMESTAMPTZ,
  p_ends_at TIMESTAMPTZ,
  p_trainer_pin TEXT DEFAULT '2026',
  p_participant_pin TEXT DEFAULT '',
  p_participant_pin_required BOOLEAN DEFAULT false,
  p_active_observers_count SMALLINT DEFAULT 5,
  p_is_locked BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_ctx_id UUID;
  v_evt_id UUID;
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
    participant_pin_hash,
    participant_pin_required,
    active_observers_count,
    is_locked,
    is_active
  )
  VALUES (
    v_ctx_id,
    upper(trim(p_event_code)),
    COALESCE(NULLIF(trim(p_client_name), ''), 'Workshop Inprooval'),
    p_starts_at,
    p_ends_at,
    encode(digest(COALESCE(NULLIF(p_trainer_pin, ''), '2026'), 'sha256'), 'hex'),
    CASE WHEN COALESCE(p_participant_pin, '') <> '' THEN encode(digest(p_participant_pin, 'sha256'), 'hex') ELSE NULL END,
    COALESCE(p_participant_pin_required, false),
    GREATEST(1, LEAST(5, COALESCE(p_active_observers_count, 5))),
    COALESCE(p_is_locked, false),
    true
  )
  ON CONFLICT (event_code) DO UPDATE SET
    client_name = EXCLUDED.client_name,
    starts_at = EXCLUDED.starts_at,
    ends_at = EXCLUDED.ends_at,
    trainer_pin_hash = EXCLUDED.trainer_pin_hash,
    participant_pin_hash = EXCLUDED.participant_pin_hash,
    participant_pin_required = EXCLUDED.participant_pin_required,
    active_observers_count = EXCLUDED.active_observers_count,
    is_locked = EXCLUDED.is_locked,
    is_active = true
  RETURNING id INTO v_evt_id;

  RETURN jsonb_build_object('ok', true, 'event_id', v_evt_id);
END;
$$;
