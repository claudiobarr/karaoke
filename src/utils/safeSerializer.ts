/**
 * Safely stringifies an object, handling circular structures, DOM elements, 
 * and React internal Fiber structures without throwing an error.
 */
export function safeStringify(obj: any, indent?: number): string {
  const cache = new Set();
  try {
    return JSON.stringify(obj, (key, value) => {
      if (value && typeof value === 'object') {
        // Prevent stringifying actual DOM elements
        if (
          (typeof HTMLElement !== 'undefined' && value instanceof HTMLElement) || 
          value.nodeType || 
          value.constructor?.name?.includes('HTML')
        ) {
          return `[DOM Element: ${value.tagName || 'ELEMENT'}]`;
        }
        
        // Prevent stringifying React Fiber internal representation
        if (
          value.constructor?.name === 'FiberNode' || 
          key.startsWith('__reactFiber') ||
          key.startsWith('__reactProps')
        ) {
          return '[React Fiber]';
        }

        // Prevent circular reference crashes
        if (cache.has(value)) {
          return '[Circular]';
        }
        cache.add(value);
      }
      return value;
    }, indent);
  } catch (error) {
    console.error("Failed to safely stringify object:", error);
    return "{}";
  }
}
