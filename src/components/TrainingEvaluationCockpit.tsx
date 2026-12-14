"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Star,
  QrCode,
  CheckCircle2,
  Lock,
  Mail,
  Send,
  Copy,
  Check,
  BarChart3,
  Printer,
  Unlock,
} from "lucide-react";
import { LeanLabState } from "@/types/lean-lab";

interface EvaluationRow {
  id: string;
  participant_name: string;
  score_dinamica: number;
  score_aplicabilidade: number;
  score_facilitacao: number;
  score_global: number;
  comment: string;
  created_at: string;
}

function ScoreSelector({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-800">{label}</span>
        <span className="font-mono font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded">
          {value} / 10
        </span>
      </div>
      <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => {
          const active = n === value;
          return (
            <button
              key={n}
              type="button"
              disabled={disabled}
              onClick={() => onChange(n)}
              className={`py-2 rounded-lg font-mono text-xs font-bold border transition-all ${
                active
                  ? "bg-slate-900 text-white border-slate-900 shadow-sm scale-105"
                  : n <= 4
                  ? "bg-white hover:bg-red-50 text-slate-600 border-slate-200"
                  : n <= 7
                  ? "bg-white hover:bg-amber-50 text-slate-700 border-slate-200"
                  : "bg-white hover:bg-emerald-50 text-slate-800 border-slate-200"
              } disabled:opacity-50`}
            >
              {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function TrainingEvaluationCockpit({
  state,
  overrideEventCode,
  isPublicQrMode,
}: {
  state: LeanLabState;
  overrideEventCode?: string;
  isPublicQrMode?: boolean;
}) {
  const eventCode = (overrideEventCode || state.session.eventCode || "INP-2026-DEMO").toUpperCase();
  const isStaff = !isPublicQrMode && (state.session.role === "admin" || state.session.role === "trainer");

  const activeEvt = state.registry.events.find(
    (e) => e.eventCode.toUpperCase() === eventCode
  );

  const [evaluations, setEvaluations] = useState<EvaluationRow[]>([]);
  const [closed, setClosed] = useState(false);
  const [trainerName, setTrainerName] = useState(activeEvt?.trainerName || "");
  const [trainerEmail, setTrainerEmail] = useState(activeEvt?.trainerEmail || "");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [evalUrl, setEvalUrl] = useState("");
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Form state
  const [participantName, setParticipantName] = useState(
    isPublicQrMode ? "" : state.session.userName || ""
  );
  const [dinamica, setDinamica] = useState(9);
  const [aplicabilidade, setAplicabilidade] = useState(9);
  const [facilitacao, setFacilitacao] = useState(10);
  const [globalScore, setGlobalScore] = useState(9);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const [clientIp, setClientIp] = useState("");
  const [feedback, setFeedback] = useState("");
  const [mailtoFallback, setMailtoFallback] = useState("");

  const localKey = `inprooval_eval_${eventCode}`;
  const localClosedKey = `inprooval_eval_closed_${eventCode}`;
  const localIpSubmittedKey = `inprooval_eval_submitted_${eventCode}`;

  const loadEvaluations = useCallback(async () => {
    try {
      const res = await fetch(`/api/evaluations?eventCode=${encodeURIComponent(eventCode)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const d = (await res.json()) as {
          ok?: boolean;
          items?: EvaluationRow[];
          closed?: boolean;
          already_submitted?: boolean;
          client_ip?: string;
          trainer_name?: string;
          trainer_email?: string;
        };
        if (d.ok) {
          setEvaluations(d.items || []);
          setClosed(Boolean(d.closed));
          if (d.client_ip) setClientIp(d.client_ip);
          if (d.already_submitted) setAlreadySubmitted(true);
          if (d.trainer_name) setTrainerName(d.trainer_name);
          if (d.trainer_email) setTrainerEmail(d.trainer_email);
          return;
        }
      }
    } catch {
      // fallback to localStorage
    }

    try {
      const raw = localStorage.getItem(localKey);
      if (raw) setEvaluations(JSON.parse(raw));
      setClosed(localStorage.getItem(localClosedKey) === "1");
      if (localStorage.getItem(localIpSubmittedKey) === "1") setAlreadySubmitted(true);
    } catch {
      // ignore
    }
  }, [eventCode, localKey, localClosedKey, localIpSubmittedKey]);

  useEffect(() => {
    loadEvaluations();
    const timer = setInterval(loadEvaluations, 5000);
    return () => clearInterval(timer);
  }, [loadEvaluations]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}${window.location.pathname}?avaliar=${encodeURIComponent(eventCode)}`;
    setEvalUrl(url);
    QRCode.toDataURL(url, { width: 220, margin: 1, color: { dark: "#0f172a", light: "#ffffff" } })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [eventCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (closed || alreadySubmitted) return;
    setSubmitting(true);
    setFeedback("");

    try {
      const cleanName = participantName.trim() || "Anónimo";
      let savedRemote = false;
      try {
        const res = await fetch("/api/evaluations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "submit",
            eventCode,
            participantName: cleanName,
            dinamica,
            aplicabilidade,
            facilitacao,
            globalScore,
            comment: comment.trim(),
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          already_submitted?: boolean;
          client_ip?: string;
          error?: string;
        };
        if (data.client_ip) setClientIp(data.client_ip);
        if (data.ok) {
          savedRemote = true;
        } else if (data.already_submitted) {
          setAlreadySubmitted(true);
          setFeedback(data.error || "Já submeteu uma avaliação para este evento a partir deste IP.");
          setSubmitting(false);
          return;
        } else if (data.error) {
          setFeedback(data.error);
          setSubmitting(false);
          return;
        }
      } catch {
        // fallback below
      }

      if (!savedRemote) {
        const newRow: EvaluationRow = {
          id: `eval-${Date.now()}`,
          participant_name: cleanName,
          score_dinamica: dinamica,
          score_aplicabilidade: aplicabilidade,
          score_facilitacao: facilitacao,
          score_global: globalScore,
          comment: comment.trim(),
          created_at: new Date().toISOString(),
        };
        const next = [newRow, ...evaluations];
        setEvaluations(next);
        try {
          localStorage.setItem(localKey, JSON.stringify(next));
          localStorage.setItem(localIpSubmittedKey, "1");
        } catch {
          // ignore
        }
      } else {
        await loadEvaluations();
      }

      setSubmitted(true);
      setAlreadySubmitted(true);
      setComment("");
      setFeedback("Obrigado! A sua avaliação foi registada com sucesso.");
    } finally {
      setSubmitting(false);
    }
  };

  const stats = useMemo(() => {
    const n = evaluations.length;
    if (n === 0) {
      return { n: 0, global: "0.0", dinamica: "0.0", aplicabilidade: "0.0", facilitacao: "0.0" };
    }
    const avg = (fn: (e: EvaluationRow) => number) =>
      (evaluations.reduce((acc, e) => acc + fn(e), 0) / n).toFixed(1);
    return {
      n,
      global: avg((e) => e.score_global),
      dinamica: avg((e) => e.score_dinamica),
      aplicabilidade: avg((e) => e.score_aplicabilidade),
      facilitacao: avg((e) => e.score_facilitacao),
    };
  }, [evaluations]);

  const handleCloseAndSendReport = async () => {
    if (!window.confirm(`Encerrar a avaliação do evento ${eventCode} e enviar o relatório consolidado para ${trainerEmail || "o formador"}?`)) {
      return;
    }

    try {
      await fetch("/api/evaluations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "close", eventCode }),
      });
    } catch {
      // ignore
    }
    try {
      localStorage.setItem(localClosedKey, "1");
    } catch {
      // ignore
    }
    setClosed(true);

    // Send automatic email report to trainer
    try {
      const res = await fetch("/api/send-evaluation-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trainerName: trainerName || activeEvt?.trainerName || "Formador",
          trainerEmail: trainerEmail || activeEvt?.trainerEmail || "",
          eventCode,
          clientName: activeEvt?.clientName || state.session.clientName,
          totalResponses: stats.n,
          avgGlobal: stats.global,
          avgDinamica: stats.dinamica,
          avgAplicabilidade: stats.aplicabilidade,
          avgFacilitacao: stats.facilitacao,
          comments: evaluations.map((e) => ({
            participant_name: e.participant_name,
            score_global: e.score_global,
            comment: e.comment,
          })),
        }),
      });
      const json = await res.json();
      if (json.sentVia === "resend") {
        setFeedback(`Avaliação encerrada! Relatório enviado automaticamente para ${trainerEmail}.`);
      } else if (json.mailtoUrl) {
        setMailtoFallback(json.mailtoUrl);
        setFeedback("Avaliação encerrada! Clique abaixo para abrir/enviar o relatório por email ao formador.");
      } else {
        setFeedback("Avaliação encerrada e relatório consolidado gerado abaixo.");
      }
    } catch {
      setFeedback("Avaliação encerrada e relatório consolidado gerado abaixo.");
    }
  };

  const handleReopenEvaluations = async () => {
    try {
      await fetch("/api/evaluations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reopen", eventCode }),
      });
    } catch {
      // ignore
    }
    try {
      localStorage.removeItem(localClosedKey);
    } catch {
      // ignore
    }
    setClosed(false);
    setMailtoFallback("");
    setFeedback("Avaliações reabertas! Os participantes já podem submeter respostas.");
    await loadEvaluations();
  };

  return (
    <section data-component="Avaliação da Formação" className="max-w-5xl mx-auto space-y-4">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold text-sky-600 uppercase tracking-wider">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            <span>Avaliação da Formação · Evento {eventCode}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-heading font-bold text-slate-900 tracking-tight">
            {closed ? "Avaliação Encerrada — Relatório Final" : "Como avalia este Workshop?"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Classifique de 1 a 10 cada dimensão da sessão. A sua opinião ajuda-nos a melhorar continuamente.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`px-3 py-1.5 rounded-full text-xs font-mono font-bold ${
              closed ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"
            }`}
          >
            {closed ? "Avaliação Fechada" : "Aberta a Respostas"}
          </span>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex flex-wrap items-center justify-between gap-2">
          <span>{feedback}</span>
          {mailtoFallback && (
            <a
              href={mailtoFallback}
              className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-mono font-bold inline-flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Enviar Email ao Formador</span>
            </a>
          )}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left: 1-10 Rating Form (or confirmation) */}
        <div className="lg:col-span-7 kpi-card p-5 space-y-4">
          {closed ? (
            <div className="py-8 text-center space-y-2">
              <Lock className="w-8 h-8 mx-auto text-slate-400" />
              <h2 className="text-base font-bold text-slate-900">Avaliação encerrada pelo Formador</h2>
              <p className="text-xs text-slate-500">
                Todas as respostas foram consolidadas no relatório de avaliação deste evento.
              </p>
            </div>
          ) : submitted || alreadySubmitted ? (
            <div className="py-8 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-600" />
              <h2 className="text-lg font-bold text-slate-900">Avaliação registada!</h2>
              <p className="text-xs text-slate-500">
                Muito obrigado pela sua participação no Supermarket Play. Apenas é permitida uma avaliação por pessoa/endereço IP.
              </p>
              {clientIp && (
                <div className="inline-block px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-mono text-slate-600">
                  Identificador IP: {clientIp}
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">
                  O seu Nome / Nickname (Opcional)
                </label>
                <input
                  type="text"
                  value={participantName}
                  onChange={(e) => setParticipantName(e.target.value)}
                  placeholder="Ex: Ana Silva (ou deixe em branco para anónimo)"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <ScoreSelector
                label="1. Dinâmica & Clareza Prática do Jogo"
                value={dinamica}
                onChange={setDinamica}
              />
              <ScoreSelector
                label="2. Aplicabilidade ao Trabalho Real"
                value={aplicabilidade}
                onChange={setAplicabilidade}
              />
              <ScoreSelector
                label="3. Qualidade da Facilitação / Formador"
                value={facilitacao}
                onChange={setFacilitacao}
              />
              <ScoreSelector
                label="4. Avaliação Global da Formação"
                value={globalScore}
                onChange={setGlobalScore}
              />

              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">
                  Comentário ou Principal Aprendizagem (Opcional)
                </label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="O que mais destacou nesta sessão?"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="touch-btn w-full py-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? "A enviar..." : "Submeter Avaliação"}</span>
              </button>
            </form>
          )}
        </div>

        {/* Right: QR Code for Participants + Trainer Close & Report */}
        <div className="lg:col-span-5 space-y-4">
          {!isPublicQrMode && (
            <div className="kpi-card p-5 space-y-3 text-center">
              <div className="flex items-center justify-center gap-2 text-xs font-mono font-bold text-slate-700 uppercase">
                <QrCode className="w-4 h-4 text-sky-600" />
                <span>QR Code de Avaliação (Participantes)</span>
              </div>
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt={`QR Code Avaliação ${eventCode}`}
                  className="mx-auto rounded-xl border border-slate-200 p-2 bg-white w-44 h-44"
                />
              )}
              <p className="text-[11px] text-slate-500">
                Os participantes podem ler este QR Code no telemóvel para avaliar diretamente de 1 a 10.
              </p>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(evalUrl).catch(() => {});
                  setCopiedUrl(true);
                  setTimeout(() => setCopiedUrl(false), 1800);
                }}
                className="w-full py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-mono font-bold text-slate-700 inline-flex items-center justify-center gap-1.5"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? "Link copiado!" : "Copiar Link Direto de Avaliação"}</span>
              </button>
            </div>
          )}

          {isStaff && (
            <div className="kpi-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-emerald-600" />
                  <span>Relatório Consolidado ({stats.n} resp.)</span>
                </h2>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="no-print px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-mono font-bold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1"
                >
                  <Printer className="w-3 h-3" />
                  <span>PDF</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                <div className="p-2.5 rounded-xl bg-slate-900 text-white col-span-2 flex items-center justify-between">
                  <span className="text-[11px] text-slate-300">Média Global</span>
                  <span className="text-lg font-bold text-emerald-400">{stats.global} / 10</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-[10px] text-slate-400">Dinâmica</div>
                  <div className="font-bold text-slate-900">{stats.dinamica} / 10</div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-[10px] text-slate-400">Aplicabilidade</div>
                  <div className="font-bold text-slate-900">{stats.aplicabilidade} / 10</div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 col-span-2 flex justify-between">
                  <span className="text-[10px] text-slate-400">Facilitação</span>
                  <span className="font-bold text-slate-900">{stats.facilitacao} / 10</span>
                </div>
              </div>

              {evaluations.length > 0 && (
                <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 text-xs pt-1">
                  {evaluations.map((ev) => (
                    <div key={ev.id} className="py-1.5">
                      <div className="flex justify-between font-mono text-[11px]">
                        <span className="font-bold text-slate-800">{ev.participant_name}</span>
                        <span className="text-sky-700 font-bold">{ev.score_global}/10</span>
                      </div>
                      {ev.comment && <p className="text-slate-500 text-[11px] mt-0.5">{ev.comment}</p>}
                    </div>
                  ))}
                </div>
              )}

              {!closed ? (
                <button
                  type="button"
                  onClick={handleCloseAndSendReport}
                  className="no-print w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Fechar Avaliação &amp; Enviar Relatório</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleReopenEvaluations}
                  className="no-print w-full py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-mono font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>Reabrir Avaliações</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
