        // Data Models
        let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        let projects = JSON.parse(localStorage.getItem('projects')) || [];
        let activities = JSON.parse(localStorage.getItem('activities')) || [];
        let files = JSON.parse(localStorage.getItem('files')) || [];
        
        // Chart instances
        let statusChart = null;
        let priorityChart = null;
        let timelineChart = null;
        let projectChart = null;
        let filesChart = null;
        
        // Initialize App
        document.addEventListener('DOMContentLoaded', () => {
            initializeApp();
            setupEventListeners();
            loadSampleData();
            renderDashboard();
        });

        function initializeApp() {
            updateMiniCalendar();
        }

        function setupEventListeners() {
            // Navigation
            document.querySelectorAll('.nav-item[data-view]').forEach(item => {
                item.addEventListener('click', () => {
                    const view = item.dataset.view;
                    switchView(view);
                    document.querySelectorAll('.nav-item[data-view]').forEach(nav => nav.classList.remove('active'));
                    item.classList.add('active');
                });
            });

            // Tabs
            document.querySelectorAll('.tab').forEach(tab => {
                tab.addEventListener('click', () => {
                    const tabName = tab.dataset.tab;
                    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
                    tab.classList.add('active');

                    // Show/hide chart cards based on active tab
                    document.querySelectorAll('.chart-card').forEach(card => {
                        if (card.dataset.tab === tabName || card.dataset.tab === 'overview') {
                            card.style.display = 'block';
                        } else {
                            card.style.display = 'none';
                        }
                    });

                    renderDashboard();
                });
            });

            // Chart type selectors
            document.getElementById('status-chart-type').addEventListener('change', () => renderStatusChart());
            document.getElementById('priority-chart-type').addEventListener('change', () => renderPriorityChart());
            document.getElementById('time-chart-type').addEventListener('change', () => renderTimelineChart());
            document.getElementById('project-chart-type').addEventListener('change', () => renderProjectChart());
            document.getElementById('files-chart-type').addEventListener('change', () => renderFilesChart());

            // Time period selector
            document.getElementById('time-period').addEventListener('change', () => renderDashboard());

            // Quick actions
            document.getElementById('quick-add-task').addEventListener('click', () => showNotification('Add Task', 'Task creation modal would open here', 'info'));
            document.getElementById('quick-view-projects').addEventListener('click', () => switchView('projects'));
            document.getElementById('quick-analytics').addEventListener('click', () => switchView('analytics'));
            document.getElementById('quick-team').addEventListener('click', () => showNotification('Team View', 'Team performance view would open here', 'info'));

            // Export report
            document.getElementById('export-report').addEventListener('click', exportReport);

            // Calendar navigation
            document.getElementById('prev-month-mini').addEventListener('click', () => navigateMiniCalendar(-1));
            document.getElementById('next-month-mini').addEventListener('click', () => navigateMiniCalendar(1));
            document.getElementById('today-mini').addEventListener('click', () => goToTodayMini());
        }

        function switchView(view) {
            document.querySelectorAll('.view').forEach(v => v.style.display = 'none');
            document.getElementById(`${view}-view`).style.display = 'block';
            
            if (view === 'dashboard') {
                renderDashboard();
            }
        }

        function renderDashboard() {
            updateStats();

            // Get active tab
            const activeTab = document.querySelector('.tab.active').dataset.tab;

            // Conditionally render charts based on active tab
            if (activeTab === 'overview' || activeTab === 'distribution') {
                renderStatusChart();
                renderPriorityChart();
            }

            if (activeTab === 'overview' || activeTab === 'timeline') {
                renderTimelineChart();
                renderFilesChart();
            }

            if (activeTab === 'overview' || activeTab === 'performance') {
                renderProjectChart();
            }

            renderTeamPerformance();
            renderRecentActivities();
            renderProjectPerformanceDetails();
            updateTimeAnalytics();
        }

        function updateStats() {
            const totalTasks = tasks.length;
            const completedTasks = tasks.filter(task => task.status === 'completed' || task.status === 'done').length;
            const overdueTasks = calculateOverdueTasks();
            const highPriorityTasks = tasks.filter(task => task.priority === 'high').length;
            
            document.getElementById('total-tasks').textContent = totalTasks;
            document.getElementById('completed-tasks').textContent = completedTasks;
            document.getElementById('overdue-tasks').textContent = overdueTasks;
            document.getElementById('high-priority-tasks').textContent = highPriorityTasks;
        }

        function calculateOverdueTasks() {
            const today = new Date().toISOString().split('T')[0];
            return tasks.filter(task => {
                if (!task.dueDate) return false;
                if (task.status === 'completed' || task.status === 'done') return false;
                return task.dueDate < today;
            }).length;
        }

        function renderStatusChart() {
            const ctx = document.getElementById('statusChart').getContext('2d');
            const chartType = document.getElementById('status-chart-type').value;
            
            // Destroy existing chart
            if (statusChart) {
                statusChart.destroy();
            }
            
            // Calculate status distribution
            const statusData = {
                todo: tasks.filter(t => t.status === 'todo' || t.status === 'pending').length,
                inprogress: tasks.filter(t => t.status === 'inprogress' || t.status === 'in-progress').length,
                review: tasks.filter(t => t.status === 'review').length,
                done: tasks.filter(t => t.status === 'done' || t.status === 'completed').length
            };
            
            const data = {
                labels: ['To Do', 'In Progress', 'Review', 'Completed'],
                datasets: [{
                    data: [statusData.todo, statusData.inprogress, statusData.review, statusData.done],
                    backgroundColor: [
                        'rgba(67, 97, 238, 0.7)',
                        'rgba(248, 150, 30, 0.7)',
                        'rgba(114, 9, 183, 0.7)',
                        'rgba(76, 201, 240, 0.7)'
                    ],
                    borderColor: [
                        'rgb(67, 97, 238)',
                        'rgb(248, 150, 30)',
                        'rgb(114, 9, 183)',
                        'rgb(76, 201, 240)'
                    ],
                    borderWidth: 1
                }]
            };
            
            statusChart = new Chart(ctx, {
                type: chartType,
                data: data,
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'right',
                            labels: {
                                padding: 20,
                                usePointStyle: true,
                                pointStyle: 'circle'
                            }
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    const label = context.label || '';
                                    const value = context.raw || 0;
                                    const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = Math.round((value / total) * 100);
                                    return `${label}: ${value} (${percentage}%)`;
                                }
                            }
                        }
                    }
                }
            });
        }

        function renderPriorityChart() {
            const ctx = document.getElementById('priorityChart').getContext('2d');
            const chartType = document.getElementById('priority-chart-type').value;
            
            if (priorityChart) {
                priorityChart.destroy();
            }
            
            const priorityData = {
                low: tasks.filter(t => t.priority === 'low').length,
                medium: tasks.filter(t => t.priority === 'medium').length,
                high: tasks.filter(t => t.priority === 'high').length
            };
            
            const data = {
                labels: ['Low Priority', 'Medium Priority', 'High Priority'],
                datasets: [{
                    label: 'Tasks',
                    data: [priorityData.low, priorityData.medium, priorityData.high],
                    backgroundColor: [
                        'rgba(76, 201, 240, 0.7)',
                        'rgba(248, 150, 30, 0.7)',
                        'rgba(231, 57, 70, 0.7)'
                    ],
                    borderColor: [
                        'rgb(76, 201, 240)',
                        'rgb(248, 150, 30)',
                        'rgb(231, 57, 70)'
                    ],
                    borderWidth: 1
                }]
            };
            
            priorityChart = new Chart(ctx, {
                type: chartType === 'horizontalBar' ? 'bar' : chartType,
                data: data,
                options: {
                    indexAxis: chartType === 'horizontalBar' ? 'y' : 'x',
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: chartType === 'pie' || chartType === 'doughnut',
                            position: 'right'
                        }
                    },
                    scales: chartType !== 'pie' && chartType !== 'doughnut' ? {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                precision: 0
                            }
                        }
                    } : {}
                }
            });
        }

        function renderTimelineChart() {
            const ctx = document.getElementById('timelineChart').getContext('2d');
            const chartType = document.getElementById('time-chart-type').value;
            
            if (timelineChart) {
                timelineChart.destroy();
            }
            
            // Generate timeline data (last 7 days)
            const dates = [];
            const completedData = [];
            const createdData = [];
            
            for (let i = 6; i >= 0; i--) {
                const date = new Date();
                date.setDate(date.getDate() - i);
                const dateStr = date.toISOString().split('T')[0];
                dates.push(formatDateShort(dateStr));
                
                // Count tasks completed on this day
                const completedCount = tasks.filter(t => 
                    t.completedAt && t.completedAt.split('T')[0] === dateStr
                ).length;
                completedData.push(completedCount);
                
                // Count tasks created on this day
                const createdCount = tasks.filter(t => 
                    t.createdAt && t.createdAt.split('T')[0] === dateStr
                ).length;
                createdData.push(createdCount);
            }
            
            const data = {
                labels: dates,
                datasets: [
                    {
                        label: 'Tasks Completed',
                        data: completedData,
                        borderColor: 'rgb(76, 201, 240)',
                        backgroundColor: chartType === 'area' ? 'rgba(76, 201, 240, 0.5)' : 'rgba(76, 201, 240, 0.1)',
                        tension: 0.4,
                        fill: chartType === 'area'
                    },
                    {
                        label: 'Tasks Created',
                        data: createdData,
                        borderColor: 'rgb(67, 97, 238)',
                        backgroundColor: chartType === 'area' ? 'rgba(67, 97, 238, 0.5)' : 'rgba(67, 97, 238, 0.1)',
                        tension: 0.4,
                        fill: chartType === 'area'
                    }
                ]
            };
            
            timelineChart = new Chart(ctx, {
                type: 'line',
                data: data,
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'top',
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                precision: 0
                            }
                        }
                    }
                }
            });
        }

        function renderFilesChart() {
            const ctx = document.getElementById('filesChart').getContext('2d');
            const chartType = document.getElementById('files-chart-type').value;

            if (filesChart) {
                filesChart.destroy();
            }

            // Generate files timeline data (last 7 days)
            const dates = [];
            const filesData = [];

            for (let i = 6; i >= 0; i--) {
                const date = new Date();
                date.setDate(date.getDate() - i);
                const dateStr = date.toISOString().split('T')[0];
                dates.push(formatDateShort(dateStr));

                // Count files created on this day
                const filesCount = files.filter(f =>
                    f.createdAt && f.createdAt.split('T')[0] === dateStr
                ).length;
                filesData.push(filesCount);
            }

            const data = {
                labels: dates,
                datasets: [{
                    label: 'Files Created',
                    data: filesData,
                    borderColor: 'rgb(114, 9, 183)',
                    backgroundColor: chartType === 'area' ? 'rgba(114, 9, 183, 0.5)' : 'rgba(114, 9, 183, 0.1)',
                    tension: 0.4,
                    fill: chartType === 'area'
                }]
            };

            filesChart = new Chart(ctx, {
                type: chartType === 'bar' ? 'bar' : 'line',
                data: data,
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'top',
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                precision: 0
                            }
                        }
                    }
                }
            });
        }

        function renderProjectChart() {
            const ctx = document.getElementById('projectChart').getContext('2d');
            const chartType = document.getElementById('project-chart-type').value;
            
            if (projectChart) {
                projectChart.destroy();
            }
            
            // Get project performance data
            const projectData = [];
            const projectColors = [];
            
            projects.forEach(project => {
                const projectTasks = tasks.filter(t => t.projectId === project.id);
                const completedTasks = projectTasks.filter(t => t.status === 'completed' || t.status === 'done').length;
                const completionRate = projectTasks.length > 0 ? Math.round((completedTasks / projectTasks.length) * 100) : 0;
                
                projectData.push({
                    name: project.name,
                    tasks: projectTasks.length,
                    completed: completedTasks,
                    rate: completionRate
                });
                
                projectColors.push(project.color || getRandomColor());
            });
            
            const data = {
                labels: projectData.map(p => p.name),
                datasets: [{
                    label: 'Completion Rate (%)',
                    data: projectData.map(p => p.rate),
                    backgroundColor: projectColors.map(c => c.replace(')', ', 0.7)').replace('rgb', 'rgba')),
                    borderColor: projectColors,
                    borderWidth: 1
                }]
            };
            
            projectChart = new Chart(ctx, {
                type: chartType === 'radar' ? 'radar' : 'bar',
                data: data,
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: false
                        }
                    },
                    scales: chartType !== 'radar' ? {
                        y: {
                            beginAtZero: true,
                            max: 100,
                            ticks: {
                                callback: function(value) {
                                    return value + '%';
                                }
                            }
                        }
                    } : {
                        r: {
                            beginAtZero: true,
                            max: 100,
                            ticks: {
                                callback: function(value) {
                                    return value + '%';
                                }
                            }
                        }
                    }
                }
            });
        }

        function renderTeamPerformance() {
            const container = document.getElementById('team-performance');
            
            // Simulate team data
            const teamMembers = [
                { name: 'John Doe', completed: 12, total: 15, efficiency: 85 },
                { name: 'Jane Smith', completed: 8, total: 10, efficiency: 92 },
                { name: 'Bob Johnson', completed: 15, total: 18, efficiency: 78 },
                { name: 'Alice Brown', completed: 20, total: 22, efficiency: 95 }
            ];
            
            container.innerHTML = teamMembers.map(member => `
                <div style="margin-bottom: 20px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                        <span style="font-weight: 600;">${member.name}</span>
                        <span style="color: var(--primary);">${member.efficiency}%</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress" style="width: ${member.efficiency}%; background: ${getEfficiencyColor(member.efficiency)};"></div>
                    </div>
                    <div style="display: flex; justify-content: space-between; font-size: 0.85rem; color: var(--gray); margin-top: 5px;">
                        <span>${member.completed}/${member.total} tasks</span>
                        <span>${member.efficiency}% efficiency</span>
                    </div>
                </div>
            `).join('');
        }

        function renderRecentActivities() {
            const container = document.getElementById('recent-activities');
            
            // Generate recent activities
            const recentActivities = [
                { action: 'Task Completed', details: '"Design Wireframes" marked as completed', time: '2 hours ago', user: 'John' },
                { action: 'New Task Added', details: '"Develop Frontend" added to Website Redesign', time: '4 hours ago', user: 'Jane' },
                { action: 'Project Updated', details: 'Mobile App Launch timeline adjusted', time: '1 day ago', user: 'Bob' },
                { action: 'Task Overdue', details: '"User Testing" is now overdue', time: '2 days ago', user: 'System' },
                { action: 'High Priority Added', details: '"Bug Fix" marked as high priority', time: '3 days ago', user: 'Alice' }
            ];
            
            container.innerHTML = recentActivities.map(activity => `
                <li>
                    <div>
                        <div style="font-weight: 600;">${activity.action}</div>
                        <div style="color: var(--gray); font-size: 0.9rem;">${activity.details}</div>
                    </div>
                    <div style="text-align: right;">
                        <div style="font-size: 0.85rem; color: var(--gray);">${activity.time}</div>
                        <div style="font-size: 0.85rem;">by ${activity.user}</div>
                    </div>
                </li>
            `).join('');
        }

        function renderProjectPerformanceDetails() {
            const container = document.getElementById('project-performance-details');
            
            const performanceData = [
                { name: 'Website Redesign', completed: 8, total: 12, color: '#4361ee' },
                { name: 'Mobile App Launch', completed: 15, total: 20, color: '#7209b7' },
                { name: 'Q4 Marketing', completed: 5, total: 8, color: '#4cc9f0' },
                { name: 'Internal Tools', completed: 3, total: 6, color: '#f8961e' }
            ];
            
            container.innerHTML = performanceData.map(project => {
                const progress = Math.round((project.completed / project.total) * 100);
                return `
                    <div class="performance-item">
                        <div class="performance-icon" style="background: ${project.color};">
                            <i class="fas fa-project-diagram"></i>
                        </div>
                        <div style="flex: 1;">
                            <div style="font-weight: 600; margin-bottom: 5px;">${project.name}</div>
                            <div class="progress-bar">
                                <div class="progress" style="width: ${progress}%; background: ${project.color};"></div>
                            </div>
                            <div style="display: flex; justify-content: space-between; font-size: 0.85rem; color: var(--gray); margin-top: 5px;">
                                <span>${project.completed}/${project.total} tasks</span>
                                <span>${progress}% complete</span>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        function updateTimeAnalytics() {
            // Simulate time analytics
            document.getElementById('avg-completion-time').textContent = '2.5h';
            document.getElementById('tasks-today').textContent = tasks.filter(t => t.dueDate === new Date().toISOString().split('T')[0]).length;
            document.getElementById('tasks-week').textContent = calculateTasksThisWeek();
            document.getElementById('productivity-score').textContent = calculateProductivityScore() + '%';
        }

        function calculateTasksThisWeek() {
            const today = new Date();
            const startOfWeek = new Date(today);
            startOfWeek.setDate(today.getDate() - today.getDay());
            const endOfWeek = new Date(today);
            endOfWeek.setDate(today.getDate() + (6 - today.getDay()));
            
            return tasks.filter(task => {
                if (!task.dueDate) return false;
                const dueDate = new Date(task.dueDate);
                return dueDate >= startOfWeek && dueDate <= endOfWeek;
            }).length;
        }

        function calculateProductivityScore() {
            const completedTasks = tasks.filter(t => t.status === 'completed' || t.status === 'done').length;
            const totalTasks = tasks.length;
            
            if (totalTasks === 0) return 0;
            
            const completionRate = (completedTasks / totalTasks) * 100;
            const overdueTasks = calculateOverdueTasks();
            const overduePenalty = overdueTasks > 0 ? Math.min(overdueTasks * 5, 30) : 0; // Penalty for overdue tasks
            
            return Math.max(0, Math.round(completionRate - overduePenalty));
        }

        function updateMiniCalendar() {
            const container = document.getElementById('mini-calendar');
            const today = new Date();
            const currentDate = new Date();
            
            // Get first day of month
            const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
            
            // Get days in month
            const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
            
            container.innerHTML = '';
            
            // Day headers
            const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
            days.forEach(day => {
                const dayEl = document.createElement('div');
                dayEl.className = 'calendar-day';
                dayEl.style.fontWeight = '600';
                dayEl.style.color = 'var(--gray)';
                dayEl.textContent = day;
                container.appendChild(dayEl);
            });
            
            // Empty cells for days before first day
            for (let i = 0; i < firstDay; i++) {
                const emptyCell = document.createElement('div');
                emptyCell.className = 'calendar-day';
                container.appendChild(emptyCell);
            }
            
            // Days of month
            for (let day = 1; day <= daysInMonth; day++) {
                const dayCell = document.createElement('div');
                dayCell.className = 'calendar-day';
                dayCell.textContent = day;
                
                // Check if it's today
                if (currentDate.getFullYear() === today.getFullYear() && 
                    currentDate.getMonth() === today.getMonth() && 
                    day === today.getDate()) {
                    dayCell.classList.add('today');
                }
                
                // Check if there are tasks on this day
                const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const dayTasks = tasks.filter(task => task.dueDate === dateStr);
                
                if (dayTasks.length > 0) {
                    dayCell.classList.add('has-task');
                    dayCell.title = `${dayTasks.length} tasks due`;
                }
                
                container.appendChild(dayCell);
            }
            
            // Update month header
            const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
            document.querySelector('.calendar-mini h3').textContent = `${months[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
        }

        let miniCalendarDate = new Date();
        
        function navigateMiniCalendar(direction) {
            miniCalendarDate.setMonth(miniCalendarDate.getMonth() + direction);
            updateMiniCalendar();
        }
        
        function goToTodayMini() {
            miniCalendarDate = new Date();
            updateMiniCalendar();
        }

        function exportReport() {
            const reportData = {
                date: new Date().toISOString(),
                stats: {
                    totalTasks: tasks.length,
                    completedTasks: tasks.filter(t => t.status === 'completed' || t.status === 'done').length,
                    overdueTasks: calculateOverdueTasks(),
                    productivityScore: calculateProductivityScore()
                },
                charts: {
                    statusDistribution: getStatusDistribution(),
                    priorityDistribution: getPriorityDistribution()
                }
            };
            
            const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `analytics-report-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            showNotification('Report Exported', 'Analytics report downloaded successfully', 'success');
        }

        function getStatusDistribution() {
            return {
                todo: tasks.filter(t => t.status === 'todo' || t.status === 'pending').length,
                inprogress: tasks.filter(t => t.status === 'inprogress' || t.status === 'in-progress').length,
                review: tasks.filter(t => t.status === 'review').length,
                done: tasks.filter(t => t.status === 'done' || t.status === 'completed').length
            };
        }

        function getPriorityDistribution() {
            return {
                low: tasks.filter(t => t.priority === 'low').length,
                medium: tasks.filter(t => t.priority === 'medium').length,
                high: tasks.filter(t => t.priority === 'high').length
            };
        }

        function showNotification(title, message, type = 'success') {
            const notification = document.getElementById('notification');
            const notificationTitle = document.getElementById('notification-title');
            const notificationMessage = document.getElementById('notification-message');
            const icon = notification.querySelector('i');
            
            notificationTitle.textContent = title;
            notificationMessage.textContent = message;
            
            if (type === 'error') {
                icon.className = 'fas fa-exclamation-circle';
                icon.style.color = 'var(--danger)';
            } else if (type === 'warning') {
                icon.className = 'fas fa-exclamation-triangle';
                icon.style.color = 'var(--warning)';
            } else if (type === 'info') {
                icon.className = 'fas fa-info-circle';
                icon.style.color = 'var(--primary)';
            } else {
                icon.className = 'fas fa-check-circle';
                icon.style.color = 'var(--primary)';
            }
            
            notification.classList.add('show');
            
            setTimeout(() => {
                notification.classList.remove('show');
            }, 3000);
        }

        function formatDateShort(dateString) {
            const date = new Date(dateString);
            return date.toLocaleDateString('en-US', { weekday: 'short' });
        }

        function getRandomColor() {
            const colors = [
                '#4361ee', '#7209b7', '#4cc9f0', '#f8961e', '#e63946',
                '#2a9d8f', '#e9c46a', '#264653', '#f4a261', '#e76f51'
            ];
            return colors[Math.floor(Math.random() * colors.length)];
        }

        function getEfficiencyColor(score) {
            if (score >= 90) return '#4cc9f0';
            if (score >= 70) return '#f8961e';
            return '#e63946';
        }

        function loadSampleData() {
            if (tasks.length === 0) {
                // Generate sample tasks
                tasks = [
                    { id: '1', title: 'Design Wireframes', priority: 'high', status: 'completed', dueDate: '2023-10-15', projectId: '1', createdAt: '2023-10-01', completedAt: '2023-10-10' },
                    { id: '2', title: 'Develop Frontend', priority: 'medium', status: 'inprogress', dueDate: '2023-10-25', projectId: '1', createdAt: '2023-10-02' },
                    { id: '3', title: 'User Testing', priority: 'low', status: 'todo', dueDate: '2023-10-30', projectId: '1', createdAt: '2023-10-03' },
                    { id: '4', title: 'App Architecture', priority: 'high', status: 'completed', dueDate: '2023-10-05', projectId: '2', createdAt: '2023-10-01', completedAt: '2023-10-04' },
                    { id: '5', title: 'UI/UX Design', priority: 'medium', status: 'review', dueDate: '2023-10-20', projectId: '2', createdAt: '2023-10-03' },
                    { id: '6', title: 'Marketing Strategy', priority: 'medium', status: 'inprogress', dueDate: '2023-10-18', projectId: '3', createdAt: '2023-10-05' },
                    { id: '7', title: 'Content Creation', priority: 'low', status: 'todo', dueDate: '2023-10-22', projectId: '3', createdAt: '2023-10-06' },
                    { id: '8', title: 'Bug Fixing', priority: 'high', status: 'todo', dueDate: '2023-10-12', projectId: '4', createdAt: '2023-10-07' },
                    { id: '9', title: 'Database Optimization', priority: 'medium', status: 'completed', dueDate: '2023-10-08', projectId: '4', createdAt: '2023-10-02', completedAt: '2023-10-07' },
                    { id: '10', title: 'API Integration', priority: 'high', status: 'inprogress', dueDate: '2023-10-28', projectId: '2', createdAt: '2023-10-09' }
                ];
                
                localStorage.setItem('tasks', JSON.stringify(tasks));
            }
            
            if (projects.length === 0) {
                projects = [
                    { id: '1', name: 'Website Redesign', color: '#4361ee' },
                    { id: '2', name: 'Mobile App Launch', color: '#7209b7' },
                    { id: '3', name: 'Q4 Marketing', color: '#4cc9f0' },
                    { id: '4', name: 'Internal Tools', color: '#f8961e' }
                ];

                localStorage.setItem('projects', JSON.stringify(projects));
            }

            if (files.length === 0) {
                // Generate sample files data
                files = [
                    { id: '1', name: 'wireframes.pdf', type: 'pdf', projectId: '1', createdAt: '2023-10-01', size: '2.5MB' },
                    { id: '2', name: 'frontend-mockup.png', type: 'image', projectId: '1', createdAt: '2023-10-02', size: '1.8MB' },
                    { id: '3', name: 'user-testing-results.xlsx', type: 'spreadsheet', projectId: '1', createdAt: '2023-10-03', size: '0.9MB' },
                    { id: '4', name: 'architecture-diagram.drawio', type: 'diagram', projectId: '2', createdAt: '2023-10-01', size: '0.5MB' },
                    { id: '5', name: 'ui-design-system.fig', type: 'design', projectId: '2', createdAt: '2023-10-03', size: '3.2MB' },
                    { id: '6', name: 'marketing-plan.docx', type: 'document', projectId: '3', createdAt: '2023-10-05', size: '1.1MB' },
                    { id: '7', name: 'content-calendar.xlsx', type: 'spreadsheet', projectId: '3', createdAt: '2023-10-06', size: '0.7MB' },
                    { id: '8', name: 'bug-reports.json', type: 'data', projectId: '4', createdAt: '2023-10-07', size: '0.3MB' },
                    { id: '9', name: 'database-schema.sql', type: 'code', projectId: '4', createdAt: '2023-10-02', size: '0.4MB' },
                    { id: '10', name: 'api-documentation.md', type: 'document', projectId: '2', createdAt: '2023-10-09', size: '0.8MB' },
                    { id: '11', name: 'project-timeline.gantt', type: 'diagram', projectId: '1', createdAt: '2023-10-04', size: '1.2MB' },
                    { id: '12', name: 'analytics-report.pdf', type: 'pdf', projectId: '3', createdAt: '2023-10-08', size: '2.1MB' }
                ];

                localStorage.setItem('files', JSON.stringify(files));
            }

            showNotification('Sample Data Loaded', 'Dashboard populated with sample data', 'info');
        }