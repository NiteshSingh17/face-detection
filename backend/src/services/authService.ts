import jwt from "jsonwebtoken";
import { users } from "../config/database";
import { config } from "../config/environment";

export class AuthService {
  static async login(username: string, password: string) {
    if (!username || !password) {
      throw new Error("Username and password required");
    }

    const user = users.find((u) => u.username === username);
    if (!user) {
      throw new Error("Invalid credentials");
    }

    // Simple password comparison for testing (I used this just for demo)
    const isValid = user.password === password;

    if (!isValid) {
      throw new Error("Invalid credentials");
    }

    const token = jwt.sign(
      { userId: user.id, username: user.username },
      config.jwtSecret,
      { expiresIn: "7d" }
    );

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
    };
  }
}
