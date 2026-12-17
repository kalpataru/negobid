'use client'

export default function PrintPoButton() {
    return (
        <button
            type="button"
            onClick={() => typeof window !== 'undefined' && window.print()}
            className="btn btn-primary"
            style={{ fontWeight: 850, borderRadius: '11px', padding: '0.65rem 1.25rem' }}
        >
            🖨️ Print / Save PDF Deal PO
        </button>
    )
}
