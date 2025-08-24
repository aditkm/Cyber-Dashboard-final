const Module = require('module');
const originalRequire = Module.prototype.require;

// Patch require to trace imports
Module.prototype.require = function(id) {
    console.log('Requiring:', id);
    try {
        return originalRequire.apply(this, arguments);
    } catch (error) {
        console.log('❌ Error requiring:', id, error.message);
        throw error;
    }
};

console.log('Tracing imports...');
try {
    require('./src/middleware/auth');
    console.log('✅ auth.js imported successfully');
} catch (error) {
    console.log('❌ Final error:', error.message);
}