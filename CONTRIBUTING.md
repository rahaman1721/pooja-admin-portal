# Contributing to Pooja Coconut Scan AI Admin Portal

Thank you for your interest in contributing!

## Local Development Setup
```bash
# 1. Install frontend dependencies
npm install

# 2. Install Express backend dependencies
cd server && npm install && cd ..

# 3. Start backend REST API (port 5000)
npm run server

# 4. Start frontend Vite dev server (port 5173)
npm run dev
```

## Pull Request Checklist
- [ ] `npm run build` completes cleanly with 0 errors
- [ ] Server REST routes verified (`node --check server/index.js`)
- [ ] No hardcoded secrets, tokens, or credentials committed
- [ ] UI changes verified across desktop and mobile viewports
