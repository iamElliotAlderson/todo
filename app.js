// app.js
const express = require("express");
const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");

const DATA_FILE = path.join(__dirname, "todos.json");
const PORT = process.env.PORT || 3000;

const app = express();
app.use(express.json());

// Ensure data file exists
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify([]), "utf8");

// Helper functions
function readTodos() {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    try {
        return JSON.parse(raw);
    } catch {
        return [];
    }
}
function writeTodos(todos) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(todos, null, 2), "utf8");
}

// Routes
app.get("/todos", (req, res) => {
    const todos = readTodos();
    res.json(todos);
});

app.get("/todos/:id", (req, res) => {
    const todos = readTodos();
    const t = todos.find((x) => x.id === req.params.id);
    if (!t) return res.status(404).json({ error: "Not found" });
    res.json(t);
});

app.post("/todos", (req, res) => {
    const { title, description } = req.body;
    if (!title || typeof title !== "string") {
        return res.status(400).json({ error: "title is required and must be a string" });
    }
    const todos = readTodos();
    const newTodo = {
        id: uuidv4(),
        title: title.trim(),
        description: description ? String(description).trim() : "",
        done: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
    todos.push(newTodo);
    writeTodos(todos);
    res.status(201).json(newTodo);
});

app.put("/todos/:id", (req, res) => {
    const todos = readTodos();
    const idx = todos.findIndex((x) => x.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: "Not found" });

    const { title, description, done } = req.body;
    if (title !== undefined) {
        if (typeof title !== "string") return res.status(400).json({ error: "title must be a string" });
        todos[idx].title = title.trim();
    }
    if (description !== undefined) todos[idx].description = String(description).trim();
    if (done !== undefined) todos[idx].done = Boolean(done);
    todos[idx].updatedAt = new Date().toISOString();

    writeTodos(todos);
    res.json(todos[idx]);
});

app.delete("/todos/:id", (req, res) => {
    let todos = readTodos();
    const initialLen = todos.length;
    todos = todos.filter((x) => x.id !== req.params.id);
    if (todos.length === initialLen) return res.status(404).json({ error: "Not found" });
    writeTodos(todos);
    res.status(204).end();
});

// Simple health route
app.get("/health", (req, res) => res.json({ status: "ok", now: new Date().toISOString() }));

// Error handling
app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: "internal server error" });
});

// Start
app.listen(PORT, () => {
    console.log(`Todo API listening on http://localhost:${PORT}`);
});
