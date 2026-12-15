import { serve } from "bun";
import index from "./index.html";

const server = serve({
    routes: {
        // A real robots.txt, so crawlers do not get the React page instead.
        "/robots.txt": new Response("User-agent: *\nAllow: /\n", { headers: { "Content-Type": "text/plain" } }),

        // Serve index.html for all routes.
        "/*": index,
    },

    development: process.env.NODE_ENV !== "production" && {
        // Enable browser hot reloading in development
        hmr: true,

        // Echo console logs from the browser to the server
        console: true,
    },
});

console.log(`Server running at ${server.url}`);
