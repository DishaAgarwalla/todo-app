let taskList = document.getElementById("taskList");
let darkToggle = document.getElementById("darkToggle");
let clearAllBtn = document.getElementById("clearAll");

// Initialize app
window.onload = () => {
    loadTasks();
    loadTheme();
    updateStats();
    checkDueDates();
    
    // Set default due date to today
    document.getElementById("dueDate").valueAsDate = new Date();
    
    // Add event listener for Enter key
    document.getElementById("taskInput").addEventListener("keypress", function(e) {
        if (e.key === 'Enter') addTask();
    });
};

// Add Task
function addTask() {
    let input = document.getElementById("taskInput");
    let text = input.value.trim();
    
    if (text === "") {
        showNotification("Please enter a task", "error");
        return;
    }
    
    let priority = document.getElementById("prioritySelect").value;
    let dueDate = document.getElementById("dueDate").value;
    let createdAt = new Date().toISOString();
    
    createTask(text, false, priority, dueDate, createdAt);
    saveTasks();
    updateStats();
    
    // Reset input
    input.value = "";
    input.focus();
    
    showNotification("Task added successfully!", "success");
}

// Create Task Element
function createTask(text, completed, priority = "medium", dueDate = "", createdAt = new Date().toISOString()) {
    let li = document.createElement("li");
    li.classList.add(`priority-${priority}`);
    if (completed) li.classList.add("completed");
    
    // Check if due date is overdue
    let dueDateObj = dueDate ? new Date(dueDate) : null;
    let today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let dueDateBadge = "";
    if (dueDateObj) {
        let badgeClass = "due-date-badge";
        if (dueDateObj < today) badgeClass += " overdue";
        else if (dueDateObj.getTime() === today.getTime()) badgeClass += " today";
        
        let formattedDate = dueDateObj.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric' 
        });
        
        dueDateBadge = `<span class="${badgeClass}"><i class="far fa-calendar"></i> ${formattedDate}</span>`;
    }
    
    li.innerHTML = `
        <div class="task-left">
            <input type="checkbox" class="task-checkbox" ${completed ? "checked" : ""} 
                   onchange="toggleTask(this)">
            <div class="task-content">
                <div class="task-text">${escapeHtml(text)}</div>
                <div class="task-meta">
                    <span class="priority-badge">${priority.toUpperCase()}</span>
                    ${dueDateBadge}
                </div>
            </div>
        </div>
        <div class="task-actions">
            <button class="edit-btn" onclick="editTask(this)" title="Edit">
                <i class="fas fa-edit"></i>
            </button>
            <button class="delete-btn" onclick="deleteTask(this)" title="Delete">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
    
    // Store data attributes
    li.dataset.text = text;
    li.dataset.priority = priority;
    li.dataset.dueDate = dueDate;
    li.dataset.createdAt = createdAt;
    
    taskList.appendChild(li);
    hideEmptyState();
}

// Toggle Task Completion
function toggleTask(checkbox) {
    let li = checkbox.closest("li");
    li.classList.toggle("completed");
    saveTasks();
    updateStats();
}

// Delete Task
function deleteTask(btn) {
    let li = btn.closest("li");
    li.style.animation = "fadeOut 0.3s ease";
    
    setTimeout(() => {
        li.remove();
        saveTasks();
        updateStats();
        showNotification("Task deleted", "info");
        checkEmptyState();
    }, 300);
}

// Edit Task
function editTask(btn) {
    let li = btn.closest("li");
    let text = li.dataset.text;
    let priority = li.dataset.priority;
    let dueDate = li.dataset.dueDate;
    
    let newText = prompt("Edit task:", text);
    if (newText !== null && newText.trim() !== "") {
        li.dataset.text = newText.trim();
        li.querySelector(".task-text").textContent = newText.trim();
        saveTasks();
        showNotification("Task updated", "success");
    }
}

// Save Tasks to LocalStorage
function saveTasks() {
    let tasks = [];
    document.querySelectorAll("li").forEach(li => {
        tasks.push({
            text: li.dataset.text,
            completed: li.classList.contains("completed"),
            priority: li.dataset.priority,
            dueDate: li.dataset.dueDate,
            createdAt: li.dataset.createdAt
        });
    });
    localStorage.setItem("tasks", JSON.stringify(tasks));
}

// Load Tasks from LocalStorage
function loadTasks() {
    let saved = JSON.parse(localStorage.getItem("tasks")) || [];
    if (saved.length === 0) {
        showEmptyState();
        return;
    }
    
    saved.forEach(task => {
        createTask(task.text, task.completed, task.priority || "medium", 
                  task.dueDate || "", task.createdAt || new Date().toISOString());
    });
    hideEmptyState();
}

// Filter Tasks
function filterTasks(type) {
    // Update active filter button
    document.querySelectorAll(".filter-btn").forEach(btn => {
        btn.classList.remove("active");
    });
    event.target.classList.add("active");
    
    let today = new Date();
    today.setHours(0, 0, 0, 0);
    
    document.querySelectorAll("li").forEach(li => {
        let completed = li.classList.contains("completed");
        let dueDate = li.dataset.dueDate ? new Date(li.dataset.dueDate) : null;
        
        if (type === "all") {
            li.style.display = "flex";
        } else if (type === "completed") {
            li.style.display = completed ? "flex" : "none";
        } else if (type === "pending") {
            li.style.display = !completed ? "flex" : "none";
        } else if (type === "today") {
            if (dueDate) {
                li.style.display = (dueDate.getTime() === today.getTime()) ? "flex" : "none";
            } else {
                li.style.display = "none";
            }
        }
    });
}

// Sort Tasks
function sortTasks() {
    let sortBy = document.getElementById("sortSelect").value;
    let tasks = Array.from(document.querySelectorAll("li"));
    
    tasks.sort((a, b) => {
        if (sortBy === "name") {
            return a.dataset.text.localeCompare(b.dataset.text);
        } else if (sortBy === "priority") {
            let priorityOrder = { high: 3, medium: 2, low: 1 };
            return priorityOrder[b.dataset.priority] - priorityOrder[a.dataset.priority];
        } else if (sortBy === "due") {
            let dateA = a.dataset.dueDate ? new Date(a.dataset.dueDate) : new Date(9999, 11, 31);
            let dateB = b.dataset.dueDate ? new Date(b.dataset.dueDate) : new Date(9999, 11, 31);
            return dateA - dateB;
        } else { // added (default)
            return new Date(a.dataset.createdAt) - new Date(b.dataset.createdAt);
        }
    });
    
    // Clear and re-add sorted tasks
    taskList.innerHTML = "";
    tasks.forEach(task => taskList.appendChild(task));
}

// Update Statistics
function updateStats() {
    let total = document.querySelectorAll("li").length;
    let completed = document.querySelectorAll("li.completed").length;
    let pending = total - completed;
    
    document.getElementById("totalTasks").textContent = total;
    document.getElementById("completedTasks").textContent = completed;
    document.getElementById("pendingTasks").textContent = pending;
    
    checkEmptyState();
}

// Check Due Dates
function checkDueDates() {
    let today = new Date();
    today.setHours(0, 0, 0, 0);
    
    document.querySelectorAll("li").forEach(li => {
        if (li.dataset.dueDate) {
            let dueDate = new Date(li.dataset.dueDate);
            if (dueDate < today && !li.classList.contains("completed")) {
                li.style.animation = "pulse 2s infinite";
                
                // Show notification for overdue tasks
                if (Notification.permission === "granted") {
                    new Notification("Task Overdue!", {
                        body: `"${li.dataset.text}" is overdue!`,
                        icon: "/favicon.ico"
                    });
                }
            }
        }
    });
}

// Dark Mode Toggle
darkToggle.onclick = () => {
    document.body.classList.toggle("dark");
    localStorage.setItem("theme", document.body.classList.contains("dark"));
    
    // Update icon
    let icon = darkToggle.querySelector("i");
    if (document.body.classList.contains("dark")) {
        icon.classList.remove("fa-moon");
        icon.classList.add("fa-sun");
    } else {
        icon.classList.remove("fa-sun");
        icon.classList.add("fa-moon");
    }
};

// Load Theme
function loadTheme() {
    let theme = localStorage.getItem("theme");
    if (theme === "true") {
        document.body.classList.add("dark");
        let icon = darkToggle.querySelector("i");
        icon.classList.remove("fa-moon");
        icon.classList.add("fa-sun");
    }
}

// Clear All Tasks
clearAllBtn.onclick = () => {
    if (taskList.children.length === 0) {
        showNotification("No tasks to clear", "info");
        return;
    }
    
    if (confirm("Are you sure you want to delete ALL tasks?")) {
        taskList.innerHTML = "";
        localStorage.removeItem("tasks");
        updateStats();
        showEmptyState();
        showNotification("All tasks cleared", "info");
    }
};

// Empty State Functions
function showEmptyState() {
    document.getElementById("emptyState").style.display = "block";
}

function hideEmptyState() {
    document.getElementById("emptyState").style.display = "none";
}

function checkEmptyState() {
    if (taskList.children.length === 0) {
        showEmptyState();
    } else {
        hideEmptyState();
    }
}

// Notification System
function showNotification(message, type) {
    // Remove existing notification
    let existing = document.querySelector(".notification");
    if (existing) existing.remove();
    
    let notification = document.createElement("div");
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(notification);
    
    // Show notification
    setTimeout(() => notification.classList.add("show"), 10);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.classList.remove("show");
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Helper Functions
function escapeHtml(text) {
    let div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

// Request notification permission
if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
}

// Add CSS for notifications
let style = document.createElement("style");
style.textContent = `
    .notification {
        position: fixed;
        top: 20px;
        right: 20px;
        background: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        display: flex;
        align-items: center;
        gap: 10px;
        z-index: 1000;
        transform: translateX(150%);
        transition: transform 0.3s ease;
        max-width: 350px;
    }
    
    body.dark .notification {
        background: #374151;
        color: white;
    }
    
    .notification.show {
        transform: translateX(0);
    }
    
    .notification.success {
        border-left: 4px solid #10b981;
    }
    
    .notification.error {
        border-left: 4px solid #ef4444;
    }
    
    .notification.info {
        border-left: 4px solid #3b82f6;
    }
    
    .notification i {
        font-size: 20px;
    }
    
    .notification.success i {
        color: #10b981;
    }
    
    .notification.error i {
        color: #ef4444;
    }
    
    .notification.info i {
        color: #3b82f6;
    }
    
    @keyframes fadeOut {
        from { opacity: 1; transform: translateX(0); }
        to { opacity: 0; transform: translateX(-20px); }
    }
    
    @keyframes pulse {
        0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4); }
        70% { box-shadow: 0 0 0 10px rgba(239, 68, 68, 0); }
        100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
    }
`;
document.head.appendChild(style);