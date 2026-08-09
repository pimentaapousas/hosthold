import mongoose from 'mongoose'

const INSPECTION_TYPES = ['checkout']
const INSPECTION_STATUSES = ['em_andamento', 'concluida', 'com_pendencias', 'cancelada']
const READING_SOURCES = ['manual', 'device']
const FINDING_TYPES = ['ok', 'faltando', 'extra', 'danificado']

const readingSchema = new mongoose.Schema(
  {
    tagRfid: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    readAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    source: {
      type: String,
      enum: READING_SOURCES,
      default: 'manual',
    },
  },
  { _id: false },
)

const findingSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: FINDING_TYPES,
      required: true,
    },
    tagRfid: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      default: null,
    },
    itemNameSnapshot: {
      type: String,
      default: '',
    },
    houseIdExpected: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'House',
      default: null,
    },
    notes: {
      type: String,
      default: '',
    },
    resolved: {
      type: Boolean,
      default: false,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    resolution: {
      type: String,
      default: '',
    },
  },
  { _id: true },
)

const inspectionSchema = new mongoose.Schema(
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
    inspectorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: INSPECTION_TYPES,
      default: 'checkout',
    },
    status: {
      type: String,
      enum: INSPECTION_STATUSES,
      default: 'em_andamento',
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    finishedAt: {
      type: Date,
      default: null,
    },
    readings: {
      type: [readingSchema],
      default: [],
    },
    findings: {
      type: [findingSchema],
      default: [],
    },
    notes: {
      type: String,
      default: '',
    },
  },
  { timestamps: true },
)

inspectionSchema.index({ organizationId: 1, houseId: 1, startedAt: -1 })
inspectionSchema.index({ organizationId: 1, inspectorId: 1, startedAt: -1 })
inspectionSchema.index({ organizationId: 1, status: 1 })
inspectionSchema.index(
  { houseId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'em_andamento' },
  },
)

export const INSPECTION_TYPE_VALUES = INSPECTION_TYPES
export const INSPECTION_STATUS_VALUES = INSPECTION_STATUSES
export const READING_SOURCE_VALUES = READING_SOURCES
export const FINDING_TYPE_VALUES = FINDING_TYPES
export const Inspection = mongoose.model('Inspection', inspectionSchema)
