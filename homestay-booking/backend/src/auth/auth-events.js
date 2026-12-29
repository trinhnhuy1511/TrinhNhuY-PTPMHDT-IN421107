export function createAuthObserverPublisher(observers = []) {
    const subscribers = new Set(observers);

    return {
        subscribe(observer) {
            if (typeof observer !== 'function') {
                throw new TypeError('Auth observer must be a function.');
            }
            subscribers.add(observer);
            return () => subscribers.delete(observer);
        },
        async publish(event) {
            const safeEvent = Object.freeze({ ...event });
            for (const observer of subscribers) {
                await observer(safeEvent);
            }
        },
    };
}

export function createAuthAuditObserver(write = console.info) {
    return (event) => {
        write(JSON.stringify({
            type: 'auth.audit',
            timestamp: new Date().toISOString(),
            action: event.action,
            outcome: event.outcome,
            ...(event.userId === undefined ? {} : { user_id: event.userId }),
        }));
    };
}
