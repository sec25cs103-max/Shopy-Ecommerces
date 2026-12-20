// // Shopy local API configuration. Keep the API host aligned with the browser host.
// // If Live Server is opened at 127.0.0.1, the API uses 127.0.0.1 too;
// // if opened at localhost, the API uses localhost.
// (() => {
//   const hostname = window.location.hostname === "localhost" ? "localhost" : "127.0.0.1";
//   window.APP_CONFIG = {
//     API_BASE_URL: `${window.location.protocol}//${hostname}:5000/api`,
//     GOOGLE_CLIENT_ID: "YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com"
//   };
// })();

// // Shopy API configuration.
// // >>> CHANGE HERE: API_BASE_URL is your deployed Vercel backend (must end with /api). <<<
// (() => {
//   window.APP_CONFIG = {
//     API_BASE_URL: "https://shopy-ecommerces.vercel.app/api",
//     GOOGLE_CLIENT_ID: "YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com"
//   };
// })();

// (() => {
//   window.APP_CONFIG = {
//     API_BASE_URL: "https://shopy-ecommerces.vercel.app/api",
//     GOOGLE_CLIENT_ID: "YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com"
//   };
// })();

// Shopy API configuration (Netlify frontend -> Vercel backend via proxy)
(() => {
  window.APP_CONFIG = {
    API_BASE_URL: "/api",
    GOOGLE_CLIENT_ID: "YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com"
  };
})();