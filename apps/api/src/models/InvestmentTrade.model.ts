import { Schema, model, type Document } from 'mongoose';
import type { AssetType, CurrencyCode, TradeSide } from '@maycash/shared';

export interface InvestmentTradeDoc extends Document {
  accountId: string;
  symbol: string;
  tvSymbol: string;
  name: string;
  assetType: AssetType;
  side: TradeSide;
  quantity: number;
  unitPrice: number;
  currency: CurrencyCode;
  fees: number;
  date: string;
  note?: string;
  deductFromAccount: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const investmentTradeSchema = new Schema<InvestmentTradeDoc>(
  {
    accountId: { type: String, required: true, index: true },
    symbol: { type: String, required: true, uppercase: true, trim: true, index: true },
    tvSymbol: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    assetType: {
      type: String,
      required: true,
      enum: ['stock', 'etf', 'cedear', 'bond', 'crypto'],
    },
    side: { type: String, required: true, enum: ['buy', 'sell'] },
    quantity: { type: Number, required: true, min: 0.000001 },
    unitPrice: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, enum: ['ARS', 'USD'] },
    fees: { type: Number, default: 0, min: 0 },
    date: { type: String, required: true },
    note: { type: String, trim: true },
    deductFromAccount: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const InvestmentTradeModel = model<InvestmentTradeDoc>(
  'InvestmentTrade',
  investmentTradeSchema
);
