"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthContext";
import {
  adminExchangeService,
  type AdminExchangeConnection,
  type BybitDiagnosticsResponse,
} from "@/lib/api/admin";

type CheckState = "passed" | "failed" | "unknown";

interface DiagnosticRunRecord {
  id: string;
  ranAt: string;
  connection: AdminExchangeConnection;
  result: BybitDiagnosticsResponse;
}

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#0b1326] px-3 py-2.5 text-xs text-[#dae2fd] focus:outline-none focus:ring-1 focus:ring-[#4edea3] disabled:opacity-50";
const buttonClass =
  "rounded-xl border border-white/10 bg-[#171f33] px-4 py-2.5 text-xs font-bold text-[#dae2fd] hover:bg-[#222a3d] disabled:cursor-not-allowed disabled:opacity-40";

function toCheckState(value: boolean | null | undefined): CheckState {
  if (value === true) return "passed";
  if (value === false) return "failed";
  return "unknown";
}

function StatusBadge({
  state,
  labels,
}: {
  state: CheckState;
  labels?: Partial<Record<CheckState, string>>;
}) {
  const text =
    labels?.[state] ??
    (state === "passed"
      ? "Passed"
      : state === "failed"
        ? "Incompatible"
        : "Unknown / Unavailable");

  const style =
    state === "passed"
      ? "border-[#4edea3]/30 bg-[#4edea3]/10 text-[#4edea3]"
      : state === "failed"
        ? "border-[#ffb4ab]/30 bg-[#93000a]/30 text-[#ffb4ab]"
        : "border-amber-300/30 bg-amber-300/10 text-amber-300";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${style}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          state === "passed"
            ? "bg-[#4edea3]"
            : state === "failed"
              ? "bg-[#ffb4ab]"
              : "bg-amber-300"
        }`}
      />
      {text}
    </span>
  );
}

function formatPositionMode(mode: string | undefined): string {
  if (mode === "one_way") return "One-Way Mode";
  if (mode === "hedge") return "Hedge Mode";
  return "Unknown / Unavailable";
}

function formatMarginMode(mode: string | undefined): string {
  if (mode === "isolated") return "Isolated Margin";
  if (mode === "cross") return "Cross Margin";
  if (mode === "portfolio") return "Portfolio Margin";
  return "Unknown / Unavailable";
}

function formatUnifiedMarginStatus(status: number | null | undefined): string {
  if (status === null || status === undefined) return "Unavailable";
  const labels: Record<number, string> = {
    1: "Classic Account (1)",
    3: "Unified Trading Account 1.0 (3)",
    4: "Unified Trading Account 1.0 Pro (4)",
    5: "Unified Trading Account 2.0 (5)",
    6: "Unified Trading Account 2.0 Pro (6)",
  };
  return labels[status] ?? `Status Code ${status}`;
}

function formatConnectionOption(conn: AdminExchangeConnection): string {
  const trader = conn.traderName || conn.traderEmail || conn.userId;
  const label = conn.label ? ` — ${conn.label}` : "";
  const status = conn.isActive ? "" : " (Inactive)";
  return `${trader}${label}${status}`;
}

export default function BybitDiagnosticsPage() {
  const { refreshAccount } = useAuth();

  const [connections, setConnections] = useState<AdminExchangeConnection[]>([]);
  const [loadingConnections, setLoadingConnections] = useState(true);
  const [connectionsError, setConnectionsError] = useState("");
  const [userIdFilter, setUserIdFilter] = useState("");
  const [includeInactive, setIncludeInactive] = useState(false);

  const [selectedConnectionId, setSelectedConnectionId] = useState("");
  const [pair, setPair] = useState("SUIUSDT");

  const [running, setRunning] = useState(false);
  const [diagError, setDiagError] = useState("");
  const [sessionRuns, setSessionRuns] = useState<DiagnosticRunRecord[]>([]);
  const [viewedRunId, setViewedRunId] = useState<string | null>(null);

  const [refreshTick, setRefreshTick] = useState(0);

  const fetchConnections = useCallback(async () => {
    const trimmedUserId = userIdFilter.trim();
    const res = await adminExchangeService.list({
      exchange: "bybit",
      ...(includeInactive ? {} : { isActive: true }),
      ...(trimmedUserId ? { userId: trimmedUserId } : {}),
      limit: 100,
    });
    return res.exchanges;
  }, [includeInactive, userIdFilter]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoadingConnections(true);
      setConnectionsError("");
      try {
        const rows = await fetchConnections();
        if (!active) return;
        setConnections(rows);
        setSelectedConnectionId((current) => {
          if (current && rows.some((c) => c.connectionId === current)) {
            return current;
          }
          const firstActive = rows.find((c) => c.isActive);
          return firstActive?.connectionId ?? "";
        });
      } catch (err) {
        if (!active) return;
        const message =
          err instanceof Error ? err.message : "Failed to load Bybit connections.";
        setConnectionsError(message);
        if (/not authorized|invalid or expired session|not authenticated/i.test(message)) {
          void refreshAccount();
        }
      } finally {
        if (active) setLoadingConnections(false);
      }
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [fetchConnections, refreshAccount, refreshTick]);

  const loadConnections = useCallback(() => {
    setRefreshTick((n) => n + 1);
  }, []);

  const selectedConnection = useMemo(
    () => connections.find((c) => c.connectionId === selectedConnectionId) ?? null,
    [connections, selectedConnectionId],
  );

  const viewedRun = useMemo(
    () => sessionRuns.find((run) => run.id === viewedRunId) ?? sessionRuns[0] ?? null,
    [sessionRuns, viewedRunId],
  );

  async function handleRunDiagnostics(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!selectedConnection || !selectedConnection.isActive || running) return;

    const normalizedPair = pair.trim().toUpperCase() || "SUIUSDT";
    setPair(normalizedPair);
    setRunning(true);
    setDiagError("");

    try {
      const result = await adminExchangeService.getBybitDiagnostics(
        selectedConnection.connectionId,
        normalizedPair,
      );
      const record: DiagnosticRunRecord = {
        id: `${selectedConnection.connectionId}-${Date.now()}`,
        ranAt: new Date().toISOString(),
        connection: selectedConnection,
        result,
      };
      setSessionRuns((prev) => [record, ...prev]);
      setViewedRunId(record.id);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not run Bybit diagnostics.";
      setDiagError(message);
      if (/not authorized|invalid or expired session|not authenticated/i.test(message)) {
        void refreshAccount();
      }
    } finally {
      setRunning(false);
    }
  }

  const activeConfig = viewedRun?.result.accountConfiguration ?? null;
  const positionCheck = toCheckState(activeConfig?.checks.oneWayMode);
  const marginCheck = toCheckState(activeConfig?.checks.isolatedMargin);
  const collateralCheck = toCheckState(activeConfig?.checks.singleUsdtCollateral);
  const unifiedCheck: CheckState =
    activeConfig && activeConfig.unifiedMarginStatus !== null
      ? "passed"
      : "unknown";

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#dae2fd] sm:text-3xl">
            Bybit Diagnostics
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#8f9098]">
            Inspect read-only Bybit account configuration, margin mode, position mode, and
            collateral compatibility for an active trader connection.
          </p>
        </div>
        <button
          type="button"
          className={buttonClass}
          disabled={loadingConnections}
          onClick={() => void loadConnections()}
        >
          {loadingConnections ? "Refreshing…" : "Refresh Connections"}
        </button>
      </header>

      {/* Selection & Controls */}
      <section
        aria-label="Diagnostic configuration"
        className="rounded-2xl border border-white/5 bg-[#131b2e] p-5 sm:p-6"
      >
        <form onSubmit={handleRunDiagnostics} className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <label className="space-y-2 text-xs text-[#8f9098] md:col-span-2">
              <span className="font-bold uppercase tracking-wider">
                Bybit Connection
              </span>
              <select
                className={inputClass}
                disabled={loadingConnections || connections.length === 0}
                value={selectedConnectionId}
                onChange={(e) => {
                  setSelectedConnectionId(e.target.value);
                  setDiagError("");
                }}
              >
                {connections.length === 0 ? (
                  <option value="">
                    {loadingConnections
                      ? "Loading Bybit connections..."
                      : "No matching Bybit connections"}
                  </option>
                ) : (
                  <>
                    <option value="" disabled>
                      Select a Bybit connection
                    </option>
                    {connections.map((conn) => (
                      <option
                        key={conn.connectionId}
                        value={conn.connectionId}
                        disabled={!conn.isActive}
                      >
                        {formatConnectionOption(conn)}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </label>

            <label className="space-y-2 text-xs text-[#8f9098]">
              <span className="font-bold uppercase tracking-wider">Trading Pair</span>
              <input
                type="text"
                className={`${inputClass} uppercase`}
                value={pair}
                onChange={(e) => setPair(e.target.value.toUpperCase())}
                placeholder="SUIUSDT"
                maxLength={24}
                disabled={running}
              />
            </label>

            <label className="space-y-2 text-xs text-[#8f9098]">
              <span className="font-bold uppercase tracking-wider">
                Filter by User ID (Optional)
              </span>
              <input
                type="text"
                className={`${inputClass} font-mono`}
                value={userIdFilter}
                onChange={(e) => setUserIdFilter(e.target.value)}
                placeholder="MongoDB ObjectId"
              />
            </label>
          </div>

          <div className="flex flex-col justify-between gap-4 border-t border-white/5 pt-4 sm:flex-row sm:items-center">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#8f9098]">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-white/20 bg-[#0b1326] accent-[#4edea3]"
                checked={includeInactive}
                onChange={(e) => setIncludeInactive(e.target.checked)}
              />
              <span>Show inactive Bybit connections (non-selectable)</span>
            </label>

            <button
              type="submit"
              disabled={
                running ||
                loadingConnections ||
                !selectedConnection ||
                !selectedConnection.isActive
              }
              className="rounded-xl bg-[#4edea3] px-5 py-2.5 text-xs font-black text-[#003824] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {running ? "Running Diagnostics…" : "Run Diagnostics"}
            </button>
          </div>
        </form>

        {connectionsError && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ffb4ab]/30 bg-[#93000a]/20 p-4 text-xs text-[#ffb4ab]"
          >
            <span>{connectionsError}</span>
            <button
              type="button"
              className={buttonClass}
              onClick={() => void loadConnections()}
            >
              Retry
            </button>
          </div>
        )}

        {!loadingConnections && !connectionsError && connections.length === 0 && (
          <div className="mt-4 rounded-xl border border-white/5 bg-[#0b1326] p-4 text-xs text-[#8f9098]">
            No active Bybit connections found for the current filter.
          </div>
        )}

        {selectedConnection && (
          <div className="mt-5 grid gap-3 rounded-xl border border-white/5 bg-[#0b1326] p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#8f9098]">
                Trader Name
              </p>
              <p className="mt-1 text-sm font-semibold text-[#dae2fd]">
                {selectedConnection.traderName || "Not provided"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#8f9098]">
                Trader Email
              </p>
              <p className="mt-1 break-all text-sm font-semibold text-[#dae2fd]">
                {selectedConnection.traderEmail || "Not provided"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#8f9098]">
                Connection Label
              </p>
              <p className="mt-1 text-sm font-semibold text-[#dae2fd]">
                {selectedConnection.label || "Unlabeled Bybit Connection"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#8f9098]">
                Connection Status
              </p>
              <div className="mt-1 flex items-center gap-2">
                <StatusBadge
                  state={selectedConnection.isActive ? "passed" : "failed"}
                  labels={{ passed: "Active", failed: "Inactive" }}
                />
                <span className="truncate font-mono text-[10px] text-[#8f9098]">
                  {selectedConnection.connectionId}
                </span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Diagnostic Error */}
      {diagError && (
        <section
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ffb4ab]/30 bg-[#93000a]/20 p-5 text-sm text-[#ffb4ab]"
        >
          <div>
            <p className="font-bold">Diagnostics request failed</p>
            <p className="mt-1 text-xs">{diagError}</p>
          </div>
          <button
            type="button"
            className={buttonClass}
            disabled={running || !selectedConnection?.isActive}
            onClick={() => void handleRunDiagnostics()}
          >
            Retry Diagnostics
          </button>
        </section>
      )}

      {/* Results Area */}
      {running && (
        <section
          role="status"
          aria-busy="true"
          className="rounded-2xl border border-white/5 bg-[#131b2e] p-10 text-center"
        >
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#4edea3] border-t-transparent" />
          <p className="mt-3 text-sm text-[#8f9098]">
            Querying Bybit account configuration for {pair.trim() || "SUIUSDT"}…
          </p>
        </section>
      )}

      {viewedRun && (
        <section
          aria-label="Diagnostic results"
          className="space-y-6 rounded-2xl border border-white/5 bg-[#131b2e] p-5 sm:p-6"
        >
          {/* Header + Overall Compatibility */}
          <div className="flex flex-col justify-between gap-4 border-b border-white/5 pb-5 lg:flex-row lg:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-lg font-black text-[#dae2fd]">
                  Diagnostic Result
                </h2>
                <StatusBadge
                  state={viewedRun.result.compatible ? "passed" : "failed"}
                  labels={{ passed: "Compatible", failed: "Incompatible" }}
                />
                <span className="rounded-lg bg-[#0b1326] px-2.5 py-1 font-mono text-xs text-[#b6c4ff]">
                  {viewedRun.result.pair}
                </span>
              </div>
              <p className="text-xs text-[#8f9098]">
                Account:{" "}
                <span className="font-semibold text-[#dae2fd]">
                  {viewedRun.connection.traderName ||
                    viewedRun.connection.traderEmail ||
                    viewedRun.connection.userId}
                </span>{" "}
                ({viewedRun.connection.label || "Unlabeled"}) • Last run:{" "}
                <span className="text-[#dae2fd]">
                  {new Date(viewedRun.ranAt).toLocaleString()}
                </span>
              </p>
            </div>

            {viewedRun.result.errorCode && (
              <div className="rounded-xl border border-[#ffb4ab]/30 bg-[#93000a]/20 px-3.5 py-2 font-mono text-xs font-bold text-[#ffb4ab]">
                Error Code: {viewedRun.result.errorCode}
              </div>
            )}
          </div>

          {/* Explanation Banner */}
          <div
            className={`rounded-xl border p-4 text-sm ${
              viewedRun.result.compatible
                ? "border-[#4edea3]/25 bg-[#4edea3]/5 text-[#dae2fd]"
                : "border-[#ffb4ab]/25 bg-[#93000a]/15 text-[#ffb4ab]"
            }`}
          >
            <p className="text-[10px] font-bold uppercase tracking-wider opacity-80">
              {viewedRun.result.compatible ? "Status Summary" : "Compatibility Issue"}
            </p>
            <p className="mt-1">{viewedRun.result.message}</p>
          </div>

          {/* Individual Checks Grid */}
          {!activeConfig ? (
            <div className="rounded-xl border border-amber-300/25 bg-amber-300/10 p-4 text-xs text-amber-300">
              Detailed account configuration metrics were not returned for this run
              (unavailable).
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {/* Position Mode */}
              <div className="rounded-xl border border-white/5 bg-[#0b1326] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#8f9098]">
                    Position Mode
                  </h3>
                  <StatusBadge
                    state={positionCheck}
                    labels={{
                      passed: "One-Way Passed",
                      failed: "Incompatible",
                      unknown: "Unknown / Unavailable",
                    }}
                  />
                </div>
                <p className="text-base font-bold text-[#dae2fd]">
                  {formatPositionMode(activeConfig.positionMode)}
                </p>
                <p className="text-xs text-[#8f9098]">
                  Position indices:{" "}
                  <span className="font-mono text-[#c5c6ce]">
                    {activeConfig.positionIndices.length > 0
                      ? activeConfig.positionIndices.join(", ")
                      : "None returned"}
                  </span>
                </p>
              </div>

              {/* Margin Mode */}
              <div className="rounded-xl border border-white/5 bg-[#0b1326] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#8f9098]">
                    Margin Mode
                  </h3>
                  <StatusBadge
                    state={marginCheck}
                    labels={{
                      passed: "Isolated Passed",
                      failed: "Incompatible",
                      unknown: "Unknown / Unavailable",
                    }}
                  />
                </div>
                <p className="text-base font-bold text-[#dae2fd]">
                  {formatMarginMode(activeConfig.marginMode)}
                </p>
                <p className="text-xs text-[#8f9098]">
                  Raw Bybit value:{" "}
                  <span className="font-mono text-[#c5c6ce]">
                    {activeConfig.rawMarginMode ?? "Unavailable"}
                  </span>
                </p>
              </div>

              {/* Unified Margin Status */}
              <div className="rounded-xl border border-white/5 bg-[#0b1326] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#8f9098]">
                    Unified Margin Status
                  </h3>
                  <StatusBadge
                    state={unifiedCheck}
                    labels={{
                      passed: "Reported",
                      unknown: "Unavailable",
                    }}
                  />
                </div>
                <p className="text-base font-bold text-[#dae2fd]">
                  {formatUnifiedMarginStatus(activeConfig.unifiedMarginStatus)}
                </p>
                <p className="text-xs text-[#8f9098]">
                  Raw status code:{" "}
                  <span className="font-mono text-[#c5c6ce]">
                    {activeConfig.unifiedMarginStatus ?? "null"}
                  </span>
                </p>
              </div>

              {/* Non-USDT Collateral */}
              <div className="rounded-xl border border-white/5 bg-[#0b1326] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#8f9098]">
                    Non-USDT Collateral
                  </h3>
                  <StatusBadge
                    state={collateralCheck}
                    labels={{
                      passed: "USDT Only",
                      failed: "Non-USDT Detected",
                      unknown: "Unknown / Unavailable",
                    }}
                  />
                </div>
                {collateralCheck === "unknown" ? (
                  <p className="text-xs text-amber-300">
                    Collateral coin breakdown could not be verified.
                  </p>
                ) : activeConfig.nonUsdtCollateralCoins.length === 0 ? (
                  <p className="text-sm font-semibold text-[#dae2fd]">
                    No active non-USDT collateral coins detected.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-[#ffb4ab]">
                    {activeConfig.nonUsdtCollateralCoins.map((item) => (
                      <li
                        key={item.coin}
                        className="flex items-center justify-between rounded-lg bg-[#131b2e] px-3 py-1.5 font-mono"
                      >
                        <span className="font-bold">{item.coin}</span>
                        <span>
                          Equity: {item.equity} • Collateral:{" "}
                          {item.collateralSwitch ? "ON" : "OFF"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* Missing Requirements */}
          <div className="rounded-xl border border-white/5 bg-[#0b1326] p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#8f9098]">
              Missing Requirements
            </h3>
            {activeConfig?.missingRequirements.length ? (
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs text-[#ffb4ab]">
                {activeConfig.missingRequirements.map((req, idx) => (
                  <li key={`${idx}-${req}`}>{req}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-[#8f9098]">
                None reported.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Session Run History (allows switching connection without losing previous results) */}
      {sessionRuns.length > 0 && (
        <section
          aria-label="Session diagnostic runs"
          className="rounded-2xl border border-white/5 bg-[#131b2e] p-5 sm:p-6"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#dae2fd]">
              Session Diagnostic History ({sessionRuns.length})
            </h2>
            <p className="text-xs text-[#8f9098]">
              Select any run to inspect its results without re-running.
            </p>
          </div>
          <div className="divide-y divide-white/5 overflow-hidden rounded-xl border border-white/5 bg-[#0b1326]">
            {sessionRuns.map((run) => {
              const isViewed = viewedRun?.id === run.id;
              return (
                <button
                  key={run.id}
                  type="button"
                  onClick={() => setViewedRunId(run.id)}
                  className={`flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 text-left text-xs transition-colors ${
                    isViewed ? "bg-[#171f33]" : "hover:bg-[#171f33]/60"
                  }`}
                >
                  <div className="space-y-0.5">
                    <p className="font-semibold text-[#dae2fd]">
                      {run.connection.traderName ||
                        run.connection.traderEmail ||
                        run.connection.userId}{" "}
                      <span className="font-normal text-[#8f9098]">
                        ({run.connection.label || "Unlabeled"})
                      </span>
                    </p>
                    <p className="font-mono text-[11px] text-[#8f9098]">
                      {run.result.pair} • {new Date(run.ranAt).toLocaleTimeString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      state={run.result.compatible ? "passed" : "failed"}
                      labels={{ passed: "Compatible", failed: "Incompatible" }}
                    />
                    {run.result.errorCode && (
                      <span className="font-mono text-[11px] text-[#ffb4ab]">
                        {run.result.errorCode}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
