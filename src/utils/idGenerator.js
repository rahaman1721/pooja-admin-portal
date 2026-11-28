/**
 * ID Generator Utility for Pooja Scans AI
 * Generates unique, structured identifiers for users and orders.
 */

export const generateUserId = () => {
    return `USR-${crypto.randomUUID().split('-')[0].toUpperCase()}`;
};

export const generateOrderId = () => {
    return `ORD-${crypto.randomUUID().split('-')[0].toUpperCase()}`;
};

export const generateBatchId = () => {
    return `BTC-${crypto.randomUUID().split('-')[0].toUpperCase()}`;
};
