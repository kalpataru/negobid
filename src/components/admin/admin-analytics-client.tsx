'use client'

import { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useSearchParams } from 'next/navigation'

const VisitorGlobe = dynamic(() => import('./visitor-globe'), {
    ssr: false,
    loading: () => (
        <div className="admin-panel" style={{ padding: '2rem', textAlign: 'center', color: 'var(--muted)', fontSize: '0.84rem' }}>
            🌐 Loading 3D Geo-Telemetry Globe...
        </div>
    ),
})
import SeoControlCard from './seo-control-card'
import CodeInjectionCard from './code-injection-card'
import SystemMonitoringCard from './system-monitoring-card'
import AdminMarketplaceStatsCard, { AdminMarketplaceStatsProps } from './admin-marketplace-stats-card'
import AdminAuditLogCard from './admin-audit-log-card'
import BusinessGrowthCard from './business-growth-card'
import ModeratorInvitePanel, { type PendingModeratorInvite } from './moderator-invite-panel'
import AdminAiImageButton from './admin-ai-image-button'
import AdminTodayQuickStats, { type AdminTodayPulseProps } from './admin-today-quick-stats'
import type { BusinessGrowthReport } from '@/lib/business-intelligence'
import type { AiKeySlotPublic } from '@/lib/ai-moderation'
import {
    updateSystemSetting,
    sendPendingDigestNowAction,
    updateRazorpaySettings,
    updateAiModerationSettings,
    selectPrimaryAiKeySlot,
    deleteAiKeySlot,
    testSavedAiKeySlot,
    updateSmsGatewaySettings,
    fetchBusinessGrowthReportAction,
    toggleContactMessageRead,
    deleteContactMessage,
} from '@/app/actions/admin'
import { formatPrice } from '@/lib/formatters'

export interface AnalyticsDataProps {
    range: string
    rangeDays: number
    periodStartDate: string
    liveActiveUsers: number
    totalPageViews: number
    periodViewsCount: number
    periodUniqueVisitorsCount: number
    periodUsersCount: number
    totalUsers: number
    periodMessagesCount: number
    totalMessagesCount: number
    averageStayTime: number
    bounceRate: number
    chartData: {
        label: string
        pageViews: number
        uniqueVisitors: number
        newUsers: number
        chatMessages: number
    }[]
    searchEngineVisits: number
    searchEngineBreakdown: Record<string, number>
    socialMediaVisits: number
    socialBreakdown: Record<string, number>
    referralSiteVisits: number
    directVisits: number
    topReferralSites: [string, number][]
    deviceStats: {
        desktop: number
        desktopPercent: number
        mobile: number
        mobilePercent: number
        tablet: number
        tabletPercent: number
    }
    browserStats: {
        chrome: number
        chromePercent: number
        safari: number
        safariPercent: number
        firefox: number
        firefoxPercent: number
        edge: number
        edgePercent: number
        others: number
        othersPercent: number
    }
    topPages: { url: string; count: number }[]
    pageViewsLogs: {
        id: string
        ip: string | null
        location: string | null
        device: string | null
        userAgent: string | null
        referrer: string | null
        url: string
        timeSpent: number
        createdAt: string
        updatedAt: string
    }[]
    stateBreakdown: { name: string; views: number; visitors: number; percent: number }[]
    initialGlobeData: { location: string; views: number; visitors: number }[]
    categoryBreakdown: { category: string; count: number; views: number }[]
    recentAds: {
        id: string
        slug?: string | null
        title: string
        price: number
        category: string
        status: string
        hasRealImage?: boolean
        createdAt: string
        userName: string
        userEmail: string
    }[]
    subscribers: { id: string; email: string; createdAt: string }[]
    contactMessages: { id: string; name: string; email: string; subject: string; message: string; read?: boolean; createdAt: string }[]
    moderatorStats: {
        id: string
        name: string | null
        email: string
        approvedToday: number
        approvedMonth: number
        approvedAll: number
        deletedToday: number
        deletedMonth: number
        deletedAll: number
        hoursToday: string
        hoursMonth: string
        hoursAll: string
    }[]
    systemSettings: {
        isGoogleAdsEnabled: boolean
        isExcludeAdminIp: boolean
        excludedIpList: string
        moderatorDeleteLimit: string
        contactEmail: string
        isAutoApproveAds: boolean
        customHeaderCode: string
        customFooterCode: string
        isCustomHeaderEnabled: boolean
        isCustomFooterEnabled: boolean
        razorpayKeyId?: string
        hasRazorpaySecret?: boolean
        isRequireEmailForAds?: boolean
        isRequireImagesForAds?: boolean
        isPrivacyControlsPanelEnabled?: boolean
        isAiAutoApproveEnabled?: boolean
        aiProvider?: 'gemini' | 'openai' | 'groq'
        aiModel?: string
        aiCustomInstructions?: string
        hasAiApiKey?: boolean
        aiKeySlots?: AiKeySlotPublic[]
        isSmsVerificationEnabled?: boolean
        smsProvider?: 'fast2sms' | '2factor' | 'msg91' | 'twilio'
        hasSmsApiKey?: boolean
        smsSenderId?: string
        smsFromNumber?: string
        isAdminPendingAlertsEnabled?: boolean
        adminPendingAlertEmail?: string
        adminPendingEmailIntervalMinutes?: string
        isUserAdPublishedEmailEnabled?: boolean
    }
    pendingModeratorInvites?: PendingModeratorInvite[]
    trashedCount: number
    marketplaceStats?: AdminMarketplaceStatsProps
    businessGrowth?: BusinessGrowthReport
    todayPulse?: AdminTodayPulseProps
    redisStatus?: {
        connected: boolean
        latencyMs?: number | null
        isCached?: boolean
    }
}

export type AdminTabKey = 'overview' | 'growth' | 'code' | 'geo' | 'acquisition' | 'content' | 'logs' | 'messages' | 'subscribers' | 'seo' | 'audit' | 'settings'

const VALID_TABS: AdminTabKey[] = ['overview', 'growth', 'code', 'geo', 'acquisition', 'content', 'logs', 'messages', 'subscribers', 'seo', 'audit', 'settings']

export default function AdminAnalyticsClient({
    data,
    initialTab
}: {
    data: AnalyticsDataProps
    initialTab?: string
}) {
    const searchParams = useSearchParams()
    const urlTab = searchParams?.get('tab') as AdminTabKey | null
    const resolvedInitialTab: AdminTabKey =
        (urlTab && VALID_TABS.includes(urlTab))
            ? urlTab
            : (initialTab && VALID_TABS.includes(initialTab as AdminTabKey))
                ? (initialTab as AdminTabKey)
                : 'overview'

    const [activeTab, setActiveTab] = useState<AdminTabKey>(resolvedInitialTab)
    const [rzpSaving, setRzpSaving] = useState(false)
    const [rzpStatus, setRzpStatus] = useState<{ verified: boolean; message: string } | null>(null)
    const [aiSaving, setAiSaving] = useState(false)
    const [aiStatus, setAiStatus] = useState<{ verified: boolean; message: string } | null>(null)
    const [selectedAiProvider, setSelectedAiProvider] = useState<string>(data.systemSettings.aiProvider || 'gemini')
    const [selectedAiModel, setSelectedAiModel] = useState<string>(data.systemSettings.aiModel || 'auto')
    const [aiSlots, setAiSlots] = useState<AiKeySlotPublic[]>(data.systemSettings.aiKeySlots || [])
    const [busySlotId, setBusySlotId] = useState<string | null>(null)
    const [makeNewKeyPrimary, setMakeNewKeyPrimary] = useState<boolean>(
        (data.systemSettings.aiKeySlots || []).length === 0
    )
    const [smsSaving, setSmsSaving] = useState(false)
    const [smsStatus, setSmsStatus] = useState<{ tested: boolean; message: string } | null>(null)
    const [selectedSmsProvider, setSelectedSmsProvider] = useState<string>(data.systemSettings.smsProvider || 'fast2sms')
    const [digestSending, setDigestSending] = useState(false)
    const [digestStatus, setDigestStatus] = useState<{ ok: boolean; message: string } | null>(null)

    const selectTab = (nextTab: AdminTabKey) => {
        setActiveTab(nextTab)
        if (typeof window !== 'undefined') {
            const url = new URL(window.location.href)
            if (nextTab === 'overview') {
                url.searchParams.delete('tab')
            } else {
                url.searchParams.set('tab', nextTab)
            }
            window.history.replaceState({}, '', url.toString())
        }
    }

    useEffect(() => {
        if (urlTab && VALID_TABS.includes(urlTab)) {
            setActiveTab(urlTab)
        } else if (!urlTab) {
            setActiveTab('overview')
        }
    }, [urlTab])

    const [localBusinessGrowth, setLocalBusinessGrowth] = useState<BusinessGrowthReport | undefined>(
        data.businessGrowth
    )
    const [loadingBusinessGrowth, setLoadingBusinessGrowth] = useState(false)

    useEffect(() => {
        if (data.businessGrowth) {
            setLocalBusinessGrowth(data.businessGrowth)
        }
    }, [data.businessGrowth])

    useEffect(() => {
        if (activeTab !== 'growth' || localBusinessGrowth || loadingBusinessGrowth) return
        let cancelled = false
        setLoadingBusinessGrowth(true)
        fetchBusinessGrowthReportAction()
            .then(report => {
                if (!cancelled && report) {
                    setLocalBusinessGrowth(report)
                }
            })
            .catch(() => {})
            .finally(() => {
                if (!cancelled) setLoadingBusinessGrowth(false)
            })
        return () => {
            cancelled = true
        }
    }, [activeTab, localBusinessGrowth, loadingBusinessGrowth])

    // Chart metric toggles
    const [visibleSeries, setVisibleSeries] = useState<{
        pageViews: boolean
        uniqueVisitors: boolean
        newUsers: boolean
        chatMessages: boolean
    }>({
        pageViews: true,
        uniqueVisitors: true,
        newUsers: true,
        chatMessages: true,
    })

    const [hoveredPointIndex, setHoveredPointIndex] = useState<number | null>(null)

    // Logs search & filters
    const [logSearch, setLogSearch] = useState('')
    const [logDeviceFilter, setLogDeviceFilter] = useState<'all' | 'Desktop' | 'Mobile' | 'Tablet'>('all')
    const [logStatusFilter, setLogStatusFilter] = useState<'all' | 'live' | 'bounced' | 'engaged'>('all')

    // Contact messages search, read/unread & expanded viewer
    const [msgSearch, setMsgSearch] = useState('')
    const [msgFilter, setMsgFilter] = useState<'all' | 'unread'>('all')
    const [localMessages, setLocalMessages] = useState(data.contactMessages)
    const [expandedMsgId, setExpandedMsgId] = useState<string | null>(null)
    const [busyMsgId, setBusyMsgId] = useState<string | null>(null)

    useEffect(() => {
        setLocalMessages(data.contactMessages)
    }, [data.contactMessages])

    const unreadMessagesCount = useMemo(
        () => localMessages.filter(m => !m.read).length,
        [localMessages]
    )

    const handleToggleMsgRead = async (id: string, nextRead: boolean) => {
        setBusyMsgId(id)
        setLocalMessages(prev => prev.map(m => (m.id === id ? { ...m, read: nextRead } : m)))
        await toggleContactMessageRead(id, nextRead)
        setBusyMsgId(null)
    }

    const handleDeleteMsg = async (id: string, senderEmail: string) => {
        if (typeof window !== 'undefined' && !window.confirm(`Delete contact inquiry from ${senderEmail}? This cannot be undone.`)) {
            return
        }
        setBusyMsgId(id)
        const res = await deleteContactMessage(id)
        if (!res?.error) {
            setLocalMessages(prev => prev.filter(m => m.id !== id))
            if (expandedMsgId === id) setExpandedMsgId(null)
        }
        setBusyMsgId(null)
    }

    // Subscriber search
    const [subSearch, setSubSearch] = useState('')

    // Filtered logs
    const fortySecondsAgo = useMemo(() => Date.now() - 40 * 1000, [])

    const filteredLogs = useMemo(() => {
        return data.pageViewsLogs.filter(log => {
            const matchesSearch = !logSearch ||
                (log.ip && log.ip.toLowerCase().includes(logSearch.toLowerCase())) ||
                (log.location && log.location.toLowerCase().includes(logSearch.toLowerCase())) ||
                (log.url && log.url.toLowerCase().includes(logSearch.toLowerCase())) ||
                (log.referrer && log.referrer.toLowerCase().includes(logSearch.toLowerCase()))

            const matchesDevice = logDeviceFilter === 'all' || log.device === logDeviceFilter

            let matchesStatus = true
            const isLive = new Date(log.updatedAt).getTime() >= fortySecondsAgo
            if (logStatusFilter === 'live') matchesStatus = isLive
            else if (logStatusFilter === 'bounced') matchesStatus = log.timeSpent < 5
            else if (logStatusFilter === 'engaged') matchesStatus = log.timeSpent >= 30

            return matchesSearch && matchesDevice && matchesStatus
        })
    }, [data.pageViewsLogs, logSearch, logDeviceFilter, logStatusFilter, fortySecondsAgo])

    // Filtered Contact Messages
    const filteredContactMessages = useMemo(() => {
        const base = msgFilter === 'unread' ? localMessages.filter(m => !m.read) : localMessages
        if (!msgSearch) return base
        const q = msgSearch.toLowerCase()
        return base.filter(m =>
            m.name.toLowerCase().includes(q) ||
            m.email.toLowerCase().includes(q) ||
            m.subject.toLowerCase().includes(q) ||
            m.message.toLowerCase().includes(q)
        )
    }, [localMessages, msgFilter, msgSearch])

    // Filtered Subscribers
    const filteredSubscribers = useMemo(() => {
        if (!subSearch) return data.subscribers
        return data.subscribers.filter(s => s.email.toLowerCase().includes(subSearch.toLowerCase()))
    }, [data.subscribers, subSearch])

    // CSV Exporters
    const exportLogsToCSV = () => {
        const headers = ['Timestamp,IP Address,Location,Device,User Agent,Referrer,Page URL,Time Spent (s),Status\n']
        const rows = filteredLogs.map(l => {
            const isLive = new Date(l.updatedAt).getTime() >= fortySecondsAgo ? 'Live' : 'Completed'
            return `"${new Date(l.createdAt).toISOString()}","${l.ip || 'Unknown'}","${l.location || 'Unknown'}","${l.device || 'Desktop'}","${(l.userAgent || '').replace(/"/g, '""')}","${(l.referrer || 'Direct').replace(/"/g, '""')}","${l.url}","${l.timeSpent}","${isLive}"\n`
        })
        const blob = new Blob([...headers, ...rows], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `myadsindia_visitor_logs_${data.range}_${new Date().toISOString().slice(0, 10)}.csv`
        a.click()
        URL.revokeObjectURL(url)
    }

    const exportSubscribersToCSV = () => {
        const headers = ['Subscriber Email,Joined Date\n']
        const rows = filteredSubscribers.map(s => `"${s.email}","${new Date(s.createdAt).toISOString()}"\n`)
        const blob = new Blob([...headers, ...rows], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `myadsindia_newsletter_subscribers_${new Date().toISOString().slice(0, 10)}.csv`
        a.click()
        URL.revokeObjectURL(url)
    }

    const formatStayTime = (sec: number) => {
        if (sec === 0) return '0s (Bounce)'
        if (sec < 60) return `${sec}s`
        const m = Math.floor(sec / 60)
        const s = sec % 60
        return s > 0 ? `${m}m ${s}s` : `${m}m`
    }

    const maskIpAddress = (ip: string | null) => {
        if (!ip) return 'Unknown'
        if (ip === '127.0.0.1' || ip === '::1') return '127.0.0.1 (Local)'
        return ip
    }

    const maxChartVal = useMemo(() => {
        return Math.max(
            ...data.chartData.map(d => {
                let max = 0
                if (visibleSeries.pageViews) max = Math.max(max, d.pageViews)
                if (visibleSeries.uniqueVisitors) max = Math.max(max, d.uniqueVisitors)
                if (visibleSeries.newUsers) max = Math.max(max, d.newUsers)
                if (visibleSeries.chatMessages) max = Math.max(max, d.chatMessages)
                return max
            }),
            5
        )
    }, [data.chartData, visibleSeries])

    const tabQuerySuffix = activeTab !== 'overview' ? `&tab=${activeTab}` : ''

    return (
        <div className="animate-slide-up" style={{ width: '100%' }}>
            {/* ── Executive Command Center Header ── */}
            <div className="admin-exec-header" style={{ marginBottom: '1rem' }}>
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.85rem'
                }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                            <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.38rem',
                                padding: '0.18rem 0.62rem',
                                borderRadius: '999px',
                                background: 'hsl(142 70% 45% / 0.14)',
                                color: 'var(--admin-green)',
                                fontSize: '0.71rem',
                                fontWeight: 850
                            }}>
                                <span className="live-beacon" style={{ width: '7px', height: '7px' }} />
                                <span>{data.liveActiveUsers} Live {data.liveActiveUsers === 1 ? 'Visitor' : 'Visitors'}</span>
                            </span>

                            <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                                padding: '0.18rem 0.62rem',
                                borderRadius: '999px',
                                background: data.redisStatus?.connected ? 'hsl(215 90% 50% / 0.12)' : 'hsl(var(--bg-surface))',
                                color: data.redisStatus?.connected ? 'var(--admin-blue)' : 'var(--muted)',
                                fontSize: '0.71rem',
                                fontWeight: 800,
                                border: '1px solid hsl(var(--border))'
                            }}>
                                ⚡ {data.redisStatus?.connected
                                    ? `Redis ${data.redisStatus.latencyMs ?? 1}ms • ${data.redisStatus.isCached ? 'Cached' : 'Fresh'}`
                                    : 'Direct DB Mode'}
                            </span>

                            <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                                padding: '0.18rem 0.62rem',
                                borderRadius: '999px',
                                background: data.systemSettings.isAiAutoApproveEnabled
                                    ? 'hsl(265 80% 55% / 0.14)'
                                    : data.systemSettings.isAutoApproveAds
                                    ? 'hsl(142 70% 45% / 0.12)'
                                    : 'hsl(38 92% 50% / 0.15)',
                                color: data.systemSettings.isAiAutoApproveEnabled
                                    ? '#7c3aed'
                                    : data.systemSettings.isAutoApproveAds
                                    ? 'var(--admin-green)'
                                    : 'var(--admin-amber)',
                                fontSize: '0.71rem',
                                fontWeight: 800
                            }}>
                                {data.systemSettings.isAiAutoApproveEnabled
                                    ? '🤖 AI Auto-Approve ON'
                                    : data.systemSettings.isAutoApproveAds
                                    ? '🟢 Auto-Approve ON'
                                    : '🛡️ Manual Review ON'}
                            </span>
                        </div>

                        <h1 style={{ fontSize: 'clamp(1.25rem, 3vw, 1.7rem)', fontWeight: 900, margin: 0, letterSpacing: '-0.03em', color: 'hsl(var(--text-primary))' }}>
                            Admin Command Center
                        </h1>
                        <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.81rem', margin: '0.15rem 0 0 0' }}>
                            Real-time marketplace telemetry, BI growth ledger, SEO indexing, code injection &amp; governance
                        </p>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <Link
                            href="/dashboard/admin/adsense-audit"
                            className="btn btn-secondary btn-sm"
                            style={{ fontWeight: 800, padding: '0.38rem 0.78rem', borderRadius: 'var(--radius-full)', fontSize: '0.76rem', borderColor: 'rgba(22, 163, 74, 0.35)', color: '#15803d' }}
                        >
                            🛡️ AdSense Audit
                        </Link>
                        {data.trashedCount > 0 && (
                            <Link
                                href="/dashboard/admin/trash"
                                className="btn btn-secondary btn-sm"
                                style={{ fontWeight: 750, padding: '0.38rem 0.78rem', borderRadius: 'var(--radius-full)', fontSize: '0.76rem' }}
                            >
                                🗄️ Vault ({data.trashedCount})
                            </Link>
                        )}

                        <div style={{
                            display: 'inline-flex',
                            background: 'hsl(var(--bg-card))',
                            padding: '0.18rem',
                            borderRadius: 'var(--radius-full)',
                            border: '1.5px solid hsl(var(--border))'
                        }}>
                            {[
                                { label: '7D', val: '7d' },
                                { label: '30D', val: '30d' },
                                { label: '6M', val: '6m' },
                            ].map(t => (
                                <Link
                                    key={t.val}
                                    href={`/dashboard/admin?range=${t.val}${tabQuerySuffix}`}
                                    style={{
                                        padding: '0.32rem 0.72rem',
                                        borderRadius: 'var(--radius-full)',
                                        fontSize: '0.76rem',
                                        fontWeight: 850,
                                        textDecoration: 'none',
                                        background: data.range === t.val ? 'hsl(var(--primary))' : 'transparent',
                                        color: data.range === t.val ? 'white' : 'hsl(var(--text-secondary))',
                                    }}
                                >
                                    {t.label}
                                </Link>
                            ))}
                        </div>

                        <Link
                            href={`/dashboard/admin?range=${data.range}&refresh=true${tabQuerySuffix}`}
                            className="btn btn-secondary btn-sm"
                            style={{ fontWeight: 800, padding: '0.4rem 0.85rem', borderRadius: 'var(--radius-full)', fontSize: '0.76rem' }}
                        >
                            🔄 Refresh
                        </Link>
                    </div>
                </div>
            </div>

            {/* ── Today & Live Marketplace Quick Focus Hub (Always visible right below header) ── */}
            <AdminTodayQuickStats
                pulse={data.todayPulse}
                onSelectInquiriesTab={() => selectTab('messages')}
            />

            {/* ── Interactive Categorized Tab Navigation ── */}
            <div className="admin-tabs-nav">
                {[
                    { key: 'overview', icon: '📊', label: 'Overview' },
                    { key: 'growth', icon: '💼', label: 'Growth & BI' },
                    { key: 'geo', icon: '🌐', label: 'India Geo' },
                    { key: 'acquisition', icon: '🚀', label: 'Traffic Sources' },
                    { key: 'content', icon: '📦', label: 'Catalog & Ads' },
                    { key: 'logs', icon: '🕵️', label: `Live Logs (${data.pageViewsLogs.length})` },
                    { key: 'messages', icon: '📩', label: unreadMessagesCount > 0 ? `Inquiries (${unreadMessagesCount} new)` : `Inquiries (${localMessages.length})` },
                    { key: 'subscribers', icon: '📬', label: `Subscribers (${data.subscribers.length})` },
                    { key: 'seo', icon: '🔍', label: 'SEO & Indexing' },
                    { key: 'code', icon: '💻', label: 'Head/Footer Code' },
                    { key: 'audit', icon: '📜', label: `Audit (${data.marketplaceStats?.auditLogs?.length || 0})` },
                    { key: 'settings', icon: '⚙️', label: 'Settings' },
                ].map(tab => (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => selectTab(tab.key as AdminTabKey)}
                        className={`admin-tab-btn ${activeTab === tab.key ? 'active' : ''}`}
                    >
                        <span>{tab.icon}</span>
                        <span>{tab.label}</span>
                    </button>
                ))}
            </div>

            {/* ══════════════════════════════════════════════════════════════
               TAB 1: OVERVIEW & MULTI-SERIES CHART
               ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'overview' && (
                <div className="animate-fade-in">
                    {/* Compact 5-in-One-Line KPI Cards Deck */}
                    <div className="admin-kpi-grid">
                        <div className="admin-kpi-card" title={`Page Views: ${data.periodViewsCount.toLocaleString('en-IN')}`}>
                            <span className="stat-label">👁️ Page Views ({data.range.toUpperCase()})</span>
                            <span className="stat-val" style={{ color: 'hsl(var(--primary))' }}>
                                {data.periodViewsCount.toLocaleString('en-IN')}
                            </span>
                            <span className="stat-sub" title={`~${Math.round(data.periodViewsCount / data.rangeDays).toLocaleString('en-IN')} views/day • Total: ${data.totalPageViews.toLocaleString('en-IN')}`}>
                                ~{Math.round(data.periodViewsCount / data.rangeDays).toLocaleString('en-IN')}/day • Total: {data.totalPageViews.toLocaleString('en-IN')}
                            </span>
                        </div>

                        <div className="admin-kpi-card kpi-blue" title={`Unique Visitors: ${data.periodUniqueVisitorsCount.toLocaleString('en-IN')}`}>
                            <span className="stat-label">👥 Unique Visitors ({data.range.toUpperCase()})</span>
                            <span className="stat-val" style={{ color: 'hsl(var(--secondary))' }}>
                                {data.periodUniqueVisitorsCount.toLocaleString('en-IN')}
                            </span>
                            <span className="stat-sub">
                                Distinct visitor IP footprints
                            </span>
                        </div>

                        <div className="admin-kpi-card kpi-green" title={`New Registered Users: +${data.periodUsersCount.toLocaleString('en-IN')}`}>
                            <span className="stat-label">✨ New Users</span>
                            <span className="stat-val" style={{ color: 'hsl(140 70% 45%)' }}>
                                +{data.periodUsersCount.toLocaleString('en-IN')}
                            </span>
                            <span className="stat-sub">
                                Total Platform: {data.totalUsers.toLocaleString('en-IN')}
                            </span>
                        </div>

                        <div className="admin-kpi-card kpi-purple" title={`Chat Messages: ${data.periodMessagesCount.toLocaleString('en-IN')}`}>
                            <span className="stat-label">💬 Chat Messages</span>
                            <span className="stat-val" style={{ color: 'hsl(260 75% 65%)' }}>
                                {data.periodMessagesCount.toLocaleString('en-IN')}
                            </span>
                            <span className="stat-sub">
                                Total Volume: {data.totalMessagesCount.toLocaleString('en-IN')}
                            </span>
                        </div>

                        <div className="admin-kpi-card kpi-amber" title={`Avg Stay: ${formatStayTime(data.averageStayTime)} | Bounce Rate: ${data.bounceRate}%`}>
                            <span className="stat-label">⏱️ Stay &amp; Bounce</span>
                            <span className="stat-val">
                                {formatStayTime(data.averageStayTime)}
                            </span>
                            <span className="stat-sub" style={{ color: data.bounceRate > 50 ? 'hsl(var(--danger))' : 'inherit' }}>
                                Bounce: <strong>{data.bounceRate}%</strong> (&lt;5s)
                            </span>
                        </div>
                    </div>

                    {/* Interactive Telemetry & Growth Chart */}
                    {data.marketplaceStats && (
                        <AdminMarketplaceStatsCard
                            stats={data.marketplaceStats}
                            onOpenAuditTab={() => selectTab('audit')}
                        />
                    )}

                    <SystemMonitoringCard />

                    <div className="admin-panel" style={{ marginBottom: '1.15rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.85rem', marginBottom: '1rem' }}>
                            <div>
                                <h2 style={{ fontSize: '1.1rem', fontWeight: 850, margin: '0 0 0.18rem 0' }}>
                                    📈 Telemetry &amp; Engagement Trends ({data.range === '6m' ? 'Last 6 Months' : data.range === '7d' ? 'Last 7 Days' : 'Last 30 Days'})
                                </h2>
                                <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.79rem', margin: 0 }}>
                                    Hover or tap any date column to inspect daily visitor, user &amp; chat volume
                                </p>
                            </div>

                            {/* Series Toggle Filters */}
                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <button
                                    type="button"
                                    onClick={() => setVisibleSeries(s => ({ ...s, pageViews: !s.pageViews }))}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.35rem',
                                        padding: '0.35rem 0.75rem',
                                        borderRadius: 'var(--radius-sm)',
                                        border: `1.5px solid ${visibleSeries.pageViews ? 'hsl(var(--primary))' : 'hsl(var(--border))'}`,
                                        background: visibleSeries.pageViews ? 'hsl(var(--primary) / 0.18)' : 'hsl(var(--bg-surface))',
                                        color: visibleSeries.pageViews ? 'hsl(var(--primary))' : 'hsl(var(--text-secondary))',
                                        fontSize: '0.78rem',
                                        fontWeight: 750,
                                        cursor: 'pointer'
                                    }}
                                >
                                    <span style={{ width: '8px', height: '8px', borderRadius: '2px', background: 'hsl(var(--primary))' }} />
                                    Page Views
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setVisibleSeries(s => ({ ...s, uniqueVisitors: !s.uniqueVisitors }))}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.35rem',
                                        padding: '0.35rem 0.75rem',
                                        borderRadius: 'var(--radius-sm)',
                                        border: `1.5px solid ${visibleSeries.uniqueVisitors ? 'hsl(var(--secondary))' : 'hsl(var(--border))'}`,
                                        background: visibleSeries.uniqueVisitors ? 'hsl(var(--secondary) / 0.18)' : 'hsl(var(--bg-surface))',
                                        color: visibleSeries.uniqueVisitors ? 'hsl(var(--secondary))' : 'hsl(var(--text-secondary))',
                                        fontSize: '0.78rem',
                                        fontWeight: 750,
                                        cursor: 'pointer'
                                    }}
                                >
                                    <span style={{ width: '8px', height: '8px', borderRadius: '2px', background: 'hsl(var(--secondary))' }} />
                                    Unique Visitors
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setVisibleSeries(s => ({ ...s, newUsers: !s.newUsers }))}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.35rem',
                                        padding: '0.35rem 0.75rem',
                                        borderRadius: 'var(--radius-sm)',
                                        border: `1.5px solid ${visibleSeries.newUsers ? 'hsl(140 70% 45%)' : 'hsl(var(--border))'}`,
                                        background: visibleSeries.newUsers ? 'hsl(140 70% 45% / 0.18)' : 'hsl(var(--bg-surface))',
                                        color: visibleSeries.newUsers ? 'hsl(140 70% 45%)' : 'hsl(var(--text-secondary))',
                                        fontSize: '0.78rem',
                                        fontWeight: 750,
                                        cursor: 'pointer'
                                    }}
                                >
                                    <span style={{ width: '8px', height: '8px', borderRadius: '2px', background: 'hsl(140 70% 45%)' }} />
                                    New Users
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setVisibleSeries(s => ({ ...s, chatMessages: !s.chatMessages }))}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.35rem',
                                        padding: '0.35rem 0.75rem',
                                        borderRadius: 'var(--radius-sm)',
                                        border: `1.5px solid ${visibleSeries.chatMessages ? 'hsl(260 75% 58%)' : 'hsl(var(--border))'}`,
                                        background: visibleSeries.chatMessages ? 'hsl(260 75% 58% / 0.18)' : 'hsl(var(--bg-surface))',
                                        color: visibleSeries.chatMessages ? 'hsl(260 75% 65%)' : 'hsl(var(--text-secondary))',
                                        fontSize: '0.78rem',
                                        fontWeight: 750,
                                        cursor: 'pointer'
                                    }}
                                >
                                    <span style={{ width: '8px', height: '8px', borderRadius: '2px', background: 'hsl(260 75% 58%)' }} />
                                    Chat Messages
                                </button>
                            </div>
                        </div>

                        {/* Hover Live Telemetry Details Banner */}
                        {(() => {
                            const latestIndex = Math.max(0, data.chartData.length - 1)
                            const activeIndex = hoveredPointIndex !== null ? hoveredPointIndex : latestIndex
                            const activeData = data.chartData[activeIndex] || data.chartData[latestIndex]
                            if (!activeData) return null

                            return (
                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    flexWrap: 'wrap',
                                    gap: '0.75rem',
                                    padding: '0.65rem 1rem',
                                    background: 'hsl(var(--bg-surface))',
                                    border: '1px solid hsl(var(--border))',
                                    borderRadius: 'var(--radius-md)',
                                    marginBottom: '1rem'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <span style={{ fontSize: '0.95rem' }}>📅</span>
                                        <span style={{ fontWeight: 800, fontSize: '0.88rem', color: 'hsl(var(--text-primary))' }}>
                                            {activeData.label}
                                        </span>
                                        {hoveredPointIndex !== null && (
                                            <span className="badge badge-primary" style={{ fontSize: '0.65rem' }}>
                                                Inspecting
                                            </span>
                                        )}
                                    </div>

                                    <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center', flexWrap: 'wrap' }}>
                                        <div style={{ fontSize: '0.8rem' }}>
                                            <span style={{ color: 'hsl(var(--text-muted))' }}>Page Views: </span>
                                            <strong style={{ color: 'hsl(var(--primary))', fontSize: '0.9rem' }}>{activeData.pageViews.toLocaleString('en-IN')}</strong>
                                        </div>
                                        <div style={{ fontSize: '0.8rem' }}>
                                            <span style={{ color: 'hsl(var(--text-muted))' }}>Unique Visitors: </span>
                                            <strong style={{ color: 'hsl(var(--secondary))', fontSize: '0.9rem' }}>{activeData.uniqueVisitors.toLocaleString('en-IN')}</strong>
                                        </div>
                                        <div style={{ fontSize: '0.8rem' }}>
                                            <span style={{ color: 'hsl(var(--text-muted))' }}>New Users: </span>
                                            <strong style={{ color: 'hsl(140 70% 45%)', fontSize: '0.9rem' }}>+{activeData.newUsers.toLocaleString('en-IN')}</strong>
                                        </div>
                                        <div style={{ fontSize: '0.8rem' }}>
                                            <span style={{ color: 'hsl(var(--text-muted))' }}>Chat Messages: </span>
                                            <strong style={{ color: 'hsl(260 75% 65%)', fontSize: '0.9rem' }}>{activeData.chatMessages.toLocaleString('en-IN')}</strong>
                                        </div>
                                    </div>
                                </div>
                            )
                        })()}

                        {/* Visual Chart Container */}
                        <div style={{ overflowX: 'auto', paddingBottom: '0.5rem' }}>
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: `repeat(${data.chartData.length}, minmax(42px, 1fr))`,
                                gap: '0.45rem',
                                height: '230px',
                                alignItems: 'end',
                                borderBottom: '1.5px solid hsl(var(--border))',
                                paddingBottom: '0.5rem',
                                minWidth: data.chartData.length > 14 ? '760px' : 'auto'
                            }}>
                                {data.chartData.map((day, idx) => {
                                    const pvPct = visibleSeries.pageViews && day.pageViews > 0 ? Math.max(4, (day.pageViews / maxChartVal) * 100) : 0
                                    const uvPct = visibleSeries.uniqueVisitors && day.uniqueVisitors > 0 ? Math.max(4, (day.uniqueVisitors / maxChartVal) * 100) : 0
                                    const nuPct = visibleSeries.newUsers && day.newUsers > 0 ? Math.max(4, (day.newUsers / maxChartVal) * 100) : 0
                                    const cmPct = visibleSeries.chatMessages && day.chatMessages > 0 ? Math.max(4, (day.chatMessages / maxChartVal) * 100) : 0

                                    const isHovered = hoveredPointIndex === idx

                                    return (
                                        <div
                                            key={idx}
                                            onMouseEnter={() => setHoveredPointIndex(idx)}
                                            onMouseLeave={() => setHoveredPointIndex(null)}
                                            onClick={() => setHoveredPointIndex(idx)}
                                            style={{
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
                                                height: '100%',
                                                justifyContent: 'flex-end',
                                                position: 'relative',
                                                cursor: 'pointer',
                                                background: isHovered ? 'hsl(var(--primary) / 0.1)' : 'transparent',
                                                borderRadius: '6px 6px 0 0',
                                                padding: '0 2px',
                                                transition: 'background 0.2s ease'
                                            }}
                                        >
                                            {/* Bars Group */}
                                            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', width: '100%', height: '100%', justifyContent: 'center' }}>
                                                {visibleSeries.pageViews && (
                                                    <div style={{ flex: 1, maxWidth: '14px', height: `${pvPct}%`, background: 'linear-gradient(180deg, hsl(var(--primary)) 0%, hsl(var(--primary) / 0.7) 100%)', borderRadius: '4px 4px 0 0', transition: 'height 0.3s ease, transform 0.2s ease', transform: isHovered ? 'scaleY(1.03)' : 'scaleY(1)', transformOrigin: 'bottom' }} />
                                                )}
                                                {visibleSeries.uniqueVisitors && (
                                                    <div style={{ flex: 1, maxWidth: '14px', height: `${uvPct}%`, background: 'linear-gradient(180deg, hsl(var(--secondary)) 0%, hsl(var(--secondary) / 0.7) 100%)', borderRadius: '4px 4px 0 0', transition: 'height 0.3s ease, transform 0.2s ease', transform: isHovered ? 'scaleY(1.03)' : 'scaleY(1)', transformOrigin: 'bottom' }} />
                                                )}
                                                {visibleSeries.newUsers && (
                                                    <div style={{ flex: 1, maxWidth: '14px', height: `${nuPct}%`, background: 'linear-gradient(180deg, hsl(140 70% 45%) 0%, hsl(140 70% 45% / 0.7) 100%)', borderRadius: '4px 4px 0 0', transition: 'height 0.3s ease, transform 0.2s ease', transform: isHovered ? 'scaleY(1.03)' : 'scaleY(1)', transformOrigin: 'bottom' }} />
                                                )}
                                                {visibleSeries.chatMessages && (
                                                    <div style={{ flex: 1, maxWidth: '14px', height: `${cmPct}%`, background: 'linear-gradient(180deg, hsl(260 75% 58%) 0%, hsl(260 75% 58% / 0.7) 100%)', borderRadius: '4px 4px 0 0', transition: 'height 0.3s ease, transform 0.2s ease', transform: isHovered ? 'scaleY(1.03)' : 'scaleY(1)', transformOrigin: 'bottom' }} />
                                                )}
                                            </div>

                                            <div style={{
                                                fontSize: '0.72rem',
                                                fontWeight: isHovered ? 850 : 700,
                                                color: isHovered ? 'hsl(var(--primary))' : 'hsl(var(--text-muted))',
                                                marginTop: '0.45rem',
                                                whiteSpace: 'nowrap'
                                            }}>
                                                {day.label}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Devices & Browsers Intelligence Row */}
                    <div className="dashboard-grid" style={{ marginTop: 0, marginBottom: '1.25rem' }}>
                        {/* Device usage breakdown */}
                        <div className="admin-panel">
                            <h2 style={{ fontSize: '1.05rem', fontWeight: 850, marginBottom: '1rem' }}>
                                💻 Device Footprint Intelligence
                            </h2>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                <div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                                        <span>🖥️ Desktop / Laptop ({data.deviceStats.desktop})</span>
                                        <span>{data.deviceStats.desktopPercent}%</span>
                                    </div>
                                    <div style={{ width: '100%', height: '8px', background: 'hsl(var(--border))', borderRadius: '4px', overflow: 'hidden' }}>
                                        <div style={{ width: `${data.deviceStats.desktopPercent}%`, height: '100%', background: 'hsl(var(--primary))' }} />
                                    </div>
                                </div>

                                <div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                                        <span>📱 Mobile Devices ({data.deviceStats.mobile})</span>
                                        <span>{data.deviceStats.mobilePercent}%</span>
                                    </div>
                                    <div style={{ width: '100%', height: '8px', background: 'hsl(var(--border))', borderRadius: '4px', overflow: 'hidden' }}>
                                        <div style={{ width: `${data.deviceStats.mobilePercent}%`, height: '100%', background: 'hsl(var(--secondary))' }} />
                                    </div>
                                </div>

                                <div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                                        <span>📟 Tablet / iPad ({data.deviceStats.tablet})</span>
                                        <span>{data.deviceStats.tabletPercent}%</span>
                                    </div>
                                    <div style={{ width: '100%', height: '8px', background: 'hsl(var(--border))', borderRadius: '4px', overflow: 'hidden' }}>
                                        <div style={{ width: `${data.deviceStats.tabletPercent}%`, height: '100%', background: 'hsl(140 70% 45%)' }} />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Browser breakdown */}
                        <div className="admin-panel">
                            <h2 style={{ fontSize: '1.05rem', fontWeight: 850, marginBottom: '1rem' }}>
                                🌐 Browser Engine Analytics
                            </h2>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem' }}>
                                {[
                                    { name: 'Chrome', pct: data.browserStats.chromePercent, count: data.browserStats.chrome, color: 'hsl(140 70% 45%)' },
                                    { name: 'Safari', pct: data.browserStats.safariPercent, count: data.browserStats.safari, color: 'hsl(200 80% 50%)' },
                                    { name: 'Firefox', pct: data.browserStats.firefoxPercent, count: data.browserStats.firefox, color: 'hsl(25 90% 50%)' },
                                    { name: 'Edge', pct: data.browserStats.edgePercent, count: data.browserStats.edge, color: 'hsl(220 80% 55%)' },
                                    { name: 'Others', pct: data.browserStats.othersPercent, count: data.browserStats.others, color: 'hsl(var(--muted))' },
                                ].map(b => (
                                    <div key={b.name} style={{ background: 'hsl(var(--bg-surface))', padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                                            <span>{b.name}</span>
                                            <span>{b.pct}%</span>
                                        </div>
                                        <div style={{ width: '100%', height: '5px', background: 'hsl(var(--border))', borderRadius: '3px', overflow: 'hidden' }}>
                                            <div style={{ width: `${b.pct}%`, height: '100%', background: b.color }} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
               TAB: HEADER & FOOTER CUSTOM CODE INJECTION
               ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'code' && (
                <div className="animate-fade-in">
                    <CodeInjectionCard
                        initialHeaderCode={data.systemSettings?.customHeaderCode ?? ''}
                        initialFooterCode={data.systemSettings?.customFooterCode ?? ''}
                        initialHeaderEnabled={data.systemSettings?.isCustomHeaderEnabled ?? true}
                        initialFooterEnabled={data.systemSettings?.isCustomFooterEnabled ?? true}
                    />
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
               TAB 2: AUDIENCE & INDIA GEOLOCATION
               ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'geo' && (
                <div className="animate-fade-in">
                    <div style={{ marginBottom: '2rem' }}>
                        <VisitorGlobe initialData={data.initialGlobeData} />
                    </div>

                    {/* Indian State & City Traffic Breakdown */}
                    <div className="dashboard-grid" style={{ marginTop: 0 }}>
                        <div>
                            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '1rem' }}>
                                🇮🇳 Indian State Traffic Distribution
                            </h2>
                            <div className="table-wrap">
                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                    <thead>
                                        <tr className="table-header">
                                            <th className="table-cell" style={{ fontWeight: 700 }}>State / Region</th>
                                            <th className="table-cell" style={{ fontWeight: 700 }}>Views</th>
                                            <th className="table-cell" style={{ fontWeight: 700 }}>Visitors</th>
                                            <th className="table-cell" style={{ fontWeight: 700 }}>Share</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {data.stateBreakdown.length === 0 ? (
                                            <tr className="table-row">
                                                <td className="table-cell" colSpan={4} style={{ textAlign: 'center', color: 'var(--muted)', padding: '2rem' }}>
                                                    No geographic logs captured for this period.
                                                </td>
                                            </tr>
                                        ) : (
                                            data.stateBreakdown.slice(0, 10).map((st, i) => (
                                                <tr key={st.name} className="table-row">
                                                    <td className="table-cell" style={{ fontWeight: 650 }}>
                                                        <span style={{ color: 'var(--muted)', marginRight: '0.4rem', fontSize: '0.8rem' }}>#{i + 1}</span>
                                                        📍 {st.name}
                                                    </td>
                                                    <td className="table-cell" style={{ fontWeight: 700 }}>{st.views}</td>
                                                    <td className="table-cell">{st.visitors}</td>
                                                    <td className="table-cell">
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                                            <div style={{ width: '60px', height: '6px', background: 'hsl(var(--border))', borderRadius: '3px', overflow: 'hidden' }}>
                                                                <div style={{ width: `${st.percent}%`, height: '100%', background: 'hsl(var(--primary))' }} />
                                                            </div>
                                                            <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>{st.percent}%</span>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Top Global / City Nodes */}
                        <div>
                            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '1rem' }}>
                                🏙️ Top Geolocation Nodes ({data.initialGlobeData.length})
                            </h2>
                            <div className="table-wrap">
                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                    <thead>
                                        <tr className="table-header">
                                            <th className="table-cell" style={{ fontWeight: 700 }}>City / Node</th>
                                            <th className="table-cell" style={{ fontWeight: 700 }}>Total Views</th>
                                            <th className="table-cell" style={{ fontWeight: 700 }}>Unique</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {data.initialGlobeData.slice(0, 10).map((node, i) => (
                                            <tr key={node.location} className="table-row">
                                                <td className="table-cell" style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                                                    🌐 {node.location}
                                                </td>
                                                <td className="table-cell" style={{ fontWeight: 800, color: 'hsl(var(--primary))' }}>
                                                    {node.views}
                                                </td>
                                                <td className="table-cell" style={{ fontSize: '0.85rem' }}>
                                                    {node.visitors}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
               TAB 3: TRAFFIC ACQUISITION & SEARCH ENGINES
               ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'acquisition' && (
                <div className="animate-fade-in">
                    <div className="dashboard-grid" style={{ marginTop: 0, marginBottom: '1.25rem' }}>
                        {/* Traffic Channels Breakdown */}
                        <div className="admin-panel">
                            <h2 style={{ fontSize: '1.1rem', fontWeight: 850, marginBottom: '1.15rem' }}>
                                🌐 Channels &amp; Referral Streams
                            </h2>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                                {[
                                    { label: '🔍 Organic Search Engines', count: data.searchEngineVisits, color: 'hsl(var(--primary))' },
                                    { label: '💬 Social Media Direct (WhatsApp, FB, IG, X)', count: data.socialMediaVisits, color: 'hsl(140 70% 45%)' },
                                    { label: '🔗 External Website Backlinks', count: data.referralSiteVisits, color: 'hsl(260 75% 58%)' },
                                    { label: '⚡ Direct URL & App Entry', count: data.directVisits, color: 'hsl(var(--secondary))' },
                                ].map((src, i) => {
                                    const pct = data.periodViewsCount > 0 ? Math.round((src.count / data.periodViewsCount) * 100) : 0
                                    return (
                                        <div key={i}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                                                <span>{src.label}</span>
                                                <span>{src.count} ({pct}%)</span>
                                            </div>
                                            <div style={{ width: '100%', height: '8px', background: 'hsl(var(--border))', borderRadius: '4px', overflow: 'hidden' }}>
                                                <div style={{ width: `${pct}%`, height: '100%', background: src.color, transition: 'width 0.4s ease' }} />
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>

                        {/* Search Engines Leaderboard */}
                        <div className="admin-panel">
                            <h2 style={{ fontSize: '1.1rem', fontWeight: 850, marginBottom: '1.15rem' }}>
                                🔎 Search Engine Influx ({data.searchEngineVisits})
                            </h2>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                {[
                                    { name: 'Google Search', count: data.searchEngineBreakdown.Google || 0, icon: '🔍' },
                                    { name: 'Bing Search', count: data.searchEngineBreakdown.Bing || 0, icon: '🔎' },
                                    { name: 'Yahoo Search', count: data.searchEngineBreakdown.Yahoo || 0, icon: '🟣' },
                                    { name: 'DuckDuckGo', count: data.searchEngineBreakdown.DuckDuckGo || 0, icon: '🦆' },
                                    { name: 'Ecosia / Baidu / Yandex', count: (data.searchEngineBreakdown.Ecosia || 0) + (data.searchEngineBreakdown.Baidu || 0) + (data.searchEngineBreakdown.Yandex || 0), icon: '🌲' },
                                ].map(se => {
                                    const sePct = data.searchEngineVisits > 0 ? Math.round((se.count / data.searchEngineVisits) * 100) : 0
                                    return (
                                        <div key={se.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.65rem 0.85rem', background: 'hsl(var(--bg-surface))', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                                <span style={{ fontSize: '1.1rem' }}>{se.icon}</span>
                                                <span style={{ fontSize: '0.86rem', fontWeight: 700 }}>{se.name}</span>
                                            </div>
                                            <div style={{ textAlign: 'right' }}>
                                                <span style={{ fontSize: '0.88rem', fontWeight: 800, color: 'hsl(var(--primary))' }}>{se.count}</span>
                                                <span style={{ fontSize: '0.72rem', color: 'var(--muted)', marginLeft: '0.35rem' }}>({sePct}%)</span>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Social Media & External Backlinks Row */}
                    <div className="dashboard-grid" style={{ marginTop: 0 }}>
                        {/* Social Media Traffic */}
                        <div className="admin-panel">
                            <h2 style={{ fontSize: '1.1rem', fontWeight: 850, marginBottom: '1rem' }}>
                                💬 Social Media Shares ({data.socialMediaVisits})
                            </h2>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem' }}>
                                {[
                                    { name: 'WhatsApp', count: data.socialBreakdown.WhatsApp || 0, icon: '🟢' },
                                    { name: 'Facebook', count: data.socialBreakdown.Facebook || 0, icon: '🔵' },
                                    { name: 'Instagram', count: data.socialBreakdown.Instagram || 0, icon: '📸' },
                                    { name: 'Twitter / X', count: data.socialBreakdown['Twitter/X'] || 0, icon: '🐦' },
                                    { name: 'LinkedIn', count: data.socialBreakdown.LinkedIn || 0, icon: '💼' },
                                    { name: 'YouTube / Other', count: (data.socialBreakdown.YouTube || 0) + (data.socialBreakdown.Reddit || 0), icon: '▶️' },
                                ].map(soc => (
                                    <div key={soc.name} style={{ background: 'hsl(var(--bg-surface))', padding: '0.6rem 0.8rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', fontWeight: 700 }}>
                                            <span>{soc.icon}</span>
                                            <span>{soc.name}</span>
                                        </div>
                                        <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'hsl(var(--primary))', marginTop: '0.2rem' }}>
                                            {soc.count} visits
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Top Referral Domains */}
                        <div>
                            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '1rem' }}>
                                🔗 Top External Referral Websites
                            </h2>
                            <div className="table-wrap">
                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                    <thead>
                                        <tr className="table-header">
                                            <th className="table-cell" style={{ fontWeight: 700 }}>Referral Domain</th>
                                            <th className="table-cell" style={{ fontWeight: 700 }}>Visits</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {data.topReferralSites.length === 0 ? (
                                            <tr className="table-row">
                                                <td className="table-cell" colSpan={2} style={{ textAlign: 'center', color: 'var(--muted)', padding: '1.5rem' }}>
                                                    No external backlinks recorded yet.
                                                </td>
                                            </tr>
                                        ) : (
                                            data.topReferralSites.map(([domain, count]) => (
                                                <tr key={domain} className="table-row">
                                                    <td className="table-cell" style={{ fontWeight: 650 }}>🌐 {domain}</td>
                                                    <td className="table-cell" style={{ fontWeight: 800, color: 'hsl(var(--primary))' }}>{count} visits</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
               TAB 4: CATEGORIES & LISTINGS INTELLIGENCE
               ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'content' && (
                <div className="animate-fade-in">
                    <div className="dashboard-grid" style={{ marginTop: 0, marginBottom: '2rem' }}>
                        {/* Categories Stats */}
                        <div>
                            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '1rem' }}>
                                📦 Category Popularity & Views Index
                            </h2>
                            <div className="table-wrap">
                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                    <thead>
                                        <tr className="table-header">
                                            <th className="table-cell" style={{ fontWeight: 700 }}>Category</th>
                                            <th className="table-cell" style={{ fontWeight: 700 }}>Active Ads</th>
                                            <th className="table-cell" style={{ fontWeight: 700 }}>Catalog Views</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {data.categoryBreakdown.length === 0 ? (
                                            <tr className="table-row">
                                                <td className="table-cell" colSpan={3} style={{ textAlign: 'center', color: 'var(--muted)' }}>No statistics available</td>
                                            </tr>
                                        ) : (
                                            data.categoryBreakdown.map(stat => (
                                                <tr key={stat.category} className="table-row">
                                                    <td className="table-cell" style={{ fontWeight: 650 }}>📁 {stat.category}</td>
                                                    <td className="table-cell">{stat.count}</td>
                                                    <td className="table-cell" style={{ fontWeight: 700, color: 'hsl(var(--primary))' }}>{stat.views.toLocaleString('en-IN')}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Top Catalog Paths */}
                        <div>
                            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '1rem' }}>
                                📥 Top Visited Catalog Paths
                            </h2>
                            <div className="table-wrap">
                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                    <thead>
                                        <tr className="table-header">
                                            <th className="table-cell" style={{ fontWeight: 700 }}>Page Path</th>
                                            <th className="table-cell" style={{ fontWeight: 700 }}>Views ({data.range.toUpperCase()})</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {data.topPages.map(page => (
                                            <tr key={page.url} className="table-row">
                                                <td className="table-cell">
                                                    <div style={{ fontFamily: 'monospace', fontSize: '0.82rem', color: 'hsl(var(--primary))', fontWeight: 650, maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={page.url}>
                                                        {page.url}
                                                    </div>
                                                </td>
                                                <td className="table-cell" style={{ fontWeight: 750 }}>{page.count} visits</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    {/* Recent Ad Submissions Strip */}
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>
                                🆕 Recent Ad Submissions &amp; Moderation Status
                            </h2>
                            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                                <Link href="/dashboard/moderator?tab=duplicates" className="btn btn-secondary btn-sm" style={{ fontSize: '0.78rem', fontWeight: 750 }}>
                                    🔍 Duplicate Ads Detector
                                </Link>
                                <Link href="/dashboard/admin/users" className="btn btn-secondary btn-sm" style={{ fontSize: '0.78rem', fontWeight: 750 }}>
                                    👥 Inspect User&apos;s All Ads
                                </Link>
                            </div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '0.85rem' }}>
                            {data.recentAds.map(ad => (
                                <div key={ad.id} className="admin-panel" style={{ padding: '0.95rem 1.1rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                                        <div style={{ fontWeight: 800, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            {ad.title}
                                        </div>
                                        <span className={`badge ${ad.status === 'ACTIVE' ? 'badge-success' : ad.status === 'PENDING' ? 'badge-primary' : 'badge-secondary'}`} style={{ fontSize: '0.64rem' }}>
                                            {ad.status}
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--muted)' }}>
                                        <span>by {ad.userName}</span>
                                        <span style={{ fontWeight: 850, color: 'hsl(var(--primary))' }}>{formatPrice(ad.price)}</span>
                                    </div>
                                    {ad.hasRealImage === false && (
                                        <div style={{ paddingTop: '0.2rem' }}>
                                            <AdminAiImageButton
                                                adId={ad.id}
                                                adTitle={ad.title}
                                                compact
                                            />
                                        </div>
                                    )}
                                    {ad.userEmail && (
                                        <div style={{ paddingTop: '0.4rem', borderTop: '1px solid hsl(var(--border) / 0.6)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.74rem' }}>
                                            <Link
                                                href={`/dashboard/moderator?tab=all&q=${encodeURIComponent(ad.userEmail)}`}
                                                style={{ color: 'hsl(var(--primary))', fontWeight: 750, textDecoration: 'none' }}
                                            >
                                                📋 See All Seller Ads &rarr;
                                            </Link>
                                            <Link
                                                href={`/ads/${ad.slug || ad.id}`}
                                                target="_blank"
                                                style={{ color: 'var(--text-secondary)', fontWeight: 700, textDecoration: 'none' }}
                                            >
                                                View Ad ↗
                                            </Link>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
               TAB 5: LIVE VISITOR ACTIVITY FEED & DETAILED LOGS
               ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'logs' && (
                <div className="animate-fade-in admin-page-stack">
                    {/* Controls Bar: Search + Filter Pills + CSV Export */}
                    <div className="admin-toolbar">
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap', flex: 1 }}>
                            <input
                                type="text"
                                value={logSearch}
                                onChange={(e) => setLogSearch(e.target.value)}
                                placeholder="🔍 Filter by IP, City, Page URL, Referrer..."
                                style={{ flex: '1 1 220px', maxWidth: '340px' }}
                            />

                            <select
                                value={logDeviceFilter}
                                onChange={(e) => setLogDeviceFilter(e.target.value as any)}
                                style={{ width: 'auto', fontWeight: 700 }}
                            >
                                <option value="all">All Devices</option>
                                <option value="Desktop">Desktop</option>
                                <option value="Mobile">Mobile</option>
                                <option value="Tablet">Tablet</option>
                            </select>

                            <select
                                value={logStatusFilter}
                                onChange={(e) => setLogStatusFilter(e.target.value as any)}
                                style={{ width: 'auto', fontWeight: 700 }}
                            >
                                <option value="all">All Status</option>
                                <option value="live">🟢 Live Visitors Only</option>
                                <option value="engaged">⏱️ Engaged (&gt;30s)</option>
                                <option value="bounced">⚡ Bounces (&lt;5s)</option>
                            </select>
                        </div>

                        <button
                            type="button"
                            onClick={exportLogsToCSV}
                            className="admin-export-btn"
                        >
                            📥 Export Logs CSV ({filteredLogs.length})
                        </button>
                    </div>

                    {/* Logs Table (Desktop) */}
                    <div className="table-wrap admin-desktop-table" style={{ marginBottom: 0 }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr className="table-header">
                                    <th className="table-cell" style={{ fontWeight: 700 }}>Time</th>
                                    <th className="table-cell" style={{ fontWeight: 700 }}>IP Address</th>
                                    <th className="table-cell" style={{ fontWeight: 700 }}>Location</th>
                                    <th className="table-cell" style={{ fontWeight: 700 }}>Device</th>
                                    <th className="table-cell" style={{ fontWeight: 700 }}>Referrer</th>
                                    <th className="table-cell" style={{ fontWeight: 700 }}>Page Path</th>
                                    <th className="table-cell" style={{ fontWeight: 700 }}>Stay Duration</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredLogs.length === 0 ? (
                                    <tr className="table-row">
                                        <td className="table-cell" colSpan={7} style={{ textAlign: 'center', color: 'var(--muted)', padding: '2.5rem' }}>
                                            No logs matching the current filter criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredLogs.slice(0, 50).map(pv => {
                                        const isLive = new Date(pv.updatedAt).getTime() >= fortySecondsAgo
                                        return (
                                            <tr key={pv.id} className="table-row" style={{ borderLeft: isLive ? '3px solid hsl(var(--success))' : 'none' }}>
                                                <td className="table-cell" style={{ fontSize: '0.78rem', color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                                                    {new Date(pv.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                                </td>
                                                <td className="table-cell" style={{ fontWeight: 650, fontSize: '0.82rem' }}>
                                                    {maskIpAddress(pv.ip)}
                                                </td>
                                                <td className="table-cell" style={{ fontSize: '0.82rem' }}>
                                                    📍 {pv.location || 'India (Local)'}
                                                </td>
                                                <td className="table-cell" style={{ fontSize: '0.8rem' }}>
                                                    {pv.device === 'Mobile' ? '📱 Mobile' : pv.device === 'Tablet' ? '📟 Tablet' : '💻 Desktop'}
                                                </td>
                                                <td className="table-cell">
                                                    <div style={{ fontSize: '0.8rem', color: 'var(--muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '130px' }} title={pv.referrer || 'Direct'}>
                                                        {pv.referrer || 'Direct / None'}
                                                    </div>
                                                </td>
                                                <td className="table-cell">
                                                    <div style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'hsl(var(--primary))', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={pv.url}>
                                                        {pv.url}
                                                    </div>
                                                </td>
                                                <td className="table-cell">
                                                    {isLive ? (
                                                        <span style={{
                                                            background: 'hsl(var(--success) / 0.12)',
                                                            color: 'hsl(var(--success))',
                                                            padding: '0.15rem 0.45rem',
                                                            borderRadius: 'var(--radius-sm)',
                                                            fontSize: '0.72rem',
                                                            fontWeight: 800,
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: '0.25rem'
                                                        }}>
                                                            <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'hsl(var(--success))' }} />
                                                            Live ({pv.timeSpent}s)
                                                        </span>
                                                    ) : (
                                                        <span style={{ color: pv.timeSpent < 5 ? 'hsl(var(--danger))' : 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600 }}>
                                                            {formatStayTime(pv.timeSpent)}
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        )
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Logs Cards (Mobile) */}
                    <div className="admin-mobile-cards">
                        {filteredLogs.length === 0 ? (
                            <div className="admin-panel" style={{ textAlign: 'center', color: 'var(--muted)' }}>
                                No logs matching the current filter criteria.
                            </div>
                        ) : (
                            filteredLogs.slice(0, 50).map(pv => {
                                const isLive = new Date(pv.updatedAt).getTime() >= fortySecondsAgo
                                return (
                                    <div key={pv.id} className="admin-panel" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', borderLeft: isLive ? '3px solid hsl(var(--success))' : undefined }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                                            <span style={{ fontWeight: 800, fontSize: '0.82rem' }}>{maskIpAddress(pv.ip)}</span>
                                            <span style={{ fontSize: '0.72rem', fontWeight: 750, color: isLive ? 'var(--admin-green)' : pv.timeSpent < 5 ? 'var(--admin-red)' : 'var(--muted)' }}>
                                                {isLive ? `● Live (${pv.timeSpent}s)` : formatStayTime(pv.timeSpent)}
                                            </span>
                                        </div>
                                        <div style={{ fontFamily: 'monospace', fontSize: '0.76rem', color: 'hsl(var(--primary))', wordBreak: 'break-all' }}>
                                            {pv.url}
                                        </div>
                                        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', fontSize: '0.73rem', color: 'var(--muted)' }}>
                                            <span>📍 {pv.location || 'India (Local)'}</span>
                                            <span>•</span>
                                            <span>{pv.device === 'Mobile' ? '📱 Mobile' : pv.device === 'Tablet' ? '📟 Tablet' : '💻 Desktop'}</span>
                                            <span>•</span>
                                            <span>{new Date(pv.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                        </div>
                                    </div>
                                )
                            })
                        )}
                    </div>
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
               TAB 6: CONTACT INQUIRIES & MESSAGES MANAGER
               ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'messages' && (
                <div className="animate-fade-in admin-page-stack">
                    <div className="admin-toolbar">
                        <div>
                            <h2 style={{ fontSize: '1.1rem', fontWeight: 850, margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                                <span>📩 Contact Inquiries ({filteredContactMessages.length})</span>
                                {unreadMessagesCount > 0 && (
                                    <span className="badge badge-primary" style={{ fontSize: '0.68rem', fontWeight: 800 }}>
                                        {unreadMessagesCount} Unread
                                    </span>
                                )}
                            </h2>
                            <p style={{ color: 'var(--muted)', fontSize: '0.79rem', margin: '0.15rem 0 0 0' }}>
                                Read full inquiries, mark as read/unread, reply directly, or remove spam submissions
                            </p>
                        </div>

                        <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap', flex: '1 1 260px', justifyContent: 'flex-end' }}>
                            <div style={{ display: 'inline-flex', gap: '0.25rem', padding: '0.2rem', borderRadius: '10px', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))' }}>
                                <button
                                    type="button"
                                    onClick={() => setMsgFilter('all')}
                                    className="btn btn-sm"
                                    style={{
                                        padding: '0.28rem 0.65rem',
                                        fontSize: '0.74rem',
                                        fontWeight: 800,
                                        borderRadius: '8px',
                                        background: msgFilter === 'all' ? 'hsl(var(--primary))' : 'transparent',
                                        color: msgFilter === 'all' ? '#fff' : 'hsl(var(--text-secondary))',
                                        border: 'none',
                                    }}
                                >
                                    All ({localMessages.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setMsgFilter('unread')}
                                    className="btn btn-sm"
                                    style={{
                                        padding: '0.28rem 0.65rem',
                                        fontSize: '0.74rem',
                                        fontWeight: 800,
                                        borderRadius: '8px',
                                        background: msgFilter === 'unread' ? 'hsl(var(--primary))' : 'transparent',
                                        color: msgFilter === 'unread' ? '#fff' : 'hsl(var(--text-secondary))',
                                        border: 'none',
                                    }}
                                >
                                    Unread ({unreadMessagesCount})
                                </button>
                            </div>

                            <input
                                type="text"
                                value={msgSearch}
                                onChange={(e) => setMsgSearch(e.target.value)}
                                placeholder="🔍 Search sender, email, subject..."
                                style={{ maxWidth: '280px', flex: '1 1 190px' }}
                            />
                        </div>
                    </div>

                    {filteredContactMessages.length === 0 ? (
                        <div className="admin-panel" style={{ textAlign: 'center', color: 'var(--muted)', padding: '2.75rem 1.25rem' }}>
                            No contact inquiries matching your filter.
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                            {filteredContactMessages.map(msg => {
                                const isExpanded = expandedMsgId === msg.id
                                const isBusy = busyMsgId === msg.id
                                const isUnread = !msg.read

                                return (
                                    <div
                                        key={msg.id}
                                        className="admin-panel"
                                        style={{
                                            padding: '1rem 1.15rem',
                                            borderLeft: isUnread ? '4px solid hsl(var(--primary))' : undefined,
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '0.6rem',
                                        }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.65rem' }}>
                                            <div style={{ minWidth: 0, flex: '1 1 240px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.2rem' }}>
                                                    <span
                                                        className={`badge ${isUnread ? 'badge-primary' : 'badge-secondary'}`}
                                                        style={{ fontSize: '0.64rem', fontWeight: 800, padding: '0.1rem 0.45rem' }}
                                                    >
                                                        {isUnread ? '● Unread' : '✓ Read'}
                                                    </span>
                                                    <strong style={{ fontSize: '0.92rem', color: 'hsl(var(--text-primary))' }}>
                                                        {msg.subject}
                                                    </strong>
                                                </div>
                                                <div style={{ fontSize: '0.78rem', color: 'var(--muted)', display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
                                                    <strong style={{ color: 'hsl(var(--text-primary))' }}>{msg.name}</strong>
                                                    <span>•</span>
                                                    <a href={`mailto:${msg.email}`} style={{ color: 'var(--admin-blue)', textDecoration: 'none', fontWeight: 650 }}>
                                                        {msg.email}
                                                    </a>
                                                    <span>•</span>
                                                    <span>
                                                        {new Date(msg.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}{' '}
                                                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                            </div>

                                            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', alignItems: 'center' }}>
                                                <button
                                                    type="button"
                                                    onClick={() => setExpandedMsgId(isExpanded ? null : msg.id)}
                                                    className="btn btn-secondary btn-sm"
                                                    style={{ padding: '0.3rem 0.65rem', fontSize: '0.74rem', fontWeight: 750 }}
                                                >
                                                    {isExpanded ? 'Hide ▲' : 'Read Full ▼'}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={isBusy}
                                                    onClick={() => handleToggleMsgRead(msg.id, !msg.read)}
                                                    className="btn btn-secondary btn-sm"
                                                    style={{ padding: '0.3rem 0.65rem', fontSize: '0.74rem', fontWeight: 750 }}
                                                >
                                                    {isUnread ? '✓ Mark Read' : '↩ Unread'}
                                                </button>
                                                <a
                                                    href={`mailto:${msg.email}?subject=Re: ${encodeURIComponent(msg.subject)}`}
                                                    className="btn btn-primary btn-sm"
                                                    style={{ padding: '0.3rem 0.7rem', fontSize: '0.74rem', fontWeight: 800, textDecoration: 'none' }}
                                                >
                                                    ✉️ Reply
                                                </a>
                                                <button
                                                    type="button"
                                                    disabled={isBusy}
                                                    onClick={() => handleDeleteMsg(msg.id, msg.email)}
                                                    className="btn btn-sm"
                                                    style={{
                                                        padding: '0.3rem 0.6rem',
                                                        fontSize: '0.74rem',
                                                        fontWeight: 750,
                                                        background: 'hsl(var(--danger) / 0.1)',
                                                        color: 'var(--admin-red)',
                                                        border: '1px solid hsl(var(--danger) / 0.25)',
                                                    }}
                                                    title="Delete inquiry"
                                                >
                                                    🗑️
                                                </button>
                                            </div>
                                        </div>

                                        <div
                                            style={{
                                                fontSize: '0.83rem',
                                                color: 'hsl(var(--text-secondary))',
                                                lineHeight: 1.55,
                                                background: 'hsl(var(--bg-surface) / 0.7)',
                                                padding: '0.65rem 0.85rem',
                                                borderRadius: '10px',
                                                border: '1px solid hsl(var(--border) / 0.7)',
                                                whiteSpace: isExpanded ? 'pre-wrap' : 'normal',
                                                ...(isExpanded
                                                    ? {}
                                                    : {
                                                          display: '-webkit-box',
                                                          WebkitLineClamp: 2,
                                                          WebkitBoxOrient: 'vertical',
                                                          overflow: 'hidden',
                                                      }),
                                            }}
                                        >
                                            {msg.message}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
               TAB 7: NEWSLETTER SUBSCRIBERS HUB
               ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'subscribers' && (
                <div className="animate-fade-in admin-page-stack">
                    <div className="admin-toolbar">
                        <div>
                            <h2 style={{ fontSize: '1.1rem', fontWeight: 850, margin: 0 }}>
                                📬 Newsletter Subscribers ({filteredSubscribers.length})
                            </h2>
                            <p style={{ color: 'var(--muted)', fontSize: '0.79rem', margin: '0.15rem 0 0 0' }}>
                                Audience opted-in for classified alerts and weekly marketplace updates
                            </p>
                        </div>

                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                            <input
                                type="text"
                                value={subSearch}
                                onChange={(e) => setSubSearch(e.target.value)}
                                placeholder="🔍 Filter subscriber email..."
                                style={{ maxWidth: '240px' }}
                            />

                            <button
                                type="button"
                                onClick={exportSubscribersToCSV}
                                className="admin-export-btn"
                            >
                                📥 Export CSV
                            </button>
                        </div>
                    </div>

                    <div className="table-wrap admin-desktop-table" style={{ marginBottom: 0 }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr className="table-header">
                                    <th className="table-cell" style={{ fontWeight: 700 }}>Subscriber Email</th>
                                    <th className="table-cell" style={{ fontWeight: 700 }}>Join Date</th>
                                    <th className="table-cell" style={{ fontWeight: 700, textAlign: 'right' }}>Quick Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredSubscribers.length === 0 ? (
                                    <tr className="table-row">
                                        <td className="table-cell" colSpan={3} style={{ textAlign: 'center', color: 'var(--muted)', padding: '2.5rem' }}>
                                            No subscribers matching search criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredSubscribers.map(sub => (
                                        <tr key={sub.id} className="table-row">
                                            <td className="table-cell" style={{ fontWeight: 650 }}>
                                                ✉️ {sub.email}
                                            </td>
                                            <td className="table-cell" style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                                                {new Date(sub.createdAt).toLocaleDateString()} {new Date(sub.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </td>
                                            <td className="table-cell" style={{ textAlign: 'right' }}>
                                                <a href={`mailto:${sub.email}`} className="btn btn-secondary btn-sm" style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}>
                                                    Send Mail
                                                </a>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="admin-mobile-cards">
                        {filteredSubscribers.length === 0 ? (
                            <div className="admin-panel" style={{ textAlign: 'center', color: 'var(--muted)' }}>
                                No subscribers matching search criteria.
                            </div>
                        ) : (
                            filteredSubscribers.map(sub => (
                                <div key={sub.id} className="admin-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ fontWeight: 750, fontSize: '0.84rem', wordBreak: 'break-all' }}>✉️ {sub.email}</div>
                                        <div style={{ fontSize: '0.73rem', color: 'var(--muted)' }}>
                                            Joined {new Date(sub.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </div>
                                    </div>
                                    <a href={`mailto:${sub.email}`} className="btn btn-secondary btn-sm" style={{ padding: '0.3rem 0.7rem', fontSize: '0.74rem' }}>
                                        Mail
                                    </a>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
               TAB: SEO & SEARCH ENGINES AUTOMATION
               ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'seo' && (
                <div className="animate-fade-in">
                    <SeoControlCard />
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
               TAB: AUDIT LOGS
               ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'audit' && (
                <div className="animate-fade-in">
                    <AdminAuditLogCard logs={data.marketplaceStats?.auditLogs || []} />
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
               TAB: BUSINESS GROWTH & BI DASHBOARD (PHASE 10)
               ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'growth' && (
                <div className="animate-fade-in">
                    {localBusinessGrowth ? (
                        <BusinessGrowthCard report={localBusinessGrowth} />
                    ) : (
                        <div className="card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                            Loading Business Intelligence report...
                        </div>
                    )}
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
               TAB 8: SYSTEM SETTINGS & PREFERENCES
               ══════════════════════════════════════════════════════════════ */}
            {activeTab === 'settings' && (
                <div className="animate-fade-in admin-page-stack">
                    {/* ── Featured Verification & AI Moderation Suite (2-Column Wide Cards) ── */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))', gap: '1rem' }}>
                        {/* 1. AI Auto-Approve Ads & API Key Panel */}
                        <div
                            className="admin-panel"
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                gap: '0.85rem',
                                border: `1.5px solid ${
                                    data.systemSettings.isAiAutoApproveEnabled
                                        ? 'hsl(265 80% 55% / 0.5)'
                                        : 'hsl(var(--border))'
                                }`,
                                background: data.systemSettings.isAiAutoApproveEnabled
                                    ? 'linear-gradient(135deg, hsl(265 80% 55% / 0.06) 0%, hsl(var(--bg-card)) 100%)'
                                    : 'hsl(var(--bg-card))',
                            }}
                        >
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                                    <span style={{ fontWeight: 850, fontSize: '0.95rem' }}>🤖 AI Auto-Approve &amp; Multi-Key Failover</span>
                                    <span
                                        className={`badge ${
                                            data.systemSettings.isAiAutoApproveEnabled && (aiSlots.length > 0 || data.systemSettings.hasAiApiKey)
                                                ? 'badge-success'
                                                : data.systemSettings.isAiAutoApproveEnabled
                                                ? 'badge-danger'
                                                : 'badge-secondary'
                                        }`}
                                        style={{ fontSize: '0.7rem', fontWeight: 800 }}
                                    >
                                        {data.systemSettings.isAiAutoApproveEnabled
                                            ? aiSlots.length > 0 || data.systemSettings.hasAiApiKey
                                                ? `🟢 AI Active (${aiSlots.length || 1} Key${aiSlots.length === 1 ? '' : 's'})`
                                                : '⚠️ Missing AI Key'
                                            : '⚪ Disabled'}
                                    </span>
                                </div>
                                <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: '0 0 0.65rem 0', lineHeight: 1.5 }}>
                                    Save multiple AI API keys (Gemini Paid <code>AQ...</code>, Gemini Free <code>AIza...</code>, Groq <code>gsk_...</code>, OpenAI <code>sk-...</code>). Choose your <strong>Primary (1st choice)</strong> key — if it ever fails or hits quota, AI automatically fails over to your 2nd/3rd backup key!
                                </p>

                                <form action={updateSystemSetting} style={{ marginBottom: '0.7rem' }}>
                                    <input type="hidden" name="key" value="ai_auto_approve_enabled" />
                                    <input
                                        type="hidden"
                                        name="value"
                                        value={data.systemSettings.isAiAutoApproveEnabled ? 'false' : 'true'}
                                    />
                                    <button
                                        type="submit"
                                        className={`btn btn-sm ${
                                            data.systemSettings.isAiAutoApproveEnabled ? 'btn-secondary' : 'btn-primary'
                                        }`}
                                        style={{ width: '100%', fontWeight: 800, padding: '0.5rem', borderRadius: '10px' }}
                                    >
                                        {data.systemSettings.isAiAutoApproveEnabled
                                            ? '🛑 Disable AI Auto-Approval'
                                            : '🤖 Enable AI Auto-Approval'}
                                    </button>
                                </form>

                                {/* Saved Multi-Key Failover Pool List */}
                                {aiSlots.length > 0 && (
                                    <div
                                        style={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '0.42rem',
                                            padding: '0.6rem',
                                            borderRadius: '12px',
                                            background: 'hsl(var(--bg-surface) / 0.7)',
                                            border: '1px solid hsl(var(--border))',
                                            marginBottom: '0.65rem',
                                        }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.7rem', fontWeight: 850, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--muted)' }}>
                                            <span>Saved AI Keys (Failover Order)</span>
                                            <span>{aiSlots.length} Configured</span>
                                        </div>

                                        {aiSlots.map((slot, idx) => (
                                            <div
                                                key={slot.id}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    gap: '0.45rem',
                                                    flexWrap: 'wrap',
                                                    padding: '0.48rem 0.6rem',
                                                    borderRadius: '9px',
                                                    background: slot.isPrimary
                                                        ? 'linear-gradient(135deg, hsl(var(--primary) / 0.1) 0%, hsl(var(--bg-card)) 100%)'
                                                        : 'hsl(var(--bg-card))',
                                                    border: slot.isPrimary
                                                        ? '1.5px solid hsl(var(--primary) / 0.48)'
                                                        : '1px solid hsl(var(--border))',
                                                }}
                                            >
                                                <div style={{ minWidth: 0, flex: '1 1 160px' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.32rem', flexWrap: 'wrap' }}>
                                                        <span
                                                            style={{
                                                                fontSize: '0.62rem',
                                                                fontWeight: 900,
                                                                padding: '0.08rem 0.42rem',
                                                                borderRadius: '999px',
                                                                background: slot.isPrimary ? 'hsl(var(--primary))' : 'hsl(var(--bg-surface))',
                                                                color: slot.isPrimary ? '#ffffff' : 'hsl(var(--text-secondary))',
                                                                border: slot.isPrimary ? 'none' : '1px solid hsl(var(--border))',
                                                            }}
                                                        >
                                                            {slot.isPrimary ? '⭐ Primary (1st)' : `🔄 Backup #${idx + 1}`}
                                                        </span>
                                                        <span style={{ fontSize: '0.78rem', fontWeight: 850, color: 'hsl(var(--text-primary))' }}>
                                                            {slot.label}
                                                        </span>
                                                        {slot.lastStatus === 'ok' && (
                                                            <span style={{ fontSize: '0.66rem', fontWeight: 800, color: 'var(--admin-green)' }}>✓ Ready</span>
                                                        )}
                                                        {slot.lastStatus === 'error' && (
                                                            <span style={{ fontSize: '0.66rem', fontWeight: 800, color: 'var(--admin-red)' }}>⚠️ Check</span>
                                                        )}
                                                    </div>
                                                    <div style={{ fontSize: '0.68rem', color: 'var(--muted)', marginTop: '0.12rem', fontFamily: 'monospace' }}>
                                                        {slot.provider.toUpperCase()} · {slot.model || 'auto'} · {slot.maskedKey}
                                                    </div>
                                                </div>

                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flexShrink: 0 }}>
                                                    {!slot.isPrimary && (
                                                        <button
                                                            type="button"
                                                            disabled={busySlotId === slot.id}
                                                            onClick={async () => {
                                                                setBusySlotId(slot.id)
                                                                setAiStatus(null)
                                                                try {
                                                                    const res = await selectPrimaryAiKeySlot(slot.id)
                                                                    if (res.slots) setAiSlots(res.slots)
                                                                    setAiStatus({ verified: res.ok, message: res.message })
                                                                } finally {
                                                                    setBusySlotId(null)
                                                                }
                                                            }}
                                                            className="btn btn-secondary btn-sm"
                                                            style={{ padding: '0.24rem 0.5rem', fontSize: '0.68rem', fontWeight: 800, borderRadius: '7px' }}
                                                            title="Use this API key first (Primary)"
                                                        >
                                                            ⭐ Use 1st
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        disabled={busySlotId === slot.id}
                                                        onClick={async () => {
                                                            setBusySlotId(slot.id)
                                                            setAiStatus(null)
                                                            try {
                                                                const res = await testSavedAiKeySlot(slot.id)
                                                                if (res.slots) setAiSlots(res.slots)
                                                                setAiStatus({ verified: res.verified, message: res.message })
                                                            } finally {
                                                                setBusySlotId(null)
                                                            }
                                                        }}
                                                        className="btn btn-secondary btn-sm"
                                                        style={{ padding: '0.24rem 0.5rem', fontSize: '0.68rem', fontWeight: 800, borderRadius: '7px' }}
                                                        title="Test this saved API key now"
                                                    >
                                                        {busySlotId === slot.id ? '...' : '⚡ Test'}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        disabled={busySlotId === slot.id}
                                                        onClick={async () => {
                                                            if (!confirm(`Remove AI key "${slot.label}" from failover pool?`)) return
                                                            setBusySlotId(slot.id)
                                                            setAiStatus(null)
                                                            try {
                                                                const res = await deleteAiKeySlot(slot.id)
                                                                if (res.slots) setAiSlots(res.slots)
                                                                setAiStatus({ verified: res.ok, message: res.message })
                                                            } finally {
                                                                setBusySlotId(null)
                                                            }
                                                        }}
                                                        className="btn btn-sm"
                                                        style={{
                                                            padding: '0.24rem 0.45rem',
                                                            fontSize: '0.68rem',
                                                            fontWeight: 800,
                                                            borderRadius: '7px',
                                                            background: 'hsl(var(--danger) / 0.1)',
                                                            color: 'var(--admin-red)',
                                                            border: '1px solid hsl(var(--danger) / 0.25)',
                                                        }}
                                                        title="Delete this API key"
                                                    >
                                                        🗑️
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <form
                                onSubmit={async e => {
                                    e.preventDefault()
                                    const formEl = e.currentTarget
                                    setAiSaving(true)
                                    setAiStatus(null)
                                    try {
                                        const fd = new FormData(formEl)
                                        const res = await updateAiModerationSettings(fd)
                                        if (res?.slots) {
                                            setAiSlots(res.slots)
                                            setMakeNewKeyPrimary(false)
                                        }
                                        setAiStatus({
                                            verified: Boolean(res?.verified),
                                            message: res?.message || 'AI settings updated.',
                                        })
                                        const keyInput = formEl.elements.namedItem('aiApiKey') as HTMLInputElement | null
                                        const labelInput = formEl.elements.namedItem('aiKeyLabel') as HTMLInputElement | null
                                        if (keyInput && keyInput.value.trim()) {
                                            keyInput.value = ''
                                            if (labelInput) labelInput.value = ''
                                        }
                                    } catch {
                                        setAiStatus({
                                            verified: false,
                                            message: 'Failed to save AI API key. Please try again.',
                                        })
                                    } finally {
                                        setAiSaving(false)
                                    }
                                }}
                                style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}
                            >
                                <div style={{ fontSize: '0.72rem', fontWeight: 850, color: 'hsl(var(--text-primary))' }}>
                                    ➕ Add Another AI API Key (or Update Rules)
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem' }}>
                                    <select
                                        name="aiProvider"
                                        value={selectedAiProvider}
                                        onChange={e => {
                                            setSelectedAiProvider(e.target.value)
                                            setSelectedAiModel('auto')
                                        }}
                                        aria-label="Select AI Provider"
                                        style={{ width: '100%', padding: '0.46rem 0.6rem', fontSize: '0.78rem', borderRadius: '10px', fontWeight: 750 }}
                                    >
                                        <option value="gemini">✨ Google Gemini (AIza / AQ.)</option>
                                        <option value="groq">⚡ Groq Cloud (gsk_)</option>
                                        <option value="openai">🧠 OpenAI (sk-)</option>
                                    </select>

                                    <select
                                        name="aiModel"
                                        value={selectedAiModel}
                                        onChange={e => setSelectedAiModel(e.target.value)}
                                        aria-label="Select AI Model"
                                        style={{ width: '100%', padding: '0.46rem 0.6rem', fontSize: '0.78rem', borderRadius: '10px', fontWeight: 700 }}
                                    >
                                        {selectedAiProvider === 'groq' ? (
                                            <>
                                                <option value="auto">⚡ Auto (Qwen 3.8 / GPT-OSS — 1-Call Fast)</option>
                                                <option value="qwen/qwen3.8-27b">Qwen 3.8 27B (Ultra-Fast ~0.18s)</option>
                                                <option value="openai/gpt-oss-20b">OpenAI GPT-OSS 20B (Fast Reasoning)</option>
                                                <option value="openai/gpt-oss-120b">OpenAI GPT-OSS 120B (Flagship)</option>
                                                <option value="__custom__">✏️ Custom Model ID...</option>
                                            </>
                                        ) : selectedAiProvider === 'openai' ? (
                                            <>
                                                <option value="auto">🧠 Auto (Best OpenAI Model)</option>
                                                <option value="gpt-4o-mini">GPT-4o Mini</option>
                                                <option value="gpt-4.1-mini">GPT-4.1 Mini</option>
                                                <option value="gpt-4.1-nano">GPT-4.1 Nano</option>
                                                <option value="gpt-4o">GPT-4o</option>
                                                <option value="__custom__">✏️ Custom Model ID...</option>
                                            </>
                                        ) : (
                                            <>
                                                <option value="auto">✨ Auto (Gemini 3.8 Flash / Latest)</option>
                                                <option value="gemini-3.8-flash">Gemini 3.8 Flash (Latest Recommended)</option>
                                                <option value="gemini-flash-latest">Gemini Flash Latest Alias</option>
                                                <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash-Lite (Fastest)</option>
                                                <option value="gemini-3.8-pro">Gemini 3.8 Pro (Paid Tier)</option>
                                                <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                                                <option value="__custom__">✏️ Custom Model ID...</option>
                                            </>
                                        )}
                                    </select>
                                </div>

                                {selectedAiModel === '__custom__' && (
                                    <input
                                        name="customAiModel"
                                        type="text"
                                        required
                                        placeholder="Enter exact model ID (e.g. gemini-3.8-flash)"
                                        style={{ width: '100%', padding: '0.46rem 0.7rem', fontSize: '0.78rem', borderRadius: '10px' }}
                                    />
                                )}

                                <input
                                    name="aiKeyLabel"
                                    type="text"
                                    placeholder="Key nickname (optional, e.g. Gemini Paid #1 or Groq Backup)"
                                    style={{ width: '100%', padding: '0.46rem 0.7rem', fontSize: '0.78rem', borderRadius: '10px' }}
                                />

                                <input
                                    name="aiApiKey"
                                    type="password"
                                    placeholder={
                                        selectedAiProvider === 'gemini'
                                            ? 'Paste Gemini Key (AIza... or Paid Vertex AQ....)'
                                            : selectedAiProvider === 'groq'
                                            ? 'Paste Groq Key (gsk_...)'
                                            : 'Paste OpenAI Key (sk-...)'
                                    }
                                    style={{ width: '100%', padding: '0.46rem 0.7rem', fontSize: '0.8rem', borderRadius: '10px' }}
                                />

                                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', fontWeight: 750, cursor: 'pointer', color: 'hsl(var(--text-secondary))' }}>
                                    <input
                                        type="checkbox"
                                        name="makePrimary"
                                        value="true"
                                        checked={makeNewKeyPrimary}
                                        onChange={e => setMakeNewKeyPrimary(e.target.checked)}
                                    />
                                    <span>Set this key as Primary (1st choice; others act as automatic backup)</span>
                                </label>

                                <details style={{ fontSize: '0.76rem', color: 'hsl(var(--text-secondary))' }}>
                                    <summary style={{ cursor: 'pointer', fontWeight: 800, color: 'hsl(var(--text-primary))', padding: '0.2rem 0' }}>
                                        🎯 Custom AI Moderation Rules / Instructions (Optional)
                                    </summary>
                                    <textarea
                                        name="aiCustomInstructions"
                                        rows={3}
                                        defaultValue={data.systemSettings.aiCustomInstructions || ''}
                                        placeholder="e.g. Reject astrology, loan agent, and WhatsApp part-time job ads. Hold iPhones priced under ₹3,000 in REVIEW."
                                        style={{
                                            width: '100%',
                                            marginTop: '0.35rem',
                                            padding: '0.5rem 0.65rem',
                                            fontSize: '0.78rem',
                                            borderRadius: '10px',
                                            resize: 'vertical',
                                        }}
                                    />
                                </details>

                                <button
                                    type="submit"
                                    disabled={aiSaving}
                                    className="btn btn-primary btn-sm"
                                    style={{ width: '100%', padding: '0.5rem 0.9rem', borderRadius: '10px', fontWeight: 800 }}
                                >
                                    {aiSaving ? '⏳ Saving & Testing AI...' : '➕ Save & Test AI Key / Rules'}
                                </button>
                                {aiStatus && (
                                    <div
                                        style={{
                                            fontSize: '0.74rem',
                                            fontWeight: 700,
                                            lineHeight: 1.45,
                                            padding: '0.45rem 0.65rem',
                                            borderRadius: '8px',
                                            background: aiStatus.verified
                                                ? 'hsl(142 70% 45% / 0.14)'
                                                : 'hsl(0 84% 60% / 0.12)',
                                            color: aiStatus.verified ? 'var(--admin-green)' : 'var(--admin-red)',
                                            border: aiStatus.verified
                                                ? '1px solid hsl(142 70% 45% / 0.32)'
                                                : '1px solid hsl(0 84% 60% / 0.28)',
                                        }}
                                    >
                                        {aiStatus.verified ? '✅ ' : '⚠️ '}
                                        {aiStatus.message}
                                    </div>
                                )}
                                <details style={{ fontSize: '0.74rem', color: 'var(--muted)', marginTop: '0.2rem' }}>
                                    <summary style={{ cursor: 'pointer', fontWeight: 800, color: 'hsl(var(--primary))' }}>
                                        📖 How to get a Free AI API Key (1-minute guide)
                                    </summary>
                                    <div style={{ marginTop: '0.4rem', lineHeight: 1.55, padding: '0.55rem 0.7rem', borderRadius: '8px', background: 'hsl(var(--bg-surface))' }}>
                                        1. Open <strong>aistudio.google.com/apikey</strong> and sign in with Google.<br />
                                        2. Click <strong>Create API Key</strong> &rarr; choose <strong>&quot;Create API key in new project&quot;</strong> (leave billing unattached so it stays on Google&apos;s <strong>Free Tier</strong>; projects with $0 prepaid billing credits get blocked by Google).<br />
                                        3. Copy the <code>AIza...</code> key, paste above, and click <strong>Save &amp; Test AI API Key</strong>.<br />
                                        <em>Alternative 100% Free Option:</em> Select <strong>Groq Llama 3.3</strong> above and paste a free <code>gsk_...</code> key from <strong>console.groq.com/keys</strong>.
                                    </div>
                                </details>
                            </form>
                        </div>

                        {/* 2. Mobile SMS OTP Verification & SMS Gateway Keys Panel */}
                        <div
                            className="admin-panel"
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                gap: '0.85rem',
                                border: `1.5px solid ${
                                    data.systemSettings.isSmsVerificationEnabled
                                        ? 'rgba(37, 99, 235, 0.45)'
                                        : 'hsl(var(--border))'
                                }`,
                                background: data.systemSettings.isSmsVerificationEnabled
                                    ? 'linear-gradient(135deg, rgba(37, 99, 235, 0.05) 0%, hsl(var(--bg-card)) 100%)'
                                    : 'hsl(var(--bg-card))',
                            }}
                        >
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                                    <span style={{ fontWeight: 850, fontSize: '0.95rem' }}>📱 Mobile SMS Verification</span>
                                    <span
                                        className={`badge ${
                                            data.systemSettings.isSmsVerificationEnabled && data.systemSettings.hasSmsApiKey
                                                ? 'badge-success'
                                                : data.systemSettings.isSmsVerificationEnabled
                                                ? 'badge-danger'
                                                : 'badge-secondary'
                                        }`}
                                        style={{ fontSize: '0.7rem', fontWeight: 800 }}
                                    >
                                        {data.systemSettings.isSmsVerificationEnabled
                                            ? data.systemSettings.hasSmsApiKey
                                                ? '🟢 Mandatory ON'
                                                : '⚠️ Missing SMS Key'
                                            : '⚪ Optional (OFF)'}
                                    </span>
                                </div>
                                <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: '0 0 0.65rem 0', lineHeight: 1.5 }}>
                                    When enabled, users must verify their mobile number via 6-digit SMS OTP before they can post classified ads.
                                </p>

                                <form action={updateSystemSetting} style={{ marginBottom: '0.7rem' }}>
                                    <input type="hidden" name="key" value="sms_verification_enabled" />
                                    <input
                                        type="hidden"
                                        name="value"
                                        value={data.systemSettings.isSmsVerificationEnabled ? 'false' : 'true'}
                                    />
                                    <button
                                        type="submit"
                                        className={`btn btn-sm ${
                                            data.systemSettings.isSmsVerificationEnabled ? 'btn-secondary' : 'btn-primary'
                                        }`}
                                        style={{ width: '100%', fontWeight: 800, padding: '0.5rem', borderRadius: '10px' }}
                                    >
                                        {data.systemSettings.isSmsVerificationEnabled
                                            ? '🛑 Disable Mandatory SMS Verification'
                                            : '📲 Enable Mandatory SMS Verification'}
                                    </button>
                                </form>
                            </div>

                            <form
                                onSubmit={async e => {
                                    e.preventDefault()
                                    setSmsSaving(true)
                                    setSmsStatus(null)
                                    try {
                                        const fd = new FormData(e.currentTarget)
                                        const res = await updateSmsGatewaySettings(fd)
                                        setSmsStatus({
                                            tested: Boolean(res?.tested),
                                            message: res?.message || 'SMS settings saved.',
                                        })
                                    } catch {
                                        setSmsStatus({
                                            tested: false,
                                            message: 'Failed to save SMS settings. Please try again.',
                                        })
                                    } finally {
                                        setSmsSaving(false)
                                    }
                                }}
                                style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}
                            >
                                <select
                                    name="smsProvider"
                                    value={selectedSmsProvider}
                                    onChange={e => setSelectedSmsProvider(e.target.value)}
                                    aria-label="Select SMS Gateway Provider"
                                    style={{ width: '100%', padding: '0.48rem 0.7rem', fontSize: '0.8rem', borderRadius: '10px', fontWeight: 750 }}
                                >
                                    <option value="fast2sms">🇮🇳 Fast2SMS (India — Recommended)</option>
                                    <option value="2factor">🇮🇳 2Factor.in (India Instant OTP)</option>
                                    <option value="msg91">🇮🇳 MSG91 (India DLT OTP)</option>
                                    <option value="twilio">🌐 Twilio (Global / India)</option>
                                </select>

                                <input
                                    name="smsApiKey"
                                    type="password"
                                    placeholder={
                                        data.systemSettings.hasSmsApiKey
                                            ? '•••••••• (SMS API Key saved — leave blank to keep)'
                                            : selectedSmsProvider === 'twilio'
                                            ? 'Enter Twilio Auth Token'
                                            : 'Enter SMS Gateway API Key / Auth Key'
                                    }
                                    style={{ width: '100%', padding: '0.48rem 0.7rem', fontSize: '0.8rem', borderRadius: '10px' }}
                                />

                                {(selectedSmsProvider === 'twilio' ||
                                    selectedSmsProvider === 'msg91' ||
                                    selectedSmsProvider === '2factor') && (
                                    <input
                                        name="smsSenderId"
                                        type="text"
                                        defaultValue={data.systemSettings.smsSenderId || ''}
                                        placeholder={
                                            selectedSmsProvider === 'twilio'
                                                ? 'Twilio Account SID (ACxxxxxxxx...)'
                                                : selectedSmsProvider === 'msg91'
                                                ? 'MSG91 DLT Template ID'
                                                : '2Factor Template Name (Optional)'
                                        }
                                        style={{ width: '100%', padding: '0.48rem 0.7rem', fontSize: '0.8rem', borderRadius: '10px' }}
                                    />
                                )}

                                {selectedSmsProvider === 'twilio' && (
                                    <input
                                        name="smsFromNumber"
                                        type="text"
                                        defaultValue={data.systemSettings.smsFromNumber || ''}
                                        placeholder="Twilio From Number (e.g. +14155552671)"
                                        style={{ width: '100%', padding: '0.48rem 0.7rem', fontSize: '0.8rem', borderRadius: '10px' }}
                                    />
                                )}

                                <input
                                    name="testPhone"
                                    type="tel"
                                    placeholder="Optional: Enter your mobile number to send a Test OTP"
                                    style={{ width: '100%', padding: '0.48rem 0.7rem', fontSize: '0.8rem', borderRadius: '10px' }}
                                />

                                <button
                                    type="submit"
                                    disabled={smsSaving}
                                    className="btn btn-primary btn-sm"
                                    style={{ width: '100%', padding: '0.5rem 0.9rem', borderRadius: '10px', fontWeight: 800 }}
                                >
                                    {smsSaving ? '⏳ Saving SMS Settings...' : '💾 Save SMS API Keys'}
                                </button>

                                {smsStatus && (
                                    <div
                                        style={{
                                            fontSize: '0.74rem',
                                            fontWeight: 700,
                                            lineHeight: 1.45,
                                            padding: '0.45rem 0.65rem',
                                            borderRadius: '8px',
                                            background: smsStatus.tested
                                                ? 'hsl(142 70% 45% / 0.14)'
                                                : 'hsl(0 84% 60% / 0.12)',
                                            color: smsStatus.tested ? 'var(--admin-green)' : 'var(--admin-red)',
                                            border: smsStatus.tested
                                                ? '1px solid hsl(142 70% 45% / 0.32)'
                                                : '1px solid hsl(0 84% 60% / 0.28)',
                                        }}
                                    >
                                        {smsStatus.tested ? '✅ ' : '⚠️ '}
                                        {smsStatus.message}
                                    </div>
                                )}

                                <details style={{ fontSize: '0.74rem', color: 'var(--muted)', marginTop: '0.2rem' }}>
                                    <summary style={{ cursor: 'pointer', fontWeight: 800, color: 'hsl(var(--primary))' }}>
                                        📖 How to get SMS API Keys (India &amp; Global)
                                    </summary>
                                    <div style={{ marginTop: '0.4rem', lineHeight: 1.55, padding: '0.55rem 0.7rem', borderRadius: '8px', background: 'hsl(var(--bg-surface))' }}>
                                        &bull; <strong>Fast2SMS (India):</strong> Sign up at <code>fast2sms.com</code> &rarr; <strong>Dev API</strong> &rarr; copy your API Authorization Key.<br />
                                        &bull; <strong>2Factor.in (India):</strong> Sign up at <code>2factor.in</code> &rarr; copy your API Key (works immediately for Indian OTPs).<br />
                                        &bull; <strong>MSG91 / Twilio:</strong> Paste your Auth Key + Template ID (MSG91) or Account SID + Auth Token + From Number (Twilio).
                                    </div>
                                </details>
                            </form>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '1rem' }}>
                        {/* ── Email Verification Requirement On/Off Switch ── */}
                        <div
                            className="admin-panel"
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                gap: '0.85rem',
                                border: `1.5px solid ${
                                    data.systemSettings.isRequireEmailForAds
                                        ? 'hsl(140 70% 45% / 0.5)'
                                        : 'hsl(var(--border))'
                                }`,
                                background: data.systemSettings.isRequireEmailForAds
                                    ? 'hsl(140 70% 45% / 0.04)'
                                    : 'hsl(var(--bg-card))',
                            }}
                        >
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', gap: '0.5rem' }}>
                                    <span style={{ fontWeight: 850, fontSize: '0.92rem' }}>✉️ Email Verification for Ads</span>
                                    <span
                                        className={`badge ${
                                            data.systemSettings.isRequireEmailForAds ? 'badge-success' : 'badge-secondary'
                                        }`}
                                        style={{ fontSize: '0.7rem', fontWeight: 800 }}
                                    >
                                        {data.systemSettings.isRequireEmailForAds ? '🟢 Required' : '⚪ Not Required'}
                                    </span>
                                </div>
                                <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>
                                    {data.systemSettings.isRequireEmailForAds
                                        ? 'Enabled: Users must verify their email address before they are allowed to post advertisements.'
                                        : 'Disabled: Users can post advertisements immediately without needing email verification.'}
                                </p>
                            </div>
                            <form action={updateSystemSetting}>
                                <input type="hidden" name="key" value="require_email_verification_for_ads" />
                                <input
                                    type="hidden"
                                    name="value"
                                    value={data.systemSettings.isRequireEmailForAds ? 'false' : 'true'}
                                />
                                <button
                                    type="submit"
                                    className={`btn btn-sm ${
                                        data.systemSettings.isRequireEmailForAds ? 'btn-secondary' : 'btn-primary'
                                    }`}
                                    style={{ width: '100%', fontWeight: 800, padding: '0.52rem', borderRadius: '10px' }}
                                >
                                    {data.systemSettings.isRequireEmailForAds
                                        ? '🔓 Disable Email Verification Need'
                                        : '✉️ Require Email Verification for Ads'}
                                </button>
                            </form>
                        </div>

                        {/* ── Post Ad Image Upload Requirement (Optional vs Mandatory) ── */}
                        <div
                            className="admin-panel"
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                gap: '0.85rem',
                                border: `1.5px solid ${
                                    data.systemSettings.isRequireImagesForAds
                                        ? 'hsl(var(--primary) / 0.5)'
                                        : 'hsl(140 70% 45% / 0.45)'
                                }`,
                                background: data.systemSettings.isRequireImagesForAds
                                    ? 'hsl(var(--primary) / 0.04)'
                                    : 'hsl(140 70% 45% / 0.03)',
                            }}
                        >
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', gap: '0.5rem' }}>
                                    <span style={{ fontWeight: 850, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                        📸 Post Image Upload Rule
                                    </span>
                                    <span
                                        className={`badge ${
                                            data.systemSettings.isRequireImagesForAds ? 'badge-primary' : 'badge-success'
                                        }`}
                                        style={{ fontSize: '0.7rem', fontWeight: 800 }}
                                    >
                                        {data.systemSettings.isRequireImagesForAds ? '🔒 Mandatory (1+ Photo)' : '🟢 Optional'}
                                    </span>
                                </div>
                                <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>
                                    {data.systemSettings.isRequireImagesForAds
                                        ? 'Mandatory: Sellers must upload at least 1 real photo before publishing or saving an advertisement.'
                                        : 'Optional: Sellers can post ads with or without photos (Admins can also auto-generate missing images with AI).'}
                                </p>
                            </div>
                            <form action={updateSystemSetting}>
                                <input type="hidden" name="key" value="require_images_for_ads" />
                                <input
                                    type="hidden"
                                    name="value"
                                    value={data.systemSettings.isRequireImagesForAds ? 'false' : 'true'}
                                />
                                <button
                                    type="submit"
                                    className={`btn btn-sm ${
                                        data.systemSettings.isRequireImagesForAds ? 'btn-secondary' : 'btn-primary'
                                    }`}
                                    style={{ width: '100%', fontWeight: 800, padding: '0.52rem', borderRadius: '10px' }}
                                >
                                    {data.systemSettings.isRequireImagesForAds
                                        ? '🔓 Make Photo Upload Optional'
                                        : '📸 Make Photo Upload Mandatory'}
                                </button>
                            </form>
                        </div>

                        {/* ── Hide My Address & Personal Details Panel Visibility Switch ── */}
                        <div
                            className="admin-panel"
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                gap: '0.85rem',
                                border: `1.5px solid ${
                                    data.systemSettings.isPrivacyControlsPanelEnabled
                                        ? 'hsl(140 70% 45% / 0.45)'
                                        : 'hsl(var(--border))'
                                }`,
                                background: data.systemSettings.isPrivacyControlsPanelEnabled
                                    ? 'hsl(140 70% 45% / 0.04)'
                                    : 'hsl(var(--bg-card))',
                            }}
                        >
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', gap: '0.5rem' }}>
                                    <span style={{ fontWeight: 850, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                        🔒 &quot;Hide My Address &amp; Details&quot; Panel
                                    </span>
                                    <span
                                        className={`badge ${
                                            data.systemSettings.isPrivacyControlsPanelEnabled ? 'badge-success' : 'badge-secondary'
                                        }`}
                                        style={{ fontSize: '0.7rem', fontWeight: 800 }}
                                    >
                                        {data.systemSettings.isPrivacyControlsPanelEnabled ? '🟢 Visible on Form' : '⚪ Hidden'}
                                    </span>
                                </div>
                                <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>
                                    {data.systemSettings.isPrivacyControlsPanelEnabled
                                        ? 'Enabled: The "Hide My Address & Personal Details" privacy panel is shown on the Post Ad and Edit Ad forms.'
                                        : 'Hidden: The "Hide My Address & Personal Details" panel is hidden on all posting forms until you enable it here.'}
                                </p>
                            </div>
                            <form action={updateSystemSetting}>
                                <input type="hidden" name="key" value="privacy_controls_panel_enabled" />
                                <input
                                    type="hidden"
                                    name="value"
                                    value={data.systemSettings.isPrivacyControlsPanelEnabled ? 'false' : 'true'}
                                />
                                <button
                                    type="submit"
                                    className={`btn btn-sm ${
                                        data.systemSettings.isPrivacyControlsPanelEnabled ? 'btn-secondary' : 'btn-primary'
                                    }`}
                                    style={{ width: '100%', fontWeight: 800, padding: '0.52rem', borderRadius: '10px' }}
                                >
                                    {data.systemSettings.isPrivacyControlsPanelEnabled
                                        ? '🙈 Hide Privacy Panel on Post Form'
                                        : '🔒 Show Privacy Panel on Post Form'}
                                </button>
                            </form>
                        </div>

                        {/* ── Ad Approval Workflow On/Off Switch ── */}
                        <div className="admin-panel" style={{
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: '0.85rem',
                            border: `1.5px solid ${data.systemSettings.isAutoApproveAds ? 'hsl(140 70% 45% / 0.5)' : 'hsl(var(--primary) / 0.45)'}`,
                            background: data.systemSettings.isAutoApproveAds ? 'hsl(140 70% 45% / 0.04)' : 'hsl(var(--primary) / 0.03)',
                        }}>
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', gap: '0.5rem' }}>
                                    <span style={{ fontWeight: 850, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                        ⚡ Ad Approval Mode
                                    </span>
                                    <span className={`badge ${data.systemSettings.isAutoApproveAds ? 'badge-success' : 'badge-primary'}`} style={{ fontSize: '0.7rem', fontWeight: 800 }}>
                                        {data.systemSettings.isAutoApproveAds ? '🟢 Auto-Approve' : '🛡️ Manual Review'}
                                    </span>
                                </div>
                                <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>
                                    {data.systemSettings.isAutoApproveAds
                                        ? 'Newly posted and updated ads go live immediately without waiting for staff review.'
                                        : 'Newly posted ads enter the Pending queue and require staff approval before going live.'}
                                </p>
                            </div>
                            <form action={updateSystemSetting}>
                                <input type="hidden" name="key" value="ads_auto_approve" />
                                <input type="hidden" name="value" value={data.systemSettings.isAutoApproveAds ? 'false' : 'true'} />
                                <button
                                    type="submit"
                                    className={`btn btn-sm ${data.systemSettings.isAutoApproveAds ? 'btn-secondary' : 'btn-primary'}`}
                                    style={{ width: '100%', fontWeight: 800, padding: '0.52rem', borderRadius: '10px' }}
                                >
                                    {data.systemSettings.isAutoApproveAds ? '🛡️ Switch to Manual Review' : '⚡ Switch to Auto-Approval'}
                                </button>
                            </form>
                        </div>

                        {/* ── Pending Approval Email Alerts to Admin ── */}
                        <div
                            className="admin-panel"
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                gap: '0.75rem',
                                border: `1.5px solid ${
                                    data.systemSettings.isAdminPendingAlertsEnabled !== false
                                        ? 'hsl(140 70% 45% / 0.5)'
                                        : 'hsl(var(--border))'
                                }`,
                                background:
                                    data.systemSettings.isAdminPendingAlertsEnabled !== false
                                        ? 'hsl(140 70% 45% / 0.04)'
                                        : 'hsl(var(--bg-card))',
                            }}
                        >
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', gap: '0.5rem' }}>
                                    <span style={{ fontWeight: 850, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                        🔔 Pending Approval Email Alerts
                                    </span>
                                    <span
                                        className={`badge ${
                                            data.systemSettings.isAdminPendingAlertsEnabled !== false ? 'badge-success' : 'badge-secondary'
                                        }`}
                                        style={{ fontSize: '0.7rem', fontWeight: 800 }}
                                    >
                                        {data.systemSettings.isAdminPendingAlertsEnabled !== false
                                            ? `🟢 ${
                                                  (data.systemSettings.adminPendingEmailIntervalMinutes || '60') === '0'
                                                      ? 'Instant (1m Guard)'
                                                      : (data.systemSettings.adminPendingEmailIntervalMinutes || '60') === '60'
                                                      ? 'Instant · 1h Cooldown'
                                                      : `Instant · ${data.systemSettings.adminPendingEmailIntervalMinutes}m Cooldown`
                                              }`
                                            : '⚪ Paused'}
                                    </span>
                                </div>
                                <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>
                                    Sends pending ad alerts <strong>instantly</strong> when idle, blocks repeat emails within the <strong>1-hour cooldown</strong>, and sends <strong>strictly 1 email per pending post</strong> (never repeats the same post).
                                </p>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                                {/* Cooldown Selector Switch */}
                                <form action={updateSystemSetting} style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                                    <input type="hidden" name="key" value="admin_pending_email_interval_minutes" />
                                    <select
                                        name="value"
                                        defaultValue={data.systemSettings.adminPendingEmailIntervalMinutes || '60'}
                                        aria-label="Pending approval email cooldown interval"
                                        style={{
                                            flex: 1,
                                            minWidth: 0,
                                            padding: '0.44rem 0.65rem',
                                            fontSize: '0.8rem',
                                            fontWeight: 750,
                                            borderRadius: '10px',
                                        }}
                                    >
                                        <option value="60">⚡ Instant + 1-Hour Cooldown (Default)</option>
                                        <option value="15">⚡ Instant + 15-Minute Cooldown</option>
                                        <option value="30">⚡ Instant + 30-Minute Cooldown</option>
                                        <option value="180">⚡ Instant + 3-Hour Cooldown</option>
                                        <option value="360">⚡ Instant + 6-Hour Cooldown</option>
                                        <option value="720">⚡ Instant + 12-Hour Cooldown</option>
                                        <option value="1440">⚡ Instant + 24-Hour Cooldown</option>
                                        <option value="0">⚡ Instant (1-Minute Burst Guard)</option>
                                    </select>
                                    <button
                                        type="submit"
                                        className="btn btn-primary btn-sm"
                                        style={{ padding: '0.44rem 0.78rem', borderRadius: '10px', fontWeight: 800 }}
                                    >
                                        Set Cooldown
                                    </button>
                                </form>

                                <form action={updateSystemSetting} style={{ display: 'flex', gap: '0.4rem' }}>
                                    <input type="hidden" name="key" value="admin_pending_alert_email" />
                                    <input
                                        name="value"
                                        type="email"
                                        defaultValue={data.systemSettings.adminPendingAlertEmail || ''}
                                        placeholder="Target admin alert email (optional override)..."
                                        style={{ flex: 1, minWidth: 0, padding: '0.44rem 0.68rem', fontSize: '0.8rem', borderRadius: '10px' }}
                                    />
                                    <button type="submit" className="btn btn-secondary btn-sm" style={{ padding: '0.44rem 0.78rem', borderRadius: '10px', fontWeight: 800 }}>
                                        Save
                                    </button>
                                </form>

                                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                                    <form action={updateSystemSetting} style={{ flex: '1 1 170px' }}>
                                        <input type="hidden" name="key" value="admin_pending_email_alerts" />
                                        <input
                                            type="hidden"
                                            name="value"
                                            value={data.systemSettings.isAdminPendingAlertsEnabled !== false ? 'false' : 'true'}
                                        />
                                        <button
                                            type="submit"
                                            className={`btn btn-sm ${
                                                data.systemSettings.isAdminPendingAlertsEnabled !== false ? 'btn-secondary' : 'btn-primary'
                                            }`}
                                            style={{ width: '100%', fontWeight: 800, padding: '0.48rem', borderRadius: '10px' }}
                                        >
                                            {data.systemSettings.isAdminPendingAlertsEnabled !== false
                                                ? '⏸️ Pause Pending Emails'
                                                : '🔔 Enable Pending Emails'}
                                        </button>
                                    </form>

                                    <button
                                        type="button"
                                        disabled={digestSending}
                                        onClick={async () => {
                                            setDigestSending(true)
                                            setDigestStatus(null)
                                            try {
                                                const r = await sendPendingDigestNowAction()
                                                setDigestStatus({ ok: r.ok, message: r.message })
                                            } catch {
                                                setDigestStatus({ ok: false, message: 'Failed to trigger digest.' })
                                            } finally {
                                                setDigestSending(false)
                                            }
                                        }}
                                        className="btn btn-secondary btn-sm"
                                        style={{
                                            flex: '1 1 150px',
                                            fontWeight: 800,
                                            padding: '0.48rem 0.7rem',
                                            borderRadius: '10px',
                                        }}
                                        title="Send 1 consolidated email right now if any ads are waiting in Pending"
                                    >
                                        {digestSending ? '⏳ Checking...' : '📨 Send Digest Now'}
                                    </button>
                                </div>

                                {digestStatus && (
                                    <div
                                        role="status"
                                        style={{
                                            fontSize: '0.74rem',
                                            fontWeight: 750,
                                            padding: '0.36rem 0.6rem',
                                            borderRadius: '8px',
                                            background: digestStatus.ok
                                                ? 'hsl(142 70% 45% / 0.12)'
                                                : 'hsl(var(--danger) / 0.1)',
                                            color: digestStatus.ok
                                                ? 'hsl(142 72% 28%)'
                                                : 'hsl(var(--danger))',
                                        }}
                                    >
                                        {digestStatus.message}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* ── User "Ad Published" Email Notification Switch ── */}
                        <div
                            className="admin-panel"
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                gap: '0.85rem',
                                border: `1.5px solid ${
                                    data.systemSettings.isUserAdPublishedEmailEnabled !== false
                                        ? 'hsl(140 70% 45% / 0.5)'
                                        : 'hsl(var(--border))'
                                }`,
                                background:
                                    data.systemSettings.isUserAdPublishedEmailEnabled !== false
                                        ? 'hsl(140 70% 45% / 0.04)'
                                        : 'hsl(var(--bg-card))',
                            }}
                        >
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', gap: '0.5rem' }}>
                                    <span style={{ fontWeight: 850, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                        📧 User &quot;Ad Published&quot; Email
                                    </span>
                                    <span
                                        className={`badge ${
                                            data.systemSettings.isUserAdPublishedEmailEnabled !== false
                                                ? 'badge-success'
                                                : 'badge-secondary'
                                        }`}
                                        style={{ fontSize: '0.7rem', fontWeight: 800 }}
                                    >
                                        {data.systemSettings.isUserAdPublishedEmailEnabled !== false ? '🟢 Enabled' : '⚪ Disabled'}
                                    </span>
                                </div>
                                <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>
                                    {data.systemSettings.isUserAdPublishedEmailEnabled !== false
                                        ? 'Automatically emails the seller with their live listing link whenever their ad is published (auto-approve, AI approve, or staff approve).'
                                        : 'Paused: Sellers will not receive an email notification when their ad goes live.'}
                                </p>
                            </div>
                            <form action={updateSystemSetting}>
                                <input type="hidden" name="key" value="user_ad_published_email_enabled" />
                                <input
                                    type="hidden"
                                    name="value"
                                    value={data.systemSettings.isUserAdPublishedEmailEnabled !== false ? 'false' : 'true'}
                                />
                                <button
                                    type="submit"
                                    className={`btn btn-sm ${
                                        data.systemSettings.isUserAdPublishedEmailEnabled !== false ? 'btn-secondary' : 'btn-primary'
                                    }`}
                                    style={{ width: '100%', fontWeight: 800, padding: '0.52rem', borderRadius: '10px' }}
                                >
                                    {data.systemSettings.isUserAdPublishedEmailEnabled !== false
                                        ? '⏸️ Disable "Ad Published" Emails'
                                        : '📧 Enable "Ad Published" Emails'}
                                </button>
                            </form>
                        </div>

                        {/* Google Ads */}
                        <div className="admin-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.85rem' }}>
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                                    <span style={{ fontWeight: 850, fontSize: '0.92rem' }}>📢 Google Ads (Site-wide)</span>
                                    <span className={`badge ${data.systemSettings.isGoogleAdsEnabled ? 'badge-success' : 'badge-danger'}`}>
                                        {data.systemSettings.isGoogleAdsEnabled ? '🟢 Enabled' : '🔴 Disabled'}
                                    </span>
                                </div>
                                <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>
                                    Toggle Google AdSense partner banner slots across homepage, catalog &amp; ad detail pages.
                                </p>
                            </div>
                            <form action={updateSystemSetting}>
                                <input type="hidden" name="key" value="google_ads_enabled" />
                                <input type="hidden" name="value" value={data.systemSettings.isGoogleAdsEnabled ? 'false' : 'true'} />
                                <button
                                    type="submit"
                                    className={`btn btn-sm ${data.systemSettings.isGoogleAdsEnabled ? 'btn-secondary' : 'btn-primary'}`}
                                    style={{ width: '100%', fontWeight: 800, padding: '0.52rem', borderRadius: '10px' }}
                                >
                                    {data.systemSettings.isGoogleAdsEnabled ? '🚫 Turn Off Google Ads' : '✅ Turn On Google Ads'}
                                </button>
                            </form>
                        </div>

                        {/* Exclude Admin IP Tracking */}
                        <div className="admin-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.85rem' }}>
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                                    <span style={{ fontWeight: 850, fontSize: '0.92rem' }}>🛡️ Exclude Staff Tracking</span>
                                    <span className={`badge ${data.systemSettings.isExcludeAdminIp ? 'badge-success' : 'badge-secondary'}`}>
                                        {data.systemSettings.isExcludeAdminIp ? '🟢 Excluded' : '⚪ Tracking'}
                                    </span>
                                </div>
                                <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>
                                    Ignore page views generated by logged-in Admins and Moderators to keep visitor analytics clean.
                                </p>
                            </div>
                            <form action={updateSystemSetting}>
                                <input type="hidden" name="key" value="exclude_admin_ip_tracking" />
                                <input type="hidden" name="value" value={data.systemSettings.isExcludeAdminIp ? 'false' : 'true'} />
                                <button
                                    type="submit"
                                    className={`btn btn-sm ${data.systemSettings.isExcludeAdminIp ? 'btn-secondary' : 'btn-primary'}`}
                                    style={{ width: '100%', fontWeight: 800, padding: '0.52rem', borderRadius: '10px' }}
                                >
                                    {data.systemSettings.isExcludeAdminIp ? 'Include Admin Browsing' : 'Exclude Admin Browsing'}
                                </button>
                            </form>
                        </div>

                        {/* Excluded Custom IP List */}
                        <div className="admin-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.85rem' }}>
                            <div>
                                <span style={{ fontWeight: 850, fontSize: '0.92rem', display: 'block', marginBottom: '0.4rem' }}>🚫 Excluded IP Addresses</span>
                                <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>
                                    Filter out office, VPN, or internal testing IPs (comma-separated).
                                </p>
                            </div>
                            <form action={updateSystemSetting} style={{ display: 'flex', gap: '0.45rem' }}>
                                <input type="hidden" name="key" value="excluded_ip_list" />
                                <input
                                    name="value"
                                    type="text"
                                    defaultValue={data.systemSettings.excludedIpList}
                                    placeholder="127.0.0.1, 192.168.1.10"
                                    style={{ flex: 1, minWidth: 0, padding: '0.48rem 0.7rem', fontSize: '0.82rem', borderRadius: '10px' }}
                                />
                                <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '0.48rem 0.9rem', borderRadius: '10px', fontWeight: 800 }}>Save</button>
                            </form>
                        </div>

                        {/* Contact Recipient Email */}
                        <div className="admin-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.85rem' }}>
                            <div>
                                <span style={{ fontWeight: 850, fontSize: '0.92rem', display: 'block', marginBottom: '0.4rem' }}>📬 Contact Form Routing</span>
                                <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>
                                    Public inquiries forward to: <strong>{data.systemSettings.contactEmail}</strong>
                                </p>
                            </div>
                            <form action={updateSystemSetting} style={{ display: 'flex', gap: '0.45rem' }}>
                                <input type="hidden" name="key" value="contact_email" />
                                <input
                                    name="value"
                                    type="email"
                                    defaultValue={data.systemSettings.contactEmail}
                                    required
                                    placeholder="info@myadsindia.com"
                                    style={{ flex: 1, minWidth: 0, padding: '0.48rem 0.7rem', fontSize: '0.82rem', borderRadius: '10px' }}
                                />
                                <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '0.48rem 0.9rem', borderRadius: '10px', fontWeight: 800 }}>Save</button>
                            </form>
                        </div>

                        {/* Daily Moderator Delete Limit */}
                        <div className="admin-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.85rem' }}>
                            <div>
                                <span style={{ fontWeight: 850, fontSize: '0.92rem', display: 'block', marginBottom: '0.4rem' }}>🛡️ Moderator Daily Delete Cap</span>
                                <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>
                                    Max ads a moderator can delete per 24h cycle. Current limit: <strong>{data.systemSettings.moderatorDeleteLimit}</strong>
                                </p>
                            </div>
                            <form action={updateSystemSetting} style={{ display: 'flex', gap: '0.45rem' }}>
                                <input type="hidden" name="key" value="moderator_delete_limit" />
                                <input
                                    name="value"
                                    type="number"
                                    min="1"
                                    defaultValue={data.systemSettings.moderatorDeleteLimit}
                                    required
                                    style={{ flex: 1, minWidth: 0, padding: '0.48rem 0.7rem', fontSize: '0.82rem', borderRadius: '10px' }}
                                />
                                <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '0.48rem 0.9rem', borderRadius: '10px', fontWeight: 800 }}>Save</button>
                            </form>
                        </div>

                        {/* Razorpay Payment Gateway Credentials */}
                        <div className="admin-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.85rem' }}>
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', gap: '0.5rem' }}>
                                    <span style={{ fontWeight: 850, fontSize: '0.92rem' }}>💳 Razorpay Checkout</span>
                                    <span
                                        className={`badge ${
                                            data.systemSettings.razorpayKeyId && data.systemSettings.hasRazorpaySecret
                                                ? 'badge-success'
                                                : 'badge-danger'
                                        }`}
                                        style={{ fontSize: '0.7rem', fontWeight: 800 }}
                                    >
                                        {data.systemSettings.razorpayKeyId && data.systemSettings.hasRazorpaySecret
                                            ? data.systemSettings.razorpayKeyId.startsWith('rzp_live_')
                                                ? '🟢 Live Mode'
                                                : '🟢 Test Mode'
                                            : '🔴 Missing Keys'}
                                    </span>
                                </div>
                                <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>
                                    Powers Seller Plans (₹149–₹499/mo) &amp; ₹99 Featured Ad Boosts. Secret is stored server-only.
                                </p>
                            </div>
                            <form
                                onSubmit={async e => {
                                    e.preventDefault()
                                    setRzpSaving(true)
                                    setRzpStatus(null)
                                    try {
                                        const fd = new FormData(e.currentTarget)
                                        const res = await updateRazorpaySettings(fd)
                                        setRzpStatus({
                                            verified: Boolean(res?.verified),
                                            message: res?.message || 'Razorpay settings updated.',
                                        })
                                    } catch {
                                        setRzpStatus({
                                            verified: false,
                                            message: 'Failed to save Razorpay keys. Please try again.',
                                        })
                                    } finally {
                                        setRzpSaving(false)
                                    }
                                }}
                                style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}
                            >
                                <input
                                    name="razorpayKeyId"
                                    type="text"
                                    defaultValue={data.systemSettings.razorpayKeyId || ''}
                                    required
                                    placeholder="Enter Razorpay Key ID"
                                    style={{ width: '100%', padding: '0.48rem 0.7rem', fontSize: '0.8rem', borderRadius: '10px' }}
                                />
                                <input
                                    name="razorpayKeySecret"
                                    type="password"
                                    placeholder={
                                        data.systemSettings.hasRazorpaySecret
                                            ? '•••••••• (Secret saved — leave blank to keep)'
                                            : 'Enter Razorpay Key Secret'
                                    }
                                    style={{ width: '100%', padding: '0.48rem 0.7rem', fontSize: '0.8rem', borderRadius: '10px' }}
                                />
                                <button
                                    type="submit"
                                    disabled={rzpSaving}
                                    className="btn btn-primary btn-sm"
                                    style={{ width: '100%', padding: '0.48rem 0.9rem', borderRadius: '10px', fontWeight: 800 }}
                                >
                                    {rzpSaving ? '⏳ Saving & Testing...' : 'Save & Test Razorpay Keys'}
                                </button>
                                {rzpStatus && (
                                    <div
                                        style={{
                                            fontSize: '0.74rem',
                                            fontWeight: 700,
                                            lineHeight: 1.4,
                                            padding: '0.45rem 0.6rem',
                                            borderRadius: '8px',
                                            background: rzpStatus.verified
                                                ? 'hsl(142 70% 45% / 0.14)'
                                                : 'hsl(0 84% 60% / 0.12)',
                                            color: rzpStatus.verified
                                                ? 'var(--admin-green)'
                                                : 'var(--admin-red)',
                                            border: rzpStatus.verified
                                                ? '1px solid hsl(142 70% 45% / 0.32)'
                                                : '1px solid hsl(0 84% 60% / 0.28)',
                                        }}
                                    >
                                        {rzpStatus.verified ? '✅ ' : '⚠️ '}
                                        {rzpStatus.message}
                                    </div>
                                )}
                            </form>
                        </div>
                    </div>

                    {/* Invite Moderator by Email Panel */}
                    <ModeratorInvitePanel
                        pendingInvites={data.pendingModeratorInvites || []}
                        activeModerators={data.moderatorStats.map(m => ({
                            id: m.id,
                            name: m.name,
                            email: m.email,
                        }))}
                    />

                    {/* Moderator Performance Board */}
                    <div>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 850, marginBottom: '1rem' }}>
                            🛡️ Moderator Performance Leaderboard
                        </h2>
                        <div className="table-wrap admin-desktop-table" style={{ marginBottom: 0 }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                <thead>
                                    <tr className="table-header">
                                        <th className="table-cell" style={{ fontWeight: 700 }}>Moderator</th>
                                        <th className="table-cell" style={{ fontWeight: 700 }}>Email</th>
                                        <th className="table-cell" style={{ fontWeight: 700 }}>Approvals (Today / Month / Total)</th>
                                        <th className="table-cell" style={{ fontWeight: 700 }}>Deletions (Today / Month / Total)</th>
                                        <th className="table-cell" style={{ fontWeight: 700 }}>Active Hours (Today / Month / Total)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.moderatorStats.length === 0 ? (
                                        <tr className="table-row">
                                            <td className="table-cell" colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)', padding: '2rem' }}>
                                                No moderators registered on the platform yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        data.moderatorStats.map(mod => (
                                            <tr key={mod.id} className="table-row">
                                                <td className="table-cell" style={{ fontWeight: 700 }}>👤 {mod.name || 'Moderator'}</td>
                                                <td className="table-cell" style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{mod.email}</td>
                                                <td className="table-cell">
                                                    <span style={{ fontWeight: 700, color: 'var(--admin-green)' }}>{mod.approvedToday}</span>
                                                    <span style={{ color: 'var(--muted)', margin: '0 0.25rem' }}>/</span>
                                                    <span>{mod.approvedMonth}</span>
                                                    <span style={{ color: 'var(--muted)', margin: '0 0.25rem' }}>/</span>
                                                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>{mod.approvedAll}</span>
                                                </td>
                                                <td className="table-cell">
                                                    <span style={{ fontWeight: 700, color: 'var(--admin-red)' }}>{mod.deletedToday}</span>
                                                    <span style={{ color: 'var(--muted)', margin: '0 0.25rem' }}>/</span>
                                                    <span>{mod.deletedMonth}</span>
                                                    <span style={{ color: 'var(--muted)', margin: '0 0.25rem' }}>/</span>
                                                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>{mod.deletedAll}</span>
                                                </td>
                                                <td className="table-cell" style={{ fontFamily: 'monospace', fontWeight: 650 }}>
                                                    <span style={{ color: 'hsl(var(--primary))' }}>{mod.hoursToday}h</span>
                                                    <span style={{ color: 'var(--muted)', margin: '0 0.25rem' }}>/</span>
                                                    <span>{mod.hoursMonth}h</span>
                                                    <span style={{ color: 'var(--muted)', margin: '0 0.25rem' }}>/</span>
                                                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>{mod.hoursAll}h</span>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="admin-mobile-cards">
                            {data.moderatorStats.length === 0 ? (
                                <div className="admin-panel" style={{ textAlign: 'center', color: 'var(--muted)' }}>
                                    No moderators registered on the platform yet.
                                </div>
                            ) : (
                                data.moderatorStats.map(mod => (
                                    <div key={mod.id} className="admin-panel" style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                                        <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>👤 {mod.name || 'Moderator'}</div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{mod.email}</div>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.4rem', fontSize: '0.74rem', paddingTop: '0.4rem', borderTop: '1px solid hsl(var(--border) / 0.7)' }}>
                                            <div>
                                                <div style={{ color: 'var(--muted)', fontSize: '0.67rem' }}>Approvals</div>
                                                <strong style={{ color: 'var(--admin-green)' }}>{mod.approvedToday}</strong>/{mod.approvedMonth}/{mod.approvedAll}
                                            </div>
                                            <div>
                                                <div style={{ color: 'var(--muted)', fontSize: '0.67rem' }}>Deletions</div>
                                                <strong style={{ color: 'var(--admin-red)' }}>{mod.deletedToday}</strong>/{mod.deletedMonth}/{mod.deletedAll}
                                            </div>
                                            <div>
                                                <div style={{ color: 'var(--muted)', fontSize: '0.67rem' }}>Hours</div>
                                                <strong style={{ color: 'hsl(var(--primary))' }}>{mod.hoursToday}h</strong>/{mod.hoursMonth}h
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
