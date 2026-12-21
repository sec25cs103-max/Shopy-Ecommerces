
const API = window.APP_CONFIG.API_BASE_URL.replace(/\/$/, "");

// Common API request function
async function request(path, options = {}) {
  let response;

  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers || {})
  };

  try {
    response = await fetch(`${API}${path}`, {
      ...options,
      headers,
      credentials: "include"
    });
  } catch (error) {
    console.error("API connection error:", error);

    throw new Error(
      `Cannot connect to the Shopy backend. Check whether the backend is running at ${API}.`
    );
  }

  let data = {};

  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    console.error("API error:", response.status, data);

    throw new Error(
      data.msg ||
      data.message ||
      `Request failed with status ${response.status}`
    );
  }

  return data;
}

// Shopy API functions
window.api = {

  // Health check
  health: () => request("/health"),

  // Authentication
  signup: (data) =>
    request("/auth/signup", {
      method: "POST",
      body: JSON.stringify(data)
    }),

  signin: (data) =>
    request("/auth/signin", {
      method: "POST",
      body: JSON.stringify(data)
    }),

  google: (data) =>
    request("/auth/google", {
      method: "POST",
      body: JSON.stringify(data)
    }),

  signout: () =>
    request("/user/signout", {
      method: "POST"
    }),

  // Products
  products: (params) =>
    request(
      "/product" +
      (params ? "?" + new URLSearchParams(params) : "")
    ),

  product: (id) =>
    request("/product/" + encodeURIComponent(id)),

  categories: () =>
    request("/product/categories/list"),

  createProduct: (formData) =>
    request("/product", {
      method: "POST",
      body: formData
    }),

  updateProduct: (id, formData) =>
    request("/product/" + encodeURIComponent(id), {
      method: "PUT",
      body: formData
    }),

  deleteProduct: (id) =>
    request("/product/" + encodeURIComponent(id), {
      method: "DELETE"
    }),

  // Cart
  cart: () =>
    request("/cart"),

  addCart: (productId, quantity = 1) =>
    request("/cart/add", {
      method: "POST",
      body: JSON.stringify({ productId, quantity })
    }),

  updateCart: (productId, quantity) =>
    request("/cart/update", {
      method: "PUT",
      body: JSON.stringify({ productId, quantity })
    }),

  removeCart: (id) =>
    request("/cart/remove/" + encodeURIComponent(id), {
      method: "DELETE"
    }),

  clearCart: () =>
    request("/cart/clear", {
      method: "DELETE"
    }),

  // Orders
  createOrder: (data) =>
    request("/order", {
      method: "POST",
      body: JSON.stringify(data)
    }),

  myOrders: () =>
    request("/order/my-orders"),

  order: (id) =>
    request("/order/" + encodeURIComponent(id)),

  cancelOrder: (id) =>
    request("/order/cancel/" + encodeURIComponent(id), {
      method: "PUT"
    }),

  allOrders: (params) =>
    request(
      "/order" +
      (params ? "?" + new URLSearchParams(params) : "")
    ),

  updateOrderStatus: (id, status) =>
    request("/order/status/" + encodeURIComponent(id), {
      method: "PUT",
      body: JSON.stringify({ status })
    }),

  // Users
  users: (params) =>
    request(
      "/user/getusers" +
      (params ? "?" + new URLSearchParams(params) : "")
    ),

  getUser: (id) =>
    request("/user/" + encodeURIComponent(id)),

  updateUser: (id, formData) =>
    request("/user/update/" + encodeURIComponent(id), {
      method: "PUT",
      body: formData
    })
};

console.log("Shopy API connected:", API);
