/**
 * Jamz App Utilities
 */

const App = {
    // Utility to parse URL parameters
    getParams: () => {
        const params = new URLSearchParams(window.location.search);
        return {
            id: params.get('id'),
            name: params.get('name'),
            role: params.get('role') // 'host' or 'listener'
        };
    },

    // Format time for logs/chat
    getTime: () => {
        const now = new Date();
        return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    },

    // Simple ID generator for messages
    generateId: () => {
        return Math.random().toString(36).substr(2, 9);
    }
};

// Console banner
console.log('%c JAMZ %c Listen Together ', 'background: #00d4ff; color: #000; padding: 4px; border-radius: 4px;', 'color: #00d4ff;');
