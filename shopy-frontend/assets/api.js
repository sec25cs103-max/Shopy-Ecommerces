// Shopy API client — async/await style.
// Every endpoint is a small async function that returns the parsed JSON from the backend.
// Names on `window.api` are unchanged, so existing pages keep working.

const API = window.APP_CONFIG.API_BASE_URL.replace(/\/$/, "");
const REQUEST_TIMEOUT_MS = 15000;

/** Build "?a=1&b=2" from an object, skipping empty values. */
function toQuery(params) {
  if (!params) return "";
  const clean = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "");
  return clean.length ? "?" + new URLSearchParams(clean).toString() : "";
}

/** Core fetch wrapper: cookies, JSON headers, timeout, and friendly errors. */
async function request(path, { method = "GET", body, headers = {} } = {}) {
  const isForm = body instanceof FormData;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const options = {
    method,
    credentials: "include", // backend uses an httpOnly cookie for auth
    signal: controller.signal,
    headers: isForm ? headers : { "Content-Type": "application/json", ...headers },
  };
  if (body !== undefined) options.body = isForm ? body : JSON.stringify(body);

  let response;
  try {
    response = await fetch(`${API}${path}`, options);
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("The server took too long to respond. Please try again.");
    }
    throw new Error(
      `Cannot reach the Shopy API at ${API}. Start the backend (npm run dev in Server), ` +
        `make sure MongoDB is running, then refresh. (${error.message})`
    );
  } finally {
    clearTimeout(timer);
  }

  let data = {};
  try {
    data = await response.json();
  } catch {
    // some endpoints return an empty or plain-text body
  }

  if (!response.ok) {
    // backend errors use `msg` (global handler) or `message` (auth controller)
    const detail = typeof data === "string" ? data : data.msg || data.message;
    throw new Error(detail || `Request failed (${response.status})`);
  }
  return data;
}

window.api = {
  // ---------- health ----------
  async health() {
    return request("/health");
  },

  // ---------- auth ----------
  async signup(payload) {
    return request("/auth/signup", { method: "POST", body: payload });
  },
  async signin(payload) {
    return request("/auth/signin", { method: "POST", body: payload });
  },
  async google(payload) {
    return request("/auth/google", { method: "POST", body: payload });
  },
  async signout() {
    return request("/user/signout", { method: "POST" });
  },

  // ---------- products ----------
  // params: search, category, minPrice, maxPrice, sort, page, limit
  async products(params) {
    return request("/product" + toQuery(params));
  },
  async product(id) {
    return request(`/product/${encodeURIComponent(id)}`);
  },
  async categories() {
    return request("/product/categories/list");
  },
  /** Several products by id, fetched in parallel; missing/deleted ones are skipped. */
  async productsByIds(ids) {
    const results = await Promise.allSettled(ids.map((id) => window.api.product(id)));
    return results.filter((r) => r.status === "fulfilled").map((r) => r.value.product);
  },
  /** Other products in the same category (excludes the current one). */
  async related(product, limit = 4) {
    if (!product?.category) return [];
    const data = await window.api.products({ category: product.category, limit: limit + 1 });
    return (data.products || []).filter((p) => p._id !== product._id).slice(0, limit);
  },

  // ---------- cart ----------
  async cart() {
    return request("/cart");
  },
  async addCart(productId, quantity = 1) {
    return request("/cart/add", { method: "POST", body: { productId, quantity } });
  },
  async updateCart(productId, quantity) {
    return request("/cart/update", { method: "PUT", body: { productId, quantity } });
  },
  async removeCart(productId) {
    return request(`/cart/remove/${encodeURIComponent(productId)}`, { method: "DELETE" });
  },
  async clearCart() {
    return request("/cart/clear", { method: "DELETE" });
  },

  // ---------- orders ----------
  async createOrder(payload) {
    return request("/order", { method: "POST", body: payload });
  },
  async myOrders() {
    return request("/order/my-orders");
  },
  async order(id) {
    return request(`/order/${encodeURIComponent(id)}`);
  },
  async cancelOrder(id) {
    return request(`/order/cancel/${encodeURIComponent(id)}`, { method: "PUT" });
  },

  // ---------- admin ----------
  async createProduct(formData) {
    return request("/product", { method: "POST", body: formData });
  },
  async updateProduct(id, formData) {
    return request(`/product/${encodeURIComponent(id)}`, { method: "PUT", body: formData });
  },
  async deleteProduct(id) {
    return request(`/product/${encodeURIComponent(id)}`, { method: "DELETE" });
  },
  async allOrders(params) {
    return request("/order" + toQuery(params));
  },
  async updateOrderStatus(id, status) {
    return request(`/order/status/${encodeURIComponent(id)}`, { method: "PUT", body: { status } });
  },
  async users(params) {
    return request("/user/getusers" + toQuery(params));
  },
  async getUser(id) {
    return request(`/user/${encodeURIComponent(id)}`);
  },
  async updateUser(id, formData) {
    return request(`/user/update/${encodeURIComponent(id)}`, { method: "PUT", body: formData });
  },
};
