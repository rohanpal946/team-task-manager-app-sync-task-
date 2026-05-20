# SyncTask Video Demo Script (2 - 5 Minutes)

This script is designed to guide you through recording a highly compelling, professional, and visually spectacular walkthrough of **SyncTask**. 

---

## ⏱️ Video Structure & Timeline

- **0:00 - 0:45**: Introduction, Tech Stack & Visual Design
- **0:45 - 1:45**: Admin Flow (Project Setup, Member Invites & Task Creation)
- **1:45 - 2:45**: Member Flow (Dashboard Stats, Kanban board & Status updates)
- **2:45 - 3:15**: Security, Code Architecture & Conclusion

---

## 🎬 Step-by-Step Production Script

### 1. The Introduction (0:00 - 0:45)
* **Visual**: Show the beautiful **SyncTask login page**. Move your mouse over the smooth glass login card, toggle between the **Login** and **Register** tabs showing the glowing neon blue/purple border transitions.
* **Narration (Read clearly)**:
  > "Hello everyone! Today, I’m excited to show you **SyncTask**, a full-stack, responsive Team Task Management application. 
  > 
  > To ensure the application is simple and extremely easy for junior/fresher developers to read, compile, and maintain, we designed it as a clean monolithic **Node.js, Express, and SQLite3** server. 
  > 
  > The frontend is built entirely in **Vanilla HTML, CSS, and modern JavaScript**, avoiding heavy framework overhead. However, we've styled it to look absolutely premium, featuring a sleek, glassmorphic dark theme, custom Outfit typography, dynamic background gradients, and micro-animations."

---

### 2. Admin Walkthrough: Project & Task Setup (0:45 - 1:45)
* **Visual**: Enter the pre-seeded admin credentials: `admin@taskmanager.com` with password `admin123`. Click **Access Dashboard**.
* **Visual**: Show the **Dashboard view** load. Point out the stats cards (Total Tasks, In Progress, Completed, Overdue), and the sleek circular completion chart that animates into place.
* **Narration**:
  > "Let's log in as our pre-seeded Project Administrator: `admin@taskmanager.com`. Immediately, the dashboard loads our active project, complete with total task stats, an urgent attention panel highlighting overdue items, and a beautiful SVG progress ring showing overall task completion.
  > 
  > Let's navigate to **Projects List** from the sidebar navigation. Here, we can view all workspaces we own or collaborate on. As an Admin, I have permissions to click **Add New Project**. Let's name this 'Apollo Launch' and add a quick description."
* **Visual**: Click **Add New Project**, input titles, and click **Launch Project**. Watch the project list refresh immediately. Click on the new project card.
* **Narration**:
  > "Excellent! Once a project is created, the system auto-registers us as the lead. Now, let's navigate to the **Team Roster** section. I want to invite a team member to collaborate. Let's click **Add Member**, input `member@taskmanager.com`, set their position as Member, and invite them."
* **Visual**: Fill in the Add Member form and submit. Show the new user join the list with a 'MEMBER' role badge.
* **Visual**: Jump to the **Kanban Board** tab. Click **Create Task**. Write "Design Launch Landing Page", set priority to "High", select a due date, and choose `Sam (Member)` as the assignee from the dropdown. Submit the form.
* **Narration**:
  > "Now let's jump over to the **Kanban Board**. We have columns for To Do, In Progress, In Review, and Completed. Let's create a high-priority task, assign it to our newly added member, Sam, and give it a tight due date. Once created, the task card is added to the 'To Do' column with a glowing red high-priority left border."

---

### 3. Member Walkthrough: Interaction & RBAC (1:45 - 2:45)
* **Visual**: Click the logout icon in the bottom-left sidebar. Log back in as `member@taskmanager.com` with password `member123`.
* **Visual**: Show the **Dashboard** update with their specific statistics.
* **Narration**:
  > "Now, let's log out and log in as our team member, Sam: `member@taskmanager.com`. 
  > 
  > Notice that because of SyncTask's strict role-based access control, all admin-only buttons—such as creating projects, inviting team members, or creating new tasks—have been dynamically hidden from my dashboard.
  > 
  > On my dashboard, I can see the tasks assigned to me, including our urgent landing page design."
* **Visual**: Click on the **Kanban Board** tab. Click on the task card "Design Launch Landing Page" to open the **Task Details Modal**.
* **Visual**: Inside the dropdown select field, change the status from `To Do` to `In Progress`. Click **Save Status**.
* **Visual**: Watch the task card slide smoothly from the 'To Do' column to the 'In Progress' column!
* **Narration**:
  > "Let's check the Kanban Board. I can see my card waiting in the 'To Do' column. By clicking the card, the system opens a detailed overlay detailing descriptions, due dates, and creators. 
  > 
  > As a member, I can update the task progress. Let's transition this task to 'In Progress' and save. The board updates immediately, sliding the card into the corresponding column. If we check the dashboard now, the completion metrics have updated in real-time."

---

### 4. Code & Deployment Summary (2:45 - 3:15)
* **Visual**: Open the project codebase in your text editor (VS Code/other) showing the clean directory structure. Highlight the `server.js` file with comments and SQLite queries.
* **Narration**:
  > "Behind the scenes, we have a highly structured Express backend that serves these files statically. 
  > 
  > The database utilizes pure SQL queries for absolute transparency, and passwords are fully salted using `bcrypt` and stored securely. 
  > 
  > Authentication relies on secure HTTP-Only JWT cookies to prevent script injection. 
  > 
  > Finally, this app is fully production-ready and can be deployed to Railway in under one minute. By mounting a persistent volume to `/app`, our local SQLite database is preserved permanently across redeployments with zero external server fees.
  > 
  > Thank you for watching this demo of SyncTask. It represents a premium task management solution that is highly educational and robust!"

---

## 💡 Pro-Recording Tips
1. **Resolution**: Record in full 1080p.
2. **Audio**: Use a dedicated microphone, speak clearly and in an engaging, calm, professional tone.
3. **Cursor**: Turn on mouse click highlights in your recording software to make clicks easily visible to the viewer.
4. **Pre-test**: Run through the steps once before recording to make sure you have the exact workflow memorized!
