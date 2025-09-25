const express = require('express');
const path = require('path');
const app = express();
const PORT = 3000;

// Middleware для статических файлов
app.use(express.static('public'));
app.use(express.json());

// Хранилище данных в памяти
let data = [
    { id: 1, name: "Пример записи 1", description: "Описание 1", value: 100, createdBy: "admin", createdAt: "2024-01-15" },
    { id: 2, name: "Пример записи 2", description: "Описание 2", value: 200, createdBy: "user", createdAt: "2024-01-16" }
];

// Тестовые пользователи
const USERS = [
    { id: 1, username: 'admin', password: 'admin123', role: 'admin' },
    { id: 2, username: 'user', password: 'user123', role: 'user' },
    { id: 3, username: 'guest', password: 'guest123', role: 'guest' }
];

// API Routes
app.get('/api/data', (req, res) => {
    res.json(data);
});

app.post('/api/data', (req, res) => {
    const newItem = {
        id: Date.now(),
        name: req.body.name,
        description: req.body.description,
        value: req.body.value,
        createdBy: req.body.username,
        createdAt: new Date().toLocaleDateString('ru-RU')
    };
    data.push(newItem);
    res.json({ success: true, item: newItem });
});

app.put('/api/data/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const index = data.findIndex(item => item.id === id);
    
    if (index !== -1) {
        data[index] = { ...data[index], ...req.body };
        res.json({ success: true, item: data[index] });
    } else {
        res.status(404).json({ success: false, message: 'Запись не найдена' });
    }
});

app.delete('/api/data/:id', (req, res) => {
    const id = parseInt(req.params.id);
    data = data.filter(item => item.id !== id);
    res.json({ success: true });
});

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const user = USERS.find(u => u.username === username && u.password === password);
    
    if (user) {
        res.json({ 
            success: true, 
            user: { 
                id: user.id,
                username: user.username, 
                role: user.role 
            } 
        });
    } else {
        res.status(401).json({ success: false, message: 'Неверные учетные данные' });
    }
});

// Главная страница - страница входа
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Страницы для разных ролей
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/user', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'user.html'));
});

app.get('/guest', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'guest.html'));
});

app.listen(PORT, () => {
    console.log(`🚀 Сервер запущен на http://localhost:${PORT}`);
    console.log(`📱 Открывайте http://localhost:${PORT} для входа в систему`);
    console.log(`👥 Тестовые пользователи:`);
    console.log(`   Админ: admin / admin123 → переходит на /admin`);
    console.log(`   Пользователь: user / user123 → переходит на /user`);
    console.log(`   Гость: guest / guest123 → переходит на /guest`);
});