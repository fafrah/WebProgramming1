// importing mysql2 to connect to the database
const mysql = require("mysql2/promise");

// connecting to the website database
const connection = mysql.createPool({
    host: "localhost",
    port: 3306,
    user: "root",
    password: "1Orange@",
    database: "website_db",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// checking whether the database connection works
async function testConnection() {
    try {
        const [results] = await connection.query("SELECT * FROM users");

        console.log("Connected to MySQL successfully!");
        console.log("Users in the database:");
        console.table(results);

    } catch (error) {
        console.log("Database connection failed:", error.message);
    }
}

// allowing server.js to use the database connection
module.exports = connection;

// testing the connection when db.js is run directly
if (require.main === module) {
    testConnection();
}