/**
 * Importa todos os models para registrar schemas e índices no Mongoose.
 */
export { Organization } from '../modules/organizations/organization.model.js'
export {
  User,
  USER_ROLES,
  USER_LOCALES,
  USER_THEMES,
} from '../modules/users/user.model.js'
export { House } from '../modules/houses/house.model.js'
export { Item, ITEM_CONDITIONS } from '../modules/items/item.model.js'
export {
  Inspection,
  INSPECTION_STATUS_VALUES,
  INSPECTION_TYPE_VALUES,
  FINDING_TYPE_VALUES,
  READING_SOURCE_VALUES,
} from '../modules/inspections/inspection.model.js'
