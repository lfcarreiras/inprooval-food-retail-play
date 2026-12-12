-- Migration 007: Trainer Name/Email on Events + Training Evaluations (1-10) + Close & Report

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS trainer_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS trainer_email TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS evaluation_closed BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS evaluation_closed_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS public.training_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  participant_name TEXT NOT NULL DEFAULT 'Anónimo',
  score_dinamica INTEGER NOT NULL CHECK (score_dinamica BETWEEN 1 AND 10),
  score_aplicabilidade INTEGER NOT NULL CHECK (score_aplicabilidade BETWEEN 1 AND 10),
  score_facilitacao INTEGER NOT NULL CHECK (score_facilitacao BETWEEN 1 AND 10),
  score_global INTEGER NOT NULL CHECK (score_global BETWEEN 1 AND 10),
  comment TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.rp_submit_evaluation(
  p_event_code TEXT,
  p_participant_name TEXT,
  p_score_dinamica INTEGER,
  p_score_aplicabilidade INTEGER,
  p_score_facilitacao INTEGER,
  p_score_global INTEGER,
  p_comment TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_event RECORD;
  v_id UUID;
BEGIN
  SELECT id, evaluation_closed INTO v_event
  FROM public.events
  WHERE UPPER(event_code) = UPPER(TRIM(p_event_code));

  IF v_event.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Evento não encontrado');
  END IF;

  IF v_event.evaluation_closed THEN
    RETURN jsonb_build_object('ok', false, 'error', 'A avaliação deste evento já foi encerrada pelo formador.');
  END IF;

  INSERT INTO public.training_evaluations (
    event_id, participant_name, score_dinamica, score_aplicabilidade, score_facilitacao, score_global, comment
  ) VALUES (
    v_event.id,
    COALESCE(NULLIF(TRIM(p_participant_name), ''), 'Anónimo'),
    p_score_dinamica, p_score_aplicabilidade, p_score_facilitacao, p_score_global,
    COALESCE(TRIM(p_comment), '')
  )
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('ok', true, 'id', v_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.rp_get_evaluations(p_event_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_event RECORD;
  v_items JSONB;
BEGIN
  SELECT id, evaluation_closed, trainer_name, trainer_email, client_name
  INTO v_event
  FROM public.events
  WHERE UPPER(event_code) = UPPER(TRIM(p_event_code));

  IF v_event.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'items', '[]'::jsonb, 'closed', false);
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', t.id,
        'participant_name', t.participant_name,
        'score_dinamica', t.score_dinamica,
        'score_aplicabilidade', t.score_aplicabilidade,
        'score_facilitacao', t.score_facilitacao,
        'score_global', t.score_global,
        'comment', t.comment,
        'created_at', t.created_at
      )
      ORDER BY t.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_items
  FROM public.training_evaluations t
  WHERE t.event_id = v_event.id;

  RETURN jsonb_build_object(
    'ok', true,
    'closed', COALESCE(v_event.evaluation_closed, false),
    'trainer_name', COALESCE(v_event.trainer_name, ''),
    'trainer_email', COALESCE(v_event.trainer_email, ''),
    'items', v_items
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.rp_close_evaluation(p_event_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.events
  SET evaluation_closed = TRUE,
      evaluation_closed_at = NOW()
  WHERE UPPER(event_code) = UPPER(TRIM(p_event_code));

  RETURN jsonb_build_object('ok', FOUND);
END;
$$;
