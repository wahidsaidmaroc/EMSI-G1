export const categories = ['Cafés', 'Boissons froides', 'Pâtisseries', 'Salé'] as const
export const roles = ['Gérant', 'Barista', 'Caissier'] as const
export type Category = typeof categories[number]
export type Role = typeof roles[number]
export type Channel = 'Sur place' | 'À emporter'
export type Payment = 'Carte' | 'Espèces'
export type Product = { id: string; name: string; category: Category; price: number; stock: number; icon: string }
export type Customer = { id: string; name: string; contact: string; points: number }
export type Employee = { id: string; name: string; role: Role }
export type Line = { productId: string; name: string; price: number; quantity: number }
export type Order = {
  id: number; date: string; channel: Channel; payment: Payment; lines: Line[]; total: number
  customer: string; employee: string
}
export type Shop = { products: Product[]; customers: Customer[]; employees: Employee[]; orders: Order[] }
export type Cart = Record<string, number>

export const storageKey = 'atelier-cafe-v1'
export const categoryIcons: Record<Category, string> = {
  Cafés: '☕', 'Boissons froides': '🧋', Pâtisseries: '🥐', Salé: '🥪',
}

export const initialShop: Shop = {
  products: [
    { id: 'espresso', name: 'Espresso', category: 'Cafés', price: 230, stock: 48, icon: '☕' },
    { id: 'latte', name: 'Latte vanille', category: 'Cafés', price: 450, stock: 26, icon: '🥛' },
    { id: 'cappuccino', name: 'Cappuccino', category: 'Cafés', price: 390, stock: 32, icon: '☕' },
    { id: 'iced', name: 'Iced Latte', category: 'Boissons froides', price: 490, stock: 18, icon: '🧋' },
    { id: 'matcha', name: 'Matcha glacé', category: 'Boissons froides', price: 540, stock: 12, icon: '🍵' },
    { id: 'croissant', name: 'Croissant au beurre', category: 'Pâtisseries', price: 260, stock: 4, icon: '🥐' },
    { id: 'cookie', name: 'Cookie chocolat', category: 'Pâtisseries', price: 290, stock: 14, icon: '🍪' },
    { id: 'sandwich', name: 'Sandwich du jour', category: 'Salé', price: 650, stock: 8, icon: '🥪' },
    { id: 'muffin', name: 'Muffin myrtille', category: 'Pâtisseries', price: 340, stock: 3, icon: '🧁' },
  ],
  customers: [],
  employees: [],
  orders: [],
}

export const money = (cents: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(cents / 100)

export function localDay(date: Date): string {
  const pad = (number: number) => String(number).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function cartLines(products: Product[], cart: Cart): Line[] {
  return products.flatMap(product => {
    const quantity = cart[product.id] ?? 0
    return quantity > 0 ? [{ productId: product.id, name: product.name, price: product.price, quantity }] : []
  })
}

export const lineTotal = (lines: Line[]) => lines.reduce((total, line) => total + line.price * line.quantity, 0)

export function completeSale(
  shop: Shop,
  cart: Cart,
  details: { channel: Channel; payment: Payment; customerId: string; employeeId: string },
  date = new Date(),
): { shop: Shop; order: Order } {
  const lines = cartLines(shop.products, cart)
  if (!lines.length || lines.length !== Object.keys(cart).length) {
    throw new Error('Le panier est vide ou contient un produit indisponible.')
  }
  for (const line of lines) {
    const product = shop.products.find(item => item.id === line.productId)
    if (!product || !Number.isSafeInteger(line.quantity) || line.quantity > product.stock) {
      throw new Error(`Stock insuffisant ou quantité invalide : ${line.name}.`)
    }
  }
  const total = lineTotal(lines)
  const customer = shop.customers.find(item => item.id === details.customerId)
  const employee = shop.employees.find(item => item.id === details.employeeId)
  const order: Order = {
    id: (shop.orders[0]?.id ?? 1000) + 1, date: date.toISOString(),
    channel: details.channel, payment: details.payment, lines, total,
    customer: customer?.name ?? '', employee: employee?.name ?? '',
  }
  return {
    order,
    shop: {
      ...shop,
      products: shop.products.map(product => ({ ...product, stock: product.stock - (cart[product.id] ?? 0) })),
      customers: shop.customers.map(item =>
        item.id === customer?.id ? { ...item, points: item.points + Math.floor(total / 100) } : item,
      ),
      orders: [order, ...shop.orders],
    },
  }
}

export function salesCsv(orders: Order[]): string {
  const cell = (value: string) => `"${value.replace(/"/g, '""')}"`
  return [
    'Commande;Date;Service;Paiement;Total EUR',
    ...orders.map(order => [
      order.id,
      cell(order.date),
      cell(order.channel),
      cell(order.payment),
      (order.total / 100).toFixed(2).replace('.', ','),
    ].join(';')),
  ].join('\r\n')
}
