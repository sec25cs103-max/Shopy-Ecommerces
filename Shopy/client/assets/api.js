const API = window.APP_CONFIG.API_BASE_URL.replace(/\/$/, "");
async function request(path, options = {}) {
  let response;
  try { response = await fetch(`${API}${path}`, { credentials: "include", ...options, headers: options.body instanceof FormData ? (options.headers || {}) : { "Content-Type": "application/json", ...(options.headers || {}) } }); }
  catch (error) {
    const reason = error && error.message ? ` Browser detail: ${error.message}` : "";
    throw new Error(`Cannot reach the Shopy API at ${API}. Start the backend in the Server folder (npm run dev), make sure MongoDB is running, then refresh this page.${reason}`);
  }
  let data = {}; try { data = await response.json(); } catch { }
  if (!response.ok) throw new Error(data.msg || data.message || `Request failed (${response.status})`);
  return data;
}
window.api = {
  health: () => request("/health"),
  signup: b => request('/auth/signup', { method: 'POST', body: JSON.stringify(b) }), signin: b => request('/auth/signin', { method: 'POST', body: JSON.stringify(b) }), google: b => request('/auth/google', { method: 'POST', body: JSON.stringify(b) }), signout: () => request('/user/signout', { method: 'POST' }),
  products: p => request('/product' + (p ? '?' + new URLSearchParams(p) : '')), product: id => request('/product/' + id), categories: () => request('/product/categories/list'),
  cart: () => request('/cart'), addCart: (productId, quantity = 1) => request('/cart/add', { method: 'POST', body: JSON.stringify({ productId, quantity }) }), updateCart: (productId, quantity) => request('/cart/update', { method: 'PUT', body: JSON.stringify({ productId, quantity }) }), removeCart: id => request('/cart/remove/' + id, { method: 'DELETE' }), clearCart: () => request('/cart/clear', { method: 'DELETE' }),
  createOrder: b => request('/order', { method: 'POST', body: JSON.stringify(b) }), myOrders: () => request('/order/my-orders'), order: id => request('/order/' + id), cancelOrder: id => request('/order/cancel/' + id, { method: 'PUT' }),
  createProduct: f => request('/product', { method: 'POST', body: f }), updateProduct: (id, f) => request('/product/' + id, { method: 'PUT', body: f }), deleteProduct: id => request('/product/' + id, { method: 'DELETE' }), allOrders: p => request('/order' + (p ? '?' + new URLSearchParams(p) : '')), updateOrderStatus: (id, status) => request('/order/status/' + id, { method: 'PUT', body: JSON.stringify({ status }) }), users: p => request('/user/getusers' + (p ? '?' + new URLSearchParams(p) : '')), getUser: id => request('/user/' + id), updateUser: (id, f) => request('/user/update/' + id, { method: 'PUT', body: f })
};
