import express from 'express';

function forwardAsyncErrors(handler) {
    return (req, res, next) => {
        try {
            const result = handler(req, res, next);
            if (result && typeof result.catch === 'function') {
                result.catch(next);
            }
        } catch (error) {
            next(error);
        }
    };
}

export function createAsyncRouter() {
    const router = express.Router();
    for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
        const register = router[method].bind(router);
        router[method] = (path, ...handlers) =>
            register(path, ...handlers.map(forwardAsyncErrors));
    }
    return router;
}
