const express = require("express");
const router = express.Router();
const db = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");
router.use(authMiddleware);
router.get("/", async (req, res) => {
    try {
        const [projects] = await db.query(
            "SELECT * FROM projects WHERE user_id = ? ORDER BY id DESC",
            [req.user.id]
        );

        res.json(projects);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});
router.post("/", async (req, res) => {
    try {
        const { name, description, deadline } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                message: "Project name is required"
            });
        }

        const [result] = await db.query(
            `INSERT INTO projects
            (user_id, name, description, deadline)
            VALUES (?, ?, ?, ?)`,
            [
                req.user.id,
                name.trim(),
                description || "",
                deadline || null
            ]
        );

        res.status(201).json({
            message: "Project created successfully",
            projectId: result.insertId
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});
router.delete("/:id", async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM projects WHERE id = ? AND user_id = ?",
            [req.params.id, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        res.json({
            message: "Project deleted successfully"
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.get("/stats/summary", async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                (SELECT COUNT(*)
                 FROM projects
                 WHERE user_id = ?) AS totalProjects,

                (SELECT COUNT(*)
                 FROM tasks t
                 JOIN projects p ON t.project_id = p.id
                 WHERE p.user_id = ?) AS totalTasks,

                (SELECT COUNT(*)
                 FROM tasks t
                 JOIN projects p ON t.project_id = p.id
                 WHERE p.user_id = ?
                 AND t.status = 'Completed') AS completedTasks
        `, [req.user.id, req.user.id, req.user.id]);

        res.json(rows[0]);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to load statistics"
        });
    }
});
router.put("/:id", async (req, res) => {
    try {
        const { name, description, deadline, status } = req.body;

        const allowedStatuses = [
            "Pending",
            "In Progress",
            "Completed"
        ];

        if (status && !allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid project status"
            });
        }

        if (name !== undefined && !name.trim()) {
            return res.status(400).json({
                message: "Project name cannot be empty"
            });
        }

        const [result] = await db.query(
            `UPDATE projects
             SET name = COALESCE(?, name),
                 description = COALESCE(?, description),
                 deadline = COALESCE(?, deadline),
                 status = COALESCE(?, status)
             WHERE id = ? AND user_id = ?`,
            [
                name === undefined ? null : name.trim(),
                description ?? null,
                deadline ?? null,
                status ?? null,
                req.params.id,
                req.user.id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        res.json({
            message: "Project updated successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

module.exports = router;
