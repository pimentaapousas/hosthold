import mongoose from 'mongoose'

const CONDITIONS = ['Novo', 'Bom', 'Regular', 'Danificado', 'Faltando']

const itemSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    houseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'House',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      trim: true,
      default: '',
    },
    room: {
      type: String,
      trim: true,
      default: '',
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    condition: {
      type: String,
      enum: CONDITIONS,
      default: 'Bom',
    },
    unitValue: {
      type: Number,
      min: 0,
      default: 0,
    },
    tagRfid: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    serialNumber: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      default: '',
    },
  },
  { timestamps: true },
)

itemSchema.index({ organizationId: 1, houseId: 1 })
itemSchema.index(
  { organizationId: 1, tagRfid: 1 },
  {
    unique: true,
    partialFilterExpression: { tagRfid: { $type: 'string', $gt: '' } },
  },
)
itemSchema.index({ organizationId: 1, condition: 1 })

export const ITEM_CONDITIONS = CONDITIONS
export const Item = mongoose.model('Item', itemSchema)
