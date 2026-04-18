import { useState, useEffect, useMemo } from 'react'
import axios from 'axios'
import Create from './Create'

const API = 'http://localhost:3001'

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 }

const formatDate = iso => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

export default function Home() {
    const [todos, setTodos] = useState([])
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState('all')
    const [search, setSearch] = useState('')
    const [sort, setSort] = useState('newest')
    const [editId, setEditId] = useState(null)
    const [editVal, setEditVal] = useState('')
    const [toasts, setToasts] = useState([])

    const showToast = (msg, type = 'info') => {
        const id = Date.now()
        setToasts(t => [...t, { id, msg, type }])
        setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3000)
    }

    useEffect(() => {
        axios.get(`${API}/todos`)
            .then(r => setTodos(r.data))
            .catch(() => showToast('Failed to load todos', 'error'))
            .finally(() => setLoading(false))
    }, [])

    const stats = useMemo(() => ({
        total: todos.length,
        done: todos.filter(t => t.completed).length,
        pending: todos.filter(t => !t.completed).length,
        high: todos.filter(t => t.priority === 'high' && !t.completed).length,
    }), [todos])

    const filtered = useMemo(() => {
        let list = todos.filter(t => {
            if (filter === 'active') return !t.completed
            if (filter === 'done') return t.completed
            if (filter === 'high') return t.priority === 'high'
            return true
        })
        if (search.trim()) {
            const q = search.toLowerCase()
            list = list.filter(t =>
                t.task.toLowerCase().includes(q) ||
                t.category?.toLowerCase().includes(q)
            )
        }
        return [...list].sort((a, b) => {
            if (sort === 'newest') return new Date(b.createdAt) - new Date(a.createdAt)
            if (sort === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt)
            if (sort === 'priority') return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
            if (sort === 'az') return a.task.localeCompare(b.task)
            return 0
        })
    }, [todos, filter, search, sort])

    const toggle = async (id) => {
        try {
            const { data } = await axios.patch(`${API}/toggle/${id}`)
            setTodos(t => t.map(x => x._id === id ? data : x))
        } catch { showToast('Failed to update', 'error') }
    }

    const remove = async (id) => {
        try {
            await axios.delete(`${API}/delete/${id}`)
            setTodos(t => t.filter(x => x._id !== id))
            showToast('Task deleted', 'info')
        } catch { showToast('Failed to delete', 'error') }
    }

    const startEdit = (todo) => { setEditId(todo._id); setEditVal(todo.task) }

    const saveEdit = async (todo) => {
        if (!editVal.trim()) return
        try {
            const { data } = await axios.put(`${API}/update/${todo._id}`, {
                ...todo, task: editVal.trim()
            })
            setTodos(t => t.map(x => x._id === todo._id ? data : x))
            showToast('Task updated', 'success')
        } catch { showToast('Failed to update', 'error') }
        setEditId(null)
    }

    const clearDone = async () => {
        const done = todos.filter(t => t.completed)
        await Promise.all(done.map(t => axios.delete(`${API}/delete/${t._id}`)))
        setTodos(t => t.filter(x => !x.completed))
        showToast(`Cleared ${done.length} completed tasks`, 'info')
    }

    return (
        <div className="app-wrapper">
            <div className="app-container">
                {/* Header */}
                <header className="app-header">
                    <div className="logo">✦ TaskFlow Pro</div>
                    <h1>Manage Your Tasks</h1>
                    <p>Stay organized, stay productive.</p>
                </header>

                {/* Stats */}
                <div className="stats-bar">
                    <div className="stat-card total">
                        <div className="stat-number">{stats.total}</div>
                        <div className="stat-label">Total</div>
                    </div>
                    <div className="stat-card done">
                        <div className="stat-number">{stats.done}</div>
                        <div className="stat-label">Completed</div>
                    </div>
                    <div className="stat-card pending">
                        <div className="stat-number">{stats.pending}</div>
                        <div className="stat-label">Pending</div>
                    </div>
                    <div className="stat-card high">
                        <div className="stat-number">{stats.high}</div>
                        <div className="stat-label">Urgent</div>
                    </div>
                </div>

                {/* Create */}
                <Create onAdd={t => setTodos(prev => [t, ...prev])} showToast={showToast} />

                {/* Controls */}
                <div className="controls-bar">
                    <div className="search-wrap">
                        <span className="search-icon">🔍</span>
                        <input
                            className="search-input"
                            placeholder="Search tasks or categories..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>
                    <div className="filter-tabs">
                        {['all', 'active', 'done', 'high'].map(f => (
                            <button
                                key={f}
                                className={`filter-tab ${filter === f ? 'active' : ''}`}
                                onClick={() => setFilter(f)}
                            >
                                {f.charAt(0).toUpperCase() + f.slice(1)}
                            </button>
                        ))}
                    </div>
                    <select className="sort-select" value={sort} onChange={e => setSort(e.target.value)}>
                        <option value="newest">Newest</option>
                        <option value="oldest">Oldest</option>
                        <option value="priority">Priority</option>
                        <option value="az">A → Z</option>
                    </select>
                    {stats.done > 0 && (
                        <button className="btn btn-ghost" onClick={clearDone} style={{ fontSize: '0.82rem' }}>
                            🗑 Clear Done
                        </button>
                    )}
                </div>

                {/* List */}
                {loading ? (
                    <div className="loading-spinner">
                        <div className="spinner" />
                        <span>Loading tasks...</span>
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">📋</div>
                        <h3>{search ? 'No results found' : 'No tasks yet'}</h3>
                        <p>{search ? 'Try a different search term.' : 'Add your first task above to get started.'}</p>
                    </div>
                ) : (
                    <div className="todo-list">
                        {filtered.map(todo => (
                            <div
                                key={todo._id}
                                className={`todo-item priority-${todo.priority} ${todo.completed ? 'completed' : ''}`}
                            >
                                {/* Checkbox */}
                                <button
                                    className={`todo-checkbox ${todo.completed ? 'checked' : ''}`}
                                    onClick={() => toggle(todo._id)}
                                    title="Toggle complete"
                                >
                                    {todo.completed && '✓'}
                                </button>

                                {/* Content */}
                                <div className="todo-content">
                                    {editId === todo._id ? (
                                        <input
                                            className="edit-input"
                                            value={editVal}
                                            autoFocus
                                            onChange={e => setEditVal(e.target.value)}
                                            onBlur={() => saveEdit(todo)}
                                            onKeyDown={e => {
                                                if (e.key === 'Enter') saveEdit(todo)
                                                if (e.key === 'Escape') setEditId(null)
                                            }}
                                        />
                                    ) : (
                                        <div className="todo-task" onDoubleClick={() => startEdit(todo)}>
                                            {todo.task}
                                        </div>
                                    )}
                                    <div className="todo-meta">
                                        <span className={`badge badge-priority-${todo.priority}`}>
                                            {todo.priority}
                                        </span>
                                        {todo.category && (
                                            <span className="badge badge-category">{todo.category}</span>
                                        )}
                                        <span className="todo-date">{formatDate(todo.createdAt)}</span>
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="todo-actions">
                                    <button
                                        className="btn btn-ghost btn-icon"
                                        onClick={() => startEdit(todo)}
                                        title="Edit"
                                    >✏️</button>
                                    <button
                                        className="btn btn-danger btn-icon"
                                        onClick={() => remove(todo._id)}
                                        title="Delete"
                                    >🗑</button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Toasts */}
            <div className="toast-container">
                {toasts.map(t => (
                    <div key={t.id} className={`toast ${t.type}`}>
                        {t.type === 'success' && '✅ '}
                        {t.type === 'error' && '❌ '}
                        {t.type === 'info' && 'ℹ️ '}
                        {t.msg}
                    </div>
                ))}
            </div>
        </div>
    )
}
