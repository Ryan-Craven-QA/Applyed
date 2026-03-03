#!/bin/bash
# Applyed Quick Install Script

set -e

echo "🎯 Installing Applyed..."

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is required. Please install Node.js 18+ first."
    echo "   https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js 18+ required. You have $(node -v)"
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Create data directory
mkdir -p data
if [ ! -f data/applications.json ]; then
    cp data/applications.json.example data/applications.json
fi

echo ""
echo "✅ Applyed installed successfully!"
echo ""
echo "To start the server:"
echo "  npm start"
echo ""
echo "Then open http://localhost:3002"
echo ""
echo "To install the Chrome extension:"
echo "  1. Open chrome://extensions/"
echo "  2. Enable Developer mode"
echo "  3. Click 'Load unpacked'"
echo "  4. Select the 'extension' folder"
echo ""
