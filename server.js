
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const db = require("./config/database");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, "public")));

// Database Connection
db.getConnection()
    .then(connection => {
        console.log("MySQL Connected Successfully!");
        connection.release();
    })
    .catch(error => {
        console.log("Database Error:", error.message);
    });

// Authentication
const authRoutes = require("./routes/auth");
app.use("/api/auth", authRoutes);

// Projects
const projectRoutes = require("./routes/projects");
app.use("/api/projects", projectRoutes);

// Tasks
const taskRoutes = require("./routes/tasks");
app.use("/api/tasks", taskRoutes);

// Start Server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
