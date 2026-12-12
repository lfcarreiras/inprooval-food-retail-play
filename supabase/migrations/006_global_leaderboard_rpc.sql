-- Migration 006: Anonymized Global Leaderboard RPC (exposes only fictitious company_name, never real client_name)

CREATE OR REPLACE FUNCTION public.rp_get_global_leaderboard()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_rows JSONB;
BEGIN
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'session_key', md5(r.event_id::text),
        'company_name', COALESCE(NULLIF(TRIM(r.company_name), ''), 'Equipa Anónima'),
        'round_number', r.round_number,
        'scenario', r.scenario,
        'listas_concluidas', r.listas_concluidas,
        'vendas_reais', r.vendas_reais,
        'vendas_perdidas', r.vendas_perdidas,
        'voc', r.state_snapshot->'voc',
        'mudas', r.state_snapshot->'mudas',
        'cockpitStats', r.state_snapshot->'cockpitStats',
        'updated_at', r.updated_at
      )
      ORDER BY r.vendas_reais DESC, r.listas_concluidas DESC
    ),
    '[]'::jsonb
  )
  INTO v_rows
  FROM public.event_rounds r
  JOIN public.events e ON e.id = r.event_id
  WHERE e.is_active = TRUE
    AND (r.listas_concluidas > 0 OR r.vendas_reais > 0);

  RETURN jsonb_build_object('entries', v_rows);
END;
$$;
