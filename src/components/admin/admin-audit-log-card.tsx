'use client'

import { useState, useMemo } from 'react'
import type { AuditLogEntry } from '@/lib/audit-log'

export default function AdminAuditLogCard({ logs }: { logs: AuditLogEntry[] }) {
    const [search, setSearch] = useState('')
    const [typeFilter, setTypeFilter] = useState<string>('ALL')

    const filtered = useMemo(() => {
        return (logs || []).filter(item => {
            const matchType = typeFilter === 'ALL' || item.targetType === typeFilter
            const q = search.trim().toLowerCase()
            const matchSearch =
                !q ||
                item.details.toLowerCase().includes(q) ||
                item.action.toLowerCase().includes(q) ||
                item.actorName.toLowerCase().includes(q)
            return matchType && matchSearch
        })
    }, [logs, search, typeFilter])

    return (
        <div className="admin-page-stack">
            <div className="admin-toolbar">
                <div>
                    <h2 style={{ fontSize: '1.08rem', fontWeight: 850, margin: '0 0 0.15rem 0' }}>
                        📜 Administrative &amp; Moderation Audit Trail ({filtered.length})
                    </h2>
                    <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.79rem', margin: 0 }}>
                        Chronological record of approvals, rejections, user role updates, bans &amp; system setting changes
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <input
                        type="text"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="🔍 Search actor, action, or details..."
                        style={{
                            minWidth: '220px',
                            flex: '1 1 200px',
                        }}
                    />
                    <select
                        value={typeFilter}
                        onChange={e => setTypeFilter(e.target.value)}
                        style={{
                            width: 'auto',
                            fontWeight: 750,
                        }}
                    >
                        <option value="ALL">All Target Types</option>
                        <option value="AD">Advertisements</option>
                        <option value="USER">Users &amp; Roles</option>
                        <option value="CATEGORY">Categories &amp; Subcategories</option>
                        <option value="SETTING">System Settings</option>
                        <option value="CODE_INJECTION">Header &amp; Footer Code</option>
                    </select>
                </div>
            </div>

            {filtered.length === 0 ? (
                <div className="admin-panel" style={{ textAlign: 'center', padding: '2.75rem 1.25rem', color: 'var(--muted)' }}>
                    No audit log events recorded matching your filter criteria.
                </div>
            ) : (
                <>
                    {/* Desktop Audit Table */}
                    <div className="table-wrap admin-desktop-table" style={{ marginBottom: 0 }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.83rem' }}>
                            <thead>
                                <tr className="table-header">
                                    <th className="table-cell" style={{ fontWeight: 800 }}>Timestamp</th>
                                    <th className="table-cell" style={{ fontWeight: 800 }}>Staff Actor</th>
                                    <th className="table-cell" style={{ fontWeight: 800 }}>Action</th>
                                    <th className="table-cell" style={{ fontWeight: 800 }}>Target</th>
                                    <th className="table-cell" style={{ fontWeight: 800 }}>Details</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map(log => (
                                    <tr key={log.id} className="table-row">
                                        <td className="table-cell" style={{ whiteSpace: 'nowrap', color: 'var(--muted)', fontSize: '0.77rem' }}>
                                            {new Date(log.timestamp).toLocaleString('en-IN', {
                                                day: '2-digit',
                                                month: 'short',
                                                year: 'numeric',
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            })}
                                        </td>
                                        <td className="table-cell" style={{ fontWeight: 750 }}>
                                            {log.actorName}{' '}
                                            <span
                                                className="badge"
                                                style={{
                                                    fontSize: '0.62rem',
                                                    padding: '0.08rem 0.42rem',
                                                    background: log.actorRole === 'ADMIN' ? 'hsl(35 95% 50% / 0.16)' : 'hsl(215 90% 50% / 0.15)',
                                                    color: log.actorRole === 'ADMIN' ? 'hsl(35 90% 38%)' : '#3b82f6',
                                                }}
                                            >
                                                {log.actorRole}
                                            </span>
                                        </td>
                                        <td className="table-cell">
                                            <code
                                                style={{
                                                    fontSize: '0.73rem',
                                                    fontWeight: 750,
                                                    padding: '0.16rem 0.48rem',
                                                    borderRadius: '6px',
                                                    background: 'hsl(var(--bg-surface))',
                                                    border: '1px solid hsl(var(--border))',
                                                }}
                                            >
                                                {log.action}
                                            </code>
                                        </td>
                                        <td className="table-cell" style={{ fontSize: '0.75rem', fontWeight: 750, color: 'var(--muted)' }}>
                                            {log.targetType}
                                        </td>
                                        <td className="table-cell" style={{ color: 'hsl(var(--text-primary))', whiteSpace: 'normal', minWidth: '220px' }}>
                                            {log.details}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Audit Cards */}
                    <div className="admin-mobile-cards">
                        {filtered.map(log => (
                            <div key={log.id} className="admin-panel" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                                    <span style={{ fontWeight: 800, fontSize: '0.84rem' }}>
                                        {log.actorName}{' '}
                                        <span className="badge badge-primary" style={{ fontSize: '0.62rem', padding: '0.06rem 0.4rem' }}>
                                            {log.actorRole}
                                        </span>
                                    </span>
                                    <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                                        {new Date(log.timestamp).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                                <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
                                    <code style={{ fontSize: '0.71rem', fontWeight: 750, padding: '0.12rem 0.45rem', borderRadius: '5px', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))' }}>
                                        {log.action}
                                    </code>
                                    <span className="badge badge-secondary" style={{ fontSize: '0.64rem' }}>{log.targetType}</span>
                                </div>
                                <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-primary))', lineHeight: 1.45 }}>
                                    {log.details}
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    )
}
