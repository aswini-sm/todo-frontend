import { useState, useEffect, useRef } from "react";
import axios from "axios";
import "./App.css";

const API = process.env.REACT_APP_API_URL || "http://localhost:8080/api/todos";

function App() {
  const [todos, setTodos] = useState([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [filter, setFilter] = useState("all"); // all | active | done
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  const fetchTodos = async () => {
    try {
      setError(null);
      const res = await axios.get(API);
      setTodos(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError("Cannot reach the server. Is your backend running?");
      console.error("Fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTodos();
  }, []);

  const addTodo = async () => {
    if (!title.trim()) {
      inputRef.current?.focus();
      return;
    }
    try {
      setAdding(true);
      await axios.post(API, { title: title.trim(), completed: false });
      setTitle("");
      await fetchTodos();
    } catch (err) {
      setError("Failed to add todo.");
      console.error("Add error:", err);
    } finally {
      setAdding(false);
    }
  };

  const toggleTodo = async (todo) => {
    try {
      await axios.put(`${API}/${todo.id}`, { ...todo, completed: !todo.completed });
      setTodos(prev =>
        prev.map(t => t.id === todo.id ? { ...t, completed: !t.completed } : t)
      );
    } catch (err) {
      setError("Failed to update todo.");
      console.error("Toggle error:", err);
    }
  };

  const deleteTodo = async (id) => {
    try {
      setDeletingId(id);
      await axios.delete(`${API}/${id}`);
      setTodos(prev => prev.filter(t => t.id !== id));
    } catch (err) {
      setError("Failed to delete todo.");
      console.error("Delete error:", err);
    } finally {
      setDeletingId(null);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") addTodo();
  };

  const filteredTodos = todos.filter(t => {
    if (filter === "active") return !t.completed;
    if (filter === "done") return t.completed;
    return true;
  });

  const completedCount = todos.filter(t => t.completed).length;
  const totalCount = todos.length;
  const progress = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  return (
    <div className="app">
      {/* Left accent bar */}
      <div className="accent-bar" />

      <div className="layout">
        {/* Header */}
        <header className="header">
          <div className="header-top">
            <div className="logo">
              <span className="logo-bracket">[</span>
              TASKR
              <span className="logo-bracket">]</span>
            </div>
            <div className="date-chip">
              {new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
            </div>
          </div>

          {totalCount > 0 && (
            <div className="progress-section">
              <div className="progress-bar-track">
                <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
              </div>
              <span className="progress-label">{progress}% complete — {completedCount}/{totalCount} tasks</span>
            </div>
          )}
        </header>

        {/* Input */}
        <div className="input-section">
          <div className="input-wrapper">
            <span className="input-prefix">$</span>
            <input
              ref={inputRef}
              className="task-input"
              value={title}
              onChange={e => setTitle(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="add new task..."
              disabled={adding}
              maxLength={120}
            />
            <button
              className={`add-btn ${adding ? "loading" : ""}`}
              onClick={addTodo}
              disabled={adding}
            >
              {adding ? "..." : "ADD"}
            </button>
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div className="error-banner">
            <span>⚠ {error}</span>
            <button onClick={() => setError(null)}>✕</button>
          </div>
        )}

        {/* Filter tabs */}
        <div className="filter-tabs">
          {["all", "active", "done"].map(f => (
            <button
              key={f}
              className={`filter-tab ${filter === f ? "active" : ""}`}
              onClick={() => setFilter(f)}
            >
              {f}
              <span className="filter-count">
                {f === "all" ? todos.length
                  : f === "active" ? todos.filter(t => !t.completed).length
                  : completedCount}
              </span>
            </button>
          ))}
        </div>

        {/* Todo List */}
        <main className="todo-list">
          {loading ? (
            <div className="state-box">
              <div className="spinner" />
              <span>connecting to server...</span>
            </div>
          ) : filteredTodos.length === 0 ? (
            <div className="state-box empty">
              <span className="empty-icon">_</span>
              <span>{filter === "done" ? "nothing completed yet." : filter === "active" ? "no active tasks." : "no tasks yet. add one above."}</span>
            </div>
          ) : (
            filteredTodos.map((todo, i) => (
              <div
                key={todo.id}
                className={`todo-item ${todo.completed ? "completed" : ""} ${deletingId === todo.id ? "deleting" : ""}`}
                style={{ animationDelay: `${i * 40}ms` }}
              >
                <button
                  className={`check-btn ${todo.completed ? "checked" : ""}`}
                  onClick={() => toggleTodo(todo)}
                  title="Toggle complete"
                >
                  {todo.completed ? "✓" : "○"}
                </button>

                <span className="todo-title">{todo.title}</span>

                <button
                  className="delete-btn"
                  onClick={() => deleteTodo(todo.id)}
                  disabled={deletingId === todo.id}
                  title="Delete task"
                >
                  {deletingId === todo.id ? "·" : "✕"}
                </button>
              </div>
            ))
          )}
        </main>

        {/* Footer */}
        {todos.length > 0 && (
          <footer className="footer">
            <span>{todos.filter(t => !t.completed).length} remaining</span>
            {completedCount > 0 && (
              <button
                className="clear-btn"
                onClick={async () => {
                  const done = todos.filter(t => t.completed);
                  await Promise.all(done.map(t => deleteTodo(t.id)));
                }}
              >
                clear completed
              </button>
            )}
          </footer>
        )}
      </div>
    </div>
  );
}

export default App;
