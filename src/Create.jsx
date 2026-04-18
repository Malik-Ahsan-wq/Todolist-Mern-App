import { useState } from 'react'
import axios from 'axios'

const Create = ({ onAdd, showToast }) => {
    const [form, setForm] = useState({ task: '', priority: 'medium', category: 'General' })
    const [loading, setLoading] = useState(false)

    const set = (key, val) => setForm(f => ({ ...f, [key]: val }))

    const handleAdd = async () => {
        if (!form.task.trim()) return showToast('Task cannot be empty', 'error')
        setLoading(true)
        try {
            const { data } = await axios.post('http://localhost:3001/add', form)
            onAdd(data)
            setForm({ task: '', priority: 'medium', category: 'General' })
            showToast('Task added!', 'success')
        } catch {
            showToast('Failed to add task', 'error')
        } finally {
            setLoading(false)
        }
    }

    const handleKey = e => e.key === 'Enter' && handleAdd()

    return (
        <div className="create-card">
            <h2>✦ New Task</h2>
            <div className="form-row">
                <div className="form-group">
                    <label>Task</label>
                    <input
                        className="form-input"
                        type="text"
                        placeholder="What needs to be done?"
                        value={form.task}
                        onChange={e => set('task', e.target.value)}
                        onKeyDown={handleKey}
                    />
                </div>
                <button
                    className="btn btn-primary"
                    onClick={handleAdd}
                    disabled={loading}
                    style={{ alignSelf: 'flex-end' }}
                >
                    {loading ? '...' : '+ Add'}
                </button>
            </div>
            <div className="form-meta">
                <div className="form-group">
                    <label>Priority</label>
                    <select className="form-select" value={form.priority} onChange={e => set('priority', e.target.value)}>
                        <option value="low">🟢 Low</option>
                        <option value="medium">🟡 Medium</option>
                        <option value="high">🔴 High</option>
                    </select>
                </div>
                <div className="form-group">
                    <label>Category</label>
                    <input
                        className="form-input"
                        type="text"
                        placeholder="e.g. Work, Personal"
                        value={form.category}
                        onChange={e => set('category', e.target.value)}
                    />
                </div>
            </div>
        </div>
    )
}

export default Create
