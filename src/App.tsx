import { useState } from 'react'
import {
  ArrowRight, ChartNoAxesCombined, Check, ChevronDown, Coffee, CreditCard, LayoutDashboard,
  Minus, Package, Plus, ReceiptText, Search, ShoppingBag, Trash2, Users, UserRoundCog, Wallet,
} from 'lucide-react'
import { Management } from './Management'
import {
  cartLines, categories, completeSale, initialShop, lineTotal, money, storageKey,
} from './store'
import type { Cart, Category, Channel, Payment, Shop } from './store'

const navigation = [
  { id: 'register', label: 'Caisse', icon: ShoppingBag },
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'products', label: 'Produits', icon: Coffee },
  { id: 'stock', label: 'Stock', icon: Package },
  { id: 'orders', label: 'Commandes', icon: ReceiptText },
  { id: 'customers', label: 'Clients', icon: Users },
  { id: 'employees', label: 'Employés', icon: UserRoundCog },
  { id: 'reports', label: 'Rapports', icon: ChartNoAxesCombined },
] as const
export type Screen = typeof navigation[number]['id']

function loadShop(): { data: Shop; error: string } {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return { data: initialShop, error: '' }
    const data: Shop = JSON.parse(raw)
    if (![data.products, data.customers, data.employees, data.orders].every(Array.isArray)) {
      throw new Error('Format de données invalide.')
    }
    return { data, error: '' }
  } catch {
    return { data: initialShop, error: 'Données locales illisibles ou inaccessibles. Les modifications sont bloquées pour ne pas les écraser.' }
  }
}

export default function App() {
  const [initial] = useState(loadShop)
  const [shop, setShop] = useState(initial.data)
  const [screen, setScreen] = useState<Screen>('register')
  const [employeeId, setEmployeeId] = useState('')
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null)

  function save(data: Shop, text: string): boolean {
    if (initial.error) return false
    try {
      localStorage.setItem(storageKey, JSON.stringify(data))
    } catch {
      setFeedback({ text: 'Enregistrement impossible sur cette tablette. Aucun changement appliqué.', error: true })
      return false
    }
    setShop(data)
    setFeedback({ text, error: false })
    return true
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-icon"><Coffee size={23} /></div><div>
          <strong>L’Atelier Café</strong><span>ESPACE DE GESTION</span>
        </div></div>
        <nav aria-label="Navigation principale">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => { setScreen(id); setFeedback(null) }}
              aria-current={screen === id ? 'page' : undefined} title={label}>
              <Icon size={20} /><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="device"><span className="status-dot" /> Données sur cet appareil</div>
      </aside>
      <main className="workspace">
        <header className="topbar">
          <div><span className="top-parent">Espace de gestion</span><span className="top-slash"> / </span>
            <strong>{navigation.find(item => item.id === screen)?.label}</strong></div>
          <label className="operator"><UserRoundCog size={17} /><span className="sr-only">Employé en service</span>
            <select value={employeeId} onChange={event => setEmployeeId(event.target.value)}>
              <option value="">Aucun employé sélectionné</option>
              {shop.employees.map(employee => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
            </select><ChevronDown size={15} aria-hidden="true" />
          </label>
        </header>
        <div className="workspace-body">
          {initial.error && <p className="notice error" role="alert">{initial.error}</p>}
          {feedback && <p className={`notice ${feedback.error ? 'error' : ''}`} role={feedback.error ? 'alert' : 'status'}>
            {!feedback.error && <Check size={18} />}{feedback.text}
            <button type="button" onClick={() => setFeedback(null)} aria-label="Fermer la notification">×</button>
          </p>}
          <div hidden={screen !== 'register'}>
            <Register shop={shop} employeeId={employeeId} save={save} reportError={text => setFeedback({ text, error: true })} />
          </div>
          {screen !== 'register' && <Management key={screen} screen={screen} shop={shop} save={save} />}
        </div>
      </main>
    </div>
  )
}

function Register({ shop, employeeId, save, reportError }: {
  shop: Shop; employeeId: string; save: (data: Shop, message: string) => boolean; reportError: (message: string) => void
}) {
  const [cart, setCart] = useState<Cart>({})
  const [category, setCategory] = useState<Category | 'Tout'>('Tout')
  const [search, setSearch] = useState('')
  const [channel, setChannel] = useState<Channel>('Sur place')
  const [customerId, setCustomerId] = useState('')
  const [paying, setPaying] = useState(false)
  const products = shop.products.filter(product =>
    (category === 'Tout' || product.category === category) &&
    product.name.toLocaleLowerCase('fr').includes(search.trim().toLocaleLowerCase('fr')),
  )
  const lines = cartLines(shop.products, cart)
  const count = lines.reduce((sum, line) => sum + line.quantity, 0)
  const total = lineTotal(lines)

  function change(id: string, delta: number) {
    setCart(previous => {
      const quantity = (previous[id] ?? 0) + delta
      const product = shop.products.find(item => item.id === id)
      if (!product || (delta > 0 && quantity > product.stock)) return previous
      const next = { ...previous }
      if (quantity <= 0) delete next[id]
      else next[id] = quantity
      return next
    })
    setPaying(false)
  }

  function pay(payment: Payment) {
    let sale: ReturnType<typeof completeSale>
    try {
      sale = completeSale(shop, cart, { channel, payment, customerId, employeeId })
    } catch (error) {
      reportError(error instanceof Error ? error.message : 'Impossible de valider la commande.')
      return
    }
    if (save(sale.shop, `Commande #${sale.order.id} enregistrée · ${money(sale.order.total)} · ${payment}`)) {
      setCart({})
      setCustomerId('')
      setPaying(false)
    }
  }

  return (
    <div className="register-layout">
      <section className="catalog" aria-label="Catalogue de caisse">
        <div className="intro">
          <div className="eyebrow"><Coffee size={15} /> SERVICE EN COURS</div>
          <h1>Point de vente</h1>
          <p>Sélectionnez les articles pour créer une commande.</p>
        </div>
        <label className="search"><Search size={19} /><span className="sr-only">Rechercher un produit</span>
          <input type="search" value={search} onChange={event => setSearch(event.target.value)}
            placeholder="Rechercher un produit…" />
        </label>
        <div className="categories" aria-label="Catégories">
          {(['Tout', ...categories] as const).map(item =>
            <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>,
          )}
        </div>
        <div className="flex items-center justify-between gap-3 section-heading">
          <h2>{category === 'Tout' ? 'Tous les produits' : category}</h2>
          <span>{products.length} {products.length === 1 ? 'article' : 'articles'}</span>
        </div>
        {products.length ? <div className="product-grid">
          {products.map(product => (
            <button type="button" className="product" key={product.id}
              disabled={(cart[product.id] ?? 0) >= product.stock}
              onClick={() => change(product.id, 1)} aria-label={`Ajouter ${product.name}`}>
              <div className="product-art" data-category={product.category}>
                <span aria-hidden="true">{product.icon}</span>
                {product.stock === 0 && <small>Épuisé</small>}
              </div>
              <div className="product-info"><span className="product-category">{product.category}</span>
                <strong>{product.name}</strong>
                <div className="flex items-center justify-between gap-2"><b>{money(product.price)}</b>
                  <span className="product-add"><Plus size={17} /></span></div>
              </div>
            </button>
          ))}
        </div> : <p className="empty-panel">Aucun produit ne correspond à votre recherche.</p>}
      </section>

      <section className="ticket" aria-label="Commande en cours">
        <div className="ticket-header">
          <div className="flex items-center gap-3">
            <span className="ticket-icon"><ReceiptText size={20} /></span><div>
              <h2>Commande en cours</h2><p>Ticket #{(shop.orders[0]?.id ?? 1000) + 1}</p>
            </div>
          </div>
          {count > 0 && <button type="button" className="icon-button" aria-label="Vider le panier"
            onClick={() => { setCart({}); setPaying(false) }}><Trash2 size={18} /></button>}
        </div>
        <div className="service-toggle" aria-label="Mode de service">
          {(['Sur place', 'À emporter'] as const).map(item => <button key={item} type="button"
            aria-pressed={channel === item} onClick={() => setChannel(item)}>{item}</button>)}
        </div>
        {count ? <div className="ticket-lines">
          {lines.map(line => {
            const stock = shop.products.find(product => product.id === line.productId)?.stock ?? 0
            return <div className="ticket-line" key={line.productId}>
              <div className="flex items-baseline justify-between gap-3"><strong>{line.name}</strong><b>{money(line.price * line.quantity)}</b></div>
              <div className="flex items-center gap-2">
                <button type="button" className="icon-button" onClick={() => change(line.productId, -1)} aria-label={`Retirer ${line.name}`}><Minus size={16} /></button>
                <span>{line.quantity}</span>
                <button type="button" className="icon-button" onClick={() => change(line.productId, 1)}
                  disabled={line.quantity >= stock} aria-label={`Ajouter une unité de ${line.name}`}><Plus size={16} /></button>
              </div>
              {line.quantity > stock && <p className="stock-warning">Quantité restante : {stock}</p>}
            </div>
          })}
        </div> : <div className="ticket-empty"><div><ShoppingBag size={28} /></div>
          <strong>Le panier est vide</strong><p>Ajoutez un produit pour commencer.</p></div>}
        <div className="ticket-footer">
          {shop.customers.length > 0 && <label className="field"><span>Client fidélité</span>
            <select value={customerId} onChange={event => setCustomerId(event.target.value)}>
              <option value="">Sans client</option>
              {shop.customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
            </select></label>}
          <div className="flex justify-between total"><span>Total</span><strong>{money(total)}</strong></div>
          {paying ? <div className="payment">
            <p>Enregistrez le mode de paiement reçu.</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="primary" onClick={() => pay('Carte')}><CreditCard size={18} /> Carte</button>
              <button type="button" className="primary" onClick={() => pay('Espèces')}><Wallet size={18} /> Espèces</button>
            </div>
            <button type="button" className="secondary w-full" onClick={() => setPaying(false)}>Retour au panier</button>
          </div> : <button type="button" className="primary w-full" disabled={!count}
            onClick={() => setPaying(true)}>Encaisser <ArrowRight size={18} /></button>}
        </div>
      </section>
    </div>
  )
}
