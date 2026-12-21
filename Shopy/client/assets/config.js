
// Shopy API Configuration

(() => {
    const hostname = window.location.hostname;

    const isLocal =
        hostname === "localhost" ||
        hostname === "127.0.0.1";

    window.APP_CONFIG = {
        API_BASE_URL: isLocal
            ? "http://localhost:5000/api"
            : "/api",

        GOOGLE_CLIENT_ID:
            "YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com"
    };

})();
