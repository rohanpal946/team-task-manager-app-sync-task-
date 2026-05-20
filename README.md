# SyncTask: Premium Team Task Manager (Full-Stack)

SyncTask is a visually stunning, lightweight full-stack **Team Task Manager** built to be highly accessible yet production-grade. Designed specifically with clear monolithic patterns, it serves as an excellent foundation for fresher/junior developers to master RESTful APIs, relational databases, token-based authentication, and role-based access control (RBAC).

The frontend is built using **Vanilla HTML5, CSS3, and modern DOM-controlled JavaScript** served dynamically from a robust **Node.js & Express** backend. The database uses **SQLite3** via standard SQL queries, providing zero-configuration setup for immediate development.

---

## 🎨 Premium Dark Visuals

SyncTask boasts a premium, high-end visual design system including:
- **Glassmorphic Theme**: Sophisticated translucent components (`backdrop-filter: blur()`) set against a rich deep obsidian background.
- **Fluid Layout**: Fully responsive CSS Grid and Flexbox templates that collapse elegantly for tablet and mobile viewports.
- **Micro-Animations**: SVG progress charts (pure CSS stroke offsets), animated metric cards, glowing border transitions, and hover-triggered micro-translations.
- **Modern Typography**: Native styling paired with the highly legible **Outfit** font from Google Fonts.

---

## 🛠️ Tech Stack & Simplicity

To keep the application simple and easy to debug:
1. **No Frontend Frameworks (React/Vue/Next)**: No complex component life-cycles, hooks, bundle compilation, or heavy packages to slow down load times. Simple DOM selectors and standard fetch integrations.
2. **Monolithic Node.js + Express**: The entire application runs inside a single, highly readable file (`server.js`) coordinating core routing, authentication middleware, and database tables.
3. **Transparent Raw SQL**: Instead of relying on a magical ORM (like Prisma or Sequelize) which abstracts away database mechanics, SyncTask writes pure SQL statements (`CREATE TABLE`, `SELECT JOIN`, etc.) showing exactly how relational data connects.

---

## 🔑 Pre-seeded Accounts & User Roles

SyncTask automatically configures and seeds the database on its very first boot with two accounts:

### 1. 👑 Project Administrator (Admin)
- **Email**: `admin@taskmanager.com`
- **Password**: `admin123`
- **Privileges**: Full administrative authority. Admins can create new projects, add and remove team members, create and assign tasks, and delete projects/tasks.

### 2. 👥 Team Participant (Member)
- **Email**: `member@taskmanager.com`
- **Password**: `member123`
- **Privileges**: Team member access. Members can view their dashboard, view projects they have been invited to, check tasks assigned to them, and transition the task status (e.g. from `TO DO` -> `IN PROGRESS` -> `IN REVIEW` -> `COMPLETED`). Members are strictly blocked from editing core project configurations, inviting members, or deleting items.

---

## 🚀 Fast Local Execution

Follow these simple steps to run the application on your computer:

### 1. Prerequisite
Make sure you have **Node.js** (v16+) installed.

### 2. Setup Files
Set your workspace to the project directory:
```bash
# Verify files exist in your workspace
package.json
server.js
public/
  index.html
  login.html
  style.css
  app.js
```

### 3. Install Dependencies
Run the package installation script:
```bash
npm install
```
This automatically installs:
- `express` (routing & file server)
- `sqlite3` (database driver)
- `bcryptjs` (secure password hashing)
- `jsonwebtoken` (JWT creation & decoding)
- `cookie-parser` (secure cookie reader)

### 4. Boot Up the Server
Start the monolithic server:
```bash
npm start
```

You should see the console output:
```text
Connected to the SQLite database.
Database tables verified/created successfully.
Seeding initial database content...
Database seeded successfully.
Server is running at http://localhost:3000
```

### 5. Access the App
Open your browser and navigate to: **[http://localhost:3000](http://localhost:3000)**

---

## ☁️ Deployment Guide: Railway

Railway is the most seamless platform for deploying full-stack Node.js projects. Since SyncTask is configured out-of-the-box with a standard `npm start` script, deploying is incredibly easy.

Because SQLite stores data in a local file (`database.sqlite`), Railway's default ephemeral container file system will reset the database whenever the server restarts or redeploys. To make the database **fully permanent**, use **Method 1** below.

### Method 1: SQLite with Persistent Volume (Recommended - Easiest!)
This allows you to keep SQLite as your database without modifying a single line of code!

1. Create a GitHub repository and push your project files.
2. Go to [Railway](https://railway.app/) and create a new project.
3. Choose **"Deploy from GitHub repo"** and select your SyncTask repository.
4. Once the service is created, go to the **Settings** tab of your service.
5. Scroll down to the **Volumes** section and click **"Mount Volume"**.
6. Set the mount path to `/app/data` or simply `/app` (since the database file is generated in the root directory, mounting a volume to `/app` will persist all project code and your SQLite database permanently).
7. Save the volume mount, and Railway will automatically trigger a permanent deployment!

---

### Method 2: Migrating to PostgreSQL (Standard Production Stack)
If you want to use a separate dedicated database server, Node's modular design makes transitioning to PostgreSQL incredibly straightforward:

1. Add a PostgreSQL connection pool by installing the `pg` package:
   ```bash
   npm install pg
   ```
2. Modify the database initialization inside `server.js`:
   Replace the `sqlite3` database instantiator with standard Postgres connection pools:
   ```javascript
   const { Pool } = require('pg');
   const pool = new Pool({
     connectionString: process.env.DATABASE_URL,
     ssl: { rejectUnauthorized: false }
   });

   // Simple adaptation helper
   const dbQuery = (text, params) => pool.query(text, params);
   ```
3. Provision a **Postgres Database** on Railway in 1-click.
4. Bind the database to your Node service, and Railway will automatically populate the `DATABASE_URL` environment variable.

---

## 🔒 Security & Robust REST APIs

- **Secure Session Cooking**: Authentication tokens are generated as secure JSON Web Tokens (JWT) and stored inside client browsers via **HTTP-only cookies**. This prevents XSS (Cross-Site Scripting) attacks from stealing user credentials.
- **Password Salting**: Users' plaintext passwords are encrypted using high-intensity **bcryptjs** hashing before being stored in the database.
- **Route Authorization**: Specific endpoints like project creation (`POST /api/projects`), member invitations (`POST /api/projects/:id/members`), and task creations (`POST /api/projects/:id/tasks`) are protected by a `requireRole('ADMIN')` middleware, securing your backend against malicious API queries.
