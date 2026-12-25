import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { ArrowDownToLine, Coffee, Package, ReceiptText, TrendingUp, Wallet } from 'lucide-react'
import type { Screen } from './App'
import { categories, categoryIcons, localDay, money, roles, salesCsv } from './store'
import type { Category, Order, Product, Role, Shop } from './store'

type Props = { shop: Shop; save: (data: Shop, message: string) => boolean }
const stockThreshold = 5
const timestamp = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' })

export function Management({ screen, ...props }: Props & { screen: Exclude<Screen, 'register'> }) {
  switch (screen) {
    case 'dashboard': return <Dashboard shop={props.shop} />
    case 'products': return <Products {...props} />
    case 'stock': return <Stock {...props} />
    case 'orders': return <History orders={props.shop.orders} />
    case 'customers': return <People {...props} kind="customers" />
    case 'employees': return <People {...props} kind="employees" />
    case 'reports': return <Reports orders={props.shop.orders} />
  }
}

function Heading({ title, text }: { title: string; text: string }) {
  return <div className="intro"><div className="eyebrow"><Coffee size={15} /> GESTION DU CAFÉ</div><h1>{title}</h1><p>{text}</p></div>
}

function Table({ headings, rows, empty, label }: { headings: string[]; rows: ReactNode[][]; empty: string; label: string }) {
  return <div className="table-panel">
    {rows.length ? <table aria-label={label}>
      <thead><tr>{headings.map(heading => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
      <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, column) => <td key={headings[column]}>{cell}</td>)}</tr>)}</tbody>
    </table> : <p className="empty-panel">{empty}</p>}
  </div>
}

function OrderTable({ orders }: { orders: Order[] }) {
  return <Table label="Liste des commandes" headings={['Ticket', 'Date', 'Articles', 'Service', 'Paiement', 'Client', 'Employé', 'Total']}
    empty="Aucune commande enregistrée sur cette période."
    rows={orders.map(order => [
      <strong>#{order.id}</strong>, timestamp.format(new Date(order.date)),
      order.lines.map(line => `${line.quantity} × ${line.name}`).join(', '), order.channel,
      order.payment, order.customer || '—', order.employee || '—', <strong>{money(order.total)}</strong>,
    ])} />
}

function Dashboard({ shop }: { shop: Shop }) {
  const today = localDay(new Date())
  const orders = shop.orders.filter(order => localDay(new Date(order.date)) === today)
  const revenue = orders.reduce((sum, order) => sum + order.total, 0)
  const lowStock = shop.products.filter(product => product.stock <= stockThreshold)
  const metrics = [
    { icon: Wallet, label: 'Ventes du jour', value: money(revenue) },
    { icon: ReceiptText, label: 'Commandes du jour', value: orders.length },
    { icon: TrendingUp, label: 'Panier moyen', value: money(orders.length ? revenue / orders.length : 0) },
    { icon: Package, label: 'Produits à réapprovisionner', value: lowStock.length },
  ]
  return <>
    <Heading title="Tableau de bord" text="Suivez l’activité de votre coffee shop aujourd’hui." />
    <div className="metric-grid">{metrics.map(({ icon: Icon, label, value }) => <div className="metric" key={label}>
      <span className="ticket-icon"><Icon size={20} /></span><p>{label}</p><strong>{value}</strong>
    </div>)}</div>
    <h2 className="management-heading">Dernières commandes du jour</h2>
    <OrderTable orders={orders.slice(0, 5)} />
  </>
}

function Products({ shop, save }: Props) {
  const [editing, setEditing] = useState<Product | null>(null)
  const [creating, setCreating] = useState(false)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim()
    const category = categories.find(item => item === form.get('category'))
    const price = Math.round(Number(form.get('price')) * 100)
    if (!name || !category || !Number.isSafeInteger(price) || price < 1) {
      setError('Indiquez un nom, une catégorie et un prix positif.')
      return
    }
    const product: Product = {
      id: editing?.id ?? `product-${shop.products.length + 1}`, name, category, price,
      stock: editing?.stock ?? 0, icon: editing?.category === category ? editing.icon : categoryIcons[category],
    }
    if (save({ ...shop, products: editing ? shop.products.map(item => item.id === product.id ? product : item) : [...shop.products, product] },
      editing ? 'Produit modifié.' : 'Produit ajouté. Indiquez sa quantité dans Stock.')) {
      setEditing(null)
      setCreating(false)
      setError('')
    }
  }
  const [error, setError] = useState('')
  return <>
    <Heading title="Produits" text="Gérez les articles, catégories et prix du catalogue de caisse." />
    <button className="primary mb-5" onClick={() => { setEditing(null); setCreating(true); setError('') }}>Ajouter un produit</button>
    {(creating || editing) && <form key={editing?.id ?? 'new'} className="edit-panel" onSubmit={submit}>
      <h2>{editing ? 'Modifier le produit' : 'Nouveau produit'}</h2>
      <div className="form-fields">
        <label className="field">Nom du produit<input name="name" required maxLength={80} defaultValue={editing?.name} /></label>
        <label className="field">Catégorie<select name="category" defaultValue={editing?.category}>
          {categories.map((category: Category) => <option key={category}>{category}</option>)}
        </select></label>
        <label className="field">Prix TTC (€)<input name="price" type="number" min="0.01" max="99999" step="0.01" required
          defaultValue={editing ? editing.price / 100 : undefined} /></label>
      </div>
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="primary">Enregistrer le produit</button>
        <button className="secondary" type="button" onClick={() => { setEditing(null); setCreating(false); setError('') }}>Annuler</button>
      </div>
    </form>}
    <Table label="Produits du catalogue" headings={['Produit', 'Catégorie', 'Prix TTC', 'Action']} empty="Aucun produit."
      rows={shop.products.map(product => [<strong>{product.name}</strong>, product.category, money(product.price),
        <button className="secondary" type="button" aria-label={`Modifier ${product.name}`}
          onClick={() => { setEditing(product); setCreating(false); setError('') }}>Modifier</button>,
      ])} />
  </>
}

function Stock({ shop, save }: Props) {
  const [editing, setEditing] = useState<Product | null>(null)
  const [error, setError] = useState('')
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing) return
    const stock = Number(new FormData(event.currentTarget).get('stock'))
    if (!Number.isSafeInteger(stock) || stock < 0) {
      setError('La quantité doit être un nombre entier positif ou nul.')
      return
    }
    if (save({ ...shop, products: shop.products.map(product => product.id === editing.id ? { ...product, stock } : product) },
      `Stock mis à jour : ${editing.name}.`)) setEditing(null)
  }
  return <>
    <Heading title="Stock" text="Mettez à jour les quantités disponibles. Les ventes les déduisent automatiquement." />
    {editing && <form className="edit-panel" key={editing.id} onSubmit={submit}>
      <h2>Ajuster le stock : {editing.name}</h2>
      <label className="field">Quantité disponible
        <input name="stock" type="number" min="0" max="999999" step="1" required defaultValue={editing.stock} />
      </label>
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="primary">Enregistrer le stock</button>
        <button className="secondary" type="button" onClick={() => setEditing(null)}>Annuler</button>
      </div>
    </form>}
    <Table label="Quantités en stock" headings={['Produit', 'Quantité', 'État', 'Action']} empty="Aucun produit à gérer."
      rows={shop.products.map(product => [<strong>{product.name}</strong>, product.stock,
        <span className={`badge ${product.stock <= stockThreshold ? 'low' : ''}`}>
          {product.stock === 0 ? 'Épuisé' : product.stock <= stockThreshold ? 'Stock faible' : 'Disponible'}
        </span>,
        <button type="button" className="secondary" aria-label={`Ajuster le stock de ${product.name}`}
          onClick={() => { setEditing(product); setError('') }}>Ajuster</button>,
      ])} />
  </>
}

function People({ kind, shop, save }: Props & { kind: 'customers' | 'employees' }) {
  const isCustomer = kind === 'customers'
  const [error, setError] = useState('')
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const target = event.currentTarget
    const form = new FormData(target)
    const name = String(form.get('name')).trim()
    if (!name) {
      setError('Indiquez un nom.')
      return
    }
    let updated: Shop
    if (isCustomer) {
      const id = `customer-${shop.customers.length + 1}`
      updated = { ...shop, customers: [...shop.customers, { id, name, contact: String(form.get('contact')).trim(), points: 0 }] }
    } else {
      const role = roles.find(item => item === form.get('role'))
      if (!role) {
        setError('Sélectionnez un rôle valide.')
        return
      }
      const id = `employee-${shop.employees.length + 1}`
      updated = { ...shop, employees: [...shop.employees, { id, name, role }] }
    }
    if (save(updated, isCustomer ? 'Client ajouté.' : 'Employé ajouté. Vous pouvez le sélectionner en haut de la caisse.')) {
      target.reset()
      setError('')
    }
  }
  return <>
    <Heading title={isCustomer ? 'Clients et fidélité' : 'Employés'} text={isCustomer
      ? 'Associez un client à une vente pour lui attribuer un point par euro entier dépensé.'
      : 'Associez un employé aux ventes. Les rôles sont informatifs et ne donnent pas de droits d’accès.'} />
    <form className="edit-panel" onSubmit={submit}>
      <h2>{isCustomer ? 'Nouveau client' : 'Nouvel employé'}</h2>
      <div className="form-fields">
        <label className="field">Nom<input name="name" required maxLength={80} /></label>
        {isCustomer ? <label className="field">Contact (facultatif)<input name="contact" maxLength={120} /></label>
          : <label className="field">Rôle<select name="role">{roles.map((role: Role) => <option key={role}>{role}</option>)}</select></label>}
      </div>
      {error && <p className="notice error" role="alert">{error}</p>}
      <button className="primary">{isCustomer ? 'Ajouter le client' : 'Ajouter l’employé'}</button>
    </form>
    {isCustomer ? <Table label="Liste des clients" headings={['Client', 'Contact', 'Points']} empty="Aucun client enregistré."
      rows={shop.customers.map(customer => [<strong>{customer.name}</strong>, customer.contact || '—', customer.points])} />
      : <Table label="Liste des employés" headings={['Employé', 'Rôle']} empty="Aucun employé enregistré."
        rows={shop.employees.map(employee => [<strong>{employee.name}</strong>, employee.role])} />}
  </>
}

function History({ orders }: { orders: Order[] }) {
  return <>
    <Heading title="Commandes" text="Retrouvez les tickets enregistrés sur cette tablette." />
    <OrderTable orders={orders} />
  </>
}

function Reports({ orders }: { orders: Order[] }) {
  const [day, setDay] = useState(localDay(new Date()))
  const filtered = orders.filter(order => !day || localDay(new Date(order.date)) === day)
  const total = filtered.reduce((sum, order) => sum + order.total, 0)
  function download() {
    const url = URL.createObjectURL(new Blob(['\uFEFF', salesCsv(filtered)], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `ventes-${day || 'toutes'}.csv`
    anchor.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <>
    <Heading title="Rapports de ventes" text="Consultez les ventes par jour et exportez-les vers votre tableur." />
    <div className="report-controls">
      <label className="field">Jour<input type="date" value={day} onChange={event => setDay(event.target.value)} /></label>
      <button className="secondary" onClick={() => setDay('')}>Tous les jours</button>
      <button className="primary" disabled={!filtered.length} onClick={download}><ArrowDownToLine size={18} /> Exporter le CSV</button>
    </div>
    <div className="metric-grid">
      <div className="metric"><p>Chiffre d’affaires</p><strong>{money(total)}</strong></div>
      <div className="metric"><p>Carte</p><strong>{money(filtered.filter(order => order.payment === 'Carte').reduce((sum, order) => sum + order.total, 0))}</strong></div>
      <div className="metric"><p>Espèces</p><strong>{money(filtered.filter(order => order.payment === 'Espèces').reduce((sum, order) => sum + order.total, 0))}</strong></div>
    </div>
    <OrderTable orders={filtered} />
  </>
}
