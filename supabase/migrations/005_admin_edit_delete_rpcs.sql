-- Migration 005: Admin Edit & Delete RPCs for Events, Company Name, Trainer & Participants

CREATE OR REPLACE FUNCTION public.rp_delete_event(p_event_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_deleted_id UUID;
BEGIN
  DELETE FROM public.events
  WHERE UPPER(event_code) = UPPER(TRIM(p_event_code))
  RETURNING id INTO v_deleted_id;

  RETURN jsonb_build_object(
    'ok', v_deleted_id IS NOT NULL,
    'deleted_id', v_deleted_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.rp_update_event_company(
  p_event_code TEXT,
  p_company_name TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_event_id UUID;
BEGIN
  SELECT id INTO v_event_id
  FROM public.events
  WHERE UPPER(event_code) = UPPER(TRIM(p_event_code));

  IF v_event_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Evento não encontrado');
  END IF;

  UPDATE public.event_rounds
  SET company_name = TRIM(p_company_name),
      updated_at = NOW()
  WHERE event_id = v_event_id;

  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.rp_update_participant(
  p_participant_id UUID,
  p_nickname TEXT,
  p_station_code TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.event_participants
  SET nickname = TRIM(p_nickname),
      station_code = TRIM(p_station_code)
  WHERE id = p_participant_id;

  RETURN jsonb_build_object('ok', FOUND);
END;
$$;

CREATE OR REPLACE FUNCTION public.rp_delete_participant(p_participant_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM public.event_participants
  WHERE id = p_participant_id;

  RETURN jsonb_build_object('ok', FOUND);
END;
$$;
