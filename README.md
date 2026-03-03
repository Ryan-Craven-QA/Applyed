# 🎯 Applyed - Job Application Tracker

Track job applications with one click. Never apply to the same company twice.

![Applyed Demo](https://via.placeholder.com/800x400?text=Applyed+Demo)

## Features

- **Chrome Extension** — Floating button appears on job sites (LinkedIn, Indeed, Glassdoor, Workday, Lever, Greenhouse, and more)
- **Auto-Detection** — Automatically extracts company name, job title, location, and URL from job pages
- **One-Click Tracking** — Save applications instantly without typing
- **Duplicate Warnings** — Alerts you if you've already applied to that company
- **Dashboard** — Clean web UI with table view, stats, and filters
- **Bulk Actions** — Select multiple applications to update status or delete
- **Import/Export** — Paste from Notion/Excel or upload CSV; export your data anytime

## Quick Install

### Prerequisites
- Node.js 18+ 
- npm or yarn

### One-Line Install

```bash
git clone https://github.com/YOUR_USERNAME/applyed.git && cd applyed && npm install && npm start
```

### Manual Install

```bash
# Clone the repo
git clone https://github.com/YOUR_USERNAME/applyed.git
cd applyed

# Install dependencies
npm install

# Start the server
npm start
```

Server runs at `http://localhost:3002`

## Chrome Extension Setup

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top right)
3. Click **Load unpacked**
4. Select the `extension` folder from this repo
5. Done! You'll see the Applyed icon in your toolbar

## Usage

### Tracking Applications
1. Browse to any job posting (LinkedIn, Indeed, Workday, etc.)
2. Click the blue **"📋 Track with Applyed"** button (bottom right)
3. Verify the auto-detected info and click **Track Application**

### Dashboard
- Visit `http://localhost:3002` to see all your applications
- Use checkboxes to select multiple applications
- Bulk update status or delete with one click
- Search and filter by status

### Import Existing Applications
1. Click **📥 Import** in the dashboard
2. Paste from Notion/Excel (tab or comma separated)
3. Or upload a CSV file
4. Preview and import

### Export
Click **📤 Export** to download all applications as CSV.

## Supported Job Sites

- ✅ LinkedIn
- ✅ Indeed
- ✅ Glassdoor
- ✅ Workday (myworkdayjobs.com)
- ✅ Lever
- ✅ Greenhouse
- ✅ Ashby
- ✅ SmartRecruiters
- ✅ Company career pages (generic detection)

## Configuration

### Change Server URL (Extension)
If running the server elsewhere:
1. Click the Applyed extension icon
2. Update the Server URL field
3. Click Save

### Environment Variables
```bash
PORT=3002  # Change server port
```

## Tech Stack

- **Backend:** Express.js + JSON file storage
- **Frontend:** Vanilla JavaScript (no framework)
- **Extension:** Chrome Manifest V3

## Data Storage

All data is stored locally in `data/applications.json`. Your data never leaves your machine.

## Contributing

PRs welcome! Feel free to add support for more job sites.

## License

MIT

---

Built with ☕ and Claude in one afternoon.
