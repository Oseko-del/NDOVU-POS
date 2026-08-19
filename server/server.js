const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const cron = require('node-cron');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('./database'); // Imports { products, riders, sales, expenses, users, settings }

const SECRET_KEY = "ndovu_pos_secret_key_2024"; // Simple secret for now

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// --- Helper Functions ---
function getTodayDateString() {
    // Return YYYY-MM-DD in LOCAL time
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getStartOfDay(dateStr) {
    if (!dateStr) return new Date(0);
    const [year, month, day] = dateStr.split('-').map(Number);
    const d = new Date(year, month - 1, day, 0, 0, 0, 0);
    return d;
}

function getEndOfDay(dateStr) {
    if (!dateStr) return new Date();
    const [year, month, day] = dateStr.split('-').map(Number);
    const d = new Date(year, month - 1, day, 23, 59, 59, 999);
    return d;
}

// --- API Routes ---

// Middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token == null) return res.sendStatus(401);

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
};

// 0. Auth
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const user = await db.users.findOne({ username });
        if (!user) return res.status(400).json({ error: "User not found" });

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) return res.status(401).json({ error: "Invalid password" });

        const token = jwt.sign({ id: user._id, role: user.role }, SECRET_KEY, { expiresIn: '365d' });
        res.json({ token, user: { username: user.username, role: user.role } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/users/me', authenticateToken, async (req, res) => {
    const { username, password } = req.body;
    try {
        const updateData = {};
        if (username) updateData.username = username;
        if (password) {
            updateData.password = await bcrypt.hash(password, 10);
        }

        const numUpdated = await db.users.update({ _id: req.user.id }, { $set: updateData });
        res.json({ message: "Profile updated successfully", changes: numUpdated });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});



// 1. Products
app.get('/api/products', authenticateToken, async (req, res) => {
    try {
        const rows = await db.products.find({});
        const mapped = rows.map(r => ({ ...r, id: r._id }));
        res.json(mapped);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/products', authenticateToken, async (req, res) => {
    const { name, category, size, price_retail, price_wholesale, stock_qty, stock_alert_level } = req.body;
    try {
        if (!name || !category) {
            return res.status(400).json({ error: "Name and Category are required" });
        }

        const newDoc = {
            name,
            category,
            size: size || null,
            price_retail: parseInt(price_retail) || 0,
            price_wholesale: parseInt(price_wholesale) || 0,
            stock_qty: parseInt(stock_qty) || 0,
            stock_alert_level: parseInt(stock_alert_level) || 5
        };
        const doc = await db.products.insert(newDoc);
        res.json({ ...doc, id: doc._id });
    } catch (err) {
        console.error("Error creating product:", err);
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/products/:id', authenticateToken, async (req, res) => {
    const { price_retail, price_wholesale, stock_qty, stock_alert_level } = req.body;
    try {
        const numUpdated = await db.products.update(
            { _id: req.params.id },
            { $set: { price_retail: parseInt(price_retail), price_wholesale: parseInt(price_wholesale), stock_qty: parseInt(stock_qty), stock_alert_level: parseInt(stock_alert_level) } }
        );
        res.json({ message: "Product updated", changes: numUpdated });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/products/:id', authenticateToken, async (req, res) => {
    try {
        const numRemoved = await db.products.remove({ _id: req.params.id }, {});
        res.json({ message: "Product removed", changes: numRemoved });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. Sales
// 2. Sales
app.post('/api/sales', authenticateToken, async (req, res) => {
    const {
        payment_method,
        cash_amount,
        mpesa_amount,
        mpesa_p_amount,
        equity_amount,
        till_amount,
        total_amount,
        customer_phone,
        rider_id,
        items,
        sale_type, // 'Retail' or 'Wholesale'
        status,    // 'Paid' or 'Pending'
        customer_name
    } = req.body;

    try {
        // 1. Create Sale Document
        // NOTE: Do NOT set createdAt manually — NeDB's timestampData handles it automatically.
        // Setting it manually conflicts with timestampData:true and can cause date queries to fail.
        const saleDoc = {
            payment_method: payment_method,
            cash_amount: cash_amount || 0,
            mpesa_amount: mpesa_amount || 0,
            mpesa_p_amount: mpesa_p_amount || 0,
            equity_amount: equity_amount || 0,
            till_amount: till_amount || 0,
            total_amount,
            customer_phone,
            rider_id,
            items,
            sale_type: sale_type || 'Retail',
            status: status || 'Paid',
            customer_name: customer_name || ''
        };

        console.log('[SALE] Inserting sale document...');
        const newSale = await db.sales.insert(saleDoc);
        console.log('[SALE] Sale inserted successfully:', newSale._id);

        // 2. Update Stock
        for (const item of items) {
            await db.products.update(
                { _id: item.id },
                { $inc: { stock_qty: -item.quantity } }
            );
        }

        // 3. SMS logic (omitted for brevity)
        if (rider_id && customer_phone) {
            const rider = await db.riders.findOne({ _id: rider_id });
        }

        res.json({ message: "Sale recorded successfully", saleId: newSale._id });

    } catch (err) {
        console.error('[SALE ERROR]', err);
        res.status(500).json({ error: err.message });
    }
});

// Clear Pending Sale
app.post('/api/sales/:id/clear', authenticateToken, async (req, res) => {
    const { payment_method, cash_amount, mpesa_amount, mpesa_p_amount, equity_amount, till_amount } = req.body;
    try {
        const sale = await db.sales.findOne({ _id: req.params.id });
        if (!sale) return res.status(404).json({ error: "Sale not found" });

        await db.sales.update(
            { _id: req.params.id },
            {
                $set: {
                    status: 'Paid',
                    payment_method: payment_method || 'Cash',
                    cash_amount: cash_amount || 0,
                    mpesa_amount: mpesa_amount || 0,
                    mpesa_p_amount: mpesa_p_amount || 0,
                    equity_amount: equity_amount || 0,
                    till_amount: till_amount || 0,
                    clearedAt: new Date()
                }
            }
        );
        res.json({ message: "Sale cleared successfully" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2b. Get Sales History
app.get('/api/sales', authenticateToken, async (req, res) => {
    try {
        const { date, limit, status } = req.query;
        let query = {};

        if (date) {
            const start = getStartOfDay(date);
            const end = getEndOfDay(date);
            query.createdAt = { $gte: start, $lte: end };
        }

        if (status) {
            query.status = status;
        }

        const rows = await db.sales.find(query).sort({ createdAt: -1 }).limit(parseInt(limit) || 100);
        const mapped = rows.map(r => ({ ...r, id: r._id }));
        res.json(mapped);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. Riders
app.get('/api/riders', authenticateToken, async (req, res) => {
    try {
        const rows = await db.riders.find({ active: 1 });
        const mapped = rows.map(r => ({ ...r, id: r._id }));
        res.json(mapped);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/riders', authenticateToken, async (req, res) => {
    const { name, phone } = req.body;
    try {
        const newRider = await db.riders.insert({ name, phone, active: 1 });
        res.json({ ...newRider, id: newRider._id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/riders/:id', authenticateToken, async (req, res) => {
    const { active } = req.body;
    try {
        // active coming in might be number or string?
        const activeStatus = req.body.active !== undefined ? parseInt(req.body.active) : 1;

        const numUpdated = await db.riders.update(
            { _id: req.params.id },
            { $set: { active: activeStatus } }
        );
        res.json({ message: "Rider updated", changes: numUpdated });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 4. Expenses
app.post('/api/expenses', async (req, res) => {
    const { description, amount } = req.body;
    try {
        const doc = await db.expenses.insert({ description, amount });
        res.json({ id: doc._id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/expenses', async (req, res) => {
    const { date } = req.query;
    const reportDate = date || getTodayDateString();
    const start = getStartOfDay(reportDate);
    const end = getEndOfDay(reportDate);

    try {
        const rows = await db.expenses.find({
            createdAt: { $gte: start, $lte: end }
        });
        const mapped = rows.map(r => ({ ...r, id: r._id }));
        res.json(mapped);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 5. Daily Report Generation
async function generateDailyReport() {
    const todayStr = getTodayDateString();
    const start = getStartOfDay(todayStr);
    const end = getEndOfDay(todayStr);

    try {
        // 1. Fetch Today's Sales
        const todaySales = await db.sales.find({
            createdAt: { $gte: start, $lte: end }
        });

        const reportData = {
            total_sales_cash: 0,
            total_sales_mpesa: 0,
            total_sales_equity: 0,
            total_sales_till: 0,
            total_deliveries: 0,
            total_expenses: 0,
            low_stock: []
        };

        // Aggregation
        todaySales.forEach(sale => {
            reportData.total_sales_cash += (sale.cash_amount || 0);
            reportData.total_sales_mpesa += (sale.mpesa_amount || 0);
            reportData.total_sales_equity += (sale.equity_amount || 0);
            reportData.total_sales_till += (sale.till_amount || 0);
            if (sale.rider_id) { // Assuming rider_id implies a delivery
                reportData.total_deliveries += 1;
            }
        });

        // 2. Fetch Expenses
        const todayExpenses = await db.expenses.find({
            createdAt: { $gte: start, $lte: end }
        });
        todayExpenses.forEach(exp => {
            reportData.total_expenses += (exp.amount || 0);
        });

        // 3. Check Low Stock
        // Need to iterate all products. (Small dataset so fine)
        const allProducts = await db.products.find({});
        reportData.low_stock = allProducts.filter(p => p.stock_qty <= p.stock_alert_level);

        // Simulation Output
        setTimeout(() => {
            console.log("\n--- DAILY REPORT (SIMULATED SMS) ---");
            console.log(`--- DAILY REPORT: ${todayStr} ---`);
            console.log(`Cash: ${reportData.total_sales_cash}`);
            console.log(`M-Pesa: ${reportData.total_sales_mpesa}`);
            console.log(`Equity Paybill: ${reportData.total_sales_equity}`);
            console.log(`Till Number: ${reportData.total_sales_till}`);
            console.log(`Expenses: ${reportData.total_expenses}`);
            console.log(`Deliveries: ${reportData.total_deliveries}`);
            console.log(`Low Stock: ${reportData.low_stock.length} items`);
            if (reportData.low_stock.length > 0) {
                console.log("Low Stock Items:", reportData.low_stock.map(i => `${i.name} (${i.stock_qty})`).join(", "));
            }
            console.log("------------------------------------\n");
        }, 1000);

    } catch (err) {
        console.error("Error generating report:", err);
    }
}

// Manual Report Trigger
app.post('/api/reports/generate', authenticateToken, (req, res) => {
    generateDailyReport();
    res.json({ message: "Report generation triggered." });
});

// New: Today's Stats Endpoint
app.get('/api/reports/today', authenticateToken, async (req, res) => {
    const { date } = req.query;
    const reportDate = date || getTodayDateString();
    const startOfTarget = getStartOfDay(reportDate);
    const endOfTarget = getEndOfDay(reportDate);

    try {
        const resetSetting = await db.settings.findOne({ key: 'daily_report_reset' });
        const resetAt = (reportDate === getTodayDateString() && resetSetting) ? new Date(resetSetting.value) : startOfTarget;

        const createdSales = await db.sales.find({
            createdAt: { $gte: resetAt, $lte: endOfTarget }
        });

        const clearedPreSales = await db.sales.find({
            clearedAt: { $gte: resetAt, $lte: endOfTarget },
            createdAt: { $lt: resetAt }
        });

        const stats = {
            reportDate,
            total: 0,
            cash: 0,
            mpesa: 0,
            mpesa_p: 0,
            equity: 0,
            till: 0,
            pending_total: 0,
            count: createdSales.length,

            // Category Totals (Revenue realized today)
            electronics_retail_total: 0,
            electronics_wholesale_total: 0,
            gas_retail_total: 0,
            gas_wholesale_total: 0,

            gasSizeSummary: {},    // Units sold per size (brand-agnostic)
            gasSummary: {},        // Units sold per brand/size/type
            itemBreakdown: [],
            pendingSales: [],      // New sales from today still pending
            clearedBills: [],      // Bills from previous days cleared today
            prepaidDeposits: []    // Partial payments made today on new pending sales
        };

        const itemBreakdownMap = {};

        const processSale = (sale, isLegacyClear = false) => {
            const saleTotal = (sale.total_amount || 0);

            if (!isLegacyClear) {
                if (sale.status === 'Paid') {
                    stats.total += saleTotal;
                } else {
                    const paidToday = (sale.cash_amount || 0) + (sale.mpesa_amount || 0) + (sale.mpesa_p_amount || 0) + (sale.equity_amount || 0) + (sale.till_amount || 0);
                    stats.pending_total += (saleTotal - paidToday);
                    stats.pendingSales.push({
                        customer_name: sale.customer_name || 'Unknown',
                        amount: saleTotal,
                        paid: paidToday,
                        time: sale.createdAt
                    });

                    if (paidToday > 0) {
                        stats.prepaidDeposits.push({
                            customer_name: sale.customer_name || 'Unknown',
                            amount: paidToday,
                            time: sale.createdAt,
                            items: sale.items?.map(i => i.name).join(', ')
                        });
                    }
                }
            } else {
                stats.total += saleTotal;
                stats.clearedBills.push({
                    customer_name: sale.customer_name || 'Unknown',
                    amount: saleTotal,
                    createdDate: sale.createdAt,
                    clearedDate: sale.clearedAt
                });
            }
            stats.cash += (sale.cash_amount || 0);
            stats.mpesa += (sale.mpesa_amount || 0);
            stats.mpesa_p += (sale.mpesa_p_amount || 0);
            stats.equity += (sale.equity_amount || 0);
            stats.till += (sale.till_amount || 0);

            // Item Categorization (Only for Paid items or portions)
            // For simplicity, if a sale is PAID today (new or legacy), we count items in today's "moved" stats.
            if (sale.status === 'Paid') {
                if (sale.items && sale.items.length > 0) {
                    const theoreticalTotal = sale.items.reduce((sum, item) => sum + (item.subtotal || (item.price * item.quantity) || 0), 0);
                    const ratio = theoreticalTotal !== 0 ? (saleTotal / theoreticalTotal) : 0;

                    sale.items.forEach(item => {
                        const itemRevenue = (item.subtotal || (item.price * item.quantity) || 0) * ratio;

                        if (item.category === 'Electronics') {
                            if (sale.sale_type === 'Wholesale') {
                                stats.electronics_wholesale_total += itemRevenue;
                            } else {
                                stats.electronics_retail_total += itemRevenue;
                            }
                        } else if (item.category === 'Gas') {
                            if (sale.sale_type === 'Wholesale') {
                                stats.gas_wholesale_total += itemRevenue;
                            } else {
                                stats.gas_retail_total += itemRevenue;
                            }
                            const gasKey = `${item.name}${item.size ? ` ${item.size}` : ''}|${sale.sale_type}`;
                            stats.gasSummary[gasKey] = (stats.gasSummary[gasKey] || 0) + (item.quantity || 0);

                            if (item.size) {
                                stats.gasSizeSummary[item.size] = (stats.gasSizeSummary[item.size] || 0) + (item.quantity || 0);
                            }
                        }

                        const key = `${item.name}-${item.category}-${sale.sale_type}`;
                        if (!itemBreakdownMap[key]) {
                            itemBreakdownMap[key] = {
                                name: item.name,
                                quantity: 0,
                                total: 0,
                                category: item.category,
                                sale_context: sale.sale_type
                            };
                        }
                        itemBreakdownMap[key].quantity += item.quantity;
                        itemBreakdownMap[key].total += itemRevenue;
                    });
                }
            }
        };

        createdSales.forEach(s => processSale(s, false));
        clearedPreSales.forEach(s => processSale(s, true));

        res.json({
            ...stats,
            itemBreakdown: Object.values(itemBreakdownMap),
            gasSizeSummary: Object.entries(stats.gasSizeSummary).map(([size, units]) => ({ size, units })),
            gasSummary: Object.entries(stats.gasSummary).map(([key, units]) => {
                const [size, type] = key.split('|');
                return { size, type, units };
            })
        });

    } catch (err) {
        console.error("Error in /api/reports/today:", err);
        res.status(500).json({ error: err.message });
    }
});


app.post('/api/reports/reset', authenticateToken, async (req, res) => {
    try {
        const now = new Date().toISOString();
        await db.settings.update({ key: 'daily_report_reset' }, { $set: { value: now } }, { upsert: true });
        res.json({ message: "Daily report reset successfully", resetAt: now });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Health Check Endpoint
app.get('/api/health', async (req, res) => {
    try {
        const salesCount = await db.sales.count({});
        const productsCount = await db.products.count({});
        res.json({ status: 'ok', sales: salesCount, products: productsCount, uptime: process.uptime() });
    } catch (err) {
        res.status(500).json({ status: 'error', error: err.message });
    }
});

// --- NEW REPORT ENDPOINTS ---

// Gas Cylinder Sales Report (Monthly)
app.get('/api/reports/gas-cylinders', authenticateToken, async (req, res) => {
    try {
        const { month } = req.query; // Expected: YYYY-MM
        if (!month || !/^\d{4}-\d{2}$/.test(month)) {
            return res.status(400).json({ error: 'Provide month in YYYY-MM format' });
        }

        const [year, mon] = month.split('-').map(Number);
        const start = new Date(year, mon - 1, 1, 0, 0, 0, 0);
        const end = new Date(year, mon, 0, 23, 59, 59, 999); // Last day of month

        const sales = await db.sales.find({
            createdAt: { $gte: start, $lte: end },
            status: { $in: ['Paid', 'Pending'] }
        });

        // Aggregate gas cylinder sales
        const gasSummary = {};
        let grandTotalQty = 0;
        let grandTotalRevenue = 0;

        sales.forEach(sale => {
            if (!sale.items) return;
            sale.items.forEach(item => {
                if (item.category !== 'Gas') return;
                const key = item.name + (item.size ? ` (${item.size})` : '');
                if (!gasSummary[key]) {
                    gasSummary[key] = { name: item.name, size: item.size || '', quantity: 0, revenue: 0 };
                }
                gasSummary[key].quantity += (item.quantity || 0);
                gasSummary[key].revenue += (item.subtotal || (item.price * item.quantity) || 0);
                grandTotalQty += (item.quantity || 0);
                grandTotalRevenue += (item.subtotal || (item.price * item.quantity) || 0);
            });
        });

        res.json({
            month,
            items: Object.values(gasSummary).sort((a, b) => b.quantity - a.quantity),
            totalQuantity: grandTotalQty,
            totalRevenue: grandTotalRevenue
        });
    } catch (err) {
        console.error('[REPORT ERROR] Gas Cylinders:', err);
        res.status(500).json({ error: err.message });
    }
});

// Electronics Sales Report (Monthly)
app.get('/api/reports/electronics', authenticateToken, async (req, res) => {
    try {
        const { month } = req.query; // Expected: YYYY-MM
        if (!month || !/^\d{4}-\d{2}$/.test(month)) {
            return res.status(400).json({ error: 'Provide month in YYYY-MM format' });
        }

        const [year, mon] = month.split('-').map(Number);
        const start = new Date(year, mon - 1, 1, 0, 0, 0, 0);
        const end = new Date(year, mon, 0, 23, 59, 59, 999);

        const sales = await db.sales.find({
            createdAt: { $gte: start, $lte: end },
            status: { $in: ['Paid', 'Pending'] }
        });

        // Aggregate electronics sales
        const electronicsSummary = {};
        let grandTotalQty = 0;
        let grandTotalRevenue = 0;

        sales.forEach(sale => {
            if (!sale.items) return;
            sale.items.forEach(item => {
                if (item.category !== 'Electronics') return;
                const key = item.name;
                if (!electronicsSummary[key]) {
                    electronicsSummary[key] = { name: item.name, quantity: 0, revenue: 0 };
                }
                electronicsSummary[key].quantity += (item.quantity || 0);
                electronicsSummary[key].revenue += (item.subtotal || (item.price * item.quantity) || 0);
                grandTotalQty += (item.quantity || 0);
                grandTotalRevenue += (item.subtotal || (item.price * item.quantity) || 0);
            });
        });

        res.json({
            month,
            items: Object.values(electronicsSummary).sort((a, b) => b.revenue - a.revenue),
            totalQuantity: grandTotalQty,
            totalRevenue: grandTotalRevenue
        });
    } catch (err) {
        console.error('[REPORT ERROR] Electronics:', err);
        res.status(500).json({ error: err.message });
    }
});

// Full Monthly Report (Categories + Items)
app.get('/api/reports/monthly', authenticateToken, async (req, res) => {
    try {
        const { month } = req.query; // Expected: YYYY-MM
        if (!month || !/^\d{4}-\d{2}$/.test(month)) {
            return res.status(400).json({ error: 'Provide month in YYYY-MM format' });
        }

        const [year, mon] = month.split('-').map(Number);
        const start = new Date(year, mon - 1, 1, 0, 0, 0, 0);
        const end = new Date(year, mon, 0, 23, 59, 59, 999);

        const sales = await db.sales.find({
            createdAt: { $gte: start, $lte: end }
        });

        const report = {
            monthName: new Date(year, mon - 1).toLocaleString('default', { month: 'long', year: 'numeric' }),
            totalRevenue: 0,
            gasRevenue: 0,
            gasRetailRevenue: 0,
            gasWholesaleRevenue: 0,
            electronicsRevenue: 0,
            gasCylindersRetail: {},
            gasCylindersWholesale: {},
            electronics: {},
            extensions: {},
            woofers: {}
        };

        sales.forEach(sale => {
            // Only count Paid or Pending (if they represent a commitment/sale)
            // But usually realized revenue is what matters. 
            // In POS systems, all sales records usually count.
            const saleTotal = sale.total_amount || 0;
            
            if (sale.items) {
                sale.items.forEach(item => {
                    const itemSubtotal = item.subtotal || (item.price * item.quantity) || 0;
                    
                    if (item.category === 'Gas') {
                        report.gasRevenue += itemSubtotal;
                        const key = `${item.name}${item.size ? ` (${item.size})` : ''}`;
                        if (sale.sale_type === 'Wholesale') {
                            report.gasWholesaleRevenue += itemSubtotal;
                            report.gasCylindersWholesale[key] = (report.gasCylindersWholesale[key] || 0) + (item.quantity || 0);
                        } else {
                            report.gasRetailRevenue += itemSubtotal;
                            report.gasCylindersRetail[key] = (report.gasCylindersRetail[key] || 0) + (item.quantity || 0);
                        }
                    } else if (item.category === 'Electronics') {
                        report.electronicsRevenue += itemSubtotal;
                        const nameLower = item.name.toLowerCase();
                        if (nameLower.includes('tv')) {
                            const key = item.name;
                            report.electronics[key] = (report.electronics[key] || 0) + (item.quantity || 0);
                        } else if (nameLower.includes('extension') || nameLower.includes('power king') || nameLower.includes('horse')) {
                            const key = item.name;
                            report.extensions[key] = (report.extensions[key] || 0) + (item.quantity || 0);
                        } else if (nameLower.includes('woofer')) {
                            const key = item.name;
                            report.woofers[key] = (report.woofers[key] || 0) + (item.quantity || 0);
                        }
                    }
                });
            }
        });

        report.totalRevenue = report.gasRevenue + report.electronicsRevenue;

        res.json(report);
    } catch (err) {
        console.error('[REPORT ERROR] Monthly:', err);
        res.status(500).json({ error: err.message });
    }
});

// Scheduler
cron.schedule('45 20 * * *', () => {
    console.log("Running scheduled daily report...");
    generateDailyReport();
});

// Global Error Handlers
process.on('uncaughtException', (err) => {
    console.error('CRITICAL: Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('CRITICAL: Unhandled Rejection at:', promise, 'reason:', reason);
});

// Export Start Function
function startServer(portOverride) {
    const finalPort = portOverride || PORT;
    app.listen(finalPort, () => {
        console.log(`Server running on port ${finalPort}`);
    });
}

module.exports = { startServer };

if (require.main === module) {
    startServer();
}
