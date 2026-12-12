"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { PostoId } from "@/types/lean-lab";
import { POSTOS_OPTIONS } from "@/data/catalog";
import { useLeanLabEngine } from "@/hooks/useLeanLabEngine";
import { HeaderBar } from "@/components/HeaderBar";
import { LoginScreen } from "@/components/LoginScreen";
import { ControlTower } from "@/components/ControlTower";
import { AdminDashboardCockpit } from "@/components/AdminDashboardCockpit";
import {
  ClienteCockpit,
  LojaCockpit,
  CafetariaCockpit,
  PizzariaCockpit,
  ArmazemCockpit,
  EntrepostoCockpit,
  AdminCockpit,
  FabricaCockpit,
  ObservadorCockpit,
} from "@/components/StationCockpits";
import { LicenseModals } from "@/components/LicenseModals";
import { MockupReviewOverlay } from "@/components/MockupReviewOverlay";
import { StationAlertsBanner } from "@/components/NotificationCenter";
import {
  OnboardingCockpit,
  OnboardingStationId,
  mapPostoToOnboarding,
} from "@/components/OnboardingCockpit";
import { FirstTimeStationGuide } from "@/components/FirstTimeStationGuide";
import { GlobalRankingCockpit } from "@/components/GlobalRankingCockpit";
import { TrainingEvaluationCockpit } from "@/components/TrainingEvaluationCockpit";

export function SupermarketPlayApp() {
  const { state, actions } = useLeanLabEngine();
  const [licenseOpen, setLicenseOpen] = useState(false);
  const [onboardingOverlay, setOnboardingOverlay] = useState(false);
  const [rankingOverlay, setRankingOverlay] = useState(false);
  const [evaluationOverlay, setEvaluationOverlay] = useState(false);
  const [tourTriggerCount, setTourTriggerCount] = useState(0);
  const [qrEvalCode, setQrEvalCode] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const avaliar = params.get("avaliar");
    if (avaliar) setQrEvalCode(avaliar.trim().toUpperCase());
  }, []);

  const mapOnboardingToPosto = (id: OnboardingStationId): PostoId => {
    if (id === "clientes") return "cliente_1";
    if (id === "observadores") return "observador_1";
    return id;
  };

  const activeStationLabel =
    POSTOS_OPTIONS.find((o) => o.value === state.session.assignedPosto)?.short || "Torre de Controlo";

  if (qrEvalCode) {
    return (
      <div className="min-h-screen bg-slate-50 py-6 px-4">
        <TrainingEvaluationCockpit
          state={state}
          overrideEventCode={qrEvalCode}
          isPublicQrMode={true}
        />
      </div>
    );
  }

  if (!state.session.isAuthenticated) {
    return (
      <LoginScreen
        state={state}
        onLoginAdmin={actions.loginAsAdmin}
        onLoginTrainer={actions.loginAsTrainer}
        onLoginParticipant={actions.loginAsParticipant}
      />
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <HeaderBar
        state={state}
        onSwitchPosto={(p) => {
          setOnboardingOverlay(false);
          setRankingOverlay(false);
          setEvaluationOverlay(false);
          setTourTriggerCount(0);
          actions.switchPosto(p);
        }}
        onOpenLicense={() => {
          if (state.session.role === "admin") setLicenseOpen(true);
        }}
        onToggleOnboarding={() => {
          setRankingOverlay(false);
          setEvaluationOverlay(false);
          if (state.session.assignedPosto === "onboarding") {
            actions.switchPosto("facilitador");
          } else {
            setOnboardingOverlay((prev) => !prev);
          }
        }}
        onToggleRanking={() => {
          setOnboardingOverlay(false);
          setEvaluationOverlay(false);
          if (state.session.assignedPosto === "ranking_global") {
            actions.switchPosto("facilitador");
          } else {
            setRankingOverlay((prev) => !prev);
          }
        }}
        onToggleEvaluation={() => {
          setOnboardingOverlay(false);
          setRankingOverlay(false);
          if (state.session.assignedPosto === "avaliacao") {
            actions.switchPosto("facilitador");
          } else {
            setEvaluationOverlay((prev) => !prev);
          }
        }}
        onStartTour={() => setTourTriggerCount((c) => c + 1)}
        onboardingOpen={onboardingOverlay}
        rankingOpen={rankingOverlay}
        evaluationOpen={evaluationOverlay}
        onLogout={actions.logout}
      />

      {state.alarmActive && (
        <div className="bg-red-600 text-white px-4 py-2 text-center text-xs font-mono font-bold tracking-wider uppercase flex items-center justify-center gap-3 animate-pulse">
          <AlertCircle className="w-4 h-4" />
          <span>{state.alarmMessage}</span>
          <button onClick={actions.dismissAlarm} className="underline ml-4 text-[10px]">
            Silenciar
          </button>
        </div>
      )}

      <MockupReviewOverlay activeStationLabel={activeStationLabel} />

      <main className="flex-1 px-3 py-2.5 sm:px-4 sm:py-3 md:px-6 md:py-4 max-w-[1920px] mx-auto w-full">
        {(evaluationOverlay || state.session.assignedPosto === "avaliacao") ? (
          <div className="space-y-3">
            {evaluationOverlay && state.session.assignedPosto !== "avaliacao" && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setEvaluationOverlay(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-mono font-bold hover:bg-slate-800 transition-colors"
                >
                  ← Voltar ao Cockpit ({activeStationLabel})
                </button>
              </div>
            )}
            <TrainingEvaluationCockpit state={state} />
          </div>
        ) : (rankingOverlay || state.session.assignedPosto === "ranking_global") ? (
          <div className="space-y-3">
            {rankingOverlay && state.session.assignedPosto !== "ranking_global" && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setRankingOverlay(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-mono font-bold hover:bg-slate-800 transition-colors"
                >
                  ← Voltar ao Cockpit ({activeStationLabel})
                </button>
              </div>
            )}
            <GlobalRankingCockpit state={state} />
          </div>
        ) : (onboardingOverlay || state.session.assignedPosto === "onboarding") ? (
          <div className="space-y-3">
            {onboardingOverlay && state.session.assignedPosto !== "onboarding" && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setOnboardingOverlay(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-mono font-bold hover:bg-slate-800 transition-colors"
                >
                  ← Voltar ao Cockpit ({activeStationLabel})
                </button>
              </div>
            )}
            <OnboardingCockpit
              initialStation={mapPostoToOnboarding(state.session.assignedPosto)}
              onEnterStation={
                state.session.role === "admin" || state.session.role === "trainer"
                  ? (stId) => {
                      setOnboardingOverlay(false);
                      actions.switchPosto(mapOnboardingToPosto(stId));
                    }
                  : () => setOnboardingOverlay(false)
              }
            />
          </div>
        ) : (
          <>
            <StationAlertsBanner
              activePosto={state.session.assignedPosto}
              notifications={state.notifications}
              onDismiss={actions.dismissNotification}
            />

        {state.session.assignedPosto === "gestao_licencas" &&
          state.session.role === "admin" && (
            <AdminDashboardCockpit
              state={state}
              onUpdateRegistry={actions.updateRegistry}
              onSetCompanyName={actions.setCompanyName}
            />
          )}
        {state.session.assignedPosto === "facilitador" &&
          (state.session.role === "admin" || state.session.role === "trainer") && (
            <ControlTower
              state={state}
              actions={{
                ...actions,
                openLicenseModal: () => {
                  if (state.session.role === "admin") setLicenseOpen(true);
                },
              }}
            />
          )}
        {state.session.assignedPosto === "cliente_1" && (
          <ClienteCockpit cliNum={1} state={state} actions={actions} />
        )}
        {state.session.assignedPosto === "cliente_2" && (
          <ClienteCockpit cliNum={2} state={state} actions={actions} />
        )}
        {state.session.assignedPosto === "loja" && (
          <LojaCockpit state={state} actions={actions} />
        )}
        {state.session.assignedPosto === "cafetaria" && (
          <CafetariaCockpit state={state} actions={actions} />
        )}
        {state.session.assignedPosto === "pizzaria" && (
          <PizzariaCockpit state={state} actions={actions} />
        )}
        {state.session.assignedPosto === "armazem" && (
          <ArmazemCockpit state={state} actions={actions} />
        )}
        {state.session.assignedPosto === "entreposto" && (
          <EntrepostoCockpit state={state} actions={actions} />
        )}
        {state.session.assignedPosto === "administrativo" && (
          <AdminCockpit state={state} actions={actions} />
        )}
        {state.session.assignedPosto === "fabrica" && (
          <FabricaCockpit state={state} actions={actions} />
        )}
        {state.session.assignedPosto === "observador_1" && (
          <ObservadorCockpit obsNum={1} state={state} actions={actions} />
        )}
        {state.session.assignedPosto === "observador_2" && (
          <ObservadorCockpit obsNum={2} state={state} actions={actions} />
        )}
        {state.session.assignedPosto === "observador_3" && (
          <ObservadorCockpit obsNum={3} state={state} actions={actions} />
        )}
        {state.session.assignedPosto === "observador_4" && (
          <ObservadorCockpit obsNum={4} state={state} actions={actions} />
        )}
        {state.session.assignedPosto === "observador_5" && (
          <ObservadorCockpit obsNum={5} state={state} actions={actions} />
        )}
          </>
        )}
      </main>

      <footer className="bg-white border-t border-black/10 px-4 md:px-6 py-2 text-xs text-slate-500 flex justify-between items-center font-mono">
        <span>Inprooval® Supermarket Play</span>
        <span className="text-sky-600 font-bold">inprooval.pt</span>
      </footer>

      <LicenseModals
        open={licenseOpen}
        state={state}
        onClose={() => setLicenseOpen(false)}
        onUpdateRegistry={actions.updateRegistry}
        onUpdateSession={actions.updateSession}
      />

      {!onboardingOverlay && !rankingOverlay && !evaluationOverlay && (
        <FirstTimeStationGuide
          posto={state.session.assignedPosto}
          eventCode={state.session.eventCode}
          userName={state.session.userName}
          forceOpenCount={tourTriggerCount}
          onClose={() => setTourTriggerCount(0)}
          onOpenFullOnboarding={() => setOnboardingOverlay(true)}
        />
      )}
    </div>
  );
}
