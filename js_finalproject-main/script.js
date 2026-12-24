// Главный класс приложения EcoVote.
// Управляет проектами, пользователями, голосами и интерфейсом.
class EcoVote {
    constructor(users, projects, votes, auth, statistics) {
        this.users = users;
        this.projects = projects;
        this.votes = votes;
        this.auth = auth;
        this.statistics = statistics;
    }

    // Добавляет новый проект в массив проектов.
    addProject(newProject) {
        this.projects.push(newProject);
    }

    // Отображает каталог проектов.
    showProjects() {
        const projectList = document.getElementById("projectList");

        // Проверяем наличие блока на текущей странице.
        if (projectList == null) {
            return;
        }

        // Очищаем список перед повторным отображением.
        projectList.innerHTML = "";

        this.projects.forEach(project => {
            const card = document.createElement("div");

            card.className = "project-card";

            // Рассчитываем процент голосов за проект.
            const percentage = this.statistics.getPercentage(project, this.votes);

            card.innerHTML = `
    <img width="250">
    <h3></h3>
    <p class="description"></p>
    <p class="category"></p>
    <p>Голосов: ${project.getVotes(this.votes)}</p>
    <p>Процент голосов: ${percentage.toFixed(1)}%</p>

    <div class="progress-bar">
        <div class="progress-fill" style="width: ${percentage}%"></div>
    </div>

    <button>Голосовать</button>
`;

            // Используем textContent для безопасного вывода текста.
            card.querySelector("img").src = project.image;
            card.querySelector("h3").textContent = project.title;
            card.querySelector(".description").textContent = project.description;
            card.querySelector(".category").textContent = "Категория: " + project.category;

            const button = card.querySelector("button");

            // После голосования обновляем каталог и статистику.
            button.addEventListener("click", () => {
                this.addVote(project);
                this.showProjects();
                this.showStatistics();
            });

            projectList.append(card);
        });
    }

    // Отображает результаты голосования по каждому проекту.
    showResults() {
        const resultsList = document.getElementById("resultsList");

        if (resultsList == null) {
            return;
        }

        resultsList.innerHTML = "";

        this.projects.forEach(project => {
            const result = document.createElement("div");

            result.className = "result-card";

            const percentage = this.statistics.getPercentage(project, this.votes);

            // Формируем карточку результата с полосой прогресса.
            result.innerHTML = `
            <h3></h3>
            <p>Голосов: ${project.getVotes(this.votes)}</p>
            <p>${percentage.toFixed(1)}%</p>

            <div class="progress-bar">
                <div class="progress-fill" style="width: ${percentage}%"></div>
            </div>
        `;

            result.querySelector("h3").textContent = project.title;
            resultsList.append(result);
        });
    }

    // Отображает личный кабинет текущего пользователя.
    showProfile() {
        const profileInfo = document.getElementById("profileInfo");

        if (profileInfo == null) {
            return;
        }

        // Неавторизованный пользователь не может просматривать профиль.
        if (!this.auth.isLoggedIn()) {
            profileInfo.innerHTML = `
            <p>Вы не авторизованы</p>
            <a href="index.html">Перейти на главную</a>
        `;
            return;
        }

        const user = this.auth.currentUser;

        profileInfo.innerHTML = `
        <h3>Информация о пользователе</h3>
        <p>Имя: <span id="profileName"></span></p>
        <p>Email: <span id="profileEmail"></span></p>
        <p>Роль: <span id="profileRole"></span></p>

        <h3>Мой голос</h3>
        <p id="myVote">Вы ещё не голосовали</p>

        <button id="cancelVoteBtn" hidden>Отменить голос</button>
    `;

        // Заполняем профиль данными текущего пользователя.
        document.getElementById("profileName").textContent = user.name;
        document.getElementById("profileEmail").textContent = user.email;
        document.getElementById("profileRole").textContent = user.role;

        // Ищем голос текущего пользователя.
        for (let i = 0; i < this.votes.length; i++) {
            if (this.votes[i].userId == user.id) {

                // Находим проект, за который проголосовал пользователь.
                for (let j = 0; j < this.projects.length; j++) {
                    if (this.projects[j].id == this.votes[i].projectId) {
                        document.getElementById("myVote").textContent =
                            this.projects[j].title;

                        document.getElementById("cancelVoteBtn").hidden = false;
                    }
                }
            }
        }

        // Отменяем голос и обновляем личный кабинет.
        document.getElementById("cancelVoteBtn").addEventListener("click", () => {
            this.cancelVote();
            this.showProfile();
        });
    }

    // Управляет отображением административной панели.
    showAdmin() {
        const adminContent = document.getElementById("adminContent");
        const accessDenied = document.getElementById("accessDenied");

        if (adminContent == null || accessDenied == null) {
            return;
        }

        // Отображаем панель только для администратора.
        if (this.auth.isAdmin()) {
            adminContent.hidden = false;
            accessDenied.hidden = true;
        } else {
            adminContent.hidden = true;
            accessDenied.hidden = false;
        }
    }

    // Отображает проекты в административной панели.
    showAdminProjects() {
        const adminProjectList = document.getElementById("adminProjectList");

        if (adminProjectList == null || !this.auth.isAdmin()) {
            return;
        }

        adminProjectList.innerHTML = "";

        this.projects.forEach(project => {
            const card = document.createElement("div");

            card.className = "admin-project-card";

            card.innerHTML = `
            <h3></h3>
            <p></p>
            <button class ="edit-btn">Редактировать</button>
            <button class="delete-btn">Удалить</button>
        `;

            card.querySelector("h3").textContent = project.title;
            card.querySelector("p").textContent = project.category;

            const deleteBtn = card.querySelector(".delete-btn");

            // Запрашиваем подтверждение перед удалением проекта.
            deleteBtn.addEventListener("click", () => {
                if (confirm("Удалить этот проект?")) {
                    this.deleteProject(project.id);
                    this.showAdminProjects();
                }
            });

            const editBtn = card.querySelector(".edit-btn");

            // Передаём выбранный проект в метод редактирования.
            editBtn.addEventListener("click", () => {
                this.editProject(project);
            })

            adminProjectList.append(card);
        });
    }

    // Добавляет голос авторизованного пользователя.
    // Каждый пользователь может иметь только один активный голос.
    addVote(project) {
        if (!this.auth.isLoggedIn()) {
            alert("Сначала авторизуйтесь");
            return;
        }

        const user = this.auth.currentUser;

        // Проверяем, голосовал ли пользователь ранее.
        for (let i = 0; i < this.votes.length; i++) {
            if (this.votes[i].userId == user.id) {

                // Запрещаем повторное голосование за тот же проект.
                if (this.votes[i].projectId == project.id) {
                    alert("Вы уже голосовали за этот проект!");
                    return;
                }

                // Удаляем предыдущий голос при выборе другого проекта.
                this.votes.splice(i, 1);
                break;
            }
        }

        // Создаём новый голос и добавляем его в массив.
        const vote = user.vote(project);
        this.votes.push(vote);

        this.saveData();
    }

    // Отображает общую статистику платформы.
    showStatistics() {
        const totalProjects = document.getElementById("totalProjects");
        const totalUsers = document.getElementById("totalUsers");
        const totalVotes = document.getElementById("totalVotes");

        if (totalProjects == null || totalUsers == null || totalVotes == null) {
            return;
        }

        totalProjects.textContent = this.projects.length;
        totalUsers.textContent = this.users.length;
        totalVotes.textContent = this.statistics.getTotalVotes(this.votes);
    }

    // Удаляет голос текущего пользователя.
    cancelVote() {
        if (!this.auth.isLoggedIn()) {
            return;
        }

        const user = this.auth.currentUser;

        // Ищем голос по идентификатору пользователя.
        for (let i = 0; i < this.votes.length; i++) {
            if (this.votes[i].userId == user.id) {
                this.votes.splice(i, 1);

                this.saveData();

                return;
            }
        }
    }

    // Удаляет проект и все связанные с ним голоса.
    deleteProject(projectId) {
        if (!this.auth.isAdmin()) {
            return;
        }

        // Находим проект по его уникальному идентификатору.
        for (let i = 0; i < this.projects.length; i++) {
            if (this.projects[i].id == projectId) {
                this.projects.splice(i, 1);
                break;
            }
        }

        // Перебираем массив с конца, чтобы после удаления
        // элементов не пропустить соседние голоса.
        for (let i = this.votes.length - 1; i >= 0; i--) {
            if (this.votes[i].projectId == projectId) {
                this.votes.splice(i, 1);
            }
        }

        this.saveData();
    }

    // Позволяет администратору изменить данные проекта.
    editProject(project) {
        if (!this.auth.isAdmin()) {
            return;
        }

        // Передаём текущие значения в качестве начальных данных.
        const title = prompt("Название проекта", project.title);
        const description = prompt("Описание проекта", project.description);
        const image = prompt("Путь к изображению", project.image);
        const category = prompt("Категория проекта", project.category);

        // Прерываем редактирование, если пользователь нажал «Отмена».
        if (title == null || description == null ||
            image == null || category == null) {
            return;
        }

        // trim() позволяет проверить поля без учёта крайних пробелов.
        if (title.trim() == "" || description.trim() == "" ||
            image.trim() == "" || category.trim() == "") {
            alert("Заполните все поля!");
            return;
        }

        // Изменяем существующий объект, сохраняя его ID и голоса.
        project.title = title;
        project.description = description;
        project.image = image;
        project.category = category;

        this.saveData();
        this.showAdminProjects();
    }

    // Работа с localStorage и JSON реализована с помощью ИИ.
    // Используется для сохранения данных после перезагрузки страницы.
    saveData() {
        // JSON.stringify преобразует массивы объектов в строки.
        localStorage.setItem("users", JSON.stringify(this.users));
        localStorage.setItem("votes", JSON.stringify(this.votes));
        localStorage.setItem("projects", JSON.stringify(this.projects));
    }

    // Восстанавливает данные приложения из localStorage.
    loadData() {
        // JSON.parse преобразует сохранённые строки обратно в данные.
        const users = JSON.parse(localStorage.getItem("users"));
        const votes = JSON.parse(localStorage.getItem("votes"));
        const projects = JSON.parse(localStorage.getItem("projects"));

        // Создаём экземпляры классов заново,
        // поскольку JSON не сохраняет методы объектов.
        if (users !== null) {
            this.users = [];

            users.forEach(user => {
                this.users.push(new User(
                    user.id,
                    user.name,
                    user.email,
                    user.password,
                    user.role
                ));
            });
        }

        // Восстанавливаем голоса и преобразуем дату в объект Date.
        if (votes !== null) {
            this.votes = [];

            votes.forEach(vote => {
                this.votes.push(new Vote(
                    vote.userId,
                    vote.projectId,
                    new Date(vote.date)
                ));
            });
        }

        // Восстанавливаем проекты вместе с методами класса Project.
        if (projects !== null) {
            this.projects = [];

            projects.forEach(project => {
                this.projects.push(new Project(
                    project.id,
                    project.title,
                    project.description,
                    project.image,
                    project.category
                ));
            });
        }
    }
}


// Класс экологического проекта.
// Хранит информацию о проекте и подсчитывает его голоса.
class Project {
    constructor(id, title, description, image, category) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.image = image;
        this.category = category;
    }

    // Выводит основную информацию о проекте в консоль.
    print() {
        console.log(this.title, this.description);
    }

    // Подсчитывает количество голосов за текущий проект.
    getVotes(votes) {
        let count = 0;

        // Учитываем только голоса с ID текущего проекта.
        for (let i = 0; i < votes.length; i++) {
            if (votes[i].projectId == this.id) {
                count++
            }
        }

        return count;
    }
}


// Класс пользователя платформы.
// Хранит личные данные и роль пользователя.
class User {
    constructor(id, name, email, password, role) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.password = password;
        this.role = role;
    }

    // Выводит информацию о пользователе в консоль.
    showProfile() {
        console.log(this.id, this.name, this.email, this.role);
    }

    // Создаёт новый голос от имени пользователя.
    vote(project) {
        return new Vote(this.id, project.id, new Date());
    }
}


// Класс голоса.
// Связывает пользователя с проектом через их идентификаторы.
class Vote {
    constructor(userId, projectId, date) {
        this.userId = userId;
        this.projectId = projectId;
        this.date = date;
    }

    // Выводит информацию о голосе в консоль.
    print() {
        console.log(this.userId, this.projectId, this.date);
    }
}


// Класс авторизации.
// Отвечает за регистрацию, вход, выход и проверку роли пользователя.
class Auth {
    constructor() {
        // Изначально пользователь не авторизован.
        this.currentUser = null;
    }

    // Регистрирует нового пользователя.
    register(user, users) {
        // Проверяем уникальность электронной почты.
        for (let i = 0; i < users.length; i++) {
            if (users[i].email == user.email) {
                console.log("Такой email уже существует");
                return false;
            }
        }

        users.push(user);
        console.log("Регистрация завершена");
        return true;
    }

   // Выполняет вход в аккаунт.
    login(email, password, users) {
        // Ищем пользователя с подходящим email и паролем.
        for (let i = 0; i < users.length; i++) {
            if (users[i].email == email && users[i].password == password) {
                this.currentUser = users[i];

                // Сохраняем ID для восстановления сессии после F5.
                localStorage.setItem("currentUserId", this.currentUser.id);

                return true;
            }
        }

        return false;
    }

    // Завершает текущую сессию пользователя.
    logout() {
        this.currentUser = null;

        localStorage.removeItem("currentUserId");
    }

    // Проверяет, авторизован ли пользователь.
    isLoggedIn() {
        return this.currentUser !== null;
    }

    // Проверяет наличие роли администратора.
    isAdmin() {
        return this.isLoggedIn() && this.currentUser.role == "admin";
    }

    // Восстанавливает сессию после обновления страницы.
    loadSession(users) {
        const userId = localStorage.getItem("currentUserId");

        // Находим пользователя по сохранённому идентификатору.
        for (let i = 0; i < users.length; i++) {
            if (users[i].id == userId) {
                this.currentUser = users[i];
                return;
            }
        }
    }
}


// Класс статистики.
// Отвечает за подсчёт общего количества голосов и процентов.
class Statistics {
    // Возвращает общее количество голосов.
    getTotalVotes(votes) {
        return votes.length;
    }

    // Рассчитывает процент голосов за проект.
    getPercentage(project, votes) {
        // Предотвращаем деление на ноль.
        if (votes.length == 0) {
            return 0;
        }

        return project.getVotes(votes) / votes.length * 100;
    }

}


// ========================================
// ИНИЦИАЛИЗАЦИЯ ПРИЛОЖЕНИЯ
// ========================================

// Создаём начальные данные для платформы.
const project1 = new Project(1, "Посадка деревьев", "Озеленение города", "images/natural.jpg", "Природа");

// Создаём экземпляры основных классов.
const auth = new Auth();
const statistics = new Statistics();
const ecoVote = new EcoVote([], [], [], auth, statistics);

// Тестовые аккаунты для демонстрации учебного проекта.
const user1 = new User(2, "Dmytro", "123@example.com", "password9876", "user");
const admin = new User(1, "Administrator", "admin@ecovote.com", "admin1234", "admin");

const project2 = new Project(2, "Очиста водоемов", "Очистка рек и озер от мусора", "images/water.jpeg", "Вода");
const project3 = new Project(3, "Переработка отходов", "Раздельный сбор мусора", "images/recycle.jpg", "Экология");

// Загружаем ранее сохранённые данные.
ecoVote.loadData();

// Добавляем начальные проекты только при первом запуске.
// Это предотвращает восстановление удалённых проектов.
if (localStorage.getItem("projects") == null) {
    ecoVote.addProject(project1);
    ecoVote.addProject(project2);
    ecoVote.addProject(project3);

    ecoVote.saveData();
}

// Восстанавливаем авторизацию пользователя.
auth.loadSession(ecoVote.users);

// Создаём тестового пользователя, если массив пользователей пуст.
if (ecoVote.users.length == 0) {
    auth.register(user1, ecoVote.users);
    ecoVote.saveData();
}

// Добавляем администратора, если его email ещё не зарегистрирован.
if (auth.register(admin, ecoVote.users)) {
    ecoVote.saveData();
}

// Отображаем данные в соответствующих блоках текущей страницы.
ecoVote.showProjects();
ecoVote.showStatistics();
ecoVote.showResults();
ecoVote.showProfile();
ecoVote.showAdmin();
ecoVote.showAdminProjects();


// ========================================
// ИНТЕРФЕЙС АВТОРИЗАЦИИ
// ========================================

// Инициализирует формы входа, регистрации и выхода из аккаунта.
function initAuth() {
    // Пропускаем инициализацию на страницах без формы авторизации.
    if (document.getElementById("loginBtn") == null) {
        return;
    }

    const loginBtn = document.getElementById("loginBtn");
    const loginSection = document.getElementById("loginSection");

    // Открываем форму входа и скрываем форму регистрации.
    loginBtn.addEventListener("click", () => {
        loginSection.hidden = false;
        registerSection.hidden = true;
    });

    const loginForm = document.getElementById("loginForm");

    // Обрабатываем отправку формы входа.
    loginForm.addEventListener("submit", (event) => {
        // Предотвращаем стандартную отправку и перезагрузку страницы.
        event.preventDefault();

        const email = document.getElementById("loginEmail").value;
        const password = document.getElementById("loginPassword").value;

        if (auth.login(email, password, ecoVote.users)) {
            alert("Вы успешно авторизованы");
            loginSection.hidden = true;
            loginForm.reset();

            updateAuthUI();
        } else {
            alert("Неверный email или пароль!");
        }
    });

    const registerBtn = document.getElementById("registerBtn");
    const registerSection = document.getElementById("registerSection");
    const registerForm = document.getElementById("registerForm");

    // Открываем форму регистрации и скрываем форму входа.
    registerBtn.addEventListener("click", () => {
        registerSection.hidden = false;
        loginSection.hidden = true;
    });

    // Обрабатываем регистрацию нового пользователя.
    registerForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const name = document.getElementById("registerName").value;
        const email = document.getElementById("registerEmail").value;
        const password = document.getElementById("registerPassword").value;

        // Используем текущую временную метку в качестве ID.
        // Новому пользователю назначается обычная роль user.
        const newUser = new User(Date.now(), name, email, password, "user");

        if (auth.register(newUser, ecoVote.users)) {
            alert("Регистрация успешна!");

            registerSection.hidden = true;
            registerForm.reset();

            ecoVote.showStatistics();
            ecoVote.saveData();
        } else {
            alert("Такой email уже существует!");
        }
    });

    const logoutBtn = document.getElementById("logoutBtn");
    const userName = document.getElementById("userName");

    // Обновляет элементы меню в зависимости от авторизации и роли.
    function updateAuthUI() {
        const adminLink = document.getElementById("adminLink");

        // Ссылка на административную панель доступна администратору.
        if (adminLink != null) {
            adminLink.hidden = !auth.isAdmin();
        }

        if (auth.isLoggedIn()) {
            userName.textContent = auth.currentUser.name;

            loginBtn.hidden = true;
            registerBtn.hidden = true;
            logoutBtn.hidden = false;
        } else {
            userName.textContent = "";

            loginBtn.hidden = false;
            registerBtn.hidden = false;
            logoutBtn.hidden = true;
        }
    }

    // Завершаем сессию и обновляем интерфейс.
    logoutBtn.addEventListener("click", () => {
        auth.logout();
        updateAuthUI();
    });

    updateAuthUI();
}


// ========================================
// ИНТЕРФЕЙС АДМИНИСТРАТИВНОЙ ПАНЕЛИ
// ========================================

// Инициализирует форму добавления новых проектов.
function initAdmin() {
    const addProjectForm = document.getElementById("addProjectForm");

    // Проверяем наличие формы и права администратора.
    if (addProjectForm == null || !auth.isAdmin()) {
        return;
    }

    addProjectForm.addEventListener("submit", (event) => {
        event.preventDefault();

        // Получаем данные нового проекта из формы.
        const title = document.getElementById("projectTitle").value;
        const description = document.getElementById("projectDescription").value;
        const image = document.getElementById("projectImage").value;
        const category = document.getElementById("projectCategory").value;

        // Создаём новый экземпляр класса Project.
        const newProject = new Project(
            Date.now(),
            title,
            description,
            image,
            category
        );

        // Добавляем проект, сохраняем данные и обновляем список.
        ecoVote.addProject(newProject);
        ecoVote.saveData();
        ecoVote.showAdminProjects();

        addProjectForm.reset();

        alert("Проект успешно добавлен!");
    });
}


// Запускаем обработчики авторизации и административной панели.
initAuth();
initAdmin();