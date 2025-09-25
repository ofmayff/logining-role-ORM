class DataManager {
    constructor() {
        this.currentUser = null;
        this.isEditing = false;
        this.init();
    }

    init() {
        this.bindEvents();
        this.checkAuth();
    }

    bindEvents() {
        // Форма входа
        document.getElementById('login-form').addEventListener('submit', (e) => this.login(e));
        document.getElementById('logout-btn').addEventListener('click', () => this.logout());

        // Форма данных
        document.getElementById('data-form').addEventListener('submit', (e) => this.saveData(e));
        document.getElementById('cancel-btn').addEventListener('click', () => this.cancelEdit());
        document.getElementById('refresh-btn').addEventListener('click', () => this.loadData());

        // Скрываем кнопку отмены по умолчанию
        document.getElementById('cancel-btn').style.display = 'none';
    }

    // Аутентификация
    async login(e) {
        e.preventDefault();
        
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });

            const result = await response.json();

            if (result.success) {
                this.currentUser = result.user;
                this.showNotification('Успешный вход!', 'success');
                this.showMainInterface();
                this.loadData();
            } else {
                this.showNotification('Неверные учетные данные!', 'error');
            }
        } catch (error) {
            this.showNotification('Ошибка соединения', 'error');
        }
    }

    logout() {
        this.currentUser = null;
        this.showNotification('Вы вышли из системы', 'success');
        this.showLoginInterface();
    }

    checkAuth() {
        if (this.currentUser) {
            this.showMainInterface();
        } else {
            this.showLoginInterface();
        }
    }

    // Интерфейсы
    showLoginInterface() {
        document.getElementById('login-section').style.display = 'block';
        document.getElementById('main-section').style.display = 'none';
        document.getElementById('logout-btn').style.display = 'none';
    }

    showMainInterface() {
        document.getElementById('login-section').style.display = 'none';
        document.getElementById('main-section').style.display = 'block';
        document.getElementById('logout-btn').style.display = 'block';

        const roleBadge = `<span class="role-badge role-${this.currentUser.role}">${this.currentUser.role}</span>`;
        document.getElementById('current-user').innerHTML = 
            `${this.currentUser.username} ${roleBadge}`;

        this.updateUIForRole();
    }

    updateUIForRole() {
        const canEdit = this.currentUser.role === 'admin' || this.currentUser.role === 'user';
        const canDelete = this.currentUser.role === 'admin';

        // Форма
        document.getElementById('data-form').style.display = canEdit ? 'block' : 'none';
        
        // Обновляем таблицу чтобы скрыть/показать кнопки
        this.loadData();
    }

    // Работа с данными
    async loadData() {
        try {
            const response = await fetch('/api/data');
            const data = await response.json();
            this.renderTable(data);
        } catch (error) {
            this.showNotification('Ошибка загрузки данных', 'error');
        }
    }

    async saveData(e) {
        e.preventDefault();

        const id = document.getElementById('edit-id').value;
        const name = document.getElementById('name').value;
        const description = document.getElementById('description').value;
        const value = parseInt(document.getElementById('value').value);

        if (this.isEditing && id) {
            // Редактирование
            try {
                const response = await fetch(`/api/data/${id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ name, description, value })
                });

                if (response.ok) {
                    this.showNotification('Запись обновлена!', 'success');
                    this.loadData();
                    this.cancelEdit();
                }
            } catch (error) {
                this.showNotification('Ошибка обновления', 'error');
            }
        } else {
            // Добавление
            try {
                const response = await fetch('/api/data', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ 
                        name, 
                        description, 
                        value,
                        username: this.currentUser.username 
                    })
                });

                if (response.ok) {
                    this.showNotification('Запись добавлена!', 'success');
                    this.loadData();
                    document.getElementById('data-form').reset();
                }
            } catch (error) {
                this.showNotification('Ошибка добавления', 'error');
            }
        }
    }

    async deleteData(id) {
        if (!confirm('Вы уверены, что хотите удалить эту запись?')) return;

        try {
            const response = await fetch(`/api/data/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.showNotification('Запись удалена!', 'success');
                this.loadData();
            }
        } catch (error) {
            this.showNotification('Ошибка удаления', 'error');
        }
    }

    editData(item) {
        // Проверка прав
        if (this.currentUser.role !== 'admin' && item.createdBy !== this.currentUser.username) {
            this.showNotification('Вы можете редактировать только свои записи!', 'error');
            return;
        }

        this.isEditing = true;
        document.getElementById('edit-id').value = item.id;
        document.getElementById('name').value = item.name;
        document.getElementById('description').value = item.description;
        document.getElementById('value').value = item.value;

        document.getElementById('form-title').textContent = '✏️ Редактировать запись';
        document.getElementById('submit-btn').textContent = 'Обновить';
        document.getElementById('cancel-btn').style.display = 'inline-block';
    }

    cancelEdit() {
        this.isEditing = false;
        document.getElementById('data-form').reset();
        document.getElementById('edit-id').value = '';

        document.getElementById('form-title').textContent = '➕ Добавить запись';
        document.getElementById('submit-btn').textContent = 'Добавить';
        document.getElementById('cancel-btn').style.display = 'none';

        this.showNotification('Редактирование отменено', 'warning');
    }

    // Рендер таблицы
    renderTable(data) {
        const tbody = document.getElementById('data-body');
        
        if (data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">Нет данных для отображения</td></tr>';
            return;
        }

        tbody.innerHTML = data.map(item => {
            const canEdit = this.currentUser && 
                (this.currentUser.role === 'admin' || 
                 (this.currentUser.role === 'user' && item.createdBy === this.currentUser.username));
            const canDelete = this.currentUser && this.currentUser.role === 'admin';

            return `
                <tr>
                    <td>${item.id}</td>
                    <td>${item.name}</td>
                    <td>${item.description}</td>
                    <td>${item.value}</td>
                    <td>${item.createdBy}</td>
                    <td>${item.createdAt}</td>
                    <td class="actions">
                        ${canEdit ? `<button class="btn btn-warning btn-sm" onclick="dataManager.editData(${JSON.stringify(item).replace(/\"/g, '&quot;')})">✏️</button>` : ''}
                        ${canDelete ? `<button class="btn btn-danger btn-sm" onclick="dataManager.deleteData(${item.id})">🗑️</button>` : ''}
                        ${!canEdit && !canDelete ? '<span style="color: #999;">—</span>' : ''}
                    </td>
                </tr>
            `;
        }).join('');
    }

    // Уведомления
    showNotification(message, type) {
        const notification = document.getElementById('notification');
        notification.textContent = message;
        notification.className = `notification-${type}`;
        
        setTimeout(() => {
            notification.className = '';
        }, 3000);
    }
}

// Инициализация приложения
const dataManager = new DataManager();

// Глобальные функции для кнопок
window.dataManager = dataManager;