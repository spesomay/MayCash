import { Schema, model, type Document } from 'mongoose';
import type { CategoryKind } from '@maycash/shared';

export interface CategoryDoc extends Document {
  name: string;
  description?: string;
  kind: CategoryKind;
  icon: string;
  color: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<CategoryDoc>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    kind: { type: String, required: true, enum: ['income', 'expense', 'both'] },
    icon: { type: String, required: true, default: 'tag' },
    color: { type: String, required: true, default: '#6366f1' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

categorySchema.index({ active: 1, kind: 1 });

export const CategoryModel = model<CategoryDoc>('Category', categorySchema);
