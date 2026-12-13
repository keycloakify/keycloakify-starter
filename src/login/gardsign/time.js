// The two helpers auth-bg.js takes from Tekentool's assets/scripts/common/time.ts, without the test clock.

export function everyFrame(fn) {
    let id = 0;
    let stopped = false;
    const step = t => {
        if (stopped) return;
        id = requestAnimationFrame(step);
        if (fn(t) === false) {
            stopped = true;
            cancelAnimationFrame(id);
        }
    };
    id = requestAnimationFrame(step);
    return () => {
        stopped = true;
        cancelAnimationFrame(id);
    };
}

export function whenIdle(fn) {
    if (typeof requestIdleCallback === "function") {
        const id = requestIdleCallback(() => fn());
        return () => cancelIdleCallback(id);
    }
    const t = setTimeout(fn, 0);
    return () => clearTimeout(t);
}
