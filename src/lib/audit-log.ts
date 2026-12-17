import prisma from '@/lib/prisma'

export interface AuditLogEntry {
    id: string
    timestamp: string
    actorId: string
    actorName: string
    actorRole: string
    action: string
    targetType: 'AD' | 'USER' | 'CATEGORY' | 'SETTING' | 'CODE_INJECTION' | 'REPORT'
    targetId?: string
    details: string
}

const AUDIT_LOG_KEY = 'admin_audit_logs_v1'
const MAX_AUDIT_LOGS = 200

export async function recordAdminAuditLog(entry: {
    actorId: string
    actorName?: string | null
    actorRole: string
    action: string
    targetType: 'AD' | 'USER' | 'CATEGORY' | 'SETTING' | 'CODE_INJECTION' | 'REPORT'
    targetId?: string
    details: string
}): Promise<void> {
    try {
        const existing = await prisma.systemSetting.findUnique({
            where: { key: AUDIT_LOG_KEY },
        })

        let logs: AuditLogEntry[] = []
        if (existing?.value) {
            try {
                const parsed = JSON.parse(existing.value)
                if (Array.isArray(parsed)) logs = parsed
            } catch {
                logs = []
            }
        }

        const newLog: AuditLogEntry = {
            id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            timestamp: new Date().toISOString(),
            actorId: entry.actorId,
            actorName: entry.actorName || entry.actorRole,
            actorRole: entry.actorRole,
            action: entry.action,
            targetType: entry.targetType,
            targetId: entry.targetId,
            details: entry.details,
        }

        const updated = [newLog, ...logs].slice(0, MAX_AUDIT_LOGS)

        await prisma.systemSetting.upsert({
            where: { key: AUDIT_LOG_KEY },
            update: { value: JSON.stringify(updated) },
            create: { key: AUDIT_LOG_KEY, value: JSON.stringify(updated) },
        })
    } catch (err) {
        console.error('Failed to record admin audit log:', err)
    }
}

export async function getAdminAuditLogs(limit = 100): Promise<AuditLogEntry[]> {
    try {
        const [setting, modActions] = await Promise.all([
            prisma.systemSetting.findUnique({ where: { key: AUDIT_LOG_KEY } }),
            prisma.moderatorAction.findMany({
                take: 50,
                orderBy: { createdAt: 'desc' },
                include: { moderator: { select: { name: true, email: true, role: true } } },
            }),
        ])

        let logs: AuditLogEntry[] = []
        if (setting?.value) {
            try {
                const parsed = JSON.parse(setting.value)
                if (Array.isArray(parsed)) logs = parsed
            } catch {
                logs = []
            }
        }

        // Merge legacy ModeratorAction records if not already in logs
        const existingIds = new Set(logs.map(l => l.id))
        for (const ma of modActions) {
            const syntheticId = `modact_${ma.id}`
            if (!existingIds.has(syntheticId)) {
                logs.push({
                    id: syntheticId,
                    timestamp: ma.createdAt.toISOString(),
                    actorId: ma.moderatorId,
                    actorName: ma.moderator?.name || ma.moderator?.email || 'Moderator',
                    actorRole: ma.moderator?.role || 'MODERATOR',
                    action: `AD_${ma.actionType}`,
                    targetType: 'AD',
                    targetId: ma.adId,
                    details: `${ma.actionType} advertisement "${ma.adTitle || ma.adId}"`,
                })
            }
        }

        return logs
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            .slice(0, limit)
    } catch {
        return []
    }
}
