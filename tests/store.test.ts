import assert from 'node:assert/strict'
import { test } from 'node:test'
import { completeSale, initialShop, salesCsv } from '../src/store.ts'

const details = { channel: 'À emporter', payment: 'Carte', customerId: 'customer-1', employeeId: 'employee-1' } as const
const date = new Date('2026-12-25T09:30:00Z')

test('une vente enregistre les prix, déduit le stock et attribue les points', () => {
  const source = {
    ...initialShop,
    customers: [{ id: 'customer-1', name: 'Camille', contact: '', points: 2 }],
    employees: [{ id: 'employee-1', name: 'Sam', role: 'Barista' as const }],
  }
  const sale = completeSale(source, { espresso: 2, croissant: 1 }, details, date)
  assert.equal(sale.order.id, 1001)
  assert.equal(sale.order.total, 720)
  assert.equal(sale.order.customer, 'Camille')
  assert.equal(sale.order.employee, 'Sam')
  assert.equal(sale.shop.customers[0].points, 9)
  assert.equal(sale.shop.products.find(product => product.id === 'croissant')?.stock, 3)
  assert.equal(source.products.find(product => product.id === 'croissant')?.stock, 4)
  assert.equal(completeSale(sale.shop, { espresso: 1 }, details).order.id, 1002)
})

test('un panier dépassant le stock ou contenant un produit inconnu est refusé', () => {
  assert.throws(() => completeSale(initialShop, { croissant: 5 }, details), /Stock insuffisant/)
  assert.throws(() => completeSale(initialShop, { espresso: 1, unknown: 1 }, details), /produit indisponible/)
  assert.throws(() => completeSale(initialShop, { espresso: 0.5 }, details), /quantité invalide/)
})

test('le rapport CSV utilise des montants décimaux et délimiteurs français', () => {
  const { order } = completeSale(initialShop, { latte: 1 }, details, date)
  assert.equal(salesCsv([order]),
    'Commande;Date;Service;Paiement;Total EUR\r\n1001;"2026-12-25T09:30:00.000Z";"À emporter";"Carte";4,50')
})
