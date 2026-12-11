import { Schema, model, type Document } from 'mongoose';
import type { CurrencyCode, TransactionType } from '@maycash/shared';

export interface TransactionDoc extends Document {
  accountId: string;
  type: TransactionType;
  amount: number;
  currency: CurrencyCode;
  title: string;
  category: string;
  categoryId?: string;
  note?: string;
  date: string;
  transferGroupId?: string;
  counterpartyAccountId?: string;
  fxRateApplied?: number;
  createdAt: Date;
  updatedAt: Date;
}

const transactionSchema = new Schema<TransactionDoc>(
  {
    accountId: { type: String, required: true, index: true },
    type: {
      type: String,
      required: true,
      enum: ['income', 'expense', 'transfer_out', 'transfer_in', 'card_payment'],
    },
    amount: { type: Number, required: true, min: 0.0001 },
    currency: { type: String, required: true, enum: ['ARS', 'USD'] },
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    categoryId: { type: String },
    note: { type: String, trim: true },
    date: { type: String, required: true, index: true },
    transferGroupId: { type: String, index: true },
    counterpartyAccountId: { type: String },
    fxRateApplied: { type: Number },
  },
  { timestamps: true }
);

transactionSchema.index({ date: -1, createdAt: -1 });

export const TransactionModel = model<TransactionDoc>('Transaction', transactionSchema);
