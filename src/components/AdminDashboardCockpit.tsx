"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ShieldCheck,
  Users,
  BarChart3,
  ScrollText,
  Plus,
  RefreshCw,
  Copy,
  Check,
  Lock,
  Unlock,
  Sparkles,
} from "lucide-react";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { AccessRegistry, EventLicenseRecord, LeanLabState } from "@/types/lean-lab";

interface AdminParticipantRow {
  id: string;
  station_code: string;
  nickname: string;
  joined_at: string;
}

interface AdminRoundRow {
  id: string;
  round_number: number;
  scenario: string;
  status: string;
  listas_concluidas: number;
  vendas_reais: number;
  vendas_perdidas: number;
  company_name?: string;
  state_snapshot?: {
    auditLogs?: string[];
    cockpitStats?: { cli1?: { ruturas?: number }; cli2?: { ruturas?: number } };
    mudas?: Record<string, number>;
    voc?: { verde?: number; amarelo?: number; vermelho?: number };
  };
  updated_at: string;
}

interface AdminEventRow {
  id: string;
  event_code: string;
  client_name: string;
  company_name?: string;
  license_type: "workshop" | "trial";
  trial_contact_name?: string;
  trial_contact_email?: string;
  starts_at: string;
  ends_at: string;
  trainer_pin: string;
  participant_pin: string;
  participant_pin_required: boolean;
  active_observers_count: number;
  is_locked: boolean;
  is_active: boolean;
  created_at: string;
  participants: AdminParticipantRow[];
  rounds: AdminRoundRow[];
}

interface AdminDashboardCockpitProps {
  state: LeanLabState;
  onUpdateRegistry: (updater: (prev: AccessRegistry) => AccessRegistry) => void;
}

function toLocalDatetimeInput(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function randomCode(prefix: string, len = 4): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return `${prefix}-${new Date().getFullYear()}-${out}`;
}

function randomPassword(len = 8): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let out = "";
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export function AdminDashboardCockpit({ state, onUpdateRegistry }: AdminDashboardCockpitProps) {
  const [activeTab, setActiveTab] = useState<"licenses" | "users" | "results" | "logs">("licenses");
  const [events, setEvents] = useState<AdminEventRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedEventCode, setSelectedEventCode] = useState<string>("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string>("");

  // Form state for generating Workshop or Trial license
  const [licenseType, setLicenseType] = useState<"workshop" | "trial">("workshop");
  const [clientName, setClientName] = useState("");
  const [trialContactName, setTrialContactName] = useState("");
  const [trialContactEmail, setTrialContactEmail] = useState("");
  const [eventCode, setEventCode] = useState(() => randomCode("INP", 4));
  const [trainerPin, setTrainerPin] = useState(() => randomPassword(8));
  const [participantPinRequired, setParticipantPinRequired] = useState(true);
  const [participantPin, setParticipantPin] = useState(() => randomPassword(8));
  const [validFromStr, setValidFromStr] = useState(() => toLocalDatetimeInput(Date.now()));
  const [validUntilStr, setValidUntilStr] = useState(() =>
    toLocalDatetimeInput(Date.now() + 8 * 3600000)
  );
  const [activeObserversCount, setActiveObserversCount] = useState(5);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data, error } = await supabase.rpc("rp_admin_get_overview");
        if (!error && data && typeof data === "object" && Array.isArray((data as { events?: unknown }).events)) {
          setEvents((data as { events: AdminEventRow[] }).events);
          setLoading(false);
          return;
        }
      } catch {
        // fallback below
      }
    }

    // Fallback to local registry
    setEvents(
      state.registry.events.map((e) => ({
        id: e.id,
        event_code: e.eventCode,
        client_name: e.clientName,
        company_name: state.companyName,
        license_type: e.licenseType || "workshop",
        trial_contact_name: e.trialContactName || "",
        trial_contact_email: e.trialContactEmail || "",
        starts_at: new Date(e.validFrom).toISOString(),
        ends_at: new Date(e.validUntil).toISOString(),
        trainer_pin: e.trainerPin,
        participant_pin: e.participantPin,
        participant_pin_required: e.participantPinRequired,
        active_observers_count: e.activeObserversCount,
        is_locked: e.isLocked,
        is_active: true,
        created_at: new Date(e.validFrom).toISOString(),
        participants: [],
        rounds: [],
      }))
    );
    setLoading(false);
  }, [state.registry.events, state.companyName]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleGenerateAll = (type: "workshop" | "trial") => {
    setLicenseType(type);
    setEventCode(randomCode(type === "trial" ? "TRL" : "INP", 4));
    setTrainerPin(randomPassword(8));
    setParticipantPin(randomPassword(8));
    setParticipantPinRequired(true);
    if (type === "trial") {
      setValidFromStr(toLocalDatetimeInput(Date.now()));
      setValidUntilStr(toLocalDatetimeInput(Date.now() + 7 * 24 * 3600000));
    }
  };

  const handleSaveLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFeedback("");

    const fromTs = new Date(validFromStr).getTime();
    const untilTs = new Date(validUntilStr).getTime();
    if (Number.isNaN(fromTs) || Number.isNaN(untilTs) || untilTs <= fromTs) {
      setFormError("A data/hora de fim deve ser posterior à de início.");
      return;
    }
    if (!eventCode.trim()) {
      setFormError("O código do evento é obrigatório.");
      return;
    }
    if (licenseType === "trial" && (!trialContactName.trim() || !trialContactEmail.trim())) {
      setFormError("Para licenças Trial, preencha o Nome e o Email do contacto.");
      return;
    }

    const cleanCode = eventCode.trim().toUpperCase();
    const cleanClient =
      licenseType === "trial"
        ? trialContactName.trim()
        : clientName.trim() || "Workshop Inprooval";

    setSaving(true);
    try {
      const supabase = getSupabaseClient();
      if (supabase) {
        await supabase.rpc("rp_upsert_event", {
          p_event_code: cleanCode,
          p_client_name: cleanClient,
          p_starts_at: new Date(fromTs).toISOString(),
          p_ends_at: new Date(untilTs).toISOString(),
          p_trainer_pin: trainerPin.trim() || "2026",
          p_participant_pin: participantPin.trim(),
          p_participant_pin_required: participantPinRequired,
          p_active_observers_count: activeObserversCount,
          p_is_locked: false,
          p_license_type: licenseType,
          p_trial_contact_name: trialContactName.trim(),
          p_trial_contact_email: trialContactEmail.trim(),
        });
      }

      const newRec: EventLicenseRecord = {
        id: `evt-${Date.now()}`,
        eventCode: cleanCode,
        clientName: cleanClient,
        validFrom: fromTs,
        validUntil: untilTs,
        isLocked: false,
        trainerPin: trainerPin.trim() || "2026",
        participantPinRequired,
        participantPin: participantPin.trim(),
        activeObserversCount,
        licenseType,
        trialContactName: trialContactName.trim(),
        trialContactEmail: trialContactEmail.trim(),
      };

      onUpdateRegistry((reg) => {
        const idx = reg.events.findIndex((x) => x.eventCode === cleanCode);
        if (idx >= 0) reg.events[idx] = { ...reg.events[idx], ...newRec, id: reg.events[idx].id };
        else reg.events.unshift(newRec);
        return reg;
      });

      setFeedback(`Licença ${cleanCode} (${licenseType === "trial" ? "Trial" : "Workshop"}) gravada e ativa.`);
      await loadOverview();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleLock = async (evt: AdminEventRow) => {
    const nextLocked = !evt.is_locked;
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.rpc("rp_upsert_event", {
        p_event_code: evt.event_code,
        p_client_name: evt.client_name,
        p_starts_at: evt.starts_at,
        p_ends_at: evt.ends_at,
        p_trainer_pin: evt.trainer_pin || "2026",
        p_participant_pin: evt.participant_pin || "",
        p_participant_pin_required: evt.participant_pin_required,
        p_active_observers_count: evt.active_observers_count || 5,
        p_is_locked: nextLocked,
        p_license_type: evt.license_type || "workshop",
        p_trial_contact_name: evt.trial_contact_name || "",
        p_trial_contact_email: evt.trial_contact_email || "",
      });
    }
    onUpdateRegistry((reg) => {
      const target = reg.events.find((x) => x.eventCode === evt.event_code);
      if (target) target.isLocked = nextLocked;
      return reg;
    });
    await loadOverview();
  };

  const totalParticipants = useMemo(
    () => events.reduce((acc, e) => acc + (e.participants?.length || 0), 0),
    [events]
  );
  const totalTrials = useMemo(
    () => events.filter((e) => e.license_type === "trial").length,
    [events]
  );
  const totalRounds = useMemo(
    () => events.reduce((acc, e) => acc + (e.rounds?.length || 0), 0),
    [events]
  );
  const activeCount = useMemo(
    () =>
      events.filter(
        (e) => !e.is_locked && e.is_active && Date.now() <= new Date(e.ends_at).getTime()
      ).length,
    [events]
  );

  const filteredEvents = useMemo(
    () =>
      selectedEventCode === "ALL"
        ? events
        : events.filter((e) => e.event_code === selectedEventCode),
    [events, selectedEventCode]
  );

  const unifiedLogs = useMemo(() => {
    const items: { ts: string; eventCode: string; source: string; msg: string }[] = [];
    filteredEvents.forEach((evt) => {
      (evt.participants || []).forEach((p) => {
        items.push({
          ts: new Date(p.joined_at).toLocaleString("pt-PT"),
          eventCode: evt.event_code,
          source: "Acesso",
          msg: `Participante "${p.nickname}" entrou no posto ${p.station_code}`,
        });
      });
      (evt.rounds || []).forEach((r) => {
        (r.state_snapshot?.auditLogs || []).forEach((line) => {
          items.push({
            ts: new Date(r.updated_at).toLocaleString("pt-PT"),
            eventCode: evt.event_code,
            source: `Ronda ${r.round_number}`,
            msg: line,
          });
        });
      });
    });
    return items;
  }, [filteredEvents]);

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3 border-b border-slate-200 pb-3">
        <div>
          <span className="inline-block px-2.5 py-0.5 bg-slate-900 text-white text-[10px] font-mono font-bold uppercase rounded">
            Cockpit Exclusivo de Administrador
          </span>
          <h1 className="text-2xl md:text-3xl title-editorial text-slate-900 mt-1">
            Gestão de Licenças, Utilizadores &amp; Resultados
          </h1>
          <p className="text-xs text-slate-500">
            Emita licenças Workshop ou Trial com credenciais automáticas, audite participantes e consulte resultados ronda a ronda.
          </p>
        </div>

        <button
          onClick={loadOverview}
          disabled={loading}
          className="touch-btn px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Atualizar Supabase</span>
        </button>
      </div>

      {/* 4 KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="kpi-card p-3.5 border-l-4 border-l-emerald-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Licenças Ativas</div>
          <div className="text-2xl font-mono font-bold text-slate-900 mt-0.5">
            {activeCount} / {events.length}
          </div>
        </div>
        <div className="kpi-card p-3.5 border-l-4 border-l-sky-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Licenças Trial</div>
          <div className="text-2xl font-mono font-bold text-sky-600 mt-0.5">{totalTrials}</div>
        </div>
        <div className="kpi-card p-3.5 border-l-4 border-l-purple-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Utilizadores Registados</div>
          <div className="text-2xl font-mono font-bold text-slate-900 mt-0.5">{totalParticipants}</div>
        </div>
        <div className="kpi-card p-3.5 border-l-4 border-l-amber-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Rondas Registadas</div>
          <div className="text-2xl font-mono font-bold text-slate-900 mt-0.5">{totalRounds}</div>
        </div>
      </div>

      {/* Navegação de Separadores */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 text-xs font-mono font-bold">
          {[
            { id: "licenses", label: "Licenças & Gerador", icon: ShieldCheck },
            { id: "users", label: "Utilizadores por Licença", icon: Users },
            { id: "results", label: "Resultados (Ronda a Ronda)", icon: BarChart3 },
            { id: "logs", label: "Registo de Logs", icon: ScrollText },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`px-3.5 py-2 rounded-lg border flex items-center gap-1.5 transition ${
                  activeTab === t.id
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab !== "licenses" && (
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="text-slate-500 font-bold uppercase text-[10px]">Filtrar Evento:</span>
            <select
              value={selectedEventCode}
              onChange={(e) => setSelectedEventCode(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 font-bold text-slate-800"
            >
              <option value="ALL">Todas as Licenças ({events.length})</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.event_code}>
                  {ev.event_code} — {ev.client_name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* TAB 1: LICENÇAS & GERADOR */}
      {activeTab === "licenses" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* Gerador de Evento / Trial */}
          <form onSubmit={handleSaveLicense} className="xl:col-span-5 kpi-card p-4 space-y-3 text-xs font-mono">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-sm font-sans font-semibold text-slate-900 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-sky-600" />
                <span>Gerar Nova Licença</span>
              </h2>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => handleGenerateAll("workshop")}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold ${
                    licenseType === "workshop" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  Workshop
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerateAll("trial")}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold ${
                    licenseType === "trial" ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  Licença Trial
                </button>
              </div>
            </div>

            {licenseType === "workshop" ? (
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  Cliente / Ação de Formação
                </label>
                <input
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-sans text-slate-900"
                  required
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-2.5 bg-sky-50/70 border border-sky-200 rounded-xl">
                <div>
                  <label className="block text-[10px] font-bold text-sky-900 uppercase mb-1">
                    Nome do Contacto Trial
                  </label>
                  <input
                    value={trialContactName}
                    onChange={(e) => setTrialContactName(e.target.value)}
                    className="w-full bg-white border border-sky-200 rounded-lg px-2.5 py-1.5 font-sans text-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-sky-900 uppercase mb-1">
                    Email do Contacto Trial
                  </label>
                  <input
                    type="email"
                    value={trialContactEmail}
                    onChange={(e) => setTrialContactEmail(e.target.value)}
                    className="w-full bg-white border border-sky-200 rounded-lg px-2.5 py-1.5 font-sans text-slate-900"
                    required
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Código do Evento (Gerado Automaticamente)
              </label>
              <div className="flex gap-2">
                <input
                  value={eventCode}
                  onChange={(e) => setEventCode(e.target.value.toUpperCase())}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-bold uppercase text-slate-900"
                  required
                />
                <button
                  type="button"
                  onClick={() => setEventCode(randomCode(licenseType === "trial" ? "TRL" : "INP", 4))}
                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg font-bold flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                  <span>Gerar</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  Password Formador
                </label>
                <div className="flex gap-1.5">
                  <input
                    value={trainerPin}
                    onChange={(e) => setTrainerPin(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-bold text-slate-900"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setTrainerPin(randomPassword(8))}
                    className="px-2 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg font-bold"
                  >
                    Gerar
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  Password Participantes
                </label>
                <div className="flex gap-1.5">
                  <input
                    value={participantPin}
                    onChange={(e) => setParticipantPin(e.target.value)}
                    disabled={!participantPinRequired}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setParticipantPinRequired(true);
                      setParticipantPin(randomPassword(8));
                    }}
                    className="px-2 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg font-bold"
                  >
                    Gerar
                  </button>
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={participantPinRequired}
                onChange={(e) => setParticipantPinRequired(e.target.checked)}
              />
              <span>Exigir password aos participantes na entrada</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  Início da Licença
                </label>
                <input
                  type="datetime-local"
                  value={validFromStr}
                  onChange={(e) => setValidFromStr(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  Fim da Licença
                </label>
                <input
                  type="datetime-local"
                  value={validUntilStr}
                  onChange={(e) => setValidUntilStr(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Observadores Ativos (1 a 5)
              </label>
              <select
                value={activeObserversCount}
                onChange={(e) => setActiveObserversCount(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-bold"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "Observador" : "Observadores"}
                  </option>
                ))}
              </select>
            </div>

            {formError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 rounded-lg">{formError}</div>
            )}
            {feedback && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg">{feedback}</div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="touch-btn w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl font-bold uppercase tracking-wider"
            >
              {saving ? "A gravar no Supabase..." : "Criar / Ativar Licença"}
            </button>
          </form>

          {/* Tabela de Licenças Atribuídas */}
          <div className="xl:col-span-7 kpi-card p-4 space-y-3 overflow-x-auto">
            <h2 className="text-sm font-semibold text-slate-900">Licenças Atribuídas ({events.length})</h2>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
                  <th className="py-2 pr-3">Evento / Tipo</th>
                  <th className="py-2 pr-3">Cliente / Contacto</th>
                  <th className="py-2 pr-3">Credenciais</th>
                  <th className="py-2 pr-3">Validade</th>
                  <th className="py-2 pr-3">Estado</th>
                  <th className="py-2 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((evt) => {
                  const expired = Date.now() > new Date(evt.ends_at).getTime();
                  const statusLabel = evt.is_locked
                    ? "Bloqueada"
                    : expired
                    ? "Expirada"
                    : "Ativa";
                  const statusCls = evt.is_locked
                    ? "bg-red-100 text-red-700"
                    : expired
                    ? "bg-amber-100 text-amber-800"
                    : "bg-emerald-100 text-emerald-700";

                  return (
                    <tr key={evt.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3 font-mono">
                        <div className="font-bold text-slate-900">{evt.event_code}</div>
                        <span
                          className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                            evt.license_type === "trial"
                              ? "bg-sky-100 text-sky-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {evt.license_type === "trial" ? "Trial" : "Workshop"}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold text-slate-900">{evt.client_name}</div>
                        {evt.trial_contact_email && (
                          <div className="text-[11px] font-mono text-slate-500">{evt.trial_contact_email}</div>
                        )}
                        <div className="text-[10px] font-mono text-slate-400">
                          {evt.participants?.length || 0} utilizador(es)
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[11px] space-y-1">
                        <div className="flex items-center gap-1">
                          <span className="text-slate-500">Formador:</span>
                          <span className="font-bold text-slate-900">{evt.trainer_pin}</span>
                          <button
                            onClick={() => handleCopy(`tr-${evt.id}`, evt.trainer_pin)}
                            className="text-slate-400 hover:text-sky-600"
                            title="Copiar password formador"
                          >
                            {copiedId === `tr-${evt.id}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          </button>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-slate-500">Partic.:</span>
                          <span className="font-bold text-slate-900">
                            {evt.participant_pin_required ? evt.participant_pin || "—" : "Sem PIN"}
                          </span>
                          {evt.participant_pin_required && evt.participant_pin && (
                            <button
                              onClick={() => handleCopy(`pt-${evt.id}`, evt.participant_pin)}
                              className="text-slate-400 hover:text-sky-600"
                              title="Copiar password participantes"
                            >
                              {copiedId === `pt-${evt.id}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[10px] text-slate-600">
                        <div>Início: {new Date(evt.starts_at).toLocaleString("pt-PT")}</div>
                        <div>Fim: {new Date(evt.ends_at).toLocaleString("pt-PT")}</div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${statusCls}`}>
                          {statusLabel}
                        </span>
                      </td>
                      <td className="py-2.5 text-right space-x-1">
                        <button
                          onClick={() => handleToggleLock(evt)}
                          className="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 text-[11px] font-mono font-bold inline-flex items-center gap-1"
                        >
                          {evt.is_locked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                          <span>{evt.is_locked ? "Reativar" : "Bloquear"}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: UTILIZADORES POR LICENÇA */}
      {activeTab === "users" && (
        <div className="kpi-card p-4 space-y-3 overflow-x-auto">
          <h2 className="text-sm font-semibold text-slate-900">Utilizadores Atribuídos por Licença</h2>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
                <th className="py-2 pr-3">Evento</th>
                <th className="py-2 pr-3">Tipo</th>
                <th className="py-2 pr-3">Nickname / Utilizador</th>
                <th className="py-2 pr-3">Posto Atribuído</th>
                <th className="py-2">Data / Hora de Entrada</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEvents.flatMap((evt) =>
                (evt.participants || []).length === 0 ? (
                  <tr key={`${evt.id}-empty`}>
                    <td className="py-2.5 pr-3 font-mono font-bold">{evt.event_code}</td>
                    <td className="py-2.5 pr-3 font-mono text-slate-500">{evt.license_type}</td>
                    <td colSpan={3} className="py-2.5 text-slate-400 italic">
                      Nenhum participante registado até ao momento neste evento.
                    </td>
                  </tr>
                ) : (
                  evt.participants.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3 font-mono font-bold text-slate-900">{evt.event_code}</td>
                      <td className="py-2.5 pr-3 font-mono text-[11px] uppercase text-slate-500">{evt.license_type}</td>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">{p.nickname}</td>
                      <td className="py-2.5 pr-3 font-mono text-sky-700">{p.station_code}</td>
                      <td className="py-2.5 font-mono text-slate-500">
                        {new Date(p.joined_at).toLocaleString("pt-PT")}
                      </td>
                    </tr>
                  ))
                )
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: RESULTADOS RONDA A RONDA */}
      {activeTab === "results" && (
        <div className="space-y-4">
          {filteredEvents.map((evt) => (
            <div key={evt.id} className="kpi-card p-4 space-y-3">
              <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-100 pb-2">
                <div>
                  <span className="font-mono font-bold text-sm text-slate-900">{evt.event_code}</span>
                  <span className="text-xs text-slate-500 ml-2">— {evt.client_name}</span>
                </div>
                <span className="text-[11px] font-mono text-slate-500">
                  {evt.rounds?.length || 0} ronda(s) registada(s)
                </span>
              </div>

              {(evt.rounds || []).length === 0 ? (
                <p className="text-xs text-slate-400 italic">Sem rondas executadas ainda para esta licença.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {evt.rounds.map((r) => {
                    const mudasTotal = r.state_snapshot?.mudas
                      ? Object.values(r.state_snapshot.mudas).reduce((a, b) => a + b, 0)
                      : 0;
                    const faltas =
                      (r.state_snapshot?.cockpitStats?.cli1?.ruturas || 0) +
                      (r.state_snapshot?.cockpitStats?.cli2?.ruturas || 0);
                    return (
                      <div key={r.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                        <div className="flex justify-between items-center">
                          <span className="px-2 py-0.5 bg-slate-900 text-white rounded font-mono font-bold text-[11px]">
                            RONDA {r.round_number}
                          </span>
                          <span className="text-[11px] font-mono text-slate-500">
                            Cenário: {r.scenario} · {r.company_name || "Sem empresa definida"}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono">
                          <div className="p-2 bg-white rounded border border-slate-200">
                            <div className="text-[10px] text-slate-400">Vendas</div>
                            <div className="font-bold text-emerald-700">{Number(r.vendas_reais).toLocaleString("pt-PT")} €</div>
                          </div>
                          <div className="p-2 bg-white rounded border border-slate-200">
                            <div className="text-[10px] text-slate-400">Perdidas</div>
                            <div className="font-bold text-red-600">{Number(r.vendas_perdidas).toLocaleString("pt-PT")} €</div>
                          </div>
                          <div className="p-2 bg-white rounded border border-slate-200">
                            <div className="text-[10px] text-slate-400">Listas</div>
                            <div className="font-bold text-slate-900">{r.listas_concluidas} / 20</div>
                          </div>
                          <div className="p-2 bg-white rounded border border-slate-200">
                            <div className="text-[10px] text-slate-400">Desperdícios</div>
                            <div className="font-bold text-amber-700">{mudasTotal} ({faltas} faltas)</div>
                          </div>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          Atualizado: {new Date(r.updated_at).toLocaleString("pt-PT")}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: REGISTO DE LOGS */}
      {activeTab === "logs" && (
        <div className="kpi-card p-4 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Registo Global de Logs ({unifiedLogs.length})
          </h2>
          {unifiedLogs.length === 0 ? (
            <p className="text-xs text-slate-400 italic">Sem logs registados para o filtro selecionado.</p>
          ) : (
            <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100 text-xs font-mono">
              {unifiedLogs.map((l, idx) => (
                <div key={idx} className="py-2 flex flex-wrap items-center gap-2">
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">
                    {l.eventCode}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-sky-50 text-sky-700 font-bold">
                    {l.source}
                  </span>
                  <span className="text-slate-400 text-[11px]">{l.ts}</span>
                  <span className="text-slate-800">{l.msg}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
