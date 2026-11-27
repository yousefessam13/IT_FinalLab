const express = require("express");
const router = express.Router();
const db = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");

router.use(authMiddleware);

async function updateProjectStatus(projectId) {
    await db.query(
        `UPDATE projects p
         SET p.status = CASE
            WHEN (
                SELECT COUNT(*)
                FROM tasks
                WHERE project_id = p.id
            ) = 0
            THEN 'Pending'

            WHEN (
                SELECT COUNT(*)
                FROM tasks
                WHERE project_id = p.id
                  AND status = 'Completed'
            ) = (
                SELECT COUNT(*)
                FROM tasks
                WHERE project_id = p.id
            )
            THEN 'Completed'

            WHEN (
                SELECT COUNT(*)
                FROM tasks
                WHERE project_id = p.id
                  AND status <> 'Pending'
            ) > 0
            THEN 'In Progress'

            ELSE 'Pending'
         END
         WHERE p.id = ?`,
        [projectId]
    );
}
router.get("/", async (req, res) => {
    try {
        const [tasks] = await db.query(
            `SELECT
                tasks.*,
                projects.name AS project_name
             FROM tasks
             INNER JOIN projects
                ON tasks.project_id = projects.id
             WHERE projects.user_id = ?
             ORDER BY tasks.id DESC`,
            [req.user.id]
        );

        res.json(tasks);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to load tasks"
        });
    }
});

router.get("/project/:projectId", async (req, res) => {
    try {
        const [tasks] = await db.query(
            `SELECT tasks.*
             FROM tasks
             INNER JOIN projects
             ON tasks.project_id = projects.id
             WHERE tasks.project_id = ?
             AND projects.user_id = ?
             ORDER BY tasks.id DESC`,
            [req.params.projectId, req.user.id]
        );

        res.json(tasks);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.post("/project/:projectId", async (req, res) => {
    try {
        const { title, description, deadline } = req.body;
        const projectId = req.params.projectId;

        if (!title || !title.trim()) {
            return res.status(400).json({
                message: "Task title is required"
            });
        }

        const [projects] = await db.query(
            "SELECT id FROM projects WHERE id = ? AND user_id = ?",
            [projectId, req.user.id]
        );

        if (projects.length === 0) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        const [result] = await db.query(
            `INSERT INTO tasks
            (project_id, title, description, deadline)
            VALUES (?, ?, ?, ?)`,
            [
                projectId,
                title.trim(),
                description || "",
                deadline || null
            ]
        );

        await updateProjectStatus(projectId);

        res.status(201).json({
            message: "Task created successfully",
            taskId: result.insertId
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});
router.put("/:id", async (req, res) => {
    try {
        const { title, description, deadline, status } = req.body;

        const allowedStatuses = [
            "Pending",
            "In Progress",
            "Completed"
        ];

        if (status && !allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid task status"
            });
        }

        const [tasks] = await db.query(
            `SELECT tasks.project_id
             FROM tasks
             INNER JOIN projects
             ON tasks.project_id = projects.id
             WHERE tasks.id = ?
             AND projects.user_id = ?`,
            [req.params.id, req.user.id]
        );

        if (tasks.length === 0) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        const projectId = tasks[0].project_id;

        await db.query(
            `UPDATE tasks
             SET
                title = COALESCE(?, title),
                description = COALESCE(?, description),
                deadline = COALESCE(?, deadline),
                status = COALESCE(?, status)
             WHERE id = ?`,
            [
                title ?? null,
                description ?? null,
                deadline ?? null,
                status ?? null,
                req.params.id
            ]
        );

        await updateProjectStatus(projectId);

        res.json({
            message: "Task updated successfully"
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.delete("/:id", async (req, res) => {
    try {
        const [tasks] = await db.query(
            `SELECT tasks.project_id
             FROM tasks
             INNER JOIN projects
             ON tasks.project_id = projects.id
             WHERE tasks.id = ?
             AND projects.user_id = ?`,
            [req.params.id, req.user.id]
        );

        if (tasks.length === 0) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        const projectId = tasks[0].project_id;

        await db.query(
            "DELETE FROM tasks WHERE id = ?",
            [req.params.id]
        );

        await updateProjectStatus(projectId);

        res.json({
            message: "Task deleted successfully"
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
