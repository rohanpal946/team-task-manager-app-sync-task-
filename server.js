const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_team_task_manager_key_2026';
const DB_PATH = path.join(__dirname, 'database.sqlite');

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Connect to SQLite Database
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to the SQLite database.');
    initializeDatabase();
  }
});

// Promise-based Database Helpers for clean async/await syntax (very helpful for juniors!)
const dbRun = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
};

const dbGet = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const dbAll = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

// Database Schema Initialization
async function initializeDatabase() {
  try {
    // 1. Users Table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT CHECK(role IN ('ADMIN', 'MEMBER')) NOT NULL DEFAULT 'MEMBER'
      )
    `);

    // 2. Projects Table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        owner_id INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `);

    // 3. Project Members (Many-to-Many relationship)
    await dbRun(`
      CREATE TABLE IF NOT EXISTS project_members (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        role TEXT CHECK(role IN ('ADMIN', 'MEMBER')) NOT NULL DEFAULT 'MEMBER',
        UNIQUE(project_id, user_id),
        FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `);

    // 4. Tasks Table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        status TEXT CHECK(status IN ('TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE')) NOT NULL DEFAULT 'TODO',
        priority TEXT CHECK(priority IN ('LOW', 'MEDIUM', 'HIGH')) NOT NULL DEFAULT 'MEDIUM',
        due_date TEXT,
        assignee_id INTEGER,
        project_id INTEGER NOT NULL,
        creator_id INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (assignee_id) REFERENCES users (id) ON DELETE SET NULL,
        FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
        FOREIGN KEY (creator_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `);

    console.log('Database tables verified/created successfully.');
    await seedDatabase();
  } catch (error) {
    console.error('Error initializing database schema:', error);
  }
}

// Seed Initial Data (Admin, Member, and a sample project with tasks)
async function seedDatabase() {
  try {
    const userCount = await dbGet('SELECT COUNT(*) as count FROM users');
    if (userCount.count > 0) {
      return; // Already seeded
    }

    console.log('Seeding initial database content...');

    // Passwords for initial accounts
    const adminPasswordHash = await bcrypt.hash('admin123', 10);
    const memberPasswordHash = await bcrypt.hash('member123', 10);

    // Create Admin
    const adminUser = await dbRun(
      'INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?)',
      ['admin@taskmanager.com', adminPasswordHash, 'Alex (Admin)', 'ADMIN']
    );

    // Create Member
    const memberUser = await dbRun(
      'INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?)',
      ['member@taskmanager.com', memberPasswordHash, 'Sam (Member)', 'MEMBER']
    );

    // Create a Sample Project (Owned by Admin)
    const project = await dbRun(
      'INSERT INTO projects (name, description, owner_id) VALUES (?, ?, ?)',
      ['Apollo Product Launch', 'Main track for setting up the Apollo product marketing and release campaign.', adminUser.id]
    );

    // Add Admin and Member as Project Members
    await dbRun(
      'INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)',
      [project.id, adminUser.id, 'ADMIN']
    );
    await dbRun(
      'INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)',
      [project.id, memberUser.id, 'MEMBER']
    );

    // Create Seed Tasks
    const today = new Date();
    const formatOffsetDate = (offsetDays) => {
      const d = new Date(today);
      d.setDate(today.getDate() + offsetDays);
      return d.toISOString().split('T')[0];
    };

    await dbRun(
      `INSERT INTO tasks (title, description, status, priority, due_date, assignee_id, project_id, creator_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'Design Marketing Landing Page',
        'Draft premium dark-themed layout and design visual assets for the Apollo launch.',
        'IN_PROGRESS',
        'HIGH',
        formatOffsetDate(3),
        memberUser.id,
        project.id,
        adminUser.id
      ]
    );

    await dbRun(
      `INSERT INTO tasks (title, description, status, priority, due_date, assignee_id, project_id, creator_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'Configure Payment Gateway',
        'Integrate Stripe API endpoints for handling customer subscriptions.',
        'TODO',
        'HIGH',
        formatOffsetDate(5),
        null,
        project.id,
        adminUser.id
      ]
    );

    await dbRun(
      `INSERT INTO tasks (title, description, status, priority, due_date, assignee_id, project_id, creator_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'Approve Press Release Copy',
        'Review final copy of the press release document before sending it to publishers.',
        'IN_REVIEW',
        'MEDIUM',
        formatOffsetDate(-1), // OVERDUE
        adminUser.id,
        project.id,
        adminUser.id
      ]
    );

    await dbRun(
      `INSERT INTO tasks (title, description, status, priority, due_date, assignee_id, project_id, creator_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'Setup Analytical Dashboard',
        'Connect database metrics to custom backend report queries.',
        'DONE',
        'LOW',
        formatOffsetDate(-4),
        memberUser.id,
        project.id,
        adminUser.id
      ]
    );

    console.log('Database seeded successfully.');
  } catch (error) {
    console.error('Error seeding database:', error);
  }
}

// Authentication Middleware
async function authenticateToken(req, res, next) {
  const token = req.cookies.token || (req.headers['authorization'] && req.headers['authorization'].split(' ')[1]);

  if (!token) {
    return res.status(401).json({ error: 'Access denied. Please log in.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await dbGet('SELECT id, email, name, role FROM users WHERE id = ?', [decoded.id]);
    
    if (!user) {
      res.clearCookie('token');
      return res.status(401).json({ error: 'User session no longer valid.' });
    }

    req.user = user;
    next();
  } catch (err) {
    res.clearCookie('token');
    return res.status(403).json({ error: 'Session expired or invalid token.' });
  }
}

// Role-Based Access Control Helper (Checks user role)
function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      return res.status(403).json({ error: `Forbidden. Requires ${role} role.` });
    }
    next();
  };
}

// ----------------------------------------------------
// REST API ROUTES
// ----------------------------------------------------

// --- Authentication Endpoints ---

// User Signup
app.post('/api/auth/signup', async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }

  const userRole = role === 'ADMIN' ? 'ADMIN' : 'MEMBER'; // Safeguard roles

  try {
    const existingUser = await dbGet('SELECT id FROM users WHERE email = ?', [email.toLowerCase()]);
    if (existingUser) {
      return res.status(400).json({ error: 'Email is already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await dbRun(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [name, email.toLowerCase(), passwordHash, userRole]
    );

    // Issue JWT
    const token = jwt.sign({ id: result.id, role: userRole }, JWT_SECRET, { expiresIn: '24h' });
    
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    });

    res.status(201).json({
      message: 'Signup successful',
      user: { id: result.id, name, email: email.toLowerCase(), role: userRole }
    });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Database error occurred during signup.' });
  }
});

// User Login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const user = await dbGet('SELECT * FROM users WHERE email = ?', [email.toLowerCase()]);
    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    // Issue JWT
    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '24h' });

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    });

    res.json({
      message: 'Login successful',
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// Get Current User
app.get('/api/auth/me', authenticateToken, (req, res) => {
  res.json({ user: req.user });
});

// User Logout
app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logged out successfully' });
});


// --- Project Management Endpoints ---

// Get all projects for logged-in user (User must be owner or project member)
app.get('/api/projects', authenticateToken, async (req, res) => {
  try {
    const projects = await dbAll(
      `SELECT DISTINCT p.*, u.name as owner_name, 
       (SELECT COUNT(*) FROM project_members WHERE project_id = p.id) as member_count,
       (SELECT COUNT(*) FROM tasks WHERE project_id = p.id) as task_count
       FROM projects p
       JOIN users u ON p.owner_id = u.id
       LEFT JOIN project_members pm ON p.id = pm.project_id
       WHERE p.owner_id = ? OR pm.user_id = ?
       ORDER BY p.id DESC`,
      [req.user.id, req.user.id]
    );
    res.json(projects);
  } catch (err) {
    console.error('Fetch projects error:', err);
    res.status(500).json({ error: 'Database error fetching projects.' });
  }
});

// Create a Project (Admin Only)
app.post('/api/projects', authenticateToken, requireRole('ADMIN'), async (req, res) => {
  const { name, description } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Project name is required.' });
  }

  try {
    // Insert Project
    const projectResult = await dbRun(
      'INSERT INTO projects (name, description, owner_id) VALUES (?, ?, ?)',
      [name, description || '', req.user.id]
    );

    // Auto-add creator as Admin in project_members
    await dbRun(
      'INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)',
      [projectResult.id, req.user.id, 'ADMIN']
    );

    res.status(201).json({
      message: 'Project created successfully',
      project: { id: projectResult.id, name, description, owner_id: req.user.id }
    });
  } catch (err) {
    console.error('Create project error:', err);
    res.status(500).json({ error: 'Failed to create project.' });
  }
});

// Get detailed Project (includes Tasks, Members, and Stats)
app.get('/api/projects/:id', authenticateToken, async (req, res) => {
  const projectId = req.params.id;

  try {
    // Verify membership or ownership
    const isMember = await dbGet(
      `SELECT id FROM projects WHERE id = ? AND owner_id = ? 
       UNION 
       SELECT id FROM project_members WHERE project_id = ? AND user_id = ?`,
      [projectId, req.user.id, projectId, req.user.id]
    );

    if (!isMember) {
      return res.status(403).json({ error: 'Access denied to this project.' });
    }

    const project = await dbGet(
      'SELECT p.*, u.name as owner_name FROM projects p JOIN users u ON p.owner_id = u.id WHERE p.id = ?',
      [projectId]
    );

    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    res.json(project);
  } catch (err) {
    console.error('Fetch project details error:', err);
    res.status(500).json({ error: 'Failed to retrieve project details.' });
  }
});

// Delete Project (Admin Only)
app.delete('/api/projects/:id', authenticateToken, requireRole('ADMIN'), async (req, res) => {
  const projectId = req.params.id;

  try {
    // Verify ownership or admin privileges
    const project = await dbGet('SELECT id, owner_id FROM projects WHERE id = ?', [projectId]);
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    await dbRun('DELETE FROM projects WHERE id = ?', [projectId]);
    res.json({ message: 'Project deleted successfully.' });
  } catch (err) {
    console.error('Delete project error:', err);
    res.status(500).json({ error: 'Failed to delete project.' });
  }
});


// --- Project Member Management Endpoints ---

// Get all members of a project
app.get('/api/projects/:id/members', authenticateToken, async (req, res) => {
  const projectId = req.params.id;

  try {
    const members = await dbAll(
      `SELECT u.id, u.name, u.email, pm.role 
       FROM users u 
       JOIN project_members pm ON u.id = pm.user_id 
       WHERE pm.project_id = ?`,
      [projectId]
    );
    res.json(members);
  } catch (err) {
    console.error('Fetch project members error:', err);
    res.status(500).json({ error: 'Failed to fetch members.' });
  }
});

// Add a member to a project (Admin Only)
app.post('/api/projects/:id/members', authenticateToken, requireRole('ADMIN'), async (req, res) => {
  const projectId = req.params.id;
  const { email, role } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Member email is required.' });
  }

  const memberRole = role === 'ADMIN' ? 'ADMIN' : 'MEMBER';

  try {
    // Check if target user exists
    const user = await dbGet('SELECT id, name, email FROM users WHERE email = ?', [email.toLowerCase()]);
    if (!user) {
      return res.status(404).json({ error: `User with email '${email}' not found. Please ask them to sign up first.` });
    }

    // Check if user is already a member
    const existingMember = await dbGet(
      'SELECT id FROM project_members WHERE project_id = ? AND user_id = ?',
      [projectId, user.id]
    );

    if (existingMember) {
      return res.status(400).json({ error: 'User is already a member of this project.' });
    }

    // Add to project
    await dbRun(
      'INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)',
      [projectId, user.id, memberRole]
    );

    res.status(201).json({
      message: 'Member added successfully',
      member: { id: user.id, name: user.name, email: user.email, role: memberRole }
    });
  } catch (err) {
    console.error('Add member error:', err);
    res.status(500).json({ error: 'Failed to add member to the project.' });
  }
});

// Remove a member from a project (Admin Only)
app.delete('/api/projects/:id/members/:userId', authenticateToken, requireRole('ADMIN'), async (req, res) => {
  const projectId = req.params.id;
  const userId = req.params.userId;

  try {
    // Prevent removing project owner
    const project = await dbGet('SELECT owner_id FROM projects WHERE id = ?', [projectId]);
    if (project && project.owner_id == userId) {
      return res.status(400).json({ error: 'Cannot remove the project owner from the team.' });
    }

    await dbRun('DELETE FROM project_members WHERE project_id = ? AND user_id = ?', [projectId, userId]);
    res.json({ message: 'Member removed successfully.' });
  } catch (err) {
    console.error('Remove member error:', err);
    res.status(500).json({ error: 'Failed to remove member.' });
  }
});


// --- Task Management Endpoints ---

// Get all tasks for a project
app.get('/api/projects/:id/tasks', authenticateToken, async (req, res) => {
  const projectId = req.params.id;

  try {
    const tasks = await dbAll(
      `SELECT t.*, u.name as assignee_name, u.email as assignee_email, c.name as creator_name
       FROM tasks t
       LEFT JOIN users u ON t.assignee_id = u.id
       JOIN users c ON t.creator_id = c.id
       WHERE t.project_id = ?
       ORDER BY t.id DESC`,
      [projectId]
    );
    res.json(tasks);
  } catch (err) {
    console.error('Fetch project tasks error:', err);
    res.status(500).json({ error: 'Failed to fetch tasks.' });
  }
});

// Create a Task in a project (Admin Only)
app.post('/api/projects/:id/tasks', authenticateToken, requireRole('ADMIN'), async (req, res) => {
  const projectId = req.params.id;
  const { title, description, priority, due_date, assignee_id } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Task title is required.' });
  }

  const taskPriority = ['LOW', 'MEDIUM', 'HIGH'].includes(priority) ? priority : 'MEDIUM';

  try {
    // Verify assignee exists and is a member of the project
    let targetAssigneeId = null;
    if (assignee_id) {
      const isMember = await dbGet(
        'SELECT id FROM project_members WHERE project_id = ? AND user_id = ?',
        [projectId, assignee_id]
      );
      if (!isMember) {
        return res.status(400).json({ error: 'Assignee is not a member of this project.' });
      }
      targetAssigneeId = assignee_id;
    }

    const taskResult = await dbRun(
      `INSERT INTO tasks (title, description, status, priority, due_date, assignee_id, project_id, creator_id)
       VALUES (?, ?, 'TODO', ?, ?, ?, ?, ?)`,
      [title, description || '', taskPriority, due_date || null, targetAssigneeId, projectId, req.user.id]
    );

    const newTask = await dbGet(
      `SELECT t.*, u.name as assignee_name, c.name as creator_name
       FROM tasks t
       LEFT JOIN users u ON t.assignee_id = u.id
       JOIN users c ON t.creator_id = c.id
       WHERE t.id = ?`,
      [taskResult.id]
    );

    res.status(201).json({
      message: 'Task created successfully',
      task: newTask
    });
  } catch (err) {
    console.error('Create task error:', err);
    res.status(500).json({ error: 'Failed to create task.' });
  }
});

// Update Task status or details (RBAC: Members can ONLY update status/assignee, Admin can update everything)
app.put('/api/tasks/:id', authenticateToken, async (req, res) => {
  const taskId = req.params.id;
  const { title, description, priority, due_date, assignee_id, status } = req.body;

  try {
    const task = await dbGet('SELECT * FROM tasks WHERE id = ?', [taskId]);
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    // Verify user belongs to this task's project
    const isMember = await dbGet(
      'SELECT role FROM project_members WHERE project_id = ? AND user_id = ?',
      [task.project_id, req.user.id]
    );

    if (!isMember) {
      return res.status(403).json({ error: 'Access denied to this project.' });
    }

    // Apply strict Role-Based Access Control (RBAC)
    if (req.user.role === 'MEMBER') {
      // Members can only update status
      if (title !== undefined || description !== undefined || priority !== undefined || due_date !== undefined || assignee_id !== undefined) {
        return res.status(403).json({ error: 'Forbidden. Members can only transition task statuses.' });
      }

      if (status) {
        if (!['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'].includes(status)) {
          return res.status(400).json({ error: 'Invalid task status.' });
        }
        await dbRun('UPDATE tasks SET status = ? WHERE id = ?', [status, taskId]);
      }
    } else {
      // Admins can update everything
      const updateFields = [];
      const params = [];

      if (title !== undefined) { updateFields.push('title = ?'); params.push(title); }
      if (description !== undefined) { updateFields.push('description = ?'); params.push(description); }
      if (priority !== undefined) { updateFields.push('priority = ?'); params.push(priority); }
      if (due_date !== undefined) { updateFields.push('due_date = ?'); params.push(due_date || null); }
      if (status !== undefined) { updateFields.push('status = ?'); params.push(status); }

      if (assignee_id !== undefined) {
        if (assignee_id) {
          // Check if assignee is member
          const isMember = await dbGet(
            'SELECT id FROM project_members WHERE project_id = ? AND user_id = ?',
            [task.project_id, assignee_id]
          );
          if (!isMember) {
            return res.status(400).json({ error: 'Assignee is not a member of this project.' });
          }
          updateFields.push('assignee_id = ?');
          params.push(assignee_id);
        } else {
          updateFields.push('assignee_id = ?');
          params.push(null);
        }
      }

      if (updateFields.length > 0) {
        params.push(taskId);
        await dbRun(`UPDATE tasks SET ${updateFields.join(', ')} WHERE id = ?`, params);
      }
    }

    const updatedTask = await dbGet(
      `SELECT t.*, u.name as assignee_name, c.name as creator_name
       FROM tasks t
       LEFT JOIN users u ON t.assignee_id = u.id
       JOIN users c ON t.creator_id = c.id
       WHERE t.id = ?`,
      [taskId]
    );

    res.json({
      message: 'Task updated successfully',
      task: updatedTask
    });
  } catch (err) {
    console.error('Update task error:', err);
    res.status(500).json({ error: 'Failed to update task.' });
  }
});

// Delete Task (Admin Only)
app.delete('/api/tasks/:id', authenticateToken, requireRole('ADMIN'), async (req, res) => {
  const taskId = req.params.id;

  try {
    const task = await dbGet('SELECT id FROM tasks WHERE id = ?', [taskId]);
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    await dbRun('DELETE FROM tasks WHERE id = ?', [taskId]);
    res.json({ message: 'Task deleted successfully.' });
  } catch (err) {
    console.error('Delete task error:', err);
    res.status(500).json({ error: 'Failed to delete task.' });
  }
});


// Serve main index and login files directly on fallback
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Startup Server
app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
