import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './form.css';
import './viewport.css';
import './multibranch.css';
import { BRANCHES, CASH_REGISTERS, loadLocalSales, loadOperatingContext, saveLocalSales, saveOperatingContext } from './multibranch';

const products = [
  { id: 1, name: 'Café americano', price: 2200, category: 'Bebidas', icon: '☕', color: '#f7e4cb' },
  { id: 2, name: 'Cappuccino', price: 2800, category: 'Bebidas', icon: '☕', color: '#f5d8bd' },
  { id: 3, name: 'Té chai', price: 2400, category: 'Bebidas', icon: '🍵', color: '#f4e8c8' },
  { id: 4, name: 'Croissant', price: 1900, category: 'Panadería', icon: '🥐', color: '#f4d69b' },
  { id: 5, name: 'Sándwich pollo', price: 4900, category: 'Comida', icon: '🥪', color: '#dceac8' },
  { id: 6, name: 'Tostada aguacate', price: 5200, category: 'Comida', icon: '🥑', color: '#d5e8bd' },
  { id: 7, name: 'Cookie chocolate', price: 1500, category: 'Panadería', icon: '🍪', color: '#ebd2a9' },
  { id: 8, name: 'Jugo natural', price: 3200, category: 'Bebidas', icon: '🍊', color: '#f8d7a3' },
];

const money = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 });
const STORAGE_KEY = 'punto-simple-products';
const productIcons = ['☕', '🍵', '🧃', '🥤', '🧋', '🍶', '🍹', '🍊', '🍋', '🍓', '🍍', '🥭', '🍺', '🍻', '🍷', '🥂', '🍾', '🥃', '🥐', '🥪', '🥑', '🍪', '🍰', '🍕', '🍔', '🥗', '🛍️', '✨'];
const blankDraft = { name: '', category: 'Bebidas', price: '', icon: '🛍️', color: '#dce9b5', image: '' };

const loadProducts = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : products;
  } catch {
    return products;
  }
};

function App() {
  const [productList, setProductList] = useState(loadProducts);
  const [cart, setCart] = useState([{ ...products[0], qty: 1 }, { ...products[4], qty: 1 }]);
  const [category, setCategory] = useState('Todos');
  const [query, setQuery] = useState('');
  const [discount, setDiscount] = useState(0);
  const [paid, setPaid] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showManager, setShowManager] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [managerQuery, setManagerQuery] = useState('');
  const [draft, setDraft] = useState(blankDraft);
  const [imageError, setImageError] = useState('');
  const [formPosition, setFormPosition] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState(null);
  const [operatingContext, setOperatingContext] = useState(loadOperatingContext);
  const [localSales, setLocalSales] = useState(loadLocalSales);
  const [showContext, setShowContext] = useState(false);

  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(productList)), [productList]);
  useEffect(() => saveOperatingContext(operatingContext), [operatingContext]);
  useEffect(() => saveLocalSales(localSales), [localSales]);

  const activeBranch = BRANCHES.find(branch => branch.id === operatingContext.branchId);
  const activeRegister = CASH_REGISTERS.find(register => register.id === operatingContext.registerId);
  const pendingSyncCount = localSales.filter(sale => sale.syncStatus === 'pending').length;
  const categories = ['Todos', ...new Set(productList.map(p => p.category))];
  const shown = productList.filter(p => (category === 'Todos' || p.category === category) && p.name.toLowerCase().includes(query.toLowerCase()));
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discountValue = Math.round(subtotal * discount / 100);
  const tax = Math.round((subtotal - discountValue) * .19);
  const total = subtotal - discountValue + tax;
  const items = cart.reduce((sum, item) => sum + item.qty, 0);

  const add = product => {
    setPaid(false);
    setCart(current => {
      const found = current.find(i => i.id === product.id);
      return found ? current.map(i => i.id === product.id ? { ...i, qty: i.qty + 1 } : i) : [...current, { ...product, qty: 1 }];
    });
  };
  const adjust = (id, amount) => setCart(current => current.flatMap(i => i.id === id ? (i.qty + amount > 0 ? [{ ...i, qty: i.qty + amount }] : []) : [i]));
  const openCreateForm = () => {
    setEditingId(null);
    setDraft({ ...blankDraft });
    setImageError('');
    setFormPosition({ x: 0, y: 0 });
    setShowForm(true);
  };
  const saveProduct = event => {
    event.preventDefault();
    const price = Number(draft.price);
    if (!draft.name.trim() || !draft.category.trim() || !Number.isFinite(price) || price <= 0) return;
    const product = { ...draft, id: editingId ?? Date.now(), name: draft.name.trim(), category: draft.category.trim(), price };
    setProductList(current => editingId ? current.map(item => item.id === editingId ? product : item) : [...current, product]);
    if (editingId) setCart(current => current.map(item => item.id === editingId ? { ...product, qty: item.qty } : item));
    setCategory('Todos');
    setDraft({ ...blankDraft });
    setImageError('');
    setEditingId(null);
    setShowForm(false);
  };
  const editProduct = product => {
    setEditingId(product.id);
    setDraft({ ...blankDraft, ...product, price: String(product.price) });
    setImageError('');
    setFormPosition({ x: 0, y: 0 });
    setShowManager(false);
    setShowForm(true);
  };
  const removeProduct = product => {
    if (!window.confirm(`¿Eliminar “${product.name}”? Esta acción no se puede deshacer.`)) return;
    setProductList(current => current.filter(item => item.id !== product.id));
    setCart(current => current.filter(item => item.id !== product.id));
  };
  const selectImage = event => {
    const file = event.target.files?.[0];
    setImageError('');
    if (!file) return;
    if (!file.type.startsWith('image/')) return setImageError('Selecciona un archivo de imagen válido.');
    if (file.size > 900000) return setImageError('La imagen debe pesar menos de 900 KB.');
    const reader = new FileReader();
    reader.onload = () => setDraft(current => ({ ...current, image: reader.result }));
    reader.readAsDataURL(file);
  };
  const startDrag = event => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragStart({ x: event.clientX, y: event.clientY, initialX: formPosition.x, initialY: formPosition.y });
  };
  const dragForm = event => {
    if (!dragStart) return;
    setFormPosition({ x: dragStart.initialX + event.clientX - dragStart.x, y: dragStart.initialY + event.clientY - dragStart.y });
  };
  const stopDrag = () => setDragStart(null);
  const selectBranch = branchId => {
    const firstRegister = CASH_REGISTERS.find(register => register.branchId === branchId);
    setOperatingContext({ branchId, registerId: firstRegister.id });
  };
  const completeSale = () => {
    if (!cart.length || paid) return;
    setLocalSales(current => [...current, {
      id: globalThis.crypto?.randomUUID?.() ?? `venta-${Date.now()}`,
      branchId: operatingContext.branchId,
      registerId: operatingContext.registerId,
      createdAt: new Date().toISOString(),
      items: cart,
      subtotal,
      discount: discountValue,
      tax,
      total,
      syncStatus: 'pending',
    }]);
    setPaid(true);
  };

  return <><main className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">P</span><span>punto<span>simple</span></span></div>
      <nav><button className="nav active">▦ <span>Ventas</span></button><button className="nav" onClick={() => setShowManager(true)}>◫ <span>Productos</span></button><button className="nav">◷ <span>Historial</span></button><button className="nav">◯ <span>Clientes</span></button></nav>
      <button className="profile branch-context" onClick={() => setShowContext(true)}><div className="avatar">MG</div><div><b>María González</b><small>{activeRegister?.name} · {activeBranch?.name}</small></div><span>⌄</span></button>
    </aside>
    <section className="catalog">
      <header><div><p className="eyebrow">CAJA REGISTRADORA</p><h1>Nueva venta</h1><p className="date">{activeBranch?.name} · {activeRegister?.name}</p></div><div className="top-actions"><button className="square" onClick={() => setShowContext(true)} title="Cambiar sucursal o caja">⌕</button><button className="square notification">♧<i /></button></div></header>
      <div className="search"><span>⌕</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar productos..."/><kbd>⌘ K</kbd></div>
      <div className="filters">{categories.map(c => <button key={c} className={category === c ? 'selected' : ''} onClick={() => setCategory(c)}>{c}</button>)}</div>
      <div className="section-title"><h2>Productos populares</h2><div><span>{shown.length} productos</span><button className="add-product" onClick={openCreateForm}>+ Agregar producto</button></div></div>
      <div className="popular-products"><div className="product-grid">{shown.map(p => <button className="product" key={p.id} onClick={() => add(p)}><div className="product-image" style={{ background: p.color }}>{p.image ? <img src={p.image} alt="" /> : <span>{p.icon}</span>}<b>＋</b></div><div className="product-info"><strong>{p.name}</strong><small>{p.category}</small><em>{money.format(p.price)}</em></div></button>)}</div></div>
    </section>
    <aside className="order">
      <div className="order-head"><div><p className="eyebrow">PEDIDO ACTUAL</p><h2>Mesa 04 <span>•</span> Para llevar</h2></div><button className="dots">•••</button></div>
      <div className="customer"><span className="customer-icon">♙</span><div><small>Cliente</small><b>Agregar cliente</b></div><span>›</span></div>
      <div className="line-items">{cart.length ? cart.map(item => <div className="line" key={item.id}><div className="mini" style={{ background: item.color }}>{item.image ? <img src={item.image} alt="" /> : item.icon}</div><div className="line-name"><b>{item.name}</b><span>{money.format(item.price)}</span></div><div className="quantity"><button onClick={() => adjust(item.id, -1)}>−</button><b>{item.qty}</b><button onClick={() => adjust(item.id, 1)}>＋</button></div><strong>{money.format(item.price * item.qty)}</strong></div>) : <div className="empty">Tu pedido está vacío.<br/>Selecciona un producto para comenzar.</div>}</div>
      <div className="discount"><span>🏷️</span><b>Descuento</b><div><button onClick={() => setDiscount(Math.max(0, discount - 5))}>−</button><strong>{discount}%</strong><button onClick={() => setDiscount(Math.min(100, discount + 5))}>＋</button></div></div>
      <div className="totals"><div><span>Subtotal <small>({items} artículos)</small></span><b>{money.format(subtotal)}</b></div><div><span>Descuento</span><b className="green">−{money.format(discountValue)}</b></div><div><span>IVA <small>(19%)</small></span><b>{money.format(tax)}</b></div><div className="grand"><span>Total</span><strong>{money.format(total)}</strong></div></div>
      <div className="pay-actions"><button className="hold">Poner en espera</button><button className="pay" disabled={!cart.length || paid} onClick={completeSale}>{paid ? '✓ Pago registrado' : 'Cobrar ahora'} <span>→</span></button></div>
    </aside>
    {showForm && <div className="modal-backdrop" onMouseDown={() => setShowForm(false)}><form className="product-form" style={{ transform: `translate(${formPosition.x}px, ${formPosition.y}px)` }} onSubmit={saveProduct} onMouseDown={event => event.stopPropagation()} onPointerMove={dragForm} onPointerUp={stopDrag} onPointerCancel={stopDrag}><div className="form-title drag-handle" onPointerDown={startDrag}><div><p className="eyebrow">CATÁLOGO</p><h2>{editingId ? 'Editar producto' : 'Agregar producto'}</h2></div><button type="button" onPointerDown={event => event.stopPropagation()} onClick={() => setShowForm(false)}>×</button></div><label>Nombre<input autoFocus required value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} placeholder="Ej. Muffin de arándanos" /></label><label>Categoría<input required value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value })} placeholder="Ej. Panadería" /></label><label>Precio (CLP)<input required min="1" type="number" value={draft.price} onChange={e => setDraft({ ...draft, price: e.target.value })} placeholder="0" /></label><div className="form-row"><label>Color<input type="color" value={draft.color} onChange={e => setDraft({ ...draft, color: e.target.value })} /></label><label>Icono personalizado<input maxLength="4" value={draft.icon} onChange={e => setDraft({ ...draft, icon: e.target.value, image: '' })} /></label></div><div className="visual-picker"><span>Elige un icono</span><div className="icon-picker">{productIcons.map(icon => <button className={draft.icon === icon && !draft.image ? 'chosen' : ''} type="button" key={icon} onClick={() => setDraft({ ...draft, icon, image: '' })}>{icon}</button>)}</div></div><label className="image-upload">Foto del producto<input type="file" accept="image/*" onChange={selectImage} /><span>{draft.image ? 'Cambiar foto' : 'Seleccionar imagen (máx. 900 KB)'}</span></label>{imageError && <p className="image-error">{imageError}</p>}{draft.image && <div className="image-preview"><img src={draft.image} alt="Vista previa" /><button type="button" onClick={() => setDraft({ ...draft, image: '' })}>Quitar foto</button></div>}<button className="save-product" type="submit">{editingId ? 'Guardar cambios' : 'Guardar producto'}</button></form></div>}
    {showManager && <div className="modal-backdrop" onMouseDown={() => setShowManager(false)}><section className="manager-modal" onMouseDown={event => event.stopPropagation()}><div className="manager-head"><div><p className="eyebrow">CATÁLOGO</p><h2>Administrar productos</h2><span>{productList.length} productos guardados</span></div><button type="button" onClick={() => setShowManager(false)}>×</button></div><div className="manager-tools"><input value={managerQuery} onChange={e => setManagerQuery(e.target.value)} placeholder="Buscar producto..." /><button onClick={() => { setShowManager(false); openCreateForm(); }}>+ Nuevo producto</button></div><div className="manager-list">{productList.filter(product => product.name.toLowerCase().includes(managerQuery.toLowerCase()) || product.category.toLowerCase().includes(managerQuery.toLowerCase())).map(product => <article className="manager-item" key={product.id}><div className="manager-image" style={{ background: product.color }}>{product.image ? <img src={product.image} alt="" /> : product.icon}</div><div className="manager-info"><b>{product.name}</b><span>{product.category} · {money.format(product.price)}</span></div><div className="manager-actions"><button onClick={() => editProduct(product)}>Editar</button><button className="delete-product" onClick={() => removeProduct(product)}>Eliminar</button></div></article>)}{!productList.filter(product => product.name.toLowerCase().includes(managerQuery.toLowerCase()) || product.category.toLowerCase().includes(managerQuery.toLowerCase())).length && <p className="manager-empty">No hay productos que coincidan.</p>}</div></section></div>}
    {showContext && <div className="modal-backdrop" onMouseDown={() => setShowContext(false)}><section className="context-modal" onMouseDown={event => event.stopPropagation()}><div className="context-head"><div><p className="eyebrow">OPERACIÓN LOCAL</p><h2>Sucursal y caja</h2></div><button type="button" onClick={() => setShowContext(false)}>×</button></div><p className="context-help">Este contexto identifica cada venta y permitirá sincronizarla con el servidor de sucursal.</p><div className="context-section"><span>Sucursal</span><div className="context-options">{BRANCHES.map(branch => <button className={`context-option ${operatingContext.branchId === branch.id ? 'selected' : ''}`} key={branch.id} onClick={() => selectBranch(branch.id)}><strong>{branch.name}</strong><small>{branch.city}</small></button>)}</div></div><div className="context-section"><span>Caja</span><div className="context-options">{CASH_REGISTERS.filter(register => register.branchId === operatingContext.branchId).map(register => <button className={`context-option ${operatingContext.registerId === register.id ? 'selected' : ''}`} key={register.id} onClick={() => setOperatingContext(current => ({ ...current, registerId: register.id }))}><strong>{register.name}</strong><small>Conectada al servidor local</small></button>)}</div></div></section></div>}
  </main><footer className="app-footer"><span>punto<span>simple</span> · POS</span><span className="sync-status">{pendingSyncCount} venta{pendingSyncCount === 1 ? '' : 's'} local{pendingSyncCount === 1 ? '' : 'es'} pendiente{pendingSyncCount === 1 ? '' : 's'} de sincronización</span><span>© 2026</span></footer></>;
}

createRoot(document.getElementById('root')).render(<App />);
