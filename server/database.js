const Datastore = require('nedb-promises');
const path = require('path');
const fs = require('fs');
const os = require('os');
const bcrypt = require('bcryptjs');

// Determine storage directory
// Priority: 1. process.env.DB_PATH, 2. Persistent home folder (~/.ndovu-pos/data), 3. local folder (fallback)
let dbDir;

if (process.env.DB_PATH) {
    // If DB_PATH is a file (e.g. ndovu.db), use its directory
    // If it's a directory, use it directly
    const absolutePath = path.resolve(process.env.DB_PATH);
    if (fs.existsSync(absolutePath) && fs.lstatSync(absolutePath).isDirectory()) {
        dbDir = absolutePath;
    } else {
        dbDir = path.dirname(absolutePath);
    }
} else {
    // Standard persistent location for Windows/Linux/Mac
    dbDir = path.join(os.homedir(), '.ndovu-pos', 'data');
}

// Ensure directory exists
if (!fs.existsSync(dbDir)) {
    console.log(`Creating persistent database directory: ${dbDir}`);
    fs.mkdirSync(dbDir, { recursive: true });
}

console.log(`Database Initialization Directory: ${dbDir}`);

console.log(`Initializing NeDB in: ${dbDir}`);

// Initialize Collections
const products = Datastore.create({ filename: path.join(dbDir, 'products.db'), autoload: true, timestampData: true });
const riders = Datastore.create({ filename: path.join(dbDir, 'riders.db'), autoload: true, timestampData: true });
const sales = Datastore.create({ filename: path.join(dbDir, 'sales.db'), autoload: true, timestampData: true });
const expenses = Datastore.create({ filename: path.join(dbDir, 'expenses.db'), autoload: true, timestampData: true });
const users = Datastore.create({ filename: path.join(dbDir, 'users.db'), autoload: true, timestampData: true });
const settings = Datastore.create({ filename: path.join(dbDir, 'settings.db'), autoload: true, timestampData: true });

// Enable Auto-compaction (Every 1 hour)
const COMPACTION_INTERVAL = 60 * 60 * 1000;
[products, riders, sales, expenses, users, settings].forEach(store => {
    store.persistence.setAutocompactionInterval(COMPACTION_INTERVAL);
    
    // Add Error Listeners for production monitoring
    const filename = path.basename(store.filename || 'unknown');
    store.on('error', (err) => {
        console.error(`[DB ERROR] ${filename}:`, err);
    });
});

// Seed Data
async function seedData() {
    try {
        // Removed test data seeding for clean production version


        const uCount = await users.count({});
        if (uCount === 0) {
            console.log("Seeding admin user...");
            const hashedPassword = await bcrypt.hash("admin123", 10);
            await users.insert({ username: "admin", password: hashedPassword, role: "admin" });
        }

        const sCount = await settings.count({ key: 'daily_report_reset' });
        if (sCount === 0) {
            await settings.insert({ key: 'daily_report_reset', value: new Date(0).toISOString() });
        }
    } catch (err) {
        console.error("Seeding error:", err);
    }
}

seedData();

module.exports = { products, riders, sales, expenses, users, settings };
