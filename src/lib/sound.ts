// Web Audio API Sound Generator & Notification Preferences

const SOUND_STORAGE_KEY = 'negobid_chat_sound_enabled'

export function isSoundEnabled(): boolean {
    if (typeof window === 'undefined') return true
    try {
        const val = localStorage.getItem(SOUND_STORAGE_KEY)
        return val !== 'false'
    } catch {
        return true
    }
}

export function setSoundEnabled(enabled: boolean) {
    if (typeof window === 'undefined') return
    try {
        localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'true' : 'false')
        // Dispatch custom event for instant cross-component UI updates
        window.dispatchEvent(new CustomEvent('chat_sound_toggled', { detail: { enabled } }))
    } catch (e) {
        console.error('Failed to save sound preference:', e)
    }
}

export function playChatSound() {
    if (typeof window === 'undefined') return
    if (!isSoundEnabled()) return

    try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
        if (!AudioCtx) return

        const ctx = new AudioCtx()
        if (ctx.state === 'suspended') {
            ctx.resume()
        }

        const now = ctx.currentTime

        // Dual harmonic chime (D5 -> A5)
        const osc1 = ctx.createOscillator()
        const osc2 = ctx.createOscillator()
        const gain = ctx.createGain()

        osc1.type = 'sine'
        osc2.type = 'sine'

        // Frequencies for a pleasant glass-like chime
        osc1.frequency.setValueAtTime(587.33, now) // D5
        osc2.frequency.setValueAtTime(880.00, now + 0.08) // A5

        // Envelope
        gain.gain.setValueAtTime(0.01, now)
        gain.gain.exponentialRampToValueAtTime(0.25, now + 0.03)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4)

        osc1.connect(gain)
        osc2.connect(gain)
        gain.connect(ctx.destination)

        osc1.start(now)
        osc2.start(now + 0.08)

        osc1.stop(now + 0.4)
        osc2.stop(now + 0.4)

        // Close context after sound finishes
        setTimeout(() => {
            if (ctx.state !== 'closed') ctx.close()
        }, 500)
    } catch (err) {
        console.error('Failed to play Web Audio chime:', err)
    }
}
