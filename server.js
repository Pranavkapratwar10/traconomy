const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(__dirname));

// Initialize SQLite database with error handling
let db;
let storageDb;

function initializeDatabase() {
    return new Promise((resolve, reject) => {
        // Initialize user database
        db = new sqlite3.Database('./user_info.db', (err) => {
            if (err) {
                console.error('Error opening user database:', err);
                reject(err);
            } else {
                console.log('Connected to SQLite database: user_info.db');
                
                // Create users table with all required fields
                db.run(`CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    fullname TEXT NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    password TEXT NOT NULL,
                    mobile TEXT NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )`, (err) => {
                    if (err) {
                        console.error('Error creating users table:', err);
                        reject(err);
                    } else {
                        console.log('Users table ready');
                        
                        // Add new columns if they don't exist
                        db.run(`ALTER TABLE users ADD COLUMN theme TEXT DEFAULT 'light'`, (err) => {
                            if (err && !err.message.includes('duplicate column')) {
                                console.error('Error adding theme column:', err);
                            }
                        });
                        
                        db.run(`ALTER TABLE users ADD COLUMN currency TEXT DEFAULT 'USD'`, (err) => {
                            if (err && !err.message.includes('duplicate column')) {
                                console.error('Error adding currency column:', err);
                            }
                        });
                        
                        db.run(`ALTER TABLE users ADD COLUMN currency_symbol TEXT DEFAULT '$'`, (err) => {
                            if (err && !err.message.includes('duplicate column')) {
                                console.error('Error adding currency_symbol column:', err);
                            }
                        });
                        
                        // Initialize storage database for transactions
                        initializeStorageDatabase().then(resolve).catch(reject);
                    }
                });
            }
        });
    });
}

function initializeStorageDatabase() {
    return new Promise((resolve, reject) => {
        storageDb = new sqlite3.Database('./storage.db', (err) => {
            if (err) {
                console.error('Error opening storage database:', err);
                reject(err);
            } else {
                console.log('Connected to SQLite database: storage.db');
                
                // Create transactions table
                storageDb.run(`CREATE TABLE IF NOT EXISTS transactions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    type TEXT NOT NULL CHECK(type IN ('saving', 'expense')),
                    amount DECIMAL(10,2) NOT NULL,
                    category TEXT NOT NULL,
                    description TEXT,
                    datetime DATETIME NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users (id)
                )`, (err) => {
                    if (err) {
                        console.error('Error creating transactions table:', err);
                        reject(err);
                    } else {
                        console.log('Transactions table ready');
                        
                        // Create custom categories table
                        storageDb.run(`CREATE TABLE IF NOT EXISTS custom_categories (
                            id INTEGER PRIMARY KEY AUTOINCREMENT,
                            user_id INTEGER NOT NULL,
                            type TEXT NOT NULL CHECK(type IN ('saving', 'expense')),
                            name TEXT NOT NULL,
                            icon TEXT NOT NULL,
                            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                            FOREIGN KEY (user_id) REFERENCES users (id)
                        )`, (err) => {
                            if (err) {
                                console.error('Error creating custom_categories table:', err);
                                reject(err);
                            } else {
                                console.log('Custom categories table ready');
                                
                                // Create deleted default categories table
                                storageDb.run(`CREATE TABLE IF NOT EXISTS deleted_default_categories (
                                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                                    user_id INTEGER NOT NULL,
                                    type TEXT NOT NULL CHECK(type IN ('saving', 'expense')),
                                    name TEXT NOT NULL,
                                    icon TEXT NOT NULL,
                                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                                    FOREIGN KEY (user_id) REFERENCES users (id),
                                    UNIQUE(user_id, type, name)
                                )`, (err) => {
                                    if (err) {
                                        console.error('Error creating deleted_default_categories table:', err);
                                        reject(err);
                                    } else {
                                        console.log('Deleted default categories table ready');
                                        
                                        // Create goals table
                                        storageDb.run(`CREATE TABLE IF NOT EXISTS goals (
                                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                                    user_id INTEGER NOT NULL,
                                    title TEXT NOT NULL,
                                    category TEXT,
                                    target_amount DECIMAL(10,2) NOT NULL,
                                    current_amount DECIMAL(10,2) DEFAULT 0,
                                    start_date DATE NOT NULL,
                                    end_date DATE NOT NULL,
                                    status TEXT DEFAULT 'active' CHECK(status IN ('active', 'completed', 'cancelled')),
                                    completed_at DATETIME,
                                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                                    FOREIGN KEY (user_id) REFERENCES users (id)
                                )`, (err) => {
                                    if (err) {
                                        console.error('Error creating goals table:', err);
                                        reject(err);
                                    } else {
                                        console.log('Goals table ready');
                                        
                                        // Add category column if it doesn't exist (for existing databases)
                                        storageDb.run(`ALTER TABLE goals ADD COLUMN category TEXT`, (err) => {
                                            if (err && !err.message.includes('duplicate column')) {
                                                console.error('Error adding category column:', err);
                                            } else {
                                                console.log('Goals table category column ready');
                                            }
                                            
                                            // Create reminders table
                                            storageDb.run(`CREATE TABLE IF NOT EXISTS reminders (
                                                id INTEGER PRIMARY KEY AUTOINCREMENT,
                                                user_id INTEGER NOT NULL,
                                                title TEXT NOT NULL,
                                                note TEXT,
                                                reminder_date DATE NOT NULL,
                                                reminder_time TIME,
                                                category TEXT DEFAULT 'other',
                                                priority TEXT DEFAULT 'medium' CHECK(priority IN ('low', 'medium', 'high')),
                                                completed INTEGER DEFAULT 0,
                                                notified INTEGER DEFAULT 0,
                                                completed_at DATETIME,
                                                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                                                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                                                FOREIGN KEY (user_id) REFERENCES users (id)
                                            )`, (err) => {
                                                if (err) {
                                                    console.error('Error creating reminders table:', err);
                                                    reject(err);
                                                } else {
                                                    console.log('Reminders table ready');
                                                    
                                                    // Create monthly summaries table
                                                    storageDb.run(`CREATE TABLE IF NOT EXISTS monthly_summaries (
                                                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                                                        user_id INTEGER NOT NULL,
                                                        year INTEGER NOT NULL,
                                                        month INTEGER NOT NULL,
                                                        total_savings DECIMAL(10,2) DEFAULT 0,
                                                        total_expenses DECIMAL(10,2) DEFAULT 0,
                                                        net_balance DECIMAL(10,2) DEFAULT 0,
                                                        transaction_count INTEGER DEFAULT 0,
                                                        last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
                                                        FOREIGN KEY (user_id) REFERENCES users (id),
                                                        UNIQUE(user_id, year, month)
                                                    )`, (err) => {
                                                        if (err) {
                                                            console.error('Error creating monthly_summaries table:', err);
                                                            reject(err);
                                                        } else {
                                                            console.log('Monthly summaries table ready');
                                                            resolve();
                                                        }
                                                    });
                                                }
                                            });
                                        });
                                    }
                                });
                                    }
                                });
                            }
                        });
                    }
                });
            }
        });
    });
}

// Initialize database on startup
initializeDatabase().catch(err => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
});

// API Routes
app.post('/api/init-db', (req, res) => {
    res.json({ success: true, message: 'Database already initialized' });
});

app.post('/api/register', (req, res) => {
    const { fullname, email, password, mobile } = req.body;
    
    // Validation
    if (!fullname || !email || !password || !mobile) {
        return res.status(400).json({ error: 'All fields are required' });
    }
    
    // Email validation (Gmail only)
    if (!email.endsWith('@gmail.com')) {
        return res.status(400).json({ error: 'Please use a Gmail address' });
    }
    
    // Password validation
    if (password.length < 8 || 
        !/[A-Z]/.test(password) || 
        !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        return res.status(400).json({ error: 'Password does not meet requirements' });
    }
    
    // Mobile validation
    if (!/^[0-9]{10}$/.test(mobile)) {
        return res.status(400).json({ error: 'Mobile number must be 10 digits' });
    }
    
    // Insert user into database
    const stmt = db.prepare(`INSERT INTO users (fullname, email, password, mobile) VALUES (?, ?, ?, ?)`);
    
    stmt.run([fullname, email, password, mobile], function(err) {
        if (err) {
            if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
                res.status(400).json({ error: 'Email already registered' });
            } else {
                console.error('Database error:', err);
                res.status(500).json({ error: 'Registration failed. Please try again.' });
            }
        } else {
            res.json({ 
                success: true, 
                message: 'Registration successful',
                userId: this.lastID 
            });
        }
    });
    
    stmt.finalize();
});

// Sign in endpoint
app.post('/api/signin', (req, res) => {
    const { email, password } = req.body;
    
    // Validation
    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }
    
    // Check for admin credentials
    if (email === 'pranavkapratwar106@gmail.com' && password === 'pranav*345') {
        return res.json({
            success: true,
            isAdmin: true,
            message: 'Admin login successful'
        });
    }
    
    // Find user by email and password
    db.get('SELECT * FROM users WHERE email = ? AND password = ?', 
        [email, password], (err, row) => {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Sign in failed. Please try again.' });
            return;
        }
        
        if (!row) {
            res.status(401).json({ error: 'Invalid email or password' });
            return;
        }
        
        // Ensure default values for new columns
        const userData = {
            id: row.id,
            fullname: row.fullname,
            email: row.email,
            mobile: row.mobile,
            theme: row.theme || 'light',
            currency: row.currency || 'USD',
            currency_symbol: row.currency_symbol || '$',
            created_at: row.created_at
        };
        
        res.json({ 
            success: true, 
            message: 'Sign in successful',
            user: userData
        });
    });
});

// Get user by ID (for welcome page)
app.get('/api/user/:id', (req, res) => {
    const userId = req.params.id;
    
    db.get('SELECT * FROM users WHERE id = ?', [userId], (err, row) => {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Failed to fetch user data' });
            return;
        }
        
        if (!row) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        
        // Ensure default values for new columns
        const userData = {
            id: row.id,
            fullname: row.fullname,
            email: row.email,
            mobile: row.mobile,
            theme: row.theme || 'light',
            currency: row.currency || 'USD',
            currency_symbol: row.currency_symbol || '$',
            created_at: row.created_at
        };
        
        res.json(userData);
    });
});

// Update user settings
app.put('/api/user/:id/settings', (req, res) => {
    const userId = req.params.id;
    const { theme, currency, currency_symbol } = req.body;
    
    // Validation
    if (!theme || !currency || !currency_symbol) {
        return res.status(400).json({ error: 'Theme, currency, and currency symbol are required' });
    }
    
    if (!['light', 'dark'].includes(theme)) {
        return res.status(400).json({ error: 'Theme must be light or dark' });
    }
    
    // Update user settings
    db.run('UPDATE users SET theme = ?, currency = ?, currency_symbol = ? WHERE id = ?', 
        [theme, currency, currency_symbol, userId], function(err) {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Failed to update settings' });
            return;
        }
        
        if (this.changes === 0) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        
        res.json({ 
            success: true, 
            message: 'Settings updated successfully',
            settings: { theme, currency, currency_symbol }
        });
    });
});

// Serve welcome page
app.get('/welcome', (req, res) => {
    res.sendFile(path.join(__dirname, 'welcome.html'));
});

// Serve reports page
app.get('/reports', (req, res) => {
    res.sendFile(path.join(__dirname, 'reports.html'));
});

// Serve analytics page
app.get('/analytics', (req, res) => {
    res.sendFile(path.join(__dirname, 'analytics.html'));
});

// Serve reminders page
app.get('/reminders', (req, res) => {
    res.sendFile(path.join(__dirname, 'reminders.html'));
});

// Serve my-reminders page (NEW)
app.get('/my-reminders', (req, res) => {
    res.sendFile(path.join(__dirname, 'my-reminders.html'));
});

// Serve goals page
app.get('/goals', (req, res) => {
    res.sendFile(path.join(__dirname, 'goals.html'));
});

// Serve tools page
app.get('/tools', (req, res) => {
    res.sendFile(path.join(__dirname, 'tools.html'));
});

// Add transaction
app.post('/api/transactions', (req, res) => {
    console.log('Received transaction request:', req.body);
    
    const { userId, type, amount, category, description, datetime } = req.body;
    
    // Validation
    if (!userId || !type || !amount || !category || !datetime) {
        console.log('Validation failed: missing fields');
        return res.status(400).json({ error: 'All required fields must be provided' });
    }
    
    if (!['saving', 'expense'].includes(type)) {
        console.log('Validation failed: invalid type');
        return res.status(400).json({ error: 'Transaction type must be saving or expense' });
    }
    
    if (amount <= 0) {
        console.log('Validation failed: invalid amount');
        return res.status(400).json({ error: 'Amount must be greater than 0' });
    }
    
    console.log('Validation passed, inserting transaction...');
    
    // Insert transaction into storage database
    const stmt = storageDb.prepare(`INSERT INTO transactions (user_id, type, amount, category, description, datetime) VALUES (?, ?, ?, ?, ?, ?)`);
    
    stmt.run([userId, type, amount, category, description || '', datetime], function(err) {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Failed to add transaction. Please try again.' });
        } else {
            console.log('Transaction added successfully, ID:', this.lastID);
            
            // If it's a savings transaction, check for matching goals and auto-update
            if (type === 'saving') {
                console.log(`🎯 Checking for goals with category: "${category}"`);
                storageDb.all(
                    'SELECT * FROM goals WHERE user_id = ? AND category = ? AND status = "active"',
                    [userId, category],
                    (err, goals) => {
                        if (err) {
                            console.error('Error fetching goals:', err);
                        } else if (goals && goals.length > 0) {
                            console.log(`✅ Found ${goals.length} matching goal(s):`, goals.map(g => g.title));
                            // Update all matching active goals
                            goals.forEach(goal => {
                                const newAmount = parseFloat(goal.current_amount) + parseFloat(amount);
                                const isCompleted = newAmount >= parseFloat(goal.target_amount);
                                
                                const updateQuery = isCompleted 
                                    ? 'UPDATE goals SET current_amount = ?, status = ?, completed_at = CURRENT_TIMESTAMP WHERE id = ?'
                                    : 'UPDATE goals SET current_amount = ? WHERE id = ?';
                                
                                const params = isCompleted 
                                    ? [newAmount, 'completed', goal.id]
                                    : [newAmount, goal.id];
                                
                                storageDb.run(updateQuery, params, function(err) {
                                    if (err) {
                                        console.error(`Error updating goal ${goal.id}:`, err);
                                    } else {
                                        console.log(`✅ Updated goal "${goal.title}": ${goal.current_amount} → ${newAmount}`);
                                        if (isCompleted) {
                                            console.log(`🎉 Goal "${goal.title}" COMPLETED!`);
                                            // Send email notification for completed goal
                                            db.get('SELECT email, fullname FROM users WHERE id = ?', [userId], (err, user) => {
                                                if (!err && user) {
                                                    sendGoalCompletionEmail(user.email, user.fullname, goal.title, goal.target_amount);
                                                }
                                            });
                                        }
                                    }
                                });
                            });
                        } else {
                            console.log(`ℹ️ No active goals found for category: "${category}"`);
                        }
                    }
                );
            }
            
            res.json({ 
                success: true, 
                message: 'Transaction added successfully',
                transactionId: this.lastID 
            });
        }
    });
    
    stmt.finalize();
});

// Get user transactions
app.get('/api/transactions/:userId', (req, res) => {
    const userId = req.params.userId;
    
    storageDb.all('SELECT * FROM transactions WHERE user_id = ? ORDER BY datetime DESC, created_at DESC', [userId], (err, rows) => {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Failed to fetch transactions' });
            return;
        }
        res.json({ transactions: rows });
    });
});

// Get user transaction summary
app.get('/api/transactions/:userId/summary', (req, res) => {
    const userId = req.params.userId;
    
    storageDb.all(`
        SELECT 
            type,
            SUM(amount) as total,
            COUNT(*) as count
        FROM transactions 
        WHERE user_id = ? 
        GROUP BY type
    `, [userId], (err, rows) => {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Failed to fetch transaction summary' });
            return;
        }
        
        const summary = {
            saving: 0,
            expense: 0,
            savingCount: 0,
            expenseCount: 0
        };
        
        rows.forEach(row => {
            if (row.type === 'saving') {
                summary.saving = row.total;
                summary.savingCount = row.count;
            } else if (row.type === 'expense') {
                summary.expense = row.total;
                summary.expenseCount = row.count;
            }
        });
        
        summary.balance = summary.saving - summary.expense;
        
        res.json(summary);
    });
});

// Get user monthly transaction summary (current month only)
app.get('/api/transactions/:userId/monthly-summary', (req, res) => {
    const userId = req.params.userId;
    
    // Get first and last day of current month
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    
    const firstDayStr = firstDay.toISOString();
    const lastDayStr = lastDay.toISOString();
    
    console.log(`📊 Fetching monthly summary for user ${userId}`);
    console.log(`   Period: ${firstDayStr} to ${lastDayStr}`);
    
    // Get transactions for current month
    storageDb.all(`
        SELECT 
            type,
            SUM(amount) as total,
            COUNT(*) as count
        FROM transactions 
        WHERE user_id = ? 
        AND datetime >= ? 
        AND datetime <= ?
        GROUP BY type
    `, [userId, firstDayStr, lastDayStr], (err, rows) => {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Failed to fetch monthly summary' });
            return;
        }
        
        const summary = {
            totalSavings: 0,
            totalExpenses: 0,
            savingCount: 0,
            expenseCount: 0,
            goalsAchieved: 0,
            month: now.toLocaleString('default', { month: 'long', year: 'numeric' })
        };
        
        rows.forEach(row => {
            if (row.type === 'saving') {
                summary.totalSavings = row.total;
                summary.savingCount = row.count;
            } else if (row.type === 'expense') {
                summary.totalExpenses = row.total;
                summary.expenseCount = row.count;
            }
        });
        
        // Get goals completed this month
        storageDb.get(`
            SELECT COUNT(*) as count
            FROM goals 
            WHERE user_id = ? 
            AND status = 'completed'
            AND completed_at >= ? 
            AND completed_at <= ?
        `, [userId, firstDayStr, lastDayStr], (err, goalRow) => {
            if (!err && goalRow) {
                summary.goalsAchieved = goalRow.count;
            }
            
            console.log(`✅ Monthly summary:`, summary);
            res.json(summary);
        });
    });
});

// Update a transaction
app.put('/api/transactions/:id', (req, res) => {
    const transactionId = req.params.id;
    const { type, amount, category, description, datetime } = req.body;
    
    // Validate required fields
    if (!type || !amount || !category || !datetime) {
        return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Validate amount
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
        return res.status(400).json({ error: 'Invalid amount' });
    }
    
    // Validate type
    if (!['saving', 'expense'].includes(type)) {
        return res.status(400).json({ error: 'Invalid transaction type' });
    }
    
    const query = `
        UPDATE transactions 
        SET type = ?, amount = ?, category = ?, description = ?, datetime = ?
        WHERE id = ?
    `;
    
    storageDb.run(query, [type, numAmount, category, description || '', datetime, transactionId], function(err) {
        if (err) {
            console.error('Error updating transaction:', err);
            res.status(500).json({ error: 'Failed to update transaction' });
        } else if (this.changes === 0) {
            res.status(404).json({ error: 'Transaction not found' });
        } else {
            console.log('Transaction updated successfully, ID:', transactionId);
            res.json({ 
                success: true, 
                message: 'Transaction updated successfully',
                transactionId: transactionId
            });
        }
    });
});

// Delete a transaction
app.delete('/api/transactions/:id', (req, res) => {
    const transactionId = req.params.id;
    
    storageDb.run('DELETE FROM transactions WHERE id = ?', [transactionId], function(err) {
        if (err) {
            console.error('Error deleting transaction:', err);
            res.status(500).json({ error: 'Failed to delete transaction' });
        } else if (this.changes === 0) {
            res.status(404).json({ error: 'Transaction not found' });
        } else {
            console.log('Transaction deleted successfully, ID:', transactionId);
            res.json({ 
                success: true, 
                message: 'Transaction deleted successfully',
                transactionId: transactionId
            });
        }
    });
});

// Add custom category
app.post('/api/categories', (req, res) => {
    const { userId, type, name, icon } = req.body;
    
    // Validation
    if (!userId || !type || !name || !icon) {
        return res.status(400).json({ error: 'All fields are required' });
    }
    
    if (!['saving', 'expense'].includes(type)) {
        return res.status(400).json({ error: 'Type must be saving or expense' });
    }
    
    if (name.length > 30) {
        return res.status(400).json({ error: 'Category name must be 30 characters or less' });
    }
    
    if (icon.length > 2) {
        return res.status(400).json({ error: 'Icon must be 2 characters or less' });
    }
    
    // Check if category name already exists for this user and type
    storageDb.get('SELECT id FROM custom_categories WHERE user_id = ? AND type = ? AND name = ?', 
        [userId, type, name], (err, row) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: 'Database error' });
        }
        
        if (row) {
            return res.status(400).json({ error: 'Category name already exists' });
        }
        
        // Insert new category
        const stmt = storageDb.prepare(`INSERT INTO custom_categories (user_id, type, name, icon) VALUES (?, ?, ?, ?)`);
        
        stmt.run([userId, type, name, icon], function(err) {
            if (err) {
                console.error('Database error:', err);
                res.status(500).json({ error: 'Failed to add category' });
            } else {
                res.json({ 
                    success: true, 
                    message: 'Category added successfully',
                    categoryId: this.lastID 
                });
            }
        });
        
        stmt.finalize();
    });
});

// Get user's custom categories
app.get('/api/categories/:userId', (req, res) => {
    const userId = req.params.userId;
    
    storageDb.all('SELECT * FROM custom_categories WHERE user_id = ? ORDER BY type, name', [userId], (err, rows) => {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Failed to fetch categories' });
            return;
        }
        
        // Group categories by type
        const categories = {
            saving: [],
            expense: []
        };
        
        rows.forEach(row => {
            categories[row.type].push({
                id: row.id,
                name: row.name,
                icon: row.icon,
                created_at: row.created_at
            });
        });
        
        res.json({ categories });
    });
});

// Delete custom category
app.delete('/api/categories/:categoryId', (req, res) => {
    const categoryId = req.params.categoryId;
    
    // Check if category exists and get user_id for security
    storageDb.get('SELECT user_id FROM custom_categories WHERE id = ?', [categoryId], (err, row) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: 'Database error' });
        }
        
        if (!row) {
            return res.status(404).json({ error: 'Category not found' });
        }
        
        // Delete the category
        storageDb.run('DELETE FROM custom_categories WHERE id = ?', [categoryId], function(err) {
            if (err) {
                console.error('Database error:', err);
                res.status(500).json({ error: 'Failed to delete category' });
            } else {
                res.json({ 
                    success: true, 
                    message: 'Category deleted successfully' 
                });
            }
        });
    });
});

// Delete/hide default category for user
app.post('/api/categories/delete-default', (req, res) => {
    const { userId, type, name, icon } = req.body;
    
    if (!userId || !type || !name || !icon) {
        return res.status(400).json({ error: 'All fields are required' });
    }
    
    // Check if already deleted
    storageDb.get('SELECT id FROM deleted_default_categories WHERE user_id = ? AND type = ? AND name = ?',
        [userId, type, name], (err, row) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: 'Database error' });
        }
        
        if (row) {
            return res.status(400).json({ error: 'Category already hidden' });
        }
        
        // Add to deleted defaults
        storageDb.run('INSERT INTO deleted_default_categories (user_id, type, name, icon) VALUES (?, ?, ?, ?)',
            [userId, type, name, icon], function(err) {
            if (err) {
                console.error('Database error:', err);
                res.status(500).json({ error: 'Failed to hide category' });
            } else {
                res.json({ 
                    success: true, 
                    message: 'Category hidden successfully' 
                });
            }
        });
    });
});

// Get user's deleted default categories
app.get('/api/categories/:userId/deleted-defaults', (req, res) => {
    const userId = req.params.userId;
    
    storageDb.all('SELECT * FROM deleted_default_categories WHERE user_id = ?', [userId], (err, rows) => {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Failed to fetch deleted defaults' });
            return;
        }
        
        const deletedDefaults = {
            saving: [],
            expense: []
        };
        
        rows.forEach(row => {
            deletedDefaults[row.type].push({
                name: row.name,
                icon: row.icon
            });
        });
        
        res.json({ deletedDefaults });
    });
});

// Get all users (for testing)
app.get('/api/users', (req, res) => {
    db.all('SELECT id, fullname, email, mobile, created_at FROM users', [], (err, rows) => {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Failed to fetch users' });
            return;
        }
        res.json({ users: rows });
    });
});

// Serve main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\nShutting down gracefully...');
    
    const closePromises = [];
    
    if (db) {
        closePromises.push(new Promise((resolve) => {
            db.close((err) => {
                if (err) {
                    console.error('Error closing user database:', err);
                } else {
                    console.log('User database connection closed');
                }
                resolve();
            });
        }));
    }
    
    if (storageDb) {
        closePromises.push(new Promise((resolve) => {
            storageDb.close((err) => {
                if (err) {
                    console.error('Error closing storage database:', err);
                } else {
                    console.log('Storage database connection closed');
                }
                resolve();
            });
        }));
    }
    
    Promise.all(closePromises).then(() => {
        process.exit(0);
    });
});

// Financial Health Calendar endpoint
app.get('/api/financial-health/:userId/:year', async (req, res) => {
    try {
        const { userId, year } = req.params;
        
        // Query to get monthly financial summary from transactions
        const query = `
            SELECT 
                strftime('%m', datetime) as month,
                SUM(CASE WHEN type = 'saving' THEN amount ELSE 0 END) as savings,
                SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expenses,
                COUNT(*) as transaction_count
            FROM transactions 
            WHERE user_id = ? AND strftime('%Y', datetime) = ?
            GROUP BY strftime('%Y-%m', datetime)
            ORDER BY month
        `;
        
        storageDb.all(query, [userId, year], (err, rows) => {
            if (err) {
                console.error('Database error:', err);
                return res.status(500).json({ error: 'Database error' });
            }
            
            // Process the data and update monthly_summaries table
            const monthlyData = {};
            
            rows.forEach(row => {
                const monthNum = parseInt(row.month);
                const savings = parseFloat(row.savings) || 0;
                const expenses = parseFloat(row.expenses) || 0;
                const netBalance = savings - expenses;
                const transactionCount = row.transaction_count || 0;
                
                // Store/update in monthly_summaries table
                storageDb.run(`
                    INSERT OR REPLACE INTO monthly_summaries 
                    (user_id, year, month, total_savings, total_expenses, net_balance, transaction_count, last_updated)
                    VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                `, [userId, year, monthNum, savings, expenses, netBalance, transactionCount], (err) => {
                    if (err) {
                        console.error('Error updating monthly summary:', err);
                    }
                });
                
                monthlyData[monthNum] = {
                    month: new Date(year, monthNum - 1).toLocaleDateString('en-US', { month: 'short' }),
                    savings: savings,
                    expenses: expenses,
                    netBalance: netBalance,
                    transactionCount: transactionCount
                };
            });
            
            res.json(monthlyData);
        });
    } catch (error) {
        console.error('Error fetching financial health data:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get monthly summaries for a user
app.get('/api/monthly-summaries/:userId/:year', (req, res) => {
    const { userId, year } = req.params;
    
    storageDb.all(`
        SELECT * FROM monthly_summaries 
        WHERE user_id = ? AND year = ?
        ORDER BY month
    `, [userId, year], (err, rows) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: 'Failed to fetch monthly summaries' });
        }
        
        const summaries = {};
        rows.forEach(row => {
            summaries[row.month] = {
                month: new Date(year, row.month - 1).toLocaleDateString('en-US', { month: 'short' }),
                savings: row.total_savings,
                expenses: row.total_expenses,
                netBalance: row.net_balance,
                transactionCount: row.transaction_count,
                lastUpdated: row.last_updated
            };
        });
        
        res.json({ summaries });
    });
});

// ============= GOALS API ENDPOINTS =============

// Create a new goal
app.post('/api/goals', (req, res) => {
    const { userId, title, category, targetAmount, startDate, endDate } = req.body;
    
    // Validation
    if (!userId || !title || !targetAmount || !startDate || !endDate) {
        return res.status(400).json({ error: 'All fields are required' });
    }
    
    if (targetAmount <= 0) {
        return res.status(400).json({ error: 'Target amount must be greater than 0' });
    }
    
    if (new Date(endDate) <= new Date(startDate)) {
        return res.status(400).json({ error: 'End date must be after start date' });
    }
    
    const stmt = storageDb.prepare(`
        INSERT INTO goals (user_id, title, category, target_amount, start_date, end_date) 
        VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run([userId, title, category || null, targetAmount, startDate, endDate], function(err) {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Failed to create goal' });
        } else {
            res.json({ 
                success: true, 
                message: 'Goal created successfully',
                goalId: this.lastID 
            });
        }
    });
    
    stmt.finalize();
});

// Get all goals for a user
app.get('/api/goals/:userId', (req, res) => {
    const userId = req.params.userId;
    
    storageDb.all('SELECT * FROM goals WHERE user_id = ? ORDER BY created_at DESC', [userId], (err, rows) => {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Failed to fetch goals' });
            return;
        }
        res.json({ goals: rows });
    });
});

// Update goal progress (called when adding savings transaction)
app.put('/api/goals/:goalId/progress', (req, res) => {
    const goalId = req.params.goalId;
    const { amount } = req.body;
    
    if (!amount || amount <= 0) {
        return res.status(400).json({ error: 'Invalid amount' });
    }
    
    // Get current goal data
    storageDb.get('SELECT * FROM goals WHERE id = ?', [goalId], (err, goal) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: 'Database error' });
        }
        
        if (!goal) {
            return res.status(404).json({ error: 'Goal not found' });
        }
        
        const newAmount = parseFloat(goal.current_amount) + parseFloat(amount);
        const isCompleted = newAmount >= parseFloat(goal.target_amount);
        
        const updateQuery = isCompleted 
            ? 'UPDATE goals SET current_amount = ?, status = ?, completed_at = CURRENT_TIMESTAMP WHERE id = ?'
            : 'UPDATE goals SET current_amount = ? WHERE id = ?';
        
        const params = isCompleted 
            ? [newAmount, 'completed', goalId]
            : [newAmount, goalId];
        
        storageDb.run(updateQuery, params, function(err) {
            if (err) {
                console.error('Database error:', err);
                return res.status(500).json({ error: 'Failed to update goal' });
            }
            
            // If goal is completed, send email notification
            if (isCompleted) {
                db.get('SELECT email, fullname FROM users WHERE id = ?', [goal.user_id], (err, user) => {
                    if (!err && user) {
                        sendGoalCompletionEmail(user.email, user.fullname, goal.title, goal.target_amount);
                    }
                });
            }
            
            res.json({ 
                success: true, 
                message: isCompleted ? 'Goal completed!' : 'Goal progress updated',
                currentAmount: newAmount,
                isCompleted: isCompleted
            });
        });
    });
});

// Delete a goal
app.delete('/api/goals/:goalId', (req, res) => {
    const goalId = req.params.goalId;
    
    storageDb.run('DELETE FROM goals WHERE id = ?', [goalId], function(err) {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Failed to delete goal' });
        } else if (this.changes === 0) {
            res.status(404).json({ error: 'Goal not found' });
        } else {
            res.json({ 
                success: true, 
                message: 'Goal deleted successfully' 
            });
        }
    });
});

// Get goals by category (for showing linked goals when adding transactions)
app.get('/api/goals/:userId/category/:category', (req, res) => {
    const userId = req.params.userId;
    const category = decodeURIComponent(req.params.category);
    
    storageDb.all(
        'SELECT * FROM goals WHERE user_id = ? AND category = ? AND status = "active" ORDER BY created_at DESC',
        [userId, category],
        (err, rows) => {
            if (err) {
                console.error('Database error:', err);
                res.status(500).json({ error: 'Failed to fetch goals' });
                return;
            }
            res.json({ goals: rows });
        }
    );
});

// Email notification function using console log (can be replaced with actual email service)
function sendGoalCompletionEmail(email, fullname, goalTitle, targetAmount) {
    console.log('\n' + '='.repeat(60));
    console.log('🎉 GOAL COMPLETED - EMAIL NOTIFICATION 🎉');
    console.log('='.repeat(60));
    console.log(`To: ${email}`);
    console.log(`Name: ${fullname}`);
    console.log(`Goal: ${goalTitle}`);
    console.log(`Target Amount: $${targetAmount}`);
    console.log(`Completed: ${new Date().toLocaleString()}`);
    console.log('='.repeat(60) + '\n');
    
    // In production, integrate with email service like:
    // - EmailJS (https://www.emailjs.com/) - Free tier: 200 emails/month
    // - SendGrid (https://sendgrid.com/) - Free tier: 100 emails/day
    // - Nodemailer with Gmail SMTP
}

// ============================================
// REMINDERS API ENDPOINTS
// ============================================

// Create a new reminder
app.post('/api/reminders', (req, res) => {
    const { userId, title, note, reminderDate, reminderTime, category, priority } = req.body;
    
    if (!userId || !title || !reminderDate) {
        return res.status(400).json({ error: 'User ID, title, and date are required' });
    }
    
    storageDb.run(
        `INSERT INTO reminders (user_id, title, note, reminder_date, reminder_time, category, priority) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, title, note || '', reminderDate, reminderTime || null, category || 'other', priority || 'medium'],
        function(err) {
            if (err) {
                console.error('Database error:', err);
                res.status(500).json({ error: 'Failed to create reminder' });
            } else {
                res.json({ 
                    success: true, 
                    reminderId: this.lastID,
                    message: 'Reminder created successfully' 
                });
            }
        }
    );
});

// Get all reminders for a user
app.get('/api/reminders/:userId', (req, res) => {
    const userId = req.params.userId;
    
    storageDb.all(
        'SELECT * FROM reminders WHERE user_id = ? ORDER BY reminder_date ASC, reminder_time ASC',
        [userId],
        (err, rows) => {
            if (err) {
                console.error('Database error:', err);
                res.status(500).json({ error: 'Failed to fetch reminders' });
                return;
            }
            res.json({ reminders: rows });
        }
    );
});

// Update a reminder
app.put('/api/reminders/:id', (req, res) => {
    const reminderId = req.params.id;
    const { title, note, reminderDate, reminderTime, category, priority, completed } = req.body;
    
    storageDb.run(
        `UPDATE reminders 
         SET title = ?, note = ?, reminder_date = ?, reminder_time = ?, 
             category = ?, priority = ?, completed = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [title, note, reminderDate, reminderTime, category, priority, completed ? 1 : 0, reminderId],
        function(err) {
            if (err) {
                console.error('Database error:', err);
                res.status(500).json({ error: 'Failed to update reminder' });
            } else if (this.changes === 0) {
                res.status(404).json({ error: 'Reminder not found' });
            } else {
                res.json({ 
                    success: true, 
                    message: 'Reminder updated successfully' 
                });
            }
        }
    );
});

// Mark reminder as completed
app.put('/api/reminders/:id/complete', (req, res) => {
    const reminderId = req.params.id;
    
    storageDb.run(
        `UPDATE reminders 
         SET completed = 1, completed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [reminderId],
        function(err) {
            if (err) {
                console.error('Database error:', err);
                res.status(500).json({ error: 'Failed to complete reminder' });
            } else if (this.changes === 0) {
                res.status(404).json({ error: 'Reminder not found' });
            } else {
                res.json({ 
                    success: true, 
                    message: 'Reminder marked as completed' 
                });
            }
        }
    );
});

// Delete a reminder
app.delete('/api/reminders/:id', (req, res) => {
    const reminderId = req.params.id;
    
    storageDb.run('DELETE FROM reminders WHERE id = ?', [reminderId], function(err) {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Failed to delete reminder' });
        } else if (this.changes === 0) {
            res.status(404).json({ error: 'Reminder not found' });
        } else {
            res.json({ 
                success: true, 
                message: 'Reminder deleted successfully' 
            });
        }
    });
});

// ============================================
// ADMIN API ENDPOINTS
// ============================================

// Get all users (admin only)
app.get('/api/admin/users', (req, res) => {
    db.all('SELECT id, fullname, email, mobile, created_at FROM users ORDER BY created_at DESC', [], (err, rows) => {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Failed to fetch users' });
            return;
        }
        res.json({ users: rows });
    });
});

// Get user details with stats (admin only)
app.get('/api/admin/user/:userId/details', (req, res) => {
    const userId = req.params.userId;
    
    // Get user info
    db.get('SELECT id, fullname, email, mobile, created_at FROM users WHERE id = ?', [userId], (err, user) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: 'Failed to fetch user' });
        }
        
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        // Get transaction stats
        storageDb.all(`
            SELECT 
                type,
                COUNT(*) as count,
                SUM(amount) as total
            FROM transactions 
            WHERE user_id = ?
            GROUP BY type
        `, [userId], (err, transRows) => {
            let totalSavings = 0;
            let totalExpenses = 0;
            let transactionCount = 0;
            
            if (!err && transRows) {
                transRows.forEach(row => {
                    if (row.type === 'saving') {
                        totalSavings = row.total || 0;
                        transactionCount += row.count;
                    } else if (row.type === 'expense') {
                        totalExpenses = row.total || 0;
                        transactionCount += row.count;
                    }
                });
            }
            
            // Get reminders count
            storageDb.get('SELECT COUNT(*) as count FROM reminders WHERE user_id = ? AND completed = 0', [userId], (err, reminderRow) => {
                const remindersCount = reminderRow ? reminderRow.count : 0;
                
                // Get goals count
                storageDb.get('SELECT COUNT(*) as count FROM goals WHERE user_id = ? AND status = "active"', [userId], (err, goalRow) => {
                    const goalsCount = goalRow ? goalRow.count : 0;
                    
                    res.json({
                        user: user,
                        stats: {
                            transactions: transactionCount,
                            totalSavings: totalSavings,
                            totalExpenses: totalExpenses,
                            reminders: remindersCount,
                            goals: goalsCount
                        }
                    });
                });
            });
        });
    });
});

// Get total transactions count (admin only)
app.get('/api/admin/transactions/count', (req, res) => {
    storageDb.get('SELECT COUNT(*) as count FROM transactions', [], (err, row) => {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Failed to fetch count' });
            return;
        }
        res.json({ count: row.count });
    });
});

// Get active reminders count (admin only)
app.get('/api/admin/reminders/count', (req, res) => {
    storageDb.get('SELECT COUNT(*) as count FROM reminders WHERE completed = 0', [], (err, row) => {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Failed to fetch count' });
            return;
        }
        res.json({ count: row.count });
    });
});

// Get active goals count (admin only)
app.get('/api/admin/goals/count', (req, res) => {
    storageDb.get('SELECT COUNT(*) as count FROM goals WHERE status = "active"', [], (err, row) => {
        if (err) {
            console.error('Database error:', err);
            res.status(500).json({ error: 'Failed to fetch count' });
            return;
        }
        res.json({ count: row.count });
    });
});

// Send custom email (admin only)
app.post('/api/admin/send-email', (req, res) => {
    const { to, name, subject, body } = req.body;
    
    if (!to || !name || !subject || !body) {
        return res.status(400).json({ error: 'All fields are required' });
    }
    
    // Log the email details
    console.log('\n' + '='.repeat(60));
    console.log('📧 ADMIN EMAIL NOTIFICATION');
    console.log('='.repeat(60));
    console.log(`To: ${to}`);
    console.log(`Name: ${name}`);
    console.log(`Subject: ${subject}`);
    console.log(`Body: ${body}`);
    console.log(`Sent: ${new Date().toLocaleString()}`);
    console.log('='.repeat(60) + '\n');
    
    // Execute Python script to send email
    const { spawn } = require('child_process');
    const pythonProcess = spawn('python', [
        'send_admin_email.py', 
        to, 
        name, 
        subject, 
        body
    ], {
        encoding: 'utf8'
    });
    
    let output = '';
    let errorOutput = '';
    
    pythonProcess.stdout.on('data', (data) => {
        output += data.toString();
        console.log('Python output:', data.toString().trim());
    });
    
    pythonProcess.stderr.on('data', (data) => {
        errorOutput += data.toString();
        console.error('Python error:', data.toString().trim());
    });
    
    pythonProcess.on('close', (code) => {
        if (code === 0 && output.includes('SUCCESS')) {
            console.log('✅ Email sent successfully via Python script');
            res.json({ 
                success: true, 
                message: 'Email sent successfully' 
            });
        } else {
            console.error('❌ Failed to send email. Exit code:', code);
            console.error('Error output:', errorOutput);
            res.status(500).json({ 
                error: 'Failed to send email',
                details: errorOutput || 'Unknown error occurred'
            });
        }
    });
    
    pythonProcess.on('error', (err) => {
        console.error('❌ Failed to start Python process:', err);
        res.status(500).json({ 
            error: 'Failed to start email process',
            details: err.message
        });
    });
});

// Serve admin panel
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'admin.html'));
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log('Press Ctrl+C to stop the server');
    console.log('\n📋 Registered API Routes:');
    console.log('  ✓ POST   /api/register');
    console.log('  ✓ POST   /api/signin');
    console.log('  ✓ GET    /api/user/:id');
    console.log('  ✓ PUT    /api/user/:id/settings');
    console.log('  ✓ POST   /api/transactions');
    console.log('  ✓ GET    /api/transactions/:userId');
    console.log('  ✓ GET    /api/transactions/:userId/summary');
    console.log('  ✓ GET    /api/transactions/:userId/monthly-summary');
    console.log('  ✓ PUT    /api/transactions/:id');
    console.log('  ✓ DELETE /api/transactions/:id');
    console.log('  ✓ POST   /api/categories');
    console.log('  ✓ GET    /api/categories/:userId');
    console.log('  ✓ DELETE /api/categories/:categoryId');
    console.log('  ✓ POST   /api/goals');
    console.log('  ✓ GET    /api/goals/:userId');
    console.log('  ✓ GET    /api/goals/:userId/category/:category');
    console.log('  ✓ PUT    /api/goals/:goalId/progress');
    console.log('  ✓ DELETE /api/goals/:goalId');
    console.log('  ✓ POST   /api/reminders');
    console.log('  ✓ GET    /api/reminders/:userId');
    console.log('  ✓ PUT    /api/reminders/:id');
    console.log('  ✓ PUT    /api/reminders/:id/complete');
    console.log('  ✓ DELETE /api/reminders/:id');
    console.log('  ✓ GET    /api/admin/users');
    console.log('  ✓ GET    /api/admin/user/:userId/details');
    console.log('  ✓ GET    /api/admin/transactions/count');
    console.log('  ✓ GET    /api/admin/reminders/count');
    console.log('  ✓ GET    /api/admin/goals/count');
    console.log('  ✓ POST   /api/admin/send-email');
    console.log('\n🎯 Goals feature is ready!');
    console.log('🔔 Reminders feature is ready!');
    console.log('📊 Monthly dashboard tracking enabled!');
    console.log('👑 Admin panel is ready!\n');
});
