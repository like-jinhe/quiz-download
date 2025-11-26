import { User, QuizHistoryItem } from "../types";

const USERS_KEY = "app_users";
const CURRENT_USER_KEY = "app_current_user";

interface StoredUser extends User {
  password: string; 
}

export const authService = {
  // Check if user is already logged in
  getCurrentUser: (): User | null => {
    const username = localStorage.getItem(CURRENT_USER_KEY);
    if (!username) return null;
    
    // Fetch full user data including history
    const usersJson = localStorage.getItem(USERS_KEY);
    const users: StoredUser[] = usersJson ? JSON.parse(usersJson) : [];
    const user = users.find(u => u.username === username);
    
    return user ? { username: user.username, history: user.history || [] } : null;
  },

  // Login
  login: (username: string, password: string): Promise<User> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => { 
        const usersJson = localStorage.getItem(USERS_KEY);
        const users: StoredUser[] = usersJson ? JSON.parse(usersJson) : [];
        
        const user = users.find(u => u.username === username && u.password === password);
        
        if (user) {
          localStorage.setItem(CURRENT_USER_KEY, user.username);
          resolve({ username: user.username, history: user.history || [] });
        } else {
          reject(new Error("用户名或密码错误"));
        }
      }, 500);
    });
  },

  // Register
  register: (username: string, password: string): Promise<User> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const usersJson = localStorage.getItem(USERS_KEY);
        const users: StoredUser[] = usersJson ? JSON.parse(usersJson) : [];
        
        if (users.find(u => u.username === username)) {
          reject(new Error("用户名已存在"));
          return;
        }
        
        const newUser: StoredUser = { username, password, history: [] };
        users.push(newUser);
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
        localStorage.setItem(CURRENT_USER_KEY, username);
        
        resolve({ username, history: [] });
      }, 500);
    });
  },

  // Logout
  logout: () => {
    localStorage.removeItem(CURRENT_USER_KEY);
  },

  // Save History
  saveHistory: (username: string, item: QuizHistoryItem) => {
    const usersJson = localStorage.getItem(USERS_KEY);
    const users: StoredUser[] = usersJson ? JSON.parse(usersJson) : [];
    
    const userIndex = users.findIndex(u => u.username === username);
    if (userIndex !== -1) {
      if (!users[userIndex].history) users[userIndex].history = [];
      users[userIndex].history.push(item);
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }
  }
};