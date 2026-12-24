class EcoVote {
    constructor(users, projects, votes, auth, statistics) {
        this.users = users;
        this.projects = projects;
        this.votes = votes;
        this.auth = auth;
        this.statistics = statistics;
    }

    addProject(newProject) {
        this.projects.push(newProject);
    }

    showProjects() {
        const projectList = document.getElementById("projectList");

        if (projectList == null) {
            return;
        }

        projectList.innerHTML = "";

        this.projects.forEach(project => {
            const card = document.createElement("div");

            card.className = "project-card";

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

            card.querySelector("img").src = project.image;
            card.querySelector("h3").textContent = project.title;
            card.querySelector(".description").textContent = project.description;
            card.querySelector(".category").textContent = "Категория: " + project.category;

            const button = card.querySelector("button");

            button.addEventListener("click", () => {
                this.addVote(project);
                this.showProjects();
                this.showStatistics();
            });

            projectList.append(card);
        });
    }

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

    showProfile() {
        const profileInfo = document.getElementById("profileInfo");

        if (profileInfo == null) {
            return;
        }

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

        document.getElementById("profileName").textContent = user.name;
        document.getElementById("profileEmail").textContent = user.email;
        document.getElementById("profileRole").textContent = user.role;

        for (let i = 0; i < this.votes.length; i++) {
            if (this.votes[i].userId == user.id) {

                for (let j = 0; j < this.projects.length; j++) {
                    if (this.projects[j].id == this.votes[i].projectId) {
                        document.getElementById("myVote").textContent =
                            this.projects[j].title;

                        document.getElementById("cancelVoteBtn").hidden = false;
                    }
                }
            }
        }

        document.getElementById("cancelVoteBtn").addEventListener("click", () => {
            this.cancelVote();
            this.showProfile();
        });
    }

    showAdmin() {
        const adminContent = document.getElementById("adminContent");
        const accessDenied = document.getElementById("accessDenied");

        if (adminContent == null || accessDenied == null) {
            return;
        }

        if (this.auth.isAdmin()) {
            adminContent.hidden = false;
            accessDenied.hidden = true;
        } else {
            adminContent.hidden = true;
            accessDenied.hidden = false;
        }
    }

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

            deleteBtn.addEventListener("click", () => {
                if (confirm("Удалить этот проект?")) {
                    this.deleteProject(project.id);
                    this.showAdminProjects();
                }
            });

            const editBtn = card.querySelector(".edit-btn");

            editBtn.addEventListener("click", () => {
                this.editProject(project);
            })

            adminProjectList.append(card);
        });
    }

    addVote(project) {
        if (!this.auth.isLoggedIn()) {
            alert("Сначала авторизуйтесь");
            return;
        }

        const user = this.auth.currentUser;

        for (let i = 0; i < this.votes.length; i++) {
            if (this.votes[i].userId == user.id) {

                if (this.votes[i].projectId == project.id) {
                    alert("Вы уже голосовали за этот проект!");
                    return;
                }

                this.votes.splice(i, 1);
                break;
            }
        }

        const vote = user.vote(project);
        this.votes.push(vote);

        this.saveData();
    }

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

    cancelVote() {
        if (!this.auth.isLoggedIn()) {
            return;
        }

        const user = this.auth.currentUser;

        for (let i = 0; i < this.votes.length; i++) {
            if (this.votes[i].userId == user.id) {
                this.votes.splice(i, 1);

                this.saveData();

                return;
            }
        }
    }

    deleteProject(projectId) {
        if (!this.auth.isAdmin()) {
            return;
        }

        for (let i = 0; i < this.projects.length; i++) {
            if (this.projects[i].id == projectId) {
                this.projects.splice(i, 1);
                break;
            }
        }

        for (let i = this.votes.length - 1; i >= 0; i--) {
            if (this.votes[i].projectId == projectId) {
                this.votes.splice(i, 1);
            }
        }

        this.saveData();
    }

    editProject(project) {
        if (!this.auth.isAdmin()) {
            return;
        }

        const title = prompt("Название проекта", project.title);
        const description = prompt("Описание проекта", project.description);
        const image = prompt("Путь к изображению", project.image);
        const category = prompt("Категория проекта", project.category);

        if (title == null || description == null ||
            image == null || category == null) {
            return;
        }

        if (title.trim() == "" || description.trim() == "" ||
            image.trim() == "" || category.trim() == "") {
            alert("Заполните все поля!");
            return;
        }

        project.title = title;
        project.description = description;
        project.image = image;
        project.category = category;

        this.saveData();
        this.showAdminProjects();
    }

    saveData() {
        localStorage.setItem("users", JSON.stringify(this.users));
        localStorage.setItem("votes", JSON.stringify(this.votes));
        localStorage.setItem("projects", JSON.stringify(this.projects));
    }

    loadData() {
        const users = JSON.parse(localStorage.getItem("users"));
        const votes = JSON.parse(localStorage.getItem("votes"));
        const projects = JSON.parse(localStorage.getItem("projects"));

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

class Project {
    constructor(id, title, description, image, category) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.image = image;
        this.category = category;
    }

    print() {
        console.log(this.title, this.description);
    }

    getVotes(votes) {
        let count = 0;

        for (let i = 0; i < votes.length; i++) {
            if (votes[i].projectId == this.id) {
                count++
            }
        }

        return count;
    }
}

class User {
    constructor(id, name, email, password, role) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.password = password;
        this.role = role;
    }

    showProfile() {
        console.log(this.id, this.name, this.email, this.role);
    }

    vote(project) {
        return new Vote(this.id, project.id, new Date());
    }
}

class Vote {
    constructor(userId, projectId, date) {
        this.userId = userId;
        this.projectId = projectId;
        this.date = date;
    }

    print() {
        console.log(this.userId, this.projectId, this.date);
    }
}

class Auth {
    constructor() {
        this.currentUser = null;
    }

    register(user, users) {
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

    login(email, password, users) {
        for (let i = 0; i < users.length; i++) {
            if (users[i].email == email && users[i].password == password) {
                this.currentUser = users[i];

                localStorage.setItem("currentUserId", this.currentUser.id);

                return true;
            }
        }

        return false;
    }

    logout() {
        this.currentUser = null;

        localStorage.removeItem("currentUserId");
    }

    isLoggedIn() {
        return this.currentUser !== null;
    }

    isAdmin() {
        return this.isLoggedIn() && this.currentUser.role == "admin";
    }

    loadSession(users) {
        const userId = localStorage.getItem("currentUserId");

        for (let i = 0; i < users.length; i++) {
            if (users[i].id == userId) {
                this.currentUser = users[i];
                return;
            }
        }
    }
}

class Statistics {
    getTotalVotes(votes) {
        return votes.length;
    }

    getPercentage(project, votes) {
        if (votes.length == 0) {
            return 0;
        }

        return project.getVotes(votes) / votes.length * 100;
    }

}



const project1 = new Project(1, "Посадка деревьев", "Озеленение города", "images/natural.jpg", "Природа");

const auth = new Auth();
const statistics = new Statistics();
const ecoVote = new EcoVote([], [], [], auth, statistics);

const user1 = new User(2, "Dmytro", "123@example.com", "password9876", "user");
const admin = new User(1, "Administrator", "admin@ecovote.com", "admin1234", "admin");

const project2 = new Project(2, "Очиста водоемов", "Очистка рек и озер от мусора", "images/water.jpeg", "Вода");
const project3 = new Project(3, "Переработка отходов", "Раздельный сбор мусора", "images/recycle.jpg", "Экология");

ecoVote.loadData();

if (localStorage.getItem("projects") == null) {
    ecoVote.addProject(project1);
    ecoVote.addProject(project2);
    ecoVote.addProject(project3);

    ecoVote.saveData();
}

auth.loadSession(ecoVote.users);

if (ecoVote.users.length == 0) {
    auth.register(user1, ecoVote.users);
    ecoVote.saveData();
}

if (auth.register(admin, ecoVote.users)) {
    ecoVote.saveData();
}

ecoVote.showProjects();
ecoVote.showStatistics();
ecoVote.showResults();
ecoVote.showProfile();
ecoVote.showAdmin();
ecoVote.showAdminProjects();

function initAuth() {
    if (document.getElementById("loginBtn") == null) {
        return;
    }

    const loginBtn = document.getElementById("loginBtn");
    const loginSection = document.getElementById("loginSection");

    loginBtn.addEventListener("click", () => {
        loginSection.hidden = false;
        registerSection.hidden = true;
    });

    const loginForm = document.getElementById("loginForm");

    loginForm.addEventListener("submit", (event) => {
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

    registerBtn.addEventListener("click", () => {
        registerSection.hidden = false;
        loginSection.hidden = true;
    });

    registerForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const name = document.getElementById("registerName").value;
        const email = document.getElementById("registerEmail").value;
        const password = document.getElementById("registerPassword").value;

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

    function updateAuthUI() {
        const adminLink = document.getElementById("adminLink");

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

    logoutBtn.addEventListener("click", () => {
        auth.logout();
        updateAuthUI();
    });

    updateAuthUI();
}

function initAdmin() {
    const addProjectForm = document.getElementById("addProjectForm");

    if (addProjectForm == null || !auth.isAdmin()) {
        return;
    }

    addProjectForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const title = document.getElementById("projectTitle").value;
        const description = document.getElementById("projectDescription").value;
        const image = document.getElementById("projectImage").value;
        const category = document.getElementById("projectCategory").value;

        const newProject = new Project(
            Date.now(),
            title,
            description,
            image,
            category
        );

        ecoVote.addProject(newProject);
        ecoVote.saveData();
        ecoVote.showAdminProjects();

        addProjectForm.reset();

        alert("Проект успешно добавлен!");
    });
}

initAuth();
initAdmin();
