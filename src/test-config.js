const config = require('../src/config/gateway');

console.log('=== CONFIGURATION TEST ===');
console.log('Server Port:', config.server.port);
console.log('Environment:', config.server.env);
console.log('API Prefix:', config.api.prefix);
console.log('JWT Secret:', config.security.jwtSecret ? '✓ Set' : '✗ Missing');
console.log('Database URL:', config.database.url ? '✓ Set' : '✗ Missing');
console.log('Services configured:');
Object.entries(config.services).forEach(([name, service]) => {
  console.log(`  ${name}: ${service.url}`);
});
console.log('=== END CONFIGURATION TEST ===');