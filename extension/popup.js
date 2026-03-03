// Default server URL
const DEFAULT_SERVER = 'http://localhost:3002';

let serverUrl = DEFAULT_SERVER;

// Load settings and initialize
document.addEventListener('DOMContentLoaded', async () => {
  // Load server URL from storage
  const stored = await chrome.storage.local.get(['serverUrl']);
  serverUrl = stored.serverUrl || DEFAULT_SERVER;
  document.getElementById('serverUrl').value = serverUrl;
  
  // Get current tab info
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  // Try to extract job info from the page
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractJobInfo
    });
    
    if (results && results[0] && results[0].result) {
      const info = results[0].result;
      document.getElementById('company').value = info.company || '';
      document.getElementById('jobTitle').value = info.jobTitle || '';
      document.getElementById('jobUrl').value = info.url || tab.url;
      
      // Check for duplicates
      if (info.company) {
        checkDuplicate(info.company, info.jobTitle || '');
      }
    } else {
      document.getElementById('jobUrl').value = tab.url;
    }
  } catch (e) {
    console.log('Could not extract job info:', e);
    document.getElementById('jobUrl').value = tab.url;
  }
  
  // Load stats
  loadStats();
});

// Extract job info from page (runs in content script context)
function extractJobInfo() {
  const url = window.location.href;
  let company = '';
  let jobTitle = '';
  
  // LinkedIn
  if (url.includes('linkedin.com')) {
    const companyEl = document.querySelector('.job-details-jobs-unified-top-card__company-name a') ||
                      document.querySelector('.jobs-unified-top-card__company-name a') ||
                      document.querySelector('[data-tracking-control-name="public_jobs_topcard-org-name"]');
    const titleEl = document.querySelector('.job-details-jobs-unified-top-card__job-title h1') ||
                    document.querySelector('.jobs-unified-top-card__job-title') ||
                    document.querySelector('.top-card-layout__title');
    
    company = companyEl?.textContent?.trim() || '';
    jobTitle = titleEl?.textContent?.trim() || '';
  }
  
  // Indeed
  else if (url.includes('indeed.com')) {
    const companyEl = document.querySelector('[data-company-name]') ||
                      document.querySelector('.jobsearch-InlineCompanyRating-companyHeader a');
    const titleEl = document.querySelector('.jobsearch-JobInfoHeader-title') ||
                    document.querySelector('h1.jobTitle');
    
    company = companyEl?.textContent?.trim() || '';
    jobTitle = titleEl?.textContent?.trim() || '';
  }
  
  // Glassdoor
  else if (url.includes('glassdoor.com')) {
    const companyEl = document.querySelector('[data-test="employer-name"]') ||
                      document.querySelector('.css-16nw49e');
    const titleEl = document.querySelector('[data-test="job-title"]') ||
                    document.querySelector('.css-1j389vi');
    
    company = companyEl?.textContent?.trim() || '';
    jobTitle = titleEl?.textContent?.trim() || '';
  }
  
  // Lever
  else if (url.includes('lever.co')) {
    const companyEl = document.querySelector('.main-header-logo img');
    const titleEl = document.querySelector('.posting-headline h2');
    
    company = companyEl?.alt || url.split('.lever.co')[0].split('//')[1] || '';
    jobTitle = titleEl?.textContent?.trim() || '';
  }
  
  // Greenhouse
  else if (url.includes('greenhouse.io') || url.includes('boards.greenhouse.io')) {
    const companyEl = document.querySelector('.company-name') ||
                      document.querySelector('#header .logo');
    const titleEl = document.querySelector('.app-title') ||
                    document.querySelector('h1.job-title');
    
    company = companyEl?.textContent?.trim() || companyEl?.alt || '';
    jobTitle = titleEl?.textContent?.trim() || '';
  }
  
  // Workday
  else if (url.includes('workday.com') || url.includes('myworkdayjobs.com')) {
    const titleEl = document.querySelector('[data-automation-id="jobPostingHeader"]') ||
                    document.querySelector('h2.css-1wvv8c');
    jobTitle = titleEl?.textContent?.trim() || '';
    // Company usually in URL
    const urlParts = url.split('/');
    company = urlParts.find(p => !p.includes('.') && p.length > 3 && !['jobs', 'job', 'en-US'].includes(p)) || '';
  }
  
  // Ashby
  else if (url.includes('ashbyhq.com')) {
    const titleEl = document.querySelector('h1');
    jobTitle = titleEl?.textContent?.trim() || '';
    company = url.split('.ashbyhq.com')[0].split('//')[1]?.replace('jobs.', '') || '';
  }
  
  // Generic fallback - try common selectors
  else {
    const titleEl = document.querySelector('h1') ||
                    document.querySelector('[class*="job-title"]') ||
                    document.querySelector('[class*="jobtitle"]');
    const companyEl = document.querySelector('[class*="company-name"]') ||
                      document.querySelector('[class*="companyname"]') ||
                      document.querySelector('[class*="employer"]');
    
    jobTitle = titleEl?.textContent?.trim() || document.title.split('|')[0].split('-')[0].trim() || '';
    company = companyEl?.textContent?.trim() || '';
    
    // Try to get company from page title
    if (!company && document.title.includes(' - ')) {
      const parts = document.title.split(' - ');
      if (parts.length > 1) {
        company = parts[parts.length - 1].replace(' Careers', '').replace(' Jobs', '').trim();
      }
    }
  }
  
  return { company, jobTitle, url };
}

// Check for duplicate
async function checkDuplicate(company, jobTitle) {
  try {
    const res = await fetch(`${serverUrl}/api/check-duplicate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ company, jobTitle })
    });
    
    const data = await res.json();
    
    if (data.exactMatch) {
      showWarning(`You already applied for this exact role on ${formatDate(data.exactMatch.applied_date)}`);
    } else if (data.hasDuplicate) {
      const roles = data.companyApplications.map(a => a.job_title).join(', ');
      showWarning(`You've applied to ${company} before: ${roles}`);
    }
  } catch (e) {
    console.log('Could not check duplicate:', e);
  }
}

function showWarning(text) {
  document.getElementById('warningText').textContent = text;
  document.getElementById('warning').classList.add('show');
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric' 
  });
}

// Load stats
async function loadStats() {
  try {
    const res = await fetch(`${serverUrl}/api/stats`);
    const stats = await res.json();
    
    document.getElementById('totalApplied').textContent = stats.total;
    document.getElementById('thisWeek').textContent = stats.thisWeek;
    document.getElementById('responseRate').textContent = stats.responseRate + '%';
  } catch (e) {
    console.log('Could not load stats:', e);
  }
}

// Form submit
document.getElementById('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const btn = document.getElementById('submitBtn');
  btn.disabled = true;
  btn.textContent = 'Saving...';
  
  const data = {
    company: document.getElementById('company').value,
    jobTitle: document.getElementById('jobTitle').value,
    jobUrl: document.getElementById('jobUrl').value,
    status: document.getElementById('status').value,
    appliedDate: new Date().toISOString().split('T')[0],
    skipDuplicateCheck: true // User sees warning, can still add
  };
  
  try {
    const res = await fetch(`${serverUrl}/api/applications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    if (res.ok) {
      document.getElementById('form').style.display = 'none';
      document.getElementById('success').classList.add('show');
      loadStats();
      
      // Close popup after 1.5s
      setTimeout(() => window.close(), 1500);
    } else {
      const error = await res.json();
      alert(error.message || 'Failed to save');
      btn.disabled = false;
      btn.textContent = '➕ Track Application';
    }
  } catch (e) {
    alert('Could not connect to server. Check your server URL in settings.');
    btn.disabled = false;
    btn.textContent = '➕ Track Application';
  }
});

// Open dashboard
document.getElementById('openDashboard').addEventListener('click', () => {
  chrome.tabs.create({ url: serverUrl });
});

// Save server URL on change
document.getElementById('serverUrl').addEventListener('change', (e) => {
  serverUrl = e.target.value;
  chrome.storage.local.set({ serverUrl });
});

// Check duplicate when company/title changes
document.getElementById('company').addEventListener('blur', () => {
  const company = document.getElementById('company').value;
  const jobTitle = document.getElementById('jobTitle').value;
  if (company) {
    checkDuplicate(company, jobTitle);
  }
});
