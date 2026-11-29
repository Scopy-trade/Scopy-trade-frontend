import { ActiveProTrade, ExchangeBalance } from "..";
import { userApi } from "./client";

export interface OpenProTradeData {
  pair: string;
  entry: number;
  tp: number;
  sl: number;
  direction: "buy" | "sell";
  notes?: string;
  exchangeConnectionId: string;
  balance: number;
}

export interface ProfitShareSummary {
  pendingAmount: string;
  threshold: string;
  withdrawalRequired: boolean;
  processing: boolean;
  settlementRequired: boolean;
  paymentInstructions: {
    destinationAddress: string;
    asset: string;
    network: string;
    amount: string | null;
    memo: string | null;
  };
  settlement: { _id: string; amount: string; memo: string; destinationAddress: string; status: string } | null;
}

export interface SettlementInvoice {
  _id: string;
  amount: string;
  status: string;
  destinationAddress?: string;
  memo?: string;
  transactionId?: string;
  createdAt: string;
  completedAt?: string;
}

interface TradeMutationResponse {
  success: boolean;
  message: string;
  trade: ActiveProTrade;
}

export const tradeService = {
  getActiveProTrades() {
    return userApi.get<{ success: boolean; trades: ActiveProTrade[] }>(
      "/copy-trader/dashboard/trades",
    );
  },

  getProTrades(page = 1, status: "all" | "active" | "history" = "all") {
    return userApi.get<{
      success: boolean;
      message: string;
      trades: ActiveProTrade[];
      page: number;
      pages: number;
    }>("/pro-trader/dashboard/trades", { params: { page, status } });
  },

  getUserTrades(status: "all" | "active" | "history" = "all", page = 1) {
    return userApi.get<{
      success: boolean;
      trades: ActiveProTrade[];
      pagination: { total: number; page: number; limit: number; pages: number };
    }>("/trades", { params: { status, page } });
  },

  getTrade(tradeId: string) {
    return userApi.get<{ success: boolean; trade: ActiveProTrade }>(`/trades/${tradeId}`);
  },

  async openProTrade(data: OpenProTradeData) {
    return userApi.post<TradeMutationResponse>(
      "/pro-trader/dashboard/trades",
      data,
    );
  },

  updateProTrade(
    tradeId: string,
    data: { entryPrice?: number; tp: number; sl: number },
  ) {
    return userApi.patch<TradeMutationResponse>(
      `/pro-trader/dashboard/trades/${tradeId}`,
      data,
    );
  },

  closeProTrade(tradeId: string) {
    return userApi.post<TradeMutationResponse>(
      `/pro-trader/dashboard/trades/${tradeId}/close`,
    );
  },

  async copyTrade(sourceTradeId: string, exchangeConnectionId: string, balance: number) {
    return userApi.post<TradeMutationResponse>("/trades", {
      sourceTradeId,
      exchangeConnectionId,
      balance,
    });
  },

  getBalances() {
    return userApi.get<{ success: boolean; balances: ExchangeBalance[] }>(
      "/trades/balances",
    );
  },

  getProfitShare() {
    return userApi.get<{ success: boolean; profitShare: ProfitShareSummary }>(
      "/copy-trader/dashboard/profit-share",
    );
  },

  getSettlementHistory(page = 1) {
    return userApi.get<{
      success: boolean;
      settlements: SettlementInvoice[];
      pagination: { total: number; page: number; limit: number; pages: number };
    }>("/copy-trader/dashboard/settlements", { params: { page } });
  },

  verifySettlement(settlementId: string, transactionHash: string) {
    return userApi.post<{ success: boolean; message: string; profitShare: ProfitShareSummary }>(
      "/copy-trader/dashboard/profit-share/verify", { settlementId, transactionHash },
    );
  },
};
