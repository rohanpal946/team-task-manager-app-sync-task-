/**
 * SyncTask - Team Task Manager Frontend Controller
 * Written in highly clean, transparent Vanilla JavaScript.
 * Perfect for freshers to understand DOM manipulation and API integration.
 */

// Global State
let currentUser = null;
let projects = [];
let activeProjectId = localStorage.getItem('activeProjectId') || null;
let activeTasks = [];
let selectedTaskId = null; // For modal detail tracking

// DOM Elements - Navigation & Core
const sidebarName = document.getElementById('user-name');
const sidebarRole = document.getElementById('user-role');
const sidebarAvatar = document.getElementById('user-avatar');
const logoutBtn = document.getElementById('logout-btn');
const pageTitleLabel = document.getElementById('page-title-label');
const globalProjectSelect = document.getElementById('global-project-select');

// DOM Elements - View Sections
const menuItems = {
  dashboard: document.getElementById('menu-dashboard'),
  board: document.getElementById('menu-board'),
  projects: document.getElementById('menu-projects'),
  team: document.getElementById('menu-team')
};

const views = {
  dashboard: document.getElementById('view-dashboard'),
  board: document.getElementById('view-board'),
  projects: document.getElementById('view-projects'),
  team: document.getElementById('view-team')
};

// ----------------------------------------------------
// 1. APPLICATION INITIALIZATION & SESSION
// ----------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  initializeSession();
  setupNavigation();
  setupModalListeners();
  setupFormHandlers();
});

// Verify user session against backend JWT cookie
async function initializeSession() {
  try {
    const res = await fetch('/api/auth/me');
    if (!res.ok) {
      // Not authenticated, redirect to login page
      window.location.href = '/login';
      return;
    }

    const data = await res.json();
    currentUser = data.user;

    // Apply Admin Class to Body to show/hide admin UI elements via CSS
    if (currentUser.role === 'ADMIN') {
      document.body.classList.add('is-admin');
    } else {
      document.body.classList.remove('is-admin');
    }

    // Populate Sidebar profile details
    sidebarName.innerText = currentUser.name;
    sidebarRole.innerText = currentUser.role === 'ADMIN' ? 'Project Administrator' : 'Team Member';
    sidebarAvatar.innerText = currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);

    // Fetch and load initial project listing
    await loadProjects();
  } catch (err) {
    console.error('Session initialization error:', err);
    window.location.href = '/login';
  }
}

// ----------------------------------------------------
// 2. PROJECT DATA FETCHING & SWITCHING
// ----------------------------------------------------

async function loadProjects() {
  try {
    const res = await fetch('/api/projects');
    if (!res.ok) throw new Error('Failed to fetch projects');

    projects = await res.json();

    // Populate global select switcher
    globalProjectSelect.innerHTML = '';
    
    if (projects.length === 0) {
      globalProjectSelect.innerHTML = '<option value="">No Active Projects</option>';
      activeProjectId = null;
      localStorage.removeItem('activeProjectId');
      renderEmptyState();
      return;
    }

    projects.forEach(p => {
      const option = document.createElement('option');
      option.value = p.id;
      option.innerText = p.name;
      globalProjectSelect.appendChild(option);
    });

    // Handle Active Project selection logic
    const exists = projects.some(p => p.id == activeProjectId);
    if (!activeProjectId || !exists) {
      // Default to the first project
      activeProjectId = projects[0].id;
      localStorage.setItem('activeProjectId', activeProjectId);
    }

    globalProjectSelect.value = activeProjectId;

    // Trigger loading and rendering active project data
    await refreshActiveProjectData();
  } catch (err) {
    console.error('Error loading projects:', err);
  }
}

// Reload project and task records, then refresh active view
async function refreshActiveProjectData() {
  if (!activeProjectId) return;
  
  try {
    // 1. Fetch current project metadata
    const projRes = await fetch(`/api/projects/${activeProjectId}`);
    if (!projRes.ok) throw new Error('Project details failed');
    const activeProject = await projRes.json();

    // Update board labels
    document.getElementById('board-project-name').innerText = activeProject.name;
    document.getElementById('board-project-desc').innerText = activeProject.description || 'No description provided.';

    // 2. Fetch project tasks
    const tasksRes = await fetch(`/api/projects/${activeProjectId}/tasks`);
    if (!tasksRes.ok) throw new Error('Project tasks failed');
    activeTasks = await tasksRes.json();

    // 3. Render appropriate view elements
    renderCurrentActiveView();
  } catch (err) {
    console.error('Error refreshing project data:', err);
  }
}

// Trigger state when no project exists in the database
function renderEmptyState() {
  // Empty projects dashboard lists
  document.getElementById('projects-list-container').innerHTML = `
    <div style="grid-column: 1/-1; text-align: center; padding: 50px;" class="glass-panel">
      <h3 style="margin-bottom: 10px;">Welcome to SyncTask!</h3>
      <p style="color: var(--text-muted); margin-bottom: 20px;">You are not associated with any projects yet.</p>
      <button class="btn btn-primary admin-only" onclick="openModal('modal-create-project')">Create Your First Project</button>
      <p class="member-only" style="color: var(--text-muted); font-size: 0.9rem;">Please contact an Admin to add you to a project team.</p>
    </div>
  `;
  document.getElementById('urgent-tasks-container').innerHTML = '<div style="color: var(--text-muted); text-align: center; padding-top: 40px;">No active project workspace.</div>';
  document.getElementById('stat-total-tasks').innerText = '0';
  document.getElementById('stat-progress-tasks').innerText = '0';
  document.getElementById('stat-completed-tasks').innerText = '0';
  document.getElementById('stat-overdue-tasks').innerText = '0';
  document.getElementById('stat-chart-ring').style.strokeDashoffset = '440';
  document.getElementById('stat-chart-text').innerText = '0%';
}

// Project select switcher callback listener
globalProjectSelect.addEventListener('change', (e) => {
  if (e.target.value) {
    activeProjectId = e.target.value;
    localStorage.setItem('activeProjectId', activeProjectId);
    refreshActiveProjectData();
  }
});

// ----------------------------------------------------
// 3. SIDEBAR NAVIGATION & ROUTING
// ----------------------------------------------------

function setupNavigation() {
  // Setup click triggers on all sidebar buttons
  Object.keys(menuItems).forEach(key => {
    menuItems[key].addEventListener('click', () => {
      // Toggle sidebar button styles
      Object.values(menuItems).forEach(item => item.classList.remove('active'));
      menuItems[key].classList.add('active');

      // Toggle visible container
      Object.values(views).forEach(view => view.classList.remove('active'));
      views[key].classList.add('active');

      // Update Top Page title
      let title = 'Dashboard Overview';
      if (key === 'board') title = 'Kanban Task Board';
      else if (key === 'projects') title = 'All Team Projects';
      else if (key === 'team') title = 'Project Team Workspace';
      
      pageTitleLabel.innerText = title;

      // Render the selected view's contents
      renderCurrentActiveView();
    });
  });

  // Logout Click Handler
  logoutBtn.addEventListener('click', async () => {
    if (confirm('Are you sure you want to log out?')) {
      try {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/login';
      } catch (err) {
        console.error('Logout failed:', err);
      }
    }
  });
}

// Route rendering trigger
function renderCurrentActiveView() {
  if (!activeProjectId) {
    renderEmptyState();
    return;
  }

  // Detect which view section is currently set to active
  if (views.dashboard.classList.contains('active')) {
    renderDashboardView();
  } else if (views.board.classList.contains('active')) {
    renderKanbanBoardView();
  } else if (views.projects.classList.contains('active')) {
    renderProjectsListView();
  } else if (views.team.classList.contains('active')) {
    renderTeamRosterView();
  }
}

// ----------------------------------------------------
// 4. RENDERING: DASHBOARD
// ----------------------------------------------------

function renderDashboardView() {
  const total = activeTasks.length;
  const completed = activeTasks.filter(t => t.status === 'DONE').length;
  const progress = activeTasks.filter(t => t.status === 'IN_PROGRESS' || t.status === 'IN_REVIEW').length;
  
  // Calculate Overdue tasks (tasks not DONE and past due date)
  const todayStr = new Date().toISOString().split('T')[0];
  const overdueTasks = activeTasks.filter(t => {
    return t.status !== 'DONE' && t.due_date && t.due_date < todayStr;
  });
  
  const overdueCount = overdueTasks.length;

  // Populate Dashboard counters
  document.getElementById('stat-total-tasks').innerText = total;
  document.getElementById('stat-progress-tasks').innerText = progress;
  document.getElementById('stat-completed-tasks').innerText = completed;
  document.getElementById('stat-overdue-tasks').innerText = overdueCount;

  // Render Visual Progress SVG Chart Ring
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  const strokeDashoffset = 440 - (440 * percentage) / 100;
  
  const ring = document.getElementById('stat-chart-ring');
  ring.style.strokeDashoffset = strokeDashoffset;
  document.getElementById('stat-chart-text').innerText = `${percentage}%`;

  // Render Urgent attention tasks panel (high priority or overdue - not completed)
  const urgentTasks = activeTasks.filter(t => {
    const isOverdue = t.due_date && t.due_date < todayStr;
    const isHigh = t.priority === 'HIGH';
    return t.status !== 'DONE' && (isOverdue || isHigh);
  });

  const urgentContainer = document.getElementById('urgent-tasks-container');
  urgentContainer.innerHTML = '';

  if (urgentTasks.length === 0) {
    urgentContainer.innerHTML = `
      <div style="color: var(--text-muted); text-align: center; padding-top: 50px;">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--success)" stroke-width="2" style="margin-bottom:10px;"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        <p>No urgent items requiring attention!</p>
      </div>
    `;
    return;
  }

  urgentTasks.forEach(task => {
    const isOverdue = task.due_date && task.due_date < todayStr && task.status !== 'DONE';
    
    const div = document.createElement('div');
    div.className = 'task-list-item';
    div.addEventListener('click', () => openTaskDetailsModal(task.id));

    div.innerHTML = `
      <div class="task-item-left">
        <span class="task-item-title">${escapeHtml(task.title)}</span>
        <div class="task-item-meta">
          <span class="badge badge-${task.priority.toLowerCase()}">${task.priority}</span>
          <span class="badge badge-${getStatusClassSuffix(task.status)}">${task.status.replace('_', ' ')}</span>
          ${task.assignee_name ? `<span>Assignee: <strong>${escapeHtml(task.assignee_name)}</strong></span>` : '<span style="color:var(--warning);">Unassigned</span>'}
        </div>
      </div>
      <div>
        <span class="${isOverdue ? 'badge badge-high' : 'badge badge-medium'}" style="font-size:0.75rem;">
          ${isOverdue ? 'OVERDUE' : `Due: ${task.due_date}`}
        </span>
      </div>
    `;
    urgentContainer.appendChild(div);
  });
}

// ----------------------------------------------------
// 5. RENDERING: KANBAN BOARD
// ----------------------------------------------------

function renderKanbanBoardView() {
  const priorityFilter = document.getElementById('filter-priority').value;
  
  // Clear columns
  const containers = {
    TODO: document.getElementById('cards-todo'),
    IN_PROGRESS: document.getElementById('cards-progress'),
    IN_REVIEW: document.getElementById('cards-review'),
    DONE: document.getElementById('cards-done')
  };

  Object.values(containers).forEach(c => c.innerHTML = '');

  // Filter tasks based on selected priority dropdown
  const filteredTasks = activeTasks.filter(t => {
    return priorityFilter === 'ALL' ? true : t.priority === priorityFilter;
  });

  // Keep track of counts
  const counts = { TODO: 0, IN_PROGRESS: 0, IN_REVIEW: 0, DONE: 0 };
  const todayStr = new Date().toISOString().split('T')[0];

  filteredTasks.forEach(task => {
    const column = task.status;
    if (!containers[column]) return;

    counts[column]++;

    const isOverdue = task.due_date && task.due_date < todayStr && task.status !== 'DONE';

    const card = document.createElement('div');
    card.className = `task-card priority-${task.priority}`;
    card.addEventListener('click', () => openTaskDetailsModal(task.id));

    card.innerHTML = `
      <h4 class="task-card-title">${escapeHtml(task.title)}</h4>
      <p class="task-card-desc">${escapeHtml(task.description || 'No description.')}</p>
      
      <div class="task-card-footer">
        <div class="task-card-date ${isOverdue ? 'overdue' : ''}">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline;"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          <span>${task.due_date ? task.due_date : 'No Limit'}</span>
        </div>
        
        <div class="task-card-assignee" title="${task.assignee_name ? `Assigned to ${task.assignee_name}` : 'Unassigned'}">
          ${task.assignee_name ? task.assignee_name.split(' ').map(n=>n[0]).join('').substring(0,2).toUpperCase() : '?'}
        </div>
      </div>
    `;

    containers[column].appendChild(card);
  });

  // Update counts in UI header slots
  document.getElementById('count-todo').innerText = counts.TODO;
  document.getElementById('count-progress').innerText = counts.IN_PROGRESS;
  document.getElementById('count-review').innerText = counts.IN_REVIEW;
  document.getElementById('count-done').innerText = counts.DONE;
}

// Watch priority filter changes
document.getElementById('filter-priority').addEventListener('change', renderKanbanBoardView);

// ----------------------------------------------------
// 6. RENDERING: PROJECTS LIST
// ----------------------------------------------------

function renderProjectsListView() {
  const container = document.getElementById('projects-list-container');
  container.innerHTML = '';

  if (projects.length === 0) {
    renderEmptyState();
    return;
  }

  projects.forEach(project => {
    const isActive = project.id == activeProjectId;
    
    const card = document.createElement('div');
    card.className = `project-card glass-panel ${isActive ? 'active-border' : ''}`;
    if (isActive) card.style.borderColor = 'var(--primary)';
    
    card.addEventListener('click', () => {
      activeProjectId = project.id;
      localStorage.setItem('activeProjectId', activeProjectId);
      globalProjectSelect.value = activeProjectId;
      
      // Select the project card, switch active and open Kanban board directly
      refreshActiveProjectData().then(() => {
        menuItems.board.click(); // Programmatically transition tabs to the Board view!
      });
    });

    card.innerHTML = `
      <div>
        <div class="project-card-header">
          <h3 class="project-card-title">${escapeHtml(project.name)}</h3>
          ${isActive ? '<span class="badge badge-progress" style="font-size:0.7rem;">Active</span>' : ''}
        </div>
        <p class="project-card-desc">${escapeHtml(project.description || 'No project description added.')}</p>
      </div>

      <div class="project-card-footer">
        <div>Owner: <strong>${escapeHtml(project.owner_name)}</strong></div>
        <div class="project-card-stats">
          <span>👥 ${project.member_count} Members</span>
          <span>📋 ${project.task_count} Tasks</span>
        </div>
      </div>
    `;
    container.appendChild(card);
  });
}

// ----------------------------------------------------
// 7. RENDERING: TEAM ROSTER
// ----------------------------------------------------

async function renderTeamRosterView() {
  const rosterContainer = document.getElementById('team-members-list');
  rosterContainer.innerHTML = '<tr><td colspan="4" style="text-align:center;">Loading team records...</td></tr>';

  try {
    const res = await fetch(`/api/projects/${activeProjectId}/members`);
    if (!res.ok) throw new Error('Roster fetch failed');
    const members = await res.json();

    rosterContainer.innerHTML = '';

    members.forEach(m => {
      const tr = document.createElement('tr');
      const initials = m.name.split(' ').map(n=>n[0]).join('').toUpperCase().substring(0, 2);

      tr.innerHTML = `
        <td>
          <div class="member-info-cell">
            <div class="member-avatar-cell">${initials}</div>
            <div>
              <div class="member-name">${escapeHtml(m.name)}</div>
              <div class="member-email">${escapeHtml(m.email)}</div>
            </div>
          </div>
        </td>
        <td>
          <span class="badge badge-${m.role === 'ADMIN' ? 'high' : 'todo'}">${m.role}</span>
        </td>
        <td>
          <span style="font-size: 0.9rem;">${m.role === 'ADMIN' ? 'Workspace Lead' : 'Team Participant'}</span>
        </td>
        <td class="admin-only" style="text-align: right;">
          <!-- Deletions only visible to admins -->
          <button class="btn btn-danger btn-sm" onclick="removeMemberFromProject(${m.id})" style="padding: 4px 8px; font-size: 0.75rem;">Remove</button>
        </td>
      `;

      rosterContainer.appendChild(tr);
    });

    if (members.length === 0) {
      rosterContainer.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);">No members joined.</td></tr>';
    }
  } catch (err) {
    console.error('Error rendering roster:', err);
    rosterContainer.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--danger);">Error loading roster records.</td></tr>';
  }
}

// Remove member from project (Admin Only Action)
window.removeMemberFromProject = async function(userId) {
  if (!confirm('Are you sure you want to remove this member from the project team?')) return;

  try {
    const res = await fetch(`/api/projects/${activeProjectId}/members/${userId}`, {
      method: 'DELETE'
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.error || 'Failed to remove member.');
      return;
    }

    alert('Member removed successfully.');
    // Reload projects structure & team view
    await loadProjects();
  } catch (err) {
    console.error('Remove member error:', err);
  }
};

// ----------------------------------------------------
// 8. MODAL CONTROLS & EVENT BINDINGS
// ----------------------------------------------------

function setupModalListeners() {
  // Modal triggers
  document.getElementById('quick-create-task-btn').addEventListener('click', () => openCreateTaskModal());
  document.getElementById('create-task-board-btn').addEventListener('click', () => openCreateTaskModal());
  document.getElementById('create-project-btn').addEventListener('click', () => openModal('modal-create-project'));
  document.getElementById('add-member-btn').addEventListener('click', () => openModal('modal-add-member'));

  // Close triggers
  document.getElementById('close-project-modal').addEventListener('click', () => closeModal('modal-create-project'));
  document.getElementById('cancel-project-modal').addEventListener('click', () => closeModal('modal-create-project'));
  
  document.getElementById('close-task-modal').addEventListener('click', () => closeModal('modal-create-task'));
  document.getElementById('cancel-task-modal').addEventListener('click', () => closeModal('modal-create-task'));

  document.getElementById('close-member-modal').addEventListener('click', () => closeModal('modal-add-member'));
  document.getElementById('cancel-member-modal').addEventListener('click', () => closeModal('modal-add-member'));

  document.getElementById('close-detail-modal').addEventListener('click', () => closeModal('modal-task-detail'));
}

window.openModal = function(id) {
  const overlay = document.getElementById(id);
  if (overlay) {
    overlay.style.display = 'flex';
    setTimeout(() => overlay.classList.add('active'), 10);
  }
};

window.closeModal = function(id) {
  const overlay = document.getElementById(id);
  if (overlay) {
    overlay.classList.remove('active');
    setTimeout(() => overlay.style.display = 'none', 200);
  }
};

// Open Create Task modal and fetch potential assignees (members of active project)
async function openCreateTaskModal() {
  if (!activeProjectId) {
    alert('Please create a project first.');
    return;
  }

  const select = document.getElementById('task-assignee');
  select.innerHTML = '<option value="">Unassigned</option>';

  try {
    const res = await fetch(`/api/projects/${activeProjectId}/members`);
    if (res.ok) {
      const members = await res.json();
      members.forEach(m => {
        const option = document.createElement('option');
        option.value = m.id;
        option.innerText = `${m.name} (${m.email})`;
        select.appendChild(option);
      });
    }
  } catch (err) {
    console.error('Failed to populate assignees in task modal:', err);
  }

  openModal('modal-create-task');
}

// Detailed View Modal of a Task card click
async function openTaskDetailsModal(taskId) {
  selectedTaskId = taskId;
  const task = activeTasks.find(t => t.id === taskId);
  if (!task) return;

  // Title & description details
  document.getElementById('task-detail-title').innerText = task.title;
  document.getElementById('task-detail-desc').innerText = task.description || 'No description provided for this task.';

  // Due Date Badge
  const due = document.getElementById('task-detail-due');
  due.innerText = task.due_date ? task.due_date : 'No Limit';
  
  const todayStr = new Date().toISOString().split('T')[0];
  if (task.due_date && task.due_date < todayStr && task.status !== 'DONE') {
    due.style.color = 'var(--danger)';
  } else {
    due.style.color = 'inherit';
  }

  // Priority Badge
  const priorityBadge = document.getElementById('task-detail-priority');
  priorityBadge.innerText = task.priority;
  priorityBadge.className = `badge badge-${task.priority.toLowerCase()}`;

  // Assignee & Creator labels
  document.getElementById('task-detail-assignee').innerText = task.assignee_name ? task.assignee_name : 'Unassigned';
  document.getElementById('task-detail-creator').innerText = `${task.creator_name || 'Admin'}`;

  // Pre-select active status inside drop value
  document.getElementById('task-detail-status').value = task.status;

  // Configure action bindings (Save & Deletion calls)
  const saveBtn = document.getElementById('save-task-detail-btn');
  const deleteBtn = document.getElementById('delete-task-action');

  // Deletion only for ADMINS
  if (currentUser.role === 'ADMIN') {
    deleteBtn.style.display = 'inline-flex';
  } else {
    deleteBtn.style.display = 'none';
  }

  openModal('modal-task-detail');
}

// ----------------------------------------------------
// 9. FORM SUBMISSIONS & POSTS Handlers
// ----------------------------------------------------

function setupFormHandlers() {
  // Create Project Form Submit
  const projectForm = document.getElementById('form-create-project');
  projectForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('project-name').value;
    const description = document.getElementById('project-desc').value;

    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description })
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || 'Failed to create project.');
        return;
      }

      projectForm.reset();
      closeModal('modal-create-project');
      
      // Reload projects dropdown structure, make newly created active
      activeProjectId = data.project.id;
      localStorage.setItem('activeProjectId', activeProjectId);
      
      await loadProjects();
    } catch (err) {
      console.error('Project creation error:', err);
    }
  });

  // Create Task Form Submit
  const taskForm = document.getElementById('form-create-task');
  taskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = document.getElementById('task-title').value;
    const description = document.getElementById('task-desc').value;
    const priority = document.getElementById('task-priority').value;
    const due_date = document.getElementById('task-due').value;
    const assignee_id = document.getElementById('task-assignee').value;

    try {
      const res = await fetch(`/api/projects/${activeProjectId}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          priority,
          due_date: due_date || null,
          assignee_id: assignee_id || null
        })
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || 'Failed to create task.');
        return;
      }

      taskForm.reset();
      closeModal('modal-create-task');
      await refreshActiveProjectData();
    } catch (err) {
      console.error('Task creation error:', err);
    }
  });

  // Invite/Add Member Form Submit
  const memberForm = document.getElementById('form-add-member');
  memberForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('member-email').value;
    const role = document.getElementById('member-role').value;

    try {
      const res = await fetch(`/api/projects/${activeProjectId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, role })
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || 'Failed to add member.');
        return;
      }

      memberForm.reset();
      closeModal('modal-add-member');
      
      // Update stats and re-render roster listing
      await loadProjects();
    } catch (err) {
      console.error('Member add error:', err);
    }
  });

  // Save Task Status Update inside Detail Modal
  document.getElementById('save-task-detail-btn').addEventListener('click', async () => {
    if (!selectedTaskId) return;

    const status = document.getElementById('task-detail-status').value;

    try {
      const res = await fetch(`/api/tasks/${selectedTaskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || 'Failed to update status.');
        return;
      }

      closeModal('modal-task-detail');
      await refreshActiveProjectData();
    } catch (err) {
      console.error('Update status error:', err);
    }
  });

  // Delete Task Form Click (Admin Only)
  document.getElementById('delete-task-action').addEventListener('click', async () => {
    if (!selectedTaskId || !confirm('Are you sure you want to delete this task?')) return;

    try {
      const res = await fetch(`/api/tasks/${selectedTaskId}`, {
        method: 'DELETE'
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || 'Failed to delete task.');
        return;
      }

      closeModal('modal-task-detail');
      await refreshActiveProjectData();
    } catch (err) {
      console.error('Delete task error:', err);
    }
  });
}

// ----------------------------------------------------
// 10. UTILITIES
// ----------------------------------------------------

function escapeHtml(unsafe) {
  if (!unsafe) return '';
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getStatusClassSuffix(status) {
  if (status === 'TODO') return 'todo';
  if (status === 'IN_PROGRESS') return 'progress';
  if (status === 'IN_REVIEW') return 'review';
  if (status === 'DONE') return 'done';
  return 'todo';
}
