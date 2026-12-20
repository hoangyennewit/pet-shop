export interface ConfirmBankTransferInput {
  transactionId: string;
  amount: number;
  transferContent: string;
  raw: Record<string, unknown>;
}
