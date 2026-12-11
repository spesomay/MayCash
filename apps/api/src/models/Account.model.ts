import { Schema, model, type Document } from 'mongoose';
import type { AccountType, CurrencyCode } from '@maycash/shared';

export interface AccountDoc extends Document {
  name: string;
  type: AccountType;
  institution?: string;
  currency: CurrencyCode;
  balance: number;
  color?: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const accountSchema = new Schema<AccountDoc>(
  {
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: ['cash', 'bank', 'ewallet', 'credit_card', 'brokerage'],
    },
    institution: { type: String, trim: true },
    currency: { type: String, required: true, enum: ['ARS', 'USD'] },
    balance: { type: Number, required: true, default: 0 },
    color: { type: String, default: '#3b82f6' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

accountSchema.index({ active: 1, type: 1 });

export const AccountModel = model<AccountDoc>('Account', accountSchema);
