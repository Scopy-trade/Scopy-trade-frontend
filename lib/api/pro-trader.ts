import type { Withdrawal } from "./withdrawals";
import { userApi } from "./client";

export const proTraderWithdrawalService = {
  getWallet() {
    return userApi.get<{ success: true; withdrawalAddress: string | null }>("/pro-trader/dashboard/wallet");
  },
  requestQuote(amount: string, requestId: string) {
    return userApi.post<{ success: true; message: string; quote: Withdrawal }>("/pro-trader/dashboard/withdraw/quote", { amount }, { headers: { "Idempotency-Key": requestId } });
  },
  withdraw(amount: string, requestId: string) {
    return userApi.post<{ success: true; message: string; withdrawal: Withdrawal }>("/pro-trader/dashboard/withdraw", { amount }, { headers: { "Idempotency-Key": requestId } });
  },
};
