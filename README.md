# Planit-Web

This repository contains two parts:

- `backend/` — Express + Mongoose API server
- `frontend/` — React app (Create React App)

Safe development setup
----------------------

To ensure contributors get an identical, working copy without deleting files from anyone's working tree, follow these steps after cloning or pulling:

1. From the repository root run the helper script (PowerShell):

```powershell
.
\scripts\setup-dev.ps1
```

2. That script will install backend dependencies with `npm install` and frontend dependencies with `npm ci` (if `package-lock.json` exists) or `npm install` otherwise.

3. After installation you can start the servers:

```powershell
# backend
cd backend; npm run dev

# frontend
cd frontend; npm start
```

Why this approach
------------------
- We will not remove any files from history or delete tracked files automatically — that prevents surprising deletions for collaborators.
- Instead, we provide a reproducible install path so everyone can obtain the same dependency tree locally (via `npm ci` where locks exist).
- If you want a history rewrite to remove committed dependency directories (not recommended without coordination), we can plan that as a separate, careful operation.
