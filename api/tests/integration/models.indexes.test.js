import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { connectDb, disconnectDb } from '../../src/shared/db.js'
import {
  Organization,
  User,
  House,
  Item,
  Inspection,
} from '../../src/shared/models.js'

describe('Mongo schemas e índices (#1)', () => {
  /** @type {MongoMemoryServer} */
  let mongoServer

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create()
    await connectDb(mongoServer.getUri())
  })

  afterAll(async () => {
    await disconnectDb()
    if (mongoServer) {
      await mongoServer.stop()
    }
  })

  it('cria organization, user, house, item e inspection embutindo readings/findings', async () => {
    const org = await Organization.create({ name: 'Org Teste' })

    const user = await User.create({
      organizationId: org._id,
      name: 'Owner',
      email: 'owner@test.local',
      passwordHash: 'hash',
      role: 'owner',
    })

    const house = await House.create({
      organizationId: org._id,
      name: 'Casa A',
      code: 'A-01',
    })

    const item = await Item.create({
      organizationId: org._id,
      houseId: house._id,
      name: 'TV',
      quantity: 1,
      tagRfid: 'TAG-001',
    })

    const inspection = await Inspection.create({
      organizationId: org._id,
      houseId: house._id,
      inspectorId: user._id,
      type: 'checkout',
      status: 'em_andamento',
      readings: [{ tagRfid: 'TAG-001', source: 'manual' }],
      findings: [],
    })

    expect(org._id).toBeTruthy()
    expect(user.organizationId.toString()).toBe(org._id.toString())
    expect(user.locale).toBe('pt-BR')
    expect(user.theme).toBe('system')
    expect(item.tagRfid).toBe('TAG-001')
    expect(inspection.readings).toHaveLength(1)
    expect(inspection.findings).toEqual([])
  })

  it('aplica índices críticos (email, tag RFID parcial, vistoria aberta por casa)', async () => {
    const collections = await mongoose.connection.db.listCollections().toArray()
    const names = collections.map((c) => c.name)

    expect(names).toEqual(
      expect.arrayContaining(['organizations', 'users', 'houses', 'items', 'inspections']),
    )

    const userIndexes = await User.collection.indexes()
    expect(userIndexes.some((idx) => idx.unique && idx.key.email === 1)).toBe(true)

    const itemIndexes = await Item.collection.indexes()
    const tagIndex = itemIndexes.find(
      (idx) => idx.unique && idx.key.organizationId === 1 && idx.key.tagRfid === 1,
    )
    expect(tagIndex).toBeTruthy()
    expect(tagIndex.partialFilterExpression).toMatchObject({
      tagRfid: { $type: 'string', $gt: '' },
    })

    const inspectionIndexes = await Inspection.collection.indexes()
    const openHouseIndex = inspectionIndexes.find(
      (idx) => idx.unique && idx.key.houseId === 1 && idx.partialFilterExpression?.status === 'em_andamento',
    )
    expect(openHouseIndex).toBeTruthy()
  })

  it('rejeita tag RFID duplicada na mesma organização', async () => {
    const org = await Organization.create({ name: 'Org Tags' })
    const house = await House.create({
      organizationId: org._id,
      name: 'Casa Tags',
    })

    await Item.create({
      organizationId: org._id,
      houseId: house._id,
      name: 'Item 1',
      quantity: 1,
      tagRfid: 'DUP-001',
    })

    await expect(
      Item.create({
        organizationId: org._id,
        houseId: house._id,
        name: 'Item 2',
        quantity: 1,
        tagRfid: 'DUP-001',
      }),
    ).rejects.toMatchObject({ code: 11000 })
  })

  it('permite múltiplos itens sem tag RFID', async () => {
    const org = await Organization.create({ name: 'Org Sem Tag' })
    const house = await House.create({
      organizationId: org._id,
      name: 'Casa Sem Tag',
    })

    await Item.create({
      organizationId: org._id,
      houseId: house._id,
      name: 'Lençol A',
      quantity: 1,
      tagRfid: '',
    })

    await expect(
      Item.create({
        organizationId: org._id,
        houseId: house._id,
        name: 'Lençol B',
        quantity: 1,
        tagRfid: '',
      }),
    ).resolves.toBeTruthy()
  })

  it('impede duas vistorias em_andamento na mesma casa', async () => {
    const org = await Organization.create({ name: 'Org Insp' })
    const inspector = await User.create({
      organizationId: org._id,
      name: 'Inspector',
      email: 'insp@test.local',
      passwordHash: 'hash',
      role: 'inspector',
    })
    const house = await House.create({
      organizationId: org._id,
      name: 'Casa Insp',
    })

    await Inspection.create({
      organizationId: org._id,
      houseId: house._id,
      inspectorId: inspector._id,
      status: 'em_andamento',
    })

    await expect(
      Inspection.create({
        organizationId: org._id,
        houseId: house._id,
        inspectorId: inspector._id,
        status: 'em_andamento',
      }),
    ).rejects.toMatchObject({ code: 11000 })
  })
})
