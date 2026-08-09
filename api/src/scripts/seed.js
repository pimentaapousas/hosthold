import bcrypt from 'bcryptjs'
import { connectDb, disconnectDb } from '../shared/db.js'
import {
  Organization,
  User,
  House,
  Item,
} from '../shared/models.js'

/**
 * Seed mínimo para desenvolvimento local (1 org, owner, inspector, 2 casas, itens).
 */
async function seed() {
  await connectDb()

  await Promise.all([
    Organization.deleteMany({}),
    User.deleteMany({}),
    House.deleteMany({}),
    Item.deleteMany({}),
  ])

  const org = await Organization.create({ name: 'Pimenta Pousadas (demo)' })

  const passwordHash = await bcrypt.hash('senha123', 10)

  const [owner, inspector] = await User.create([
    {
      organizationId: org._id,
      name: 'Diego Owner',
      email: 'owner@hosthold.local',
      passwordHash,
      role: 'owner',
      phone: '',
      active: true,
    },
    {
      organizationId: org._id,
      name: 'Ana Inspector',
      email: 'inspector@hosthold.local',
      passwordHash,
      role: 'inspector',
      phone: '',
      active: true,
    },
  ])

  const [casaCentro, casaPraia] = await House.create([
    {
      organizationId: org._id,
      name: 'Casa Centro',
      code: 'CC-01',
      address: 'Rua das Flores, 100',
      city: 'Belo Horizonte',
      state: 'MG',
      bedrooms: 2,
      active: true,
      responsibleUserId: owner._id,
      inspectorIds: [inspector._id],
    },
    {
      organizationId: org._id,
      name: 'Casa Praia',
      code: 'CP-01',
      address: 'Av. Atlântica, 50',
      city: 'Guarapari',
      state: 'ES',
      bedrooms: 3,
      active: true,
      responsibleUserId: owner._id,
      inspectorIds: [],
    },
  ])

  await Item.create([
    {
      organizationId: org._id,
      houseId: casaCentro._id,
      name: 'TV 43"',
      category: 'Eletrônicos',
      room: 'Sala',
      quantity: 1,
      condition: 'Bom',
      unitValue: 1800,
      tagRfid: 'RFID-TV-001',
    },
    {
      organizationId: org._id,
      houseId: casaCentro._id,
      name: 'Cafeteira',
      category: 'Cozinha',
      room: 'Cozinha',
      quantity: 1,
      condition: 'Bom',
      unitValue: 250,
      tagRfid: 'RFID-CAF-001',
    },
    {
      organizationId: org._id,
      houseId: casaPraia._id,
      name: 'Ar-condicionado',
      category: 'Eletrônicos',
      room: 'Quarto 1',
      quantity: 1,
      condition: 'Novo',
      unitValue: 2200,
      tagRfid: 'RFID-AC-001',
    },
    {
      organizationId: org._id,
      houseId: casaPraia._id,
      name: 'Jogo de lençóis',
      category: 'Enxoval',
      room: 'Quarto 1',
      quantity: 2,
      condition: 'Bom',
      unitValue: 120,
      tagRfid: '',
    },
  ])

  console.log('Seed concluído.')
  console.log(`  org: ${org.name} (${org._id})`)
  console.log('  users: owner@hosthold.local / inspector@hosthold.local (senha123)')
  console.log(`  houses: ${casaCentro.name}, ${casaPraia.name}`)
  console.log('  items: 4')

  await disconnectDb()
}

seed().catch(async (err) => {
  console.error('Seed falhou:', err)
  try {
    await disconnectDb()
  } catch {
    // ignore
  }
  process.exit(1)
})
