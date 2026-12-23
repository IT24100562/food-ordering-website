import "../admin.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import { API_BASE } from "../services/api";

const STATUS_TRANSITIONS = {
  received: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["out_for_delivery", "completed"],
  out_for_delivery: ["completed"],
  completed: [],
  cancelled: []
};
const money = (value) => `LKR ${Number(value || 0).toLocaleString("en-LK")}`;
async function request(path, options = {}) {
  const isForm = options.body instanceof FormData;
  const method = options.method || "GET";
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: options.signal || controller.signal,
      credentials: "include",
      headers: {
        ...(options.body && !isForm ? { "Content-Type": "application/json" } : {}),
        ...(!["GET", "HEAD", "OPTIONS"].includes(method) ? { "X-Admin-Request": "1" } : {}),
        ...(options.headers || {})
      }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.message || `Request failed (${response.status})`);
      error.status = response.status;
      throw error;
    }
    return data;
  } catch (error) {
    if (error.name === "AbortError" && !options.signal?.aborted) {
      throw new Error("The admin server took too long to respond. Please try again.");
    }
    if (error instanceof TypeError) {
      throw new Error("Could not reach the restaurant server. Check your connection and try again.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}
const blankFood = { name: "", description: "", category: "", price: "", image: "", available: true };

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [tab, setTab] = useState("Overview");
  const [foods, setFoods] = useState([]); const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]); const [coupons, setCoupons] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [foodForm, setFoodForm] = useState(blankFood); const [editingId, setEditingId] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [categoryName, setCategoryName] = useState("");
  const [editingCategory, setEditingCategory] = useState(null);
  const [coupon, setCoupon] = useState({ code: "", type: "percentage", value: "", minimumOrder: "0", expiresAt: "", usageLimit: "0", discountLimit: "" });
  const [error, setError] = useState(""); const [notice, setNotice] = useState(""); const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [f, o, a, c, cp] = await Promise.all([
      request("/admin/foods"), request("/admin/orders"),
      request("/admin/analytics"), request("/admin/categories"),
      request("/admin/coupons")
    ]);
    setFoods(f); setOrders(o); setAnalytics(a); setCategories(c); setCoupons(cp);
  }, []);

  useEffect(() => {
    request("/admin/me")
      .then(() => setAuthenticated(true))
      .catch((e) => {
        setAuthenticated(false);
        if (e.status !== 401) setError(e.message);
      })
      .finally(() => setAuthLoading(false));
  }, []);

  useEffect(() => {
    if (authenticated) load().catch((e) => {
      setError(e.message);
      if (e.status === 401) setAuthenticated(false);
    });
  }, [authenticated, load]);

  async function logout() {
    try { await request("/admin/logout", { method: "POST" }); }
    catch (e) { setError(e.message); }
    setAuthenticated(false); setFoods([]); setOrders([]);
    setCategories([]); setCoupons([]); setAnalytics(null);
  }
  async function login(event) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      await request("/admin/login", { method: "POST", body: JSON.stringify({ email, password }) });
      setAuthenticated(true); setPassword("");
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  async function saveFood(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const payload = {
        name: foodForm.name,
        description: foodForm.description || "",
        category: foodForm.category,
        price: Number(foodForm.price),
        image: foodForm.image || "",
        prepTime: foodForm.prepTime || "20 min",
        spicyLevel: foodForm.spicyLevel || "None",
        available: foodForm.available ?? true
      };
      const wasEditing = Boolean(editingId);
      const saved = await request(wasEditing ? `/admin/foods/${editingId}` : "/admin/foods", { method: wasEditing ? "PATCH" : "POST", body: JSON.stringify(payload) });
      setEditingId(saved._id);
      setFoodForm({ name: saved.name, description: saved.description || "", category: saved.category, price: String(saved.price), image: saved.image || "", available: saved.available });
      if (imageFile) {
        const formData = new FormData();
        formData.append("image", imageFile);
        await request(`/admin/foods/${saved._id}/image`, { method: "POST", body: formData });
      }
      setFoodForm(blankFood); setEditingId(""); setImageFile(null); setNotice(wasEditing ? "Food item updated." : "Food item added."); await load();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  async function deleteFood(id) {
    if (!window.confirm("Delete this food item?")) return;
    try {     await request(`/admin/foods/${id}`, { method: "DELETE" }); setNotice("Food item deleted."); await load(); }
    catch (e) { setError(e.message); }
  }
  async function toggleFood(food) {
    try { await request(`/admin/foods/${food._id}`, { method: "PATCH", body: JSON.stringify({ available: !food.available }) }); await load(); }
    catch (e) { setError(e.message); }
  }
  async function updateStatus(id, status) {
    try { await request(`/admin/orders/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }); setNotice("Order status updated."); await load(); }
    catch (e) { setError(e.message); }
  }
  async function addCategory(event) {
    event.preventDefault();
    try {
      if (editingCategory) {
        await request(`/admin/categories/${editingCategory._id}`, { method: "PATCH", body: JSON.stringify({ name: categoryName }) });
      } else {
        await request("/admin/categories", { method: "POST", body: JSON.stringify({ name: categoryName }) });
      }
      setCategoryName(""); setEditingCategory(null); setNotice(editingCategory ? "Category updated." : "Category added."); await load();
    }
    catch (e) { setError(e.message); }
  }
  async function deleteCategory(id) {
    if (!window.confirm("Delete this category?")) return;
    try { await request(`/admin/categories/${id}`, { method: "DELETE" }); setNotice("Category deleted."); await load(); }
    catch (e) { setError(e.message); }
  }
  async function addCoupon(event) {
    event.preventDefault();
    try {
      await request("/admin/coupons", { method: "POST", body: JSON.stringify({ ...coupon, value: Number(coupon.value), minimumOrder: Number(coupon.minimumOrder), usageLimit: Number(coupon.usageLimit), discountLimit: coupon.discountLimit ? Number(coupon.discountLimit) : undefined }) });
      setCoupon({ code: "", type: "percentage", value: "", minimumOrder: "0", expiresAt: "", usageLimit: "0", discountLimit: "" }); setNotice("Coupon created."); await load();
    } catch (e) { setError(e.message); }
  }
  async function toggleCoupon(item) {
    try { await request(`/admin/coupons/${item._id}`, { method: "PATCH", body: JSON.stringify({ active: !item.active }) }); await load(); }
    catch (e) { setError(e.message); }
  }
  async function deleteCoupon(id) {
    if (!window.confirm("Delete this coupon?")) return;
    try { await request(`/admin/coupons/${id}`, { method: "DELETE" }); setNotice("Coupon deleted."); await load(); }
    catch (e) { setError(e.message); }
  }
  async function markCashPaid(id) {
    try { await request(`/admin/orders/${id}/mark-cash-paid`, { method: "POST" }); setNotice("Cash collection recorded."); await load(); }
    catch (e) { setError(e.message); }
  }
  const todayOrders = useMemo(() => orders.filter((o) => new Date(o.createdAt).toDateString() === new Date().toDateString()), [orders]);
  const maxPopular = Math.max(1, ...(analytics?.popularFoods || []).map((x) => x.quantity));

  if (authLoading) return <main className="admin-login-shell"><p role="status">Checking admin session...</p></main>;
  if (!authenticated) return (
    <main className="admin-login-shell">
      <section className="admin-login-card">
        <p className="admin-kicker">DINE N ME Â· MANAGEMENT</p><h1>Welcome back.</h1>
        <p className="admin-muted">Sign in to manage your restaurant.</p>
        <form onSubmit={login} className="admin-login-form">
          <label>Email address<input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
          {error && <p className="admin-alert">{error}</p>}
          <button className="admin-primary" disabled={busy}>{busy ? "Signing inâ€¦" : "Sign in to dashboard"}</button>
        </form>
      </section>
    </main>
  );

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand"><span className="admin-brand-mark">D</span><span>DINE N ME<small>ADMIN STUDIO</small></span></div>
        <nav aria-label="Admin sections">
          {["Overview", "Food menu", "Orders", "Categories", "Coupons"].map((item) =>
            <button key={item} className={tab === item ? "active" : ""} onClick={() => setTab(item)}>{item}</button>)}
        </nav>
        <div className="admin-sidebar-bottom"><span>Management access</span><button onClick={logout}>Sign out â†—</button></div>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar"><div><p className="admin-kicker">RESTAURANT MANAGEMENT</p><h1>{tab}</h1></div><div className="admin-top-actions"><span className="admin-live-dot">â— Live workspace</span><button className="admin-quiet" onClick={() => load().catch(e => setError(e.message))}>Refresh â†»</button></div></header>
        {error && <p className="admin-alert" role="alert">{error}</p>}{notice && <p className="admin-notice" role="status">{notice}</p>}
        {tab === "Overview" && <>
          <section className="admin-stat-grid">
            <article><span>Total orders</span><strong>{analytics?.totalOrders ?? orders.length}</strong><small>{todayOrders.length} today</small></article>
            <article><span>Collected sales</span><strong>{money(analytics?.totalSales)}</strong><small>Payments recorded as collected</small></article>
            <article><span>Food catalogue</span><strong>{foods.length}</strong><small>{foods.filter(f => f.available).length} available</small></article>
            <article><span>Active coupons</span><strong>{coupons.filter(c => c.active).length}</strong><small>{coupons.length} total coupons</small></article>
          </section>
          <section className="admin-content-grid">
            <article className="admin-card"><div className="admin-card-head"><div><p className="admin-kicker">PERFORMANCE</p><h2>Popular dishes</h2></div></div>
              {(analytics?.popularFoods || []).length ? analytics.popularFoods.map((item) => <div className="admin-bar-row" key={item._id}><span>{item._id}</span><div><i style={{ width: `${Math.max(5, item.quantity / maxPopular * 100)}%` }} /></div><b>{item.quantity}</b></div>) : <p className="admin-muted">Sales data will appear as orders are completed.</p>}
            </article>
            <article className="admin-card"><div className="admin-card-head"><div><p className="admin-kicker">LATEST ACTIVITY</p><h2>Recent orders</h2></div><button className="admin-quiet" onClick={() => setTab("Orders")}>View all â†’</button></div>
              {orders.slice(0, 5).map((o) => <div className="admin-mini-order" key={o._id}><div><b>#{o._id.slice(-7).toUpperCase()}</b><small>{o.customer?.name || "Guest"} Â· {o.fulfillment}</small></div><strong>{money(o.total)}</strong></div>)}
              {!orders.length && <p className="admin-muted">No orders received yet.</p>}
            </article>
          </section>
        </>}
        {tab === "Food menu" && <section className="admin-card">
          <div className="admin-card-head"><div><p className="admin-kicker">CATALOGUE</p><h2>{editingId ? "Edit food item" : "Add a food item"}</h2></div></div>
          <form className="admin-food-form" onSubmit={saveFood}>
            <label>Food name<input value={foodForm.name} onChange={e => setFoodForm({...foodForm,name:e.target.value})} maxLength="120" required /></label>
            <label>Category<select value={foodForm.category} onChange={e => setFoodForm({...foodForm,category:e.target.value})} required><option value="">Choose category</option>{categories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}</select></label>
            <label>Price (LKR)<input type="number" min="0" step="0.01" value={foodForm.price} onChange={e => setFoodForm({...foodForm,price:e.target.value})} required /></label>
            <label className="admin-span-two">Description<textarea value={foodForm.description} onChange={e => setFoodForm({...foodForm,description:e.target.value})} rows="2" maxLength="1200" /></label>
            <label className="admin-span-two">Food image<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setImageFile(e.target.files?.[0] || null)} /><small>JPG, PNG, JPEG, or WebP; maximum 5 MB. Images are stored in MongoDB GridFS.</small></label>
            <div className="admin-form-actions"><button className="admin-primary" disabled={busy}>{editingId ? "Save changes" : "Add food item"}</button>{editingId && <button type="button" className="admin-quiet" onClick={() => {setEditingId("");setFoodForm(blankFood);setImageFile(null);}}>Cancel edit</button>}</div>
          </form>
          <div className="admin-table-wrap"><table><thead><tr><th>Food item</th><th>Category</th><th>Price</th><th>Availability</th><th>Actions</th></tr></thead><tbody>
            {foods.map(food => <tr key={food._id}><td><b>{food.name}</b><small>{food.description}</small></td><td>{food.category}</td><td>{money(food.price)}</td><td><button className={food.available ? "admin-pill good" : "admin-pill"} onClick={() => toggleFood(food)}>{food.available ? "Available" : "Hidden"}</button></td><td><button className="admin-quiet" onClick={() => {setEditingId(food._id);setFoodForm({...food,price:String(food.price)});setImageFile(null);}}>Edit</button><button className="admin-danger" onClick={() => deleteFood(food._id)}>Delete</button></td></tr>)}
          </tbody></table>{!foods.length && <p className="admin-muted">No food items added yet.</p>}</div>
        </section>}
        {tab === "Orders" && <section className="admin-card"><div className="admin-card-head"><div><p className="admin-kicker">FULFILMENT</p><h2>Order queue</h2></div><span>{orders.length} orders</span></div><div className="admin-table-wrap"><table><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Fulfilment / payment</th><th>Total</th><th>Status</th></tr></thead><tbody>{orders.map(o => <tr key={o._id}><td>#{o._id.slice(-7).toUpperCase()}<small>{new Date(o.createdAt).toLocaleString()}</small></td><td>{o.customer?.name}<small>{o.customer?.phone}</small></td><td>{o.items?.map(i => `${i.quantity}Ã— ${i.name}`).join(", ")}</td><td>{o.fulfillment}<small>{o.paymentMethod || "cash"} Â· {o.paymentStatus || "unpaid"}</small>{o.paymentReviewRequired && <small className="admin-alert">Payment event requires manual review.</small>}{o.paymentMethod !== "payhere" && o.paymentStatus === "unpaid" && o.status === "completed" && <button className="admin-pill good" onClick={() => markCashPaid(o._id)}>Record cash received</button>}</td><td>{money(o.total)}</td><td><select value={o.status} disabled={o.paymentMethod === "payhere" && o.paymentStatus !== "paid"} onChange={e => updateStatus(o._id,e.target.value)}><option value={o.status}>{o.status.replaceAll("_"," ")}</option>{(STATUS_TRANSITIONS[o.status] || []).filter(s => o.paymentMethod !== "payhere" || o.paymentStatus === "paid").filter(s => s !== "out_for_delivery" || o.fulfillment === "delivery").filter(s => s !== "completed" || o.fulfillment === "pickup" || o.status === "out_for_delivery").map(s => <option key={s} value={s}>{s.replaceAll("_"," ")}</option>)}</select></td></tr>)}</tbody></table>{!orders.length && <p className="admin-muted">No orders yet.</p>}</div></section>}
        {tab === "Categories" && <section className="admin-card"><div className="admin-card-head"><div><p className="admin-kicker">MENU STRUCTURE</p><h2>{editingCategory ? "Edit category" : "Categories"}</h2></div></div><form className="admin-inline-form" onSubmit={addCategory}><input placeholder="Category name" value={categoryName} onChange={e=>setCategoryName(e.target.value)} maxLength="80" required/><button className="admin-primary">{editingCategory ? "Save category" : "Add category"}</button>{editingCategory && <button type="button" className="admin-quiet" onClick={()=>{setEditingCategory(null);setCategoryName("");}}>Cancel</button>}</form><div className="admin-category-list">{categories.map(c=><div key={c._id}><span>{c.name}</span><div><button className="admin-quiet" onClick={()=>{setEditingCategory(c);setCategoryName(c.name);}}>Edit</button><button className="admin-danger" onClick={()=>deleteCategory(c._id)}>Delete</button></div></div>)}</div></section>}
        {tab === "Coupons" && <section className="admin-card"><div className="admin-card-head"><div><p className="admin-kicker">PROMOTIONS</p><h2>Discount coupons</h2></div></div><form className="admin-food-form" onSubmit={addCoupon}><label>Coupon code<input value={coupon.code} onChange={e=>setCoupon({...coupon,code:e.target.value.toUpperCase()})} maxLength="40" required /></label><label>Discount type<select value={coupon.type} onChange={e=>setCoupon({...coupon,type:e.target.value})}><option value="percentage">Percentage</option><option value="fixed">Fixed amount (LKR)</option></select></label><label>Discount value<input type="number" min="1" max={coupon.type==="percentage"?"100":undefined} value={coupon.value} onChange={e=>setCoupon({...coupon,value:e.target.value})} required /></label><label>Minimum order (LKR)<input type="number" min="0" value={coupon.minimumOrder} onChange={e=>setCoupon({...coupon,minimumOrder:e.target.value})}/></label><label>Expiry date<input type="date" value={coupon.expiresAt} onChange={e=>setCoupon({...coupon,expiresAt:e.target.value})} required /></label><label>Usage limit (0 = unlimited)<input type="number" min="0" value={coupon.usageLimit} onChange={e=>setCoupon({...coupon,usageLimit:e.target.value})}/></label><label>Max discount (optional)<input type="number" min="1" value={coupon.discountLimit} onChange={e=>setCoupon({...coupon,discountLimit:e.target.value})}/></label><div className="admin-form-actions"><button className="admin-primary">Create coupon</button></div></form><div className="admin-table-wrap"><table><thead><tr><th>Code</th><th>Discount</th><th>Expires</th><th>Usage</th><th>State</th><th>Actions</th></tr></thead><tbody>{coupons.map(c=><tr key={c._id}><td><b>{c.code}</b></td><td>{c.type==="percentage"?`${c.value}%`:money(c.value)}</td><td>{new Date(c.expiresAt).toLocaleDateString()}</td><td>{c.usedCount}/{c.usageLimit || "âˆž"} <small>{c.reservedCount || 0} reserved</small></td><td><button className={c.active?"admin-pill good":"admin-pill"} onClick={()=>toggleCoupon(c)}>{c.active?"Active":"Paused"}</button></td><td><button className="admin-danger" onClick={()=>deleteCoupon(c._id)}>Delete</button></td></tr>)}</tbody></table></div></section>}
      </main>
    </div>
  );
}
