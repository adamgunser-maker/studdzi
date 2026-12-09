"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  History,
  ShieldCheck,
  Trash2,
} from "lucide-react";

interface PrivacyProps {
  studentProfileId: string;
  studentName: string;
  actorRole: string;
  guardianApprovalRequired: boolean;
  retentionPolicyDays: number;
  initialResearchOptIn: boolean;
  consentRecords: Array<{
    id: string;
    consentType: string;
    policyVersion: string;
    status: string;
    provenance: string;
    grantedAt: string;
    grantedByName: string;
  }>;
  governanceRequests: Array<{
    id: string;
    requestType: string;
    status: string;
    requestedAt: string;
    notes: string | null;
  }>;
  auditEvents: Array<{
    id: string;
    action: string;
    vaultBoundary: string;
    outcome: string;
    reason: string | null;
    createdAt: string;
  }>;
}

export function PrivacySettingsClient(props: PrivacyProps) {
  const router = useRouter();
  const [researchOptIn, setResearchOptIn] = useState(
    props.initialResearchOptIn
  );
  const [consents, setConsents] = useState(props.consentRecords);
  const [requests, setRequests] = useState(props.governanceRequests);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  async function handleWithdrawConsent(consentRecordId: string) {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/privacy", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consentRecordId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "error", text: data.error ?? "Withdrawal failed." });
        return;
      }
      setConsents((prev) =>
        prev.map((c) =>
          c.id === consentRecordId ? { ...c, status: "WITHDRAWN" } : c
        )
      );
      setNotice({
        type: "ok",
        text: "Consent record marked WITHDRAWN and logged in the audit trail.",
      });
      router.refresh();
    } catch {
      setNotice({ type: "error", text: "Network error withdrawing consent." });
    } finally {
      setBusy(false);
    }
  }

  async function toggleResearch(nextValue: boolean) {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/privacy", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentProfileId: props.studentProfileId,
          researchOptIn: nextValue,
          policyVersion: "2026.1-synthetic",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "error", text: data.error ?? "Update denied." });
        return;
      }
      setResearchOptIn(Boolean(data.researchEligibility?.researchOptIn));
      setNotice({
        type: "ok",
        text: nextValue
          ? "Optional research consent recorded (Phase 1 collective ingestion remains disabled)."
          : "Research participation set to OFF and withdrawal logged.",
      });
      router.refresh();
    } catch {
      setNotice({ type: "error", text: "Network error updating consent." });
    } finally {
      setBusy(false);
    }
  }

  async function submitGovernanceRequest(
    requestType: "EXPORT" | "DELETION" | "RETENTION_REVIEW"
  ) {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/privacy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentProfileId: props.studentProfileId,
          requestType,
          notes: `Submitted via Phase 1 Privacy & Consent UI by ${props.actorRole}.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "error", text: data.error ?? "Request failed." });
        return;
      }
      setRequests([
        {
          id: data.request.id,
          requestType: data.request.requestType,
          status: data.request.status,
          requestedAt: data.request.requestedAt,
          notes: data.request.notes,
        },
        ...requests,
      ]);
      setNotice({
        type: "ok",
        text: `${requestType} request logged in Vault 1 governance queue.`,
      });
      router.refresh();
    } catch {
      setNotice({ type: "error", text: "Network error submitting request." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div
          className={`p-4 rounded-xl text-sm flex items-start gap-2.5 ${
            notice.type === "ok"
              ? "bg-[#EAF2EF] border border-[#1E4D45]/30 text-[#1E4D45]"
              : "bg-red-50 border border-red-200 text-red-800"
          }`}
        >
          {notice.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Vault 2 Research Opt-In Control */}
      <section className="bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#B87A3D]">
              <Database className="w-3.5 h-3.5" />
              Vault 2 · Optional Research Participation
            </div>
            <h2 className="font-serif text-xl font-medium text-[#181A19]">
              Minimised Learning Research (Disabled by Default)
            </h2>
            <p className="text-xs text-[#575B58] max-w-2xl leading-relaxed">
              Research participation is strictly optional and disabled by
              default. Raw student conversations, uploaded schoolwork, personal
              information, and medical diagnoses are never eligible for Vault 2
              or general model training. Even if opted in, Phase 1 collective
              ingestion remains completely disabled pending legal and privacy
              engineering sign-off.
            </p>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => toggleResearch(!researchOptIn)}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
              researchOptIn
                ? "bg-[#FBF3E4] border border-[#B87A3D] text-[#8A5A20]"
                : "bg-[#1E4D45] text-white hover:bg-[#163B35]"
            }`}
          >
            {researchOptIn
              ? "Status: OPTED IN (Click to Withdraw)"
              : "Status: DISABLED (Default)"}
          </button>
        </div>

        {props.guardianApprovalRequired && props.actorRole === "STUDENT" && (
          <p className="text-xs text-[#8A5A20] bg-[#FBF3E4] px-3.5 py-2 rounded-lg">
            Guardian approval is enforced server-side: a minor student cannot
            enable research participation without a verified guardian session.
          </p>
        )}
      </section>

      {/* Data Portability, Retention & Deletion */}
      <section className="bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-4">
        <h2 className="font-serif text-xl font-medium text-[#181A19] flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#1E4D45]" />
          Retention, Portability & Deletion Controls
        </h2>
        <p className="text-xs text-[#575B58]">
          Current Vault 1 synthetic retention policy:{" "}
          <strong className="text-[#181A19]">
            {props.retentionPolicyDays} days
          </strong>
          . Requests below log a tracked governance workflow item and an audit
          event (automated archive export and cryptographic erasure workers are
          scheduled for Phase 2).
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => submitGovernanceRequest("EXPORT")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] hover:bg-[#EAF2EF] text-xs font-medium text-[#181A19] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#1E4D45]" />
            Request Data Export
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => submitGovernanceRequest("DELETION")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-medium text-red-800 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Request Account & Vault 1 Deletion
          </button>
        </div>

        {requests.length > 0 && (
          <div className="pt-3 border-t border-[#E7E2D8] space-y-2">
            <p className="text-xs font-semibold text-[#181A19]">
              Logged Governance Requests
            </p>
            {requests.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8] text-xs"
              >
                <span className="font-mono font-semibold text-[#181A19]">
                  {r.requestType} · {r.status}
                </span>
                <span className="text-[#575B58]">
                  {new Date(r.requestedAt).toLocaleString("en-GB")}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Versioned Consent Ledger & Audit Events */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-4">
          <h2 className="font-serif text-lg font-medium text-[#181A19]">
            Versioned Consent Ledger
          </h2>
          <div className="space-y-2.5">
            {consents.map((c) => (
              <div
                key={c.id}
                className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-semibold text-[#181A19]">
                    {c.consentType}
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                        c.status === "GRANTED"
                          ? "bg-[#EAF2EF] text-[#1E4D45]"
                          : "bg-[#FBF3E4] text-[#8A5A20]"
                      }`}
                    >
                      {c.status}
                    </span>
                    {c.status === "GRANTED" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleWithdrawConsent(c.id)}
                        className="text-[11px] font-medium text-red-700 hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        Withdraw
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-[#575B58]">
                  Policy {c.policyVersion} · Recorded by {c.grantedByName}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-[#E7E2D8] rounded-2xl p-6 space-y-4">
          <h2 className="font-serif text-lg font-medium text-[#181A19] flex items-center gap-2">
            <History className="w-4 h-4 text-[#1E4D45]" />
            Recent Audit Events
          </h2>
          <div className="space-y-2.5 max-h-80 overflow-y-auto">
            {props.auditEvents.map((ev) => (
              <div
                key={ev.id}
                className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E2D8] space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-semibold text-[#181A19]">
                    {ev.action}
                  </span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                      ev.outcome === "ALLOWED"
                        ? "bg-[#EAF2EF] text-[#1E4D45]"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {ev.outcome}
                  </span>
                </div>
                <p className="text-[11px] text-[#575B58]">
                  {ev.vaultBoundary} ·{" "}
                  {new Date(ev.createdAt).toLocaleString("en-GB")}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
