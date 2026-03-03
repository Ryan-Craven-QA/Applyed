// Background service worker - handles API calls to bypass mixed content restrictions

const DEFAULT_SERVER = 'http://localhost:3002';

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'apiCall') {
    handleApiCall(request)
      .then(sendResponse)
      .catch(err => sendResponse({ error: err.message }));
    return true; // Keep channel open for async response
  }
  
  if (request.action === 'getServerUrl') {
    chrome.storage.local.get(['serverUrl'], (result) => {
      sendResponse({ serverUrl: result.serverUrl || DEFAULT_SERVER });
    });
    return true;
  }
});

async function handleApiCall(request) {
  const serverUrl = await getServerUrl();
  const { endpoint, method, data } = request;
  
  const options = {
    method: method || 'GET',
    headers: {
      'Content-Type': 'application/json'
    }
  };
  
  if (data && method !== 'GET') {
    options.body = JSON.stringify(data);
  }
  
  const response = await fetch(`${serverUrl}${endpoint}`, options);
  const result = await response.json();
  
  if (!response.ok) {
    throw new Error(result.message || result.error || 'API request failed');
  }
  
  return result;
}

async function getServerUrl() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['serverUrl'], (result) => {
      resolve(result.serverUrl || DEFAULT_SERVER);
    });
  });
}
