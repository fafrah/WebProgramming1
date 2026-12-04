// importing node.js built in modules
const http = require("http");
const fs = require("fs");
const path = require("path");
const querystring = require("querystring");
const crypto = require("crypto");
const util = require("util");

// importing the database connection
const connection = require("./db");

// allowing password hashing to use async and await
const scrypt = util.promisify(crypto.scrypt);

// storing active user sessions
const sessions = {};

// gets the session id from the browser cookie
function getSession(req) {
    const cookies = req.headers.cookie || "";

    const sessionCookie = cookies
        .split(";")
        .find(cookie => cookie.trim().startsWith("sessionId="));

    if (!sessionCookie) {
        return null;
    }

    const sessionId = sessionCookie.split("=")[1];

    return sessions[sessionId] || null;
}

// reads the information sent by an HTML form
function getFormData(req) {
    return new Promise((resolve, reject) => {
        let body = "";

        req.on("data", chunk => {
            body += chunk.toString();
        });

        req.on("end", () => {
            resolve(querystring.parse(body));
        });

        req.on("error", error => {
            reject(error);
        });
    });
}

// creates a password hash
async function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const hashedPassword = await scrypt(password, salt, 64);

    return salt + ":" + hashedPassword.toString("hex");
}

// checks whether the entered password matches the saved password
async function checkPassword(password, savedPassword) {
    if (!savedPassword || !savedPassword.includes(":")) {
        return false;
    }

    const parts = savedPassword.split(":");
    const salt = parts[0];
    const savedHash = parts[1];

    const enteredHash = await scrypt(password, salt, 64);
    const savedHashBuffer = Buffer.from(savedHash, "hex");

    return savedHashBuffer.length === enteredHash.length &&
        crypto.timingSafeEqual(savedHashBuffer, enteredHash);
}

// sends a JSON response
function sendJson(res, statusCode, data) {
    res.writeHead(statusCode, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
    });

    res.end(JSON.stringify(data));
}

// sends an HTML response
function sendHtml(res, statusCode, html) {
    res.writeHead(statusCode, {
        "Content-Type": "text/html"
    });

    res.end(html);
}

// prevents user content from being treated as HTML
function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return characters[character];
    });
}

// checks whether a user is logged in
function requireLogin(req, res) {
    const currentUser = getSession(req);

    if (!currentUser) {
        sendJson(res, 401, {
            success: false,
            message: "You must log in first."
        });

        return null;
    }

    return currentUser;
}

// creates the web server
const server = http.createServer(async (req, res) => {
    try {
        // gets the requested URL without query parameters
        const requestedUrl = new URL(
            req.url,
            "http://localhost"
        );

        const pathname = requestedUrl.pathname;

        // gets the current logged-in user
        const currentUser = getSession(req);

        // registers a new user
        if (req.method === "POST" && pathname === "/register") {
            const formData = await getFormData(req);

            const name = (formData.username || formData.name || "").trim();
            const email = (formData.email || "").trim().toLowerCase();
            const password = formData.password || "";

            if (!name || !email || !password) {
                return sendHtml(res, 400,
                    "Please fill in all registration fields."
                );
            }

            if (password.length < 6) {
                return sendHtml(res, 400,
                    "Your password must contain at least 6 characters."
                );
            }

            // checks whether the email is already registered
            const [existingUsers] = await connection.query(
                "SELECT id FROM users WHERE email = ?",
                [email]
            );

            if (existingUsers.length > 0) {
                return sendHtml(res, 409,
                    "This email is already registered. <a href='/login.html'>Log in</a>"
                );
            }

            // securely hashes the user's password
            const hashedPassword = await hashPassword(password);

            // stores the new user in the database
            await connection.query(
                "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
                [name, email, hashedPassword]
            );

            return sendHtml(res, 201,
                "You have successfully registered! <a href='/login.html'>Log in here</a>."
            );
        }

        // logs in an existing user
        else if (req.method === "POST" && pathname === "/login") {
            const formData = await getFormData(req);

            const loginName = (
                formData.username ||
                formData.name ||
                formData.email ||
                ""
            ).trim();

            const password = formData.password || "";

            if (!loginName || !password) {
                return sendHtml(res, 400,
                    "Please enter your login information."
                );
            }

            // finds the user by name or email
            const [users] = await connection.query(
                "SELECT * FROM users WHERE name = ? OR email = ?",
                [loginName, loginName.toLowerCase()]
            );

            if (users.length === 0) {
                return sendHtml(res, 401,
                    "Login credentials were incorrect. <a href='/login.html'>Try again</a>."
                );
            }

            const user = users[0];

            // checks the entered password
            const passwordIsCorrect = await checkPassword(
                password,
                user.password
            );

            if (!passwordIsCorrect) {
                return sendHtml(res, 401,
                    "Login credentials were incorrect. <a href='/login.html'>Try again</a>."
                );
            }

            // creates a new session for the logged-in user
            const newSessionId = crypto.randomUUID();

            sessions[newSessionId] = {
                id: user.id,
                name: user.name,
                email: user.email
            };

            // saves the session id in a browser session cookie
            res.writeHead(302, {
                "Set-Cookie":
                    `sessionId=${newSessionId}; HttpOnly; Path=/; SameSite=Lax`,
                "Location": "/index.html"
            });

            return res.end();
        }

        // displays the user's profile
        else if (req.method === "GET" && pathname === "/profile") {
            if (!currentUser) {
                res.writeHead(302, {
                    "Location": "/login.html"
                });

                return res.end();
            }

            const profileHtml = `
                <!DOCTYPE html>
                <html lang="en">
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>My Profile | Ruby's Fragrance</title>
                    <link rel="stylesheet" href="/main.css">
                    <link rel="stylesheet" href="/crud.css">
                </head>

                <body>
                    <header class="site-header">
                        <a href="/index.html" class="site-logo">Ruby's Fragrance</a>

                        <nav class="main-nav">
                            <a href="/index.html">Home</a>
                            <a href="/about.html">About Us</a>
                            <a href="/products.html">Shop Fragrances</a>
                            <a href="/contact.html">Contact</a>
                            <a href="/dashboard.html">Manage Posts</a>
                            <a href="/profile">My Profile</a>
                            <a href="/logout">Log Out</a>
                        </nav>
                    </header>

                    <main class="profile-container">
                        <section class="profile-card">
                            <p>MY ACCOUNT</p>
                            <h1>Welcome, ${escapeHtml(currentUser.name)}!</h1>
                            <p>You are currently logged in.</p>

                            <div class="profile-details">
                                <p><strong>Name:</strong> ${escapeHtml(currentUser.name)}</p>
                                <p><strong>Email:</strong> ${escapeHtml(currentUser.email)}</p>
                            </div>

                            <a href="/dashboard.html">Manage Your Posts</a>
                            <a href="/logout">Log Out</a>
                        </section>
                    </main>
                </body>
                </html>
            `;

            res.writeHead(200, {
                "Content-Type": "text/html",
                "Cache-Control": "no-store"
            });

            return res.end(profileHtml);
        }

        // logs out the current user
        else if (req.method === "GET" && pathname === "/logout") {
            const cookies = req.headers.cookie || "";

            const sessionCookie = cookies
                .split(";")
                .find(cookie => cookie.trim().startsWith("sessionId="));

            if (sessionCookie) {
                const sessionId = sessionCookie.split("=")[1];

                // destroys the user's active session
                delete sessions[sessionId];
            }

            // removes the session cookie from the browser
            res.writeHead(302, {
                "Set-Cookie":
                    "sessionId=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax",
                "Location": "/login.html"
            });

            return res.end();
        }

        // reads all posts from the database
        else if (req.method === "GET" && pathname === "/api/posts") {
            const loggedInUser = requireLogin(req, res);

            if (!loggedInUser) {
                return;
            }

            const [posts] = await connection.query(
                `SELECT id, title, category, content, author,
                        DATE_FORMAT(date_created, '%m/%d/%Y %h:%i %p') AS date
                 FROM posts
                 ORDER BY date_created DESC`
            );

            return sendJson(res, 200, posts);
        }

        // creates a new post
        else if (req.method === "POST" && pathname === "/create-post") {
            const loggedInUser = requireLogin(req, res);

            if (!loggedInUser) {
                return;
            }

            const formData = await getFormData(req);

            const title = (formData.title || "").trim();
            const category = (formData.category || "").trim();
            const content = (formData.content || "").trim();

            if (!title || !category || !content) {
                return sendJson(res, 400, {
                    success: false,
                    message: "Please fill in all fields."
                });
            }

            // saves the new post in MySQL
            await connection.query(
                `INSERT INTO posts
                 (title, category, content, author, user_id)
                 VALUES (?, ?, ?, ?, ?)`,
                [
                    title,
                    category,
                    content,
                    loggedInUser.name,
                    loggedInUser.id
                ]
            );

            return sendJson(res, 201, {
                success: true,
                message: "Your post was created successfully."
            });
        }

        // updates an existing post
        else if (req.method === "POST" && pathname === "/update-post") {
            const loggedInUser = requireLogin(req, res);

            if (!loggedInUser) {
                return;
            }

            const formData = await getFormData(req);

            const id = Number(formData.id);
            const title = (formData.title || "").trim();
            const category = (formData.category || "").trim();
            const content = (formData.content || "").trim();

            if (!id || !title || !category || !content) {
                return sendJson(res, 400, {
                    success: false,
                    message: "Please fill in all fields."
                });
            }

            // checks that the post belongs to the logged-in user
            const [result] = await connection.query(
                `UPDATE posts
                 SET title = ?, category = ?, content = ?
                 WHERE id = ? AND user_id = ?`,
                [
                    title,
                    category,
                    content,
                    id,
                    loggedInUser.id
                ]
            );

            if (result.affectedRows === 0) {
                return sendJson(res, 404, {
                    success: false,
                    message: "Post not found or you do not have permission to edit it."
                });
            }

            return sendJson(res, 200, {
                success: true,
                message: "Your post was updated successfully."
            });
        }

        // deletes an existing post
        else if (req.method === "POST" && pathname === "/delete-post") {
            const loggedInUser = requireLogin(req, res);

            if (!loggedInUser) {
                return;
            }

            const formData = await getFormData(req);
            const id = Number(formData.id);

            if (!id) {
                return sendJson(res, 400, {
                    success: false,
                    message: "A valid post ID is required."
                });
            }

            // only allows the author to delete their own post
            const [result] = await connection.query(
                "DELETE FROM posts WHERE id = ? AND user_id = ?",
                [id, loggedInUser.id]
            );

            if (result.affectedRows === 0) {
                return sendJson(res, 404, {
                    success: false,
                    message: "Post not found or you do not have permission to delete it."
                });
            }

            return sendJson(res, 200, {
                success: true,
                message: "Your post was deleted successfully."
            });
        }

        // displays the requested website file
        else if (req.method === "GET") {

            // checks whether the user is logged in before opening protected pages
            if (
                [
                    "/dashboard.html",
                    "/create-post.html",
                    "/edit-post.html"
                ].includes(pathname) &&
                !currentUser
            ) {
                res.writeHead(302, {
                    "Location": "/login.html"
                });

                return res.end();
            }

            // finds the requested website file
            let filePath = pathname === "/"
                ? path.join(__dirname, "index.html")
                : path.resolve(__dirname, "." + decodeURIComponent(pathname));

            // prevents access to files that should not be public
            const safeRoot = path.resolve(__dirname) + path.sep;

            if (
                !filePath.startsWith(safeRoot) ||
                [
                    "server.js",
                    "db.js",
                    "package.json",
                    "package-lock.json"
                ].includes(path.basename(filePath))
            ) {
                res.writeHead(403);
                return res.end("Access denied.");
            }

            fs.readFile(filePath, (error, content) => {
                if (error) {
                    res.writeHead(404, {
                        "Content-Type": "text/plain"
                    });

                    return res.end("Page not found.");
                }

                // sets the correct content type for the file
                const extension = path.extname(filePath).toLowerCase();

                const contentTypes = {
                    ".html": "text/html",
                    ".css": "text/css",
                    ".js": "text/javascript",
                    ".json": "application/json",
                    ".png": "image/png",
                    ".jpg": "image/jpeg",
                    ".jpeg": "image/jpeg",
                    ".gif": "image/gif",
                    ".svg": "image/svg+xml",
                    ".webp": "image/webp"
                };

                res.writeHead(200, {
                    "Content-Type":
                        contentTypes[extension] || "application/octet-stream"
                });

                res.end(content);
            });

            return;
        }

        // handles requests that do not match a route
        else {
            res.writeHead(404);
            return res.end("Page not found.");
        }

    } catch (error) {
        console.log("Server error:", error);

        if (!res.headersSent) {
            sendJson(res, 500, {
                success: false,
                message: "Something went wrong on the server."
            });
        } else {
            res.end();
        }
    }
});

// starts the server on port 3000
server.listen(3000, () => {
    console.log("Ruby's Fragrance is running at http://localhost:3000");
});
