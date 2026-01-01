/**
 * Sync Module - Simulation of Real-time sockets using LocalStorage
 * Works across tabs on the same browser.
 */

class SyncManager {
    constructor(roomId, role, onMessage) {
        this.roomId = roomId;
        this.role = role;
        this.onMessage = onMessage;
        this.storageKey = `jamz_room_${roomId}`;

        // Listen for changes
        window.addEventListener('storage', (e) => {
            if (e.key === this.storageKey) {
                try {
                    const data = JSON.parse(e.newValue);
                    if (data && data.timestamp > this.lastTimestamp) {
                        this.lastTimestamp = data.timestamp;
                        // Avoid echoing own messages if possible, though storage event 
                        // usually doesn't fire for the tab that set the item.
                        this.onMessage(data);
                    }
                } catch (err) {
                    console.error("Sync Error", err);
                }
            }
        });

        this.lastTimestamp = Date.now();
    }

    send(type, payload) {
        const message = {
            type: type,
            payload: payload,
            senderParams: {
                role: this.role,
                name: localStorage.getItem('jamz_username') || 'Anon'
            },
            timestamp: Date.now()
        };

        this.lastTimestamp = message.timestamp;
        localStorage.setItem(this.storageKey, JSON.stringify(message));

        // Storage event doesn't fire on same tab, so we might need to handle local updates manually
        // But for "Chat" we usually want to append immediately.
        // For "Play/Pause" we might not want to re-trigger ourselves.
    }
}
