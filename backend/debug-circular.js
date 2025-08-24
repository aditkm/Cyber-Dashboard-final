console.log('Checking for circular dependencies...');

// Clear cache first
Object.keys(require.cache).forEach(key => {
    delete require.cache[key];
});

try {
    console.log('1. Attempting to load auth.js...');
    const auth = require('./src/middleware/auth');
    console.log('✅ auth.js loaded successfully');
} catch (e) {
    console.log('❌ auth.js error:', e.message);
    console.log('Stack:', e.stack);
}

// Clear cache again
Object.keys(require.cache).forEach(key => {
    delete require.cache[key];
});

try {
    console.log('2. Attempting to load audit.js...');
    const audit = require('./src/middleware/audit');
    console.log('✅ audit.js loaded successfully');
} catch (e) {
    console.log('❌ audit.js error:', e.message);
    console.log('Stack:', e.stack);
}

// Clear cache again
Object.keys(require.cache).forEach(key => {
    delete require.cache[key];
});

try {
    console.log('3. Attempting to load errorHandler.js...');
    const errorHandler = require('./src/middleware/errorHandler');
    console.log('✅ errorHandler.js loaded successfully');
} catch (e) {
    console.log('❌ errorHandler.js error:', e.message);
    console.log('Stack:', e.stack);
}