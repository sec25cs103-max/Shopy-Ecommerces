// Shopy API configuration.
// Production requests use the Netlify same-origin proxy so the auth cookie is
// first-party. Local development talks directly to the local Express server.
(() => {
  const isLocal =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  window.APP_CONFIG = {
    API_BASE_URL: isLocal
      ? `${window.location.protocol}//${window.location.hostname}:5000/api`
      : "/api",
    GOOGLE_CLIENT_ID: "YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com"
  };
})();
