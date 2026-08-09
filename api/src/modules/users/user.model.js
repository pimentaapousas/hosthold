import mongoose from 'mongoose'

const ROLES = ['owner', 'inspector']
const LOCALES = ['pt-BR', 'en', 'es']
const THEMES = ['light', 'dark', 'system']

const userSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ROLES,
      required: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    locale: {
      type: String,
      enum: LOCALES,
      default: 'pt-BR',
    },
    theme: {
      type: String,
      enum: THEMES,
      default: 'system',
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
)

userSchema.index({ email: 1 }, { unique: true })
userSchema.index({ organizationId: 1, role: 1 })

export const USER_ROLES = ROLES
export const USER_LOCALES = LOCALES
export const USER_THEMES = THEMES
export const User = mongoose.model('User', userSchema)
