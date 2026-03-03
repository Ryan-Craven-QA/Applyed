// Content script - adds floating "Track" button on job pages

(function() {
  // Don't run on non-job pages
  if (!isJobPage()) return;
  
  // Create floating button
  const button = document.createElement('div');
  button.id = 'applyed-tracker-btn';
  button.innerHTML = `
    <span style="margin-right: 6px;">📋</span>
    Track with Applyed
  `;
  button.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
    color: white;
    padding: 12px 20px;
    border-radius: 50px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    box-shadow: 0 4px 15px rgba(37, 99, 235, 0.4);
    z-index: 999999;
    transition: all 0.2s;
    display: flex;
    align-items: center;
  `;
  
  button.addEventListener('mouseenter', () => {
    button.style.transform = 'scale(1.05)';
    button.style.boxShadow = '0 6px 20px rgba(37, 99, 235, 0.5)';
  });
  
  button.addEventListener('mouseleave', () => {
    button.style.transform = 'scale(1)';
    button.style.boxShadow = '0 4px 15px rgba(37, 99, 235, 0.4)';
  });
  
  button.addEventListener('click', () => {
    // Open the extension popup - this triggers the popup
    // Since we can't programmatically open popup, we'll show a mini form
    showQuickAdd();
  });
  
  document.body.appendChild(button);
  
  function isJobPage() {
    const url = window.location.href.toLowerCase();
    const title = document.title.toLowerCase();
    
    // Check URL patterns
    if (url.includes('linkedin.com/jobs/')) return true;
    if (url.includes('indeed.com/viewjob')) return true;
    if (url.includes('indeed.com/job/')) return true;
    if (url.includes('glassdoor.com/job-listing')) return true;
    if (url.includes('lever.co/')) return true;
    if (url.includes('greenhouse.io/')) return true;
    if (url.includes('myworkdayjobs.com/')) return true;
    if (url.includes('ashbyhq.com/')) return true;
    if (url.includes('/careers/') && (url.includes('job') || title.includes('job'))) return true;
    if (url.includes('/jobs/') && title.includes('apply')) return true;
    
    return false;
  }
  
  function showQuickAdd() {
    // Remove existing modal if any
    const existing = document.getElementById('applyed-modal');
    if (existing) existing.remove();
    
    // Extract job info
    const info = extractJobInfo();
    
    // Create modal
    const modal = document.createElement('div');
    modal.id = 'applyed-modal';
    modal.innerHTML = `
      <div style="
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.5);
        z-index: 9999999;
        display: flex;
        align-items: center;
        justify-content: center;
      " id="applyed-overlay">
        <div style="
          background: white;
          border-radius: 16px;
          width: 90%;
          max-width: 400px;
          box-shadow: 0 20px 60px rgba(0,0,0,0.3);
          overflow: hidden;
        ">
          <div style="
            background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
            color: white;
            padding: 20px;
            text-align: center;
          ">
            <h2 style="margin: 0; font-size: 20px;">📋 Track Application</h2>
          </div>
          
          <div id="applyed-warning" style="
            background: #fef3c7;
            border-bottom: 1px solid #f59e0b;
            padding: 12px 20px;
            display: none;
          ">
            <strong style="color: #92400e; font-size: 13px;">⚠️ Already Applied!</strong>
            <p id="applyed-warning-text" style="color: #78350f; font-size: 12px; margin: 4px 0 0;"></p>
          </div>
          
          <div style="padding: 20px;">
            <div style="margin-bottom: 16px;">
              <label style="display: block; font-size: 13px; font-weight: 500; margin-bottom: 4px;">Company</label>
              <input type="text" id="applyed-company" value="${escapeHtml(info.company)}" style="
                width: 100%;
                padding: 10px;
                border: 1px solid #d1d5db;
                border-radius: 8px;
                font-size: 14px;
                box-sizing: border-box;
              ">
            </div>
            
            <div style="margin-bottom: 16px;">
              <label style="display: block; font-size: 13px; font-weight: 500; margin-bottom: 4px;">Job Title</label>
              <input type="text" id="applyed-title" value="${escapeHtml(info.jobTitle)}" style="
                width: 100%;
                padding: 10px;
                border: 1px solid #d1d5db;
                border-radius: 8px;
                font-size: 14px;
                box-sizing: border-box;
              ">
            </div>
            
            <div style="margin-bottom: 16px;">
              <label style="display: block; font-size: 13px; font-weight: 500; margin-bottom: 4px;">Location</label>
              <input type="text" id="applyed-location" value="${escapeHtml(info.location || '')}" placeholder="Remote, City, etc." style="
                width: 100%;
                padding: 10px;
                border: 1px solid #d1d5db;
                border-radius: 8px;
                font-size: 14px;
                box-sizing: border-box;
              ">
            </div>
            
            <div style="margin-bottom: 16px;">
              <label style="display: block; font-size: 13px; font-weight: 500; margin-bottom: 4px;">Job URL</label>
              <input type="text" id="applyed-url" value="${escapeHtml(window.location.href)}" readonly style="
                width: 100%;
                padding: 10px;
                border: 1px solid #d1d5db;
                border-radius: 8px;
                font-size: 12px;
                box-sizing: border-box;
                background: #f9fafb;
                color: #6b7280;
              ">
            </div>
            
            <div style="display: flex; gap: 12px;">
              <button id="applyed-cancel" style="
                flex: 1;
                padding: 12px;
                border: 1px solid #d1d5db;
                border-radius: 8px;
                background: white;
                font-size: 14px;
                font-weight: 600;
                cursor: pointer;
              ">Cancel</button>
              <button id="applyed-save" style="
                flex: 2;
                padding: 12px;
                border: none;
                border-radius: 8px;
                background: #2563eb;
                color: white;
                font-size: 14px;
                font-weight: 600;
                cursor: pointer;
              ">✓ Track Application</button>
            </div>
          </div>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    // Check for duplicates
    checkDuplicate(info.company, info.jobTitle);
    
    // Event listeners
    document.getElementById('applyed-overlay').addEventListener('click', (e) => {
      if (e.target.id === 'applyed-overlay') modal.remove();
    });
    
    document.getElementById('applyed-cancel').addEventListener('click', () => modal.remove());
    
    document.getElementById('applyed-save').addEventListener('click', saveApplication);
    
    document.getElementById('applyed-company').addEventListener('blur', () => {
      checkDuplicate(
        document.getElementById('applyed-company').value,
        document.getElementById('applyed-title').value
      );
    });
  }
  
  function extractJobInfo() {
    const url = window.location.href;
    let company = '';
    let jobTitle = '';
    let location = '';
    
    // Workday (myworkdayjobs.com)
    if (url.includes('myworkdayjobs.com') || url.includes('workday.com')) {
      // Company from URL: swift.wd3.myworkdayjobs.com -> Swift
      const urlMatch = url.match(/https?:\/\/([^.]+)\./);
      if (urlMatch) {
        company = urlMatch[1].charAt(0).toUpperCase() + urlMatch[1].slice(1);
      }
      // Also check for company logo/name on page
      const companyEl = document.querySelector('[data-automation-id="jobPostingHeader"] img') ||
                        document.querySelector('.css-1q2dra3') ||
                        document.querySelector('h1.css-1q2dra3');
      if (!company && companyEl?.alt) company = companyEl.alt;
      
      // Job title - try multiple selectors and URL parsing
      const titleEl = document.querySelector('[data-automation-id="jobPostingHeader"] h2') ||
                      document.querySelector('h2[data-automation-id="jobTitle"]') ||
                      document.querySelector('h2') ||
                      document.querySelector('h1');
      jobTitle = titleEl?.textContent?.trim() || '';
      
      // Fallback: parse job title from URL  
      // URL pattern: .../Senior-Automation-Engineer_2025-15073
      if (!jobTitle) {
        const urlTitleMatch = url.match(/\/([A-Za-z][A-Za-z0-9-]+)_\d{4}-\d+/);
        if (urlTitleMatch) {
          jobTitle = urlTitleMatch[1].replace(/-/g, ' ');
        }
      }
      
      // Location - try page elements first
      const locationEl = document.querySelector('[data-automation-id="locations"]') ||
                         document.querySelector('[data-automation-id="location"]') ||
                         document.querySelector('.css-129m7dg');
      if (locationEl) {
        // Get just the text content, clean up any automation-id artifacts
        location = locationEl.textContent?.trim() || '';
        // Remove common prefixes that might get captured
        location = location.replace(/^(locations?|location)/i, '').trim();
      }
      
      // Fallback: parse location from URL
      // URL pattern: .../Tysons-United-States/Senior-Automation...
      if (!location) {
        const urlLocMatch = url.match(/\/job\/([A-Za-z][A-Za-z0-9-]+)\/[A-Za-z]/);
        if (urlLocMatch) {
          location = urlLocMatch[1].replace(/-/g, ' ');
        }
      }
      
      // Also try scanning visible text for location near icons
      if (!location) {
        const spans = document.querySelectorAll('span, div');
        for (const el of spans) {
          const text = el.textContent?.trim();
          if (text && text.match(/^[A-Z][a-z]+,?\s+(United States|USA|US|Remote|[A-Z]{2})$/)) {
            location = text;
            break;
          }
        }
      }
    }
    // LinkedIn
    else if (url.includes('linkedin.com')) {
      const companyEl = document.querySelector('.job-details-jobs-unified-top-card__company-name a') ||
                        document.querySelector('.jobs-unified-top-card__company-name a') ||
                        document.querySelector('.topcard__org-name-link');
      const titleEl = document.querySelector('.job-details-jobs-unified-top-card__job-title h1') ||
                      document.querySelector('.jobs-unified-top-card__job-title') ||
                      document.querySelector('.topcard__title');
      const locationEl = document.querySelector('.job-details-jobs-unified-top-card__bullet') ||
                         document.querySelector('.topcard__flavor--bullet');
      company = companyEl?.textContent?.trim() || '';
      jobTitle = titleEl?.textContent?.trim() || '';
      location = locationEl?.textContent?.trim() || '';
    }
    // Indeed
    else if (url.includes('indeed.com')) {
      const companyEl = document.querySelector('[data-company-name]') ||
                        document.querySelector('.jobsearch-InlineCompanyRating-companyHeader a') ||
                        document.querySelector('[data-testid="inlineHeader-companyName"]');
      const titleEl = document.querySelector('.jobsearch-JobInfoHeader-title') ||
                      document.querySelector('h1.jobTitle') ||
                      document.querySelector('[data-testid="jobsearch-JobInfoHeader-title"]');
      const locationEl = document.querySelector('[data-testid="job-location"]') ||
                         document.querySelector('.jobsearch-JobInfoHeader-subtitle > div:nth-child(2)');
      company = companyEl?.textContent?.trim() || '';
      jobTitle = titleEl?.textContent?.trim() || '';
      location = locationEl?.textContent?.trim() || '';
    }
    // Glassdoor
    else if (url.includes('glassdoor.com')) {
      const companyEl = document.querySelector('[data-test="employer-name"]');
      const titleEl = document.querySelector('[data-test="job-title"]');
      const locationEl = document.querySelector('[data-test="location"]');
      company = companyEl?.textContent?.trim() || '';
      jobTitle = titleEl?.textContent?.trim() || '';
      location = locationEl?.textContent?.trim() || '';
    }
    // Lever
    else if (url.includes('lever.co')) {
      const urlParts = url.split('.lever.co')[0].split('//');
      company = urlParts[1] ? urlParts[1].charAt(0).toUpperCase() + urlParts[1].slice(1) : '';
      const titleEl = document.querySelector('.posting-headline h2');
      const locationEl = document.querySelector('.location');
      jobTitle = titleEl?.textContent?.trim() || '';
      location = locationEl?.textContent?.trim() || '';
    }
    // Greenhouse
    else if (url.includes('greenhouse.io') || url.includes('boards.greenhouse')) {
      const titleEl = document.querySelector('.app-title') || document.querySelector('h1');
      const locationEl = document.querySelector('.location');
      jobTitle = titleEl?.textContent?.trim() || '';
      location = locationEl?.textContent?.trim() || '';
      // Company from URL
      const ghMatch = url.match(/greenhouse\.io\/([^\/]+)/);
      if (ghMatch) company = ghMatch[1].replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
    // Ashby
    else if (url.includes('ashbyhq.com')) {
      const titleEl = document.querySelector('h1');
      const companyEl = document.querySelector('[class*="CompanyName"]') || document.querySelector('header img');
      jobTitle = titleEl?.textContent?.trim() || '';
      company = companyEl?.textContent?.trim() || companyEl?.alt || '';
    }
    // Generic fallback - try multiple strategies
    else {
      // Try h1 for job title
      const h1 = document.querySelector('h1');
      jobTitle = h1?.textContent?.trim() || '';
      
      // Try various company selectors
      const companySelectors = [
        '[class*="company"]', '[class*="employer"]', '[id*="company"]',
        '[data-company]', 'header img[alt]', '.logo img[alt]'
      ];
      for (const sel of companySelectors) {
        const el = document.querySelector(sel);
        if (el) {
          company = el.textContent?.trim() || el.alt || '';
          if (company) break;
        }
      }
      
      // Fallback: parse from page title
      if (!company || !jobTitle) {
        const titleParts = document.title.split(/[-|–—]/);
        if (titleParts.length >= 2) {
          if (!jobTitle) jobTitle = titleParts[0].trim();
          if (!company) company = titleParts[titleParts.length - 1]
            .replace(/careers|jobs|hiring|apply/gi, '').trim();
        }
      }
      
      // Try to find location
      const locationSelectors = [
        '[class*="location"]', '[data-location]', '[class*="city"]'
      ];
      for (const sel of locationSelectors) {
        const el = document.querySelector(sel);
        if (el?.textContent) {
          location = el.textContent.trim();
          break;
        }
      }
    }
    
    // Clean up job title (remove company name if duplicated)
    if (jobTitle && company && jobTitle.toLowerCase().includes(company.toLowerCase())) {
      jobTitle = jobTitle.replace(new RegExp(company, 'gi'), '').replace(/^[\s\-–—|:]+|[\s\-–—|:]+$/g, '').trim();
    }
    
    return { company, jobTitle, location, url };
  }
  
  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }
  
  async function checkDuplicate(company, jobTitle) {
    if (!company) return;
    
    try {
      const data = await sendToBackground('apiCall', {
        endpoint: '/api/check-duplicate',
        method: 'POST',
        data: { company, jobTitle }
      });
      
      const warning = document.getElementById('applyed-warning');
      const warningText = document.getElementById('applyed-warning-text');
      
      if (data.exactMatch) {
        warningText.textContent = `You already applied for this exact role on ${new Date(data.exactMatch.applied_date).toLocaleDateString()}`;
        warning.style.display = 'block';
      } else if (data.hasDuplicate) {
        const roles = data.companyApplications.map(a => a.job_title).slice(0, 2).join(', ');
        warningText.textContent = `You've applied to ${company} before: ${roles}`;
        warning.style.display = 'block';
      } else {
        warning.style.display = 'none';
      }
    } catch (e) {
      console.log('Could not check duplicate:', e);
    }
  }
  
  // Send message to background service worker
  function sendToBackground(action, payload = {}) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ action, ...payload }, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else if (response?.error) {
          reject(new Error(response.error));
        } else {
          resolve(response);
        }
      });
    });
  }
  
  async function saveApplication() {
    const btn = document.getElementById('applyed-save');
    btn.disabled = true;
    btn.textContent = 'Saving...';
    
    const appData = {
      company: document.getElementById('applyed-company').value,
      jobTitle: document.getElementById('applyed-title').value,
      jobUrl: window.location.href,
      location: document.getElementById('applyed-location').value || null,
      status: 'applied',
      appliedDate: new Date().toISOString().split('T')[0],
      skipDuplicateCheck: true
    };
    
    try {
      await sendToBackground('apiCall', {
        endpoint: '/api/applications',
        method: 'POST',
        data: appData
      });
      
      btn.textContent = '✓ Tracked!';
      btn.style.background = '#10b981';
      
      // Update the floating button too
      const floatingBtn = document.getElementById('applyed-tracker-btn');
      if (floatingBtn) {
        floatingBtn.innerHTML = '✓ Tracked';
        floatingBtn.style.background = '#10b981';
      }
      
      setTimeout(() => {
        document.getElementById('applyed-modal').remove();
      }, 1000);
    } catch (e) {
      alert('Could not connect to Applyed server: ' + e.message);
      btn.disabled = false;
      btn.textContent = '✓ Track Application';
    }
  }
})();
