"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buyCar = exports.logout = exports.deleteCar = exports.updateCar = exports.addCar = exports.getCars = exports.deleteUser = exports.updateUser = exports.register = exports.login = exports.getUsers = void 0;
const fs_1 = require("fs");
const index_1 = require("./index");
const getCurrentUserFromCookies = (req) => {
    try {
        const cookieHeader = req.headers.cookie;
        if (!cookieHeader)
            return null;
        const cookies = Object.fromEntries(cookieHeader.split(";").map((c) => {
            const [key, ...v] = c.trim().split("=");
            return [key, decodeURIComponent(v.join("="))];
        }));
        if (cookies.user) {
            return JSON.parse(cookies.user);
        }
    }
    catch (error) {
        console.error("Błąd parsowania ciasteczek:", error);
    }
    return null;
};
const getUsers = async (req, res) => {
    var _a;
    try {
        const currentUser = getCurrentUserFromCookies(req);
        const data = await fs_1.promises.readFile("./db/users.json", "utf-8");
        const usersData = JSON.parse(data);
        const cleanUrl = ((_a = req.url) === null || _a === void 0 ? void 0 : _a.split("?")[0]) || "";
        const parts = cleanUrl.split("/").filter(Boolean);
        const userId = parts.length > 1 ? parts[1] : null;
        if (!currentUser) {
            res.statusCode = 401;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: true, message: "User not logged in" }));
            return;
        }
        if (cleanUrl.startsWith("/users/") && !userId) {
            res.statusCode = 400;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({
                error: true,
                message: "Brak ID użytkownika w adresie",
            }));
            return;
        }
        if (userId) {
            const foundUser = usersData.find((u) => String(u.id) === userId);
            if (!foundUser) {
                res.statusCode = 404;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({
                    error: true,
                    message: "Nie znaleziono użytkownika o podanym ID",
                }));
                return;
            }
            if (currentUser.role !== "admin" && currentUser.id !== foundUser.id) {
                res.statusCode = 403;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({ error: true, message: "Access denied" }));
                return;
            }
            const { password: _, ...userWithoutPassword } = foundUser;
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.end(JSON.stringify(userWithoutPassword));
            return;
        }
        if (currentUser.role === "admin") {
            const usersWithoutPasswords = usersData.map(({ password, ...u }) => u);
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.end(JSON.stringify(usersWithoutPasswords));
            return;
        }
        const { password: _, ...userWithoutPassword } = currentUser;
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify(userWithoutPassword));
    }
    catch (error) {
        console.error("getUsers error:", error);
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ error: true, message: "Błąd pobierania użytkowników" }));
    }
};
exports.getUsers = getUsers;
const login = async (req, res) => {
    let body = "";
    req.on("data", (chunk) => {
        body += chunk;
    });
    req.on("end", async () => {
        try {
            if (!body) {
                res.statusCode = 400;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({ error: true, message: "Empty request body" }));
                return;
            }
            let parsedBody;
            try {
                parsedBody = JSON.parse(body);
            }
            catch (e) {
                res.statusCode = 400;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({ error: true, message: "Invalid JSON body" }));
                return;
            }
            const { username, password } = parsedBody;
            if (!username || !password) {
                res.statusCode = 400;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({
                    error: true,
                    message: "Username and password are required",
                }));
                return;
            }
            const data = await fs_1.promises.readFile("./db/users.json", "utf-8");
            const users = JSON.parse(data);
            const foundUser = users.find((user) => user.username === username);
            if (!foundUser) {
                res.statusCode = 404;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({ error: true, message: "User not found" }));
                return;
            }
            if (foundUser.password !== password) {
                res.statusCode = 401;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({ error: true, message: "Invalid password" }));
                return;
            }
            const { password: _, ...userWithoutPassword } = foundUser;
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json");
            res.setHeader("Set-Cookie", [
                `user=${encodeURIComponent(JSON.stringify(userWithoutPassword))}; Max-Age=3600; HttpOnly; Path=/`,
            ]);
            res.end(JSON.stringify({ success: true, user: userWithoutPassword }));
        }
        catch (error) {
            console.error("Login error:", error);
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: true, message: "Internal server error" }));
        }
    });
    req.on("error", (err) => {
        console.error("Request error:", err);
        res.statusCode = 400;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: true, message: "Request stream error" }));
    });
};
exports.login = login;
const register = async (req, res) => {
    try {
        let body = "";
        req.on("data", (chunk) => {
            body += chunk;
        });
        req.on("end", async () => {
            const { username, password } = JSON.parse(body);
            if (!username || !password) {
                res.statusCode = 400;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({
                    error: true,
                    message: "Username and password are required",
                }));
                return;
            }
            const data = await fs_1.promises.readFile("./db/users.json", "utf-8");
            const users = JSON.parse(data);
            const existingUser = users.find((u) => u.username === username);
            if (existingUser) {
                res.statusCode = 409;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({ error: true, message: "Username already exists" }));
                return;
            }
            const newUser = {
                id: `user_${Date.now()}`,
                username,
                password,
                role: "user",
                balance: 0,
            };
            users.push(newUser);
            await fs_1.promises.writeFile("./db/users.json", JSON.stringify(users, null, 2), "utf-8");
            const { password: _, ...userWithoutPassword } = newUser;
            res.statusCode = 201;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ success: true, user: userWithoutPassword }));
        });
    }
    catch (error) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: true, message: "Internal server error" }));
    }
};
exports.register = register;
const updateUser = async (req, res) => {
    var _a;
    try {
        const currentUser = getCurrentUserFromCookies(req);
        const url = ((_a = req.url) === null || _a === void 0 ? void 0 : _a.split("?")[0]) || "";
        const parts = url.split("/").filter(Boolean);
        const userId = parts.length > 1 ? parts[1] : null;
        if (!userId) {
            res.statusCode = 400;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({
                error: true,
                message: "Brak ID użytkownika w adresie",
            }));
            return;
        }
        if (!currentUser) {
            res.statusCode = 401;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: true, message: "User not logged in" }));
            return;
        }
        const data = await fs_1.promises.readFile("./db/users.json", "utf-8");
        const users = JSON.parse(data);
        const userIndex = users.findIndex((u) => String(u.id) === String(userId));
        if (userIndex === -1) {
            res.statusCode = 404;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({
                error: true,
                message: "Nie znaleziono użytkownika o podanym ID",
            }));
            return;
        }
        let body = "";
        req.on("data", (chunk) => (body += chunk));
        req.on("end", async () => {
            try {
                const updates = JSON.parse(body);
                const targetUser = users[userIndex];
                if (currentUser.role === "admin") {
                    Object.assign(targetUser, updates);
                }
                else {
                    if (String(currentUser.id) !== String(targetUser.id)) {
                        res.statusCode = 403;
                        res.setHeader("Content-Type", "application/json");
                        res.end(JSON.stringify({
                            error: true,
                            message: "Brak uprawnień do edycji tego konta",
                        }));
                        return;
                    }
                    if (updates.username)
                        targetUser.username = updates.username;
                    if (updates.password)
                        targetUser.password = updates.password;
                }
                await fs_1.promises.writeFile("./db/users.json", JSON.stringify(users, null, 2), "utf-8");
                const { password: _, ...safeUser } = targetUser;
                res.statusCode = 200;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify(safeUser));
            }
            catch (err) {
                console.error("Błąd parsowania body:", err);
                res.statusCode = 400;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({ error: true, message: "Niepoprawne dane wejściowe" }));
            }
        });
    }
    catch (error) {
        console.error(" updateUser error:", error);
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: true, message: "Błąd aktualizacji użytkownika" }));
    }
};
exports.updateUser = updateUser;
const deleteUser = async (req, res) => {
    try {
        const currentUser = getCurrentUserFromCookies(req);
        const urlParts = req.url ? req.url.split("/") : [];
        const userId = urlParts.length > 2 ? urlParts[2] : null;
        if (!userId) {
            res.statusCode = 400;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: true, message: "Brak ID użytkownika" }));
            return;
        }
        if (!currentUser || currentUser.role !== "admin") {
            res.statusCode = 403;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: true, message: "Brak uprawnień" }));
            return;
        }
        const data = await fs_1.promises.readFile("./db/users.json", "utf-8");
        let users = JSON.parse(data);
        const userIndex = users.findIndex((user) => user.id === userId);
        if (userIndex === -1) {
            res.statusCode = 404;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: true, message: "Użytkownik nie znaleziony" }));
            return;
        }
        users.splice(userIndex, 1);
        await fs_1.promises.writeFile("./db/users.json", JSON.stringify(users, null, 2), "utf-8");
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ success: true, message: "Użytkownik usunięty" }));
    }
    catch (error) {
        console.error("deleteUser error:", error);
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({
            error: true,
            message: "Błąd serwera przy usuwaniu użytkownika",
        }));
    }
};
exports.deleteUser = deleteUser;
const getCars = async (req, res) => {
    var _a;
    try {
        const currentUser = getCurrentUserFromCookies(req);
        const data = await fs_1.promises.readFile("./db/cars.json", "utf-8");
        const carsData = JSON.parse(data);
        const cleanUrl = ((_a = req.url) === null || _a === void 0 ? void 0 : _a.split("?")[0]) || "";
        const parts = cleanUrl.split("/").filter(Boolean);
        const carId = parts.length > 1 ? parts[1] : null;
        if (carId) {
            const car = carsData.find((c) => String(c.id) === carId);
            if (!car) {
                res.writeHead(404, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ error: true, message: "Nie znaleziono samochodu" }));
                return;
            }
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify(car));
            return;
        }
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(carsData));
    }
    catch (error) {
        console.error("getCars error:", error);
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: true, message: "Błąd pobierania samochodów" }));
    }
};
exports.getCars = getCars;
const addCar = async (req, res) => {
    try {
        const currentUser = getCurrentUserFromCookies(req);
        let body = "";
        req.on("data", (chunk) => (body += chunk));
        req.on("end", async () => {
            try {
                const newCar = JSON.parse(body);
                // 🔹 Walidacja pól
                if (!newCar.model || !newCar.price) {
                    res.writeHead(400, { "Content-Type": "application/json" });
                    res.end(JSON.stringify({
                        error: true,
                        message: "Brak wymaganych danych (model, price)",
                    }));
                    return;
                }
                const data = await fs_1.promises.readFile("./db/cars.json", "utf-8");
                const cars = JSON.parse(data);
                const carToAdd = {
                    id: String(cars.length ? parseInt(cars[cars.length - 1].id) + 1 : 1),
                    model: newCar.model,
                    price: Number(newCar.price),
                    ownerId: String(currentUser.id),
                };
                cars.push(carToAdd);
                await fs_1.promises.writeFile("./db/cars.json", JSON.stringify(cars, null, 2), "utf-8");
                res.writeHead(201, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ success: true, car: carToAdd }));
            }
            catch (err) {
                console.error(" Błąd parsowania JSON:", err);
                res.writeHead(400, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ error: true, message: "Niepoprawne dane wejściowe" }));
            }
        });
    }
    catch (error) {
        console.error("addCar error:", error);
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: true, message: "Błąd dodawania samochodu" }));
    }
};
exports.addCar = addCar;
const updateCar = async (req, res) => {
    var _a;
    try {
        const currentUser = getCurrentUserFromCookies(req);
        const url = ((_a = req.url) === null || _a === void 0 ? void 0 : _a.split("?")[0]) || "";
        const parts = url.split("/").filter(Boolean);
        const carId = parts.length > 1 ? parts[1] : null;
        if (!carId) {
            res.statusCode = 400;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: true, message: "Brak ID samochodu w adresie" }));
            return;
        }
        if (!currentUser) {
            res.statusCode = 401;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: true, message: "User not logged in" }));
            return;
        }
        const data = await fs_1.promises.readFile("./db/cars.json", "utf-8");
        const cars = JSON.parse(data);
        const carIndex = cars.findIndex((c) => String(c.id) === String(carId));
        if (carIndex === -1) {
            res.statusCode = 404;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({
                error: true,
                message: "Nie znaleziono samochodu o podanym ID",
            }));
            return;
        }
        let body = "";
        req.on("data", (chunk) => (body += chunk));
        req.on("end", async () => {
            try {
                const updates = JSON.parse(body);
                const targetCar = cars[carIndex];
                if (currentUser.role === "admin") {
                    Object.assign(targetCar, updates);
                }
                else {
                    if (String(targetCar.ownerId) !== String(currentUser.id)) {
                        res.statusCode = 403;
                        res.setHeader("Content-Type", "application/json");
                        res.end(JSON.stringify({
                            error: true,
                            message: "Brak uprawnień do edycji tego samochodu",
                        }));
                        return;
                    }
                    if (updates.model)
                        targetCar.model = updates.model;
                    if (updates.price)
                        targetCar.price = updates.price;
                }
                await fs_1.promises.writeFile("./db/cars.json", JSON.stringify(cars, null, 2), "utf-8");
                res.statusCode = 200;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({ success: true, car: targetCar }));
            }
            catch (err) {
                console.error(" Błąd parsowania body:", err);
                res.statusCode = 400;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({ error: true, message: "Niepoprawne dane wejściowe" }));
            }
        });
    }
    catch (error) {
        console.error(" updateCar error:", error);
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: true, message: "Błąd aktualizacji samochodu" }));
    }
};
exports.updateCar = updateCar;
const deleteCar = async (req, res) => {
    var _a;
    try {
        const currentUser = getCurrentUserFromCookies(req);
        const url = ((_a = req.url) === null || _a === void 0 ? void 0 : _a.split("?")[0]) || "";
        const parts = url.split("/").filter(Boolean);
        const carId = parts.length > 1 ? parts[1] : null;
        if (!carId) {
            res.statusCode = 400;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: true, message: "Brak ID samochodu w adresie" }));
            return;
        }
        if (!currentUser) {
            res.statusCode = 401;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: true, message: "User not logged in" }));
            return;
        }
        const data = await fs_1.promises.readFile("./db/cars.json", "utf-8");
        const cars = JSON.parse(data);
        const carIndex = cars.findIndex((c) => String(c.id) === String(carId));
        if (carIndex === -1) {
            res.statusCode = 404;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({
                error: true,
                message: "Nie znaleziono samochodu o podanym ID",
            }));
            return;
        }
        const targetCar = cars[carIndex];
        if (currentUser.role !== "admin" &&
            String(targetCar.ownerId) !== String(currentUser.id)) {
            res.statusCode = 403;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({
                error: true,
                message: "Brak uprawnień do usunięcia tego samochodu",
            }));
            return;
        }
        // Usuń samochód z listy
        cars.splice(carIndex, 1);
        await fs_1.promises.writeFile("./db/cars.json", JSON.stringify(cars, null, 2), "utf-8");
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ success: true, message: "Samochód został usunięty" }));
    }
    catch (error) {
        console.error(" deleteCar error:", error);
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({
            error: true,
            message: "Błąd podczas usuwania samochodu",
        }));
    }
};
exports.deleteCar = deleteCar;
const logout = async (req, res) => {
    const currentUser = null;
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Set-Cookie", ["user=; Max-Age=0; HttpOnly; Path=/"]);
    res.end(JSON.stringify({ success: true, message: "Wylogowano pomyślnie" }));
};
exports.logout = logout;
const buyCar = async (req, res) => {
    var _a;
    try {
        const currentUser = getCurrentUserFromCookies(req);
        if (!currentUser) {
            res.writeHead(401, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: true, message: "User not logged in" }));
            return;
        }
        const urlParts = ((_a = req.url) === null || _a === void 0 ? void 0 : _a.split("/")) || [];
        const carId = urlParts.length > 2 ? urlParts[2] : null;
        if (!carId) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: true, message: "Brak ID samochodu" }));
            return;
        }
        const carsData = JSON.parse(await fs_1.promises.readFile("./db/cars.json", "utf-8"));
        const usersData = JSON.parse(await fs_1.promises.readFile("./db/users.json", "utf-8"));
        const car = carsData.find((c) => String(c.id) === String(carId));
        if (!car) {
            res.writeHead(404, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: true, message: "Samochód nie istnieje" }));
            return;
        }
        if (String(car.ownerId) === String(currentUser.id)) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({
                error: true,
                message: "Nie możesz kupić własnego auta",
            }));
            return;
        }
        const buyer = usersData.find((u) => u.id === currentUser.id);
        const seller = usersData.find((u) => String(u.id) === String(car.ownerId));
        if (!buyer || !seller) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: true, message: "Nie znaleziono użytkowników" }));
            return;
        }
        if (buyer.balance < car.price) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: true, message: "Za mało środków" }));
            return;
        }
        buyer.balance -= car.price;
        seller.balance += car.price;
        car.ownerId = buyer.id;
        console.log(" Wywołuję broadcastSSE dla auta:", car.id);
        (0, index_1.broadcastSSE)({
            event: "car_bought",
            carId: car.id,
            buyerId: buyer.id,
            sellerId: seller.id,
            timestamp: Date.now(),
        });
        await fs_1.promises.writeFile("./db/users.json", JSON.stringify(usersData, null, 2), "utf-8");
        await fs_1.promises.writeFile("./db/cars.json", JSON.stringify(carsData, null, 2), "utf-8");
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ success: true, message: "Zakupiono samochód", car }));
    }
    catch (error) {
        console.error("buyCar error:", error);
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: true, message: "Błąd podczas zakupu samochodu" }));
    }
};
exports.buyCar = buyCar;
async function addMoney(username, cash) {
    try {
        const data = await fs_1.promises.readFile("../db/users.json", "utf-8");
        const users = JSON.parse(data);
        const foundUser = users.find((user) => user.username === username);
        if (!foundUser) {
            console.error(`Użytkownik ${username} nie został znaleziony`);
            return;
        }
        foundUser.balance += cash;
        await fs_1.promises.writeFile("../db/users.json", JSON.stringify(users, null, 2), "utf-8");
    }
    catch (error) {
        console.error("adding money error", error);
    }
}
//addMoney("kkkkkk", 1000);
