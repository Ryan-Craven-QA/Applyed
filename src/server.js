const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3002;

// JSON file storage
const DATA_FILE = path.join(__dirname, '../data/applications.json');

// Ensure data directory exists
const dataDir = path.dirname(DATA_FILE);
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

// Load data
function loadData() {
    if (!fs.existsSync(DATA_FILE)) {
        return { applications: [], nextId: 1 };
    }
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

// Save data
function saveData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

app.use(express.json());

// CORS - allow extension to connect from any page
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

app.use(express.static(path.join(__dirname, '../public')));

// Normalize company name for duplicate detection
function normalizeCompany(name) {
    return name.toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .replace(/(inc|llc|corp|corporation|ltd|limited|co|company)$/g, '');
}

// Check for duplicates
function checkDuplicates(applications, company, jobTitle) {
    const normalized = normalizeCompany(company);
    
    const companyMatches = applications.filter(app => 
        normalizeCompany(app.company) === normalized
    ).sort((a, b) => new Date(b.applied_date) - new Date(a.applied_date));
    
    const exactMatch = companyMatches.find(app => 
        app.job_title.toLowerCase() === jobTitle.toLowerCase()
    );
    
    return {
        hasDuplicate: companyMatches.length > 0,
        exactMatch: exactMatch || null,
        companyApplications: companyMatches
    };
}

// API Routes

// Get all applications
app.get('/api/applications', (req, res) => {
    const { status, search, sort = 'applied_date', order = 'desc' } = req.query;
    const data = loadData();
    
    let results = [...data.applications];
    
    if (status && status !== 'all') {
        results = results.filter(app => app.status === status);
    }
    
    if (search) {
        const searchLower = search.toLowerCase();
        results = results.filter(app => 
            app.company.toLowerCase().includes(searchLower) ||
            app.job_title.toLowerCase().includes(searchLower)
        );
    }
    
    // Sort
    results.sort((a, b) => {
        let aVal = a[sort] || '';
        let bVal = b[sort] || '';
        if (sort === 'applied_date') {
            aVal = new Date(aVal);
            bVal = new Date(bVal);
        }
        if (order === 'desc') {
            return bVal > aVal ? 1 : -1;
        }
        return aVal > bVal ? 1 : -1;
    });
    
    res.json(results);
});

// Get stats
app.get('/api/stats', (req, res) => {
    const data = loadData();
    const apps = data.applications;
    
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    const byStatus = {};
    apps.forEach(app => {
        byStatus[app.status] = (byStatus[app.status] || 0) + 1;
    });
    
    const companies = new Set(apps.map(app => normalizeCompany(app.company)));
    
    const thisWeek = apps.filter(app => new Date(app.applied_date) >= weekAgo).length;
    const thisMonth = apps.filter(app => new Date(app.applied_date) >= monthAgo).length;
    
    const responded = (byStatus['phone_screen'] || 0) + 
                     (byStatus['interview'] || 0) + 
                     (byStatus['offer'] || 0) + 
                     (byStatus['rejected'] || 0);
    
    const responseRate = apps.length > 0 ? Math.round((responded / apps.length) * 100) : 0;
    
    res.json({
        total: apps.length,
        byStatus,
        thisWeek,
        thisMonth,
        responseRate,
        companies: companies.size
    });
});

// Check for duplicates before adding
app.post('/api/check-duplicate', (req, res) => {
    const { company, jobTitle } = req.body;
    const data = loadData();
    const result = checkDuplicates(data.applications, company, jobTitle);
    res.json(result);
});

// Add new application
app.post('/api/applications', (req, res) => {
    const { company, jobTitle, jobUrl, status, appliedDate, salaryRange, location, notes, resumeVersion, skipDuplicateCheck } = req.body;
    
    if (!company || !jobTitle) {
        return res.status(400).json({ error: 'Company and job title are required' });
    }
    
    const data = loadData();
    
    // Check for duplicates unless explicitly skipped
    if (!skipDuplicateCheck) {
        const duplicates = checkDuplicates(data.applications, company, jobTitle);
        if (duplicates.exactMatch) {
            return res.status(409).json({
                error: 'duplicate',
                message: `You already applied for "${jobTitle}" at ${company} on ${duplicates.exactMatch.applied_date}`,
                existingApplication: duplicates.exactMatch
            });
        }
        if (duplicates.hasDuplicate) {
            return res.status(409).json({
                error: 'company_duplicate',
                message: `You've applied to ${company} before for other positions`,
                companyApplications: duplicates.companyApplications
            });
        }
    }
    
    const newApp = {
        id: data.nextId++,
        company,
        job_title: jobTitle,
        job_url: jobUrl || null,
        status: status || 'applied',
        applied_date: appliedDate || new Date().toISOString().split('T')[0],
        salary_range: salaryRange || null,
        location: location || null,
        notes: notes || null,
        resume_version: resumeVersion || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
    };
    
    data.applications.push(newApp);
    saveData(data);
    
    res.status(201).json(newApp);
});

// Update application
app.put('/api/applications/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const { company, jobTitle, jobUrl, status, appliedDate, salaryRange, location, notes, resumeVersion } = req.body;
    
    const data = loadData();
    const index = data.applications.findIndex(app => app.id === id);
    
    if (index === -1) {
        return res.status(404).json({ error: 'Application not found' });
    }
    
    const app = data.applications[index];
    
    if (company) app.company = company;
    if (jobTitle) app.job_title = jobTitle;
    if (jobUrl !== undefined) app.job_url = jobUrl || null;
    if (status) app.status = status;
    if (appliedDate) app.applied_date = appliedDate;
    if (salaryRange !== undefined) app.salary_range = salaryRange || null;
    if (location !== undefined) app.location = location || null;
    if (notes !== undefined) app.notes = notes || null;
    if (resumeVersion !== undefined) app.resume_version = resumeVersion || null;
    app.updated_at = new Date().toISOString();
    
    saveData(data);
    res.json(app);
});

// Delete application
app.delete('/api/applications/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const data = loadData();
    
    const index = data.applications.findIndex(app => app.id === id);
    if (index === -1) {
        return res.status(404).json({ error: 'Application not found' });
    }
    
    data.applications.splice(index, 1);
    saveData(data);
    
    res.json({ success: true });
});

// Bulk import applications
app.post('/api/import', (req, res) => {
    const { applications: importApps, skipDuplicates = true } = req.body;
    
    if (!Array.isArray(importApps) || importApps.length === 0) {
        return res.status(400).json({ error: 'No applications to import' });
    }
    
    const data = loadData();
    const results = {
        imported: 0,
        skipped: 0,
        duplicates: [],
        errors: []
    };
    
    for (const app of importApps) {
        // Validate required fields
        if (!app.company || !app.jobTitle) {
            results.errors.push(`Missing company or job title: ${JSON.stringify(app)}`);
            continue;
        }
        
        // Check for duplicates
        const duplicates = checkDuplicates(data.applications, app.company, app.jobTitle);
        if (duplicates.exactMatch) {
            results.skipped++;
            results.duplicates.push(`${app.company} - ${app.jobTitle}`);
            if (!skipDuplicates) continue;
        }
        
        // Add application
        const newApp = {
            id: data.nextId++,
            company: app.company,
            job_title: app.jobTitle,
            job_url: app.jobUrl || null,
            status: app.status || 'applied',
            applied_date: app.appliedDate || new Date().toISOString().split('T')[0],
            salary_range: app.salaryRange || null,
            location: app.location || null,
            notes: app.notes || null,
            resume_version: app.resumeVersion || null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
        
        data.applications.push(newApp);
        results.imported++;
    }
    
    saveData(data);
    res.json(results);
});

// Export applications as CSV
app.get('/api/export', (req, res) => {
    const data = loadData();
    const headers = ['Company', 'Job Title', 'Status', 'Applied Date', 'Location', 'Salary Range', 'Job URL', 'Notes'];
    
    const csvRows = [headers.join(',')];
    
    for (const app of data.applications) {
        const row = [
            `"${(app.company || '').replace(/"/g, '""')}"`,
            `"${(app.job_title || '').replace(/"/g, '""')}"`,
            app.status || '',
            app.applied_date || '',
            `"${(app.location || '').replace(/"/g, '""')}"`,
            `"${(app.salary_range || '').replace(/"/g, '""')}"`,
            app.job_url || '',
            `"${(app.notes || '').replace(/"/g, '""')}"`
        ];
        csvRows.push(row.join(','));
    }
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=applyed-export.csv');
    res.send(csvRows.join('\n'));
});

// Search companies (for autocomplete)
app.get('/api/companies', (req, res) => {
    const { q } = req.query;
    const data = loadData();
    
    if (!q || q.length < 2) {
        return res.json([]);
    }
    
    const qLower = q.toLowerCase();
    const companyCounts = {};
    
    data.applications.forEach(app => {
        if (app.company.toLowerCase().includes(qLower)) {
            const normalized = normalizeCompany(app.company);
            if (!companyCounts[normalized]) {
                companyCounts[normalized] = { company: app.company, app_count: 0 };
            }
            companyCounts[normalized].app_count++;
        }
    });
    
    const companies = Object.values(companyCounts)
        .sort((a, b) => b.app_count - a.app_count)
        .slice(0, 10);
    
    res.json(companies);
});

app.listen(PORT, () => {
    console.log(`🎯 Applyed running at http://localhost:${PORT}`);
});
