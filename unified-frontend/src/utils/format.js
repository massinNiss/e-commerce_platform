/**
 * Safely formats a value as a price string.
 * Handles numbers, strings, null, and undefined.
 * @param {string|number} value - The value to format.
 * @returns {string} - The formatted price string (e.g., "10.00").
 */
export const formatPrice = (value) => {
    if (value === null || value === undefined) {
        return '0.00';
    }
    const num = parseFloat(value);
    if (isNaN(num)) {
        return '0.00';
    }
    return num.toFixed(2);
};
