import { Pool, QueryResult, PoolClient } from 'pg';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

// JSON fallback DB location inside workspace
const DB_FILE = path.resolve(process.cwd(), 'data/users_db.json');

function initJsonDb() {
  if (!fs.existsSync(path.dirname(DB_FILE))) {
    fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    // Create default admin user (password: admin123)
    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync('admin123', salt);
    const initialUsers = [
      {
        id: 1,
        email: 'admin@example.com',
        contact_number: '+923000000000',
        password: hashedPassword,
        name: 'Admin User',
        role: 'admin',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ];
    fs.writeFileSync(DB_FILE, JSON.stringify(initialUsers, null, 2), 'utf-8');
  }
}

function readUsers(): any[] {
  initJsonDb();
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeUsers(users: any[]) {
  fs.writeFileSync(DB_FILE, JSON.stringify(users, null, 2), 'utf-8');
}

// SQL Interpreter for the authentication and user queries
async function runJsonQuery(sql: string, params: any[]): Promise<any> {
  const queryStr = sql.trim().replace(/\s+/g, ' ');
  const users = readUsers();

  if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(queryStr)) {
    return { rows: [] };
  }

  // 1. SELECT id, email, contact_number, password, name, role FROM users WHERE email = $1 OR contact_number = $1
  if (queryStr.includes('email = $1 OR contact_number = $1')) {
    const val = params[0]?.toString().toLowerCase();
    const rows = users.filter((u: any) => 
      (u.email && u.email.toLowerCase() === val) || 
      (u.contact_number && u.contact_number === val)
    );
    return { rows: rows.map(u => ({
      id: u.id,
      email: u.email,
      contact_number: u.contact_number,
      password: u.password,
      name: u.name,
      role: u.role,
      created_at: u.created_at,
      updated_at: u.updated_at
    })) };
  }

  // 2. SELECT id FROM users WHERE email = $1
  if (queryStr.includes('SELECT id FROM users WHERE email = $1')) {
    const val = params[0]?.toString().toLowerCase();
    const rows = users.filter((u: any) => u.email && u.email.toLowerCase() === val);
    return { rows: rows.map(u => ({ id: u.id })) };
  }

  // 3. SELECT id FROM users WHERE contact_number = $1
  if (queryStr.includes('SELECT id FROM users WHERE contact_number = $1')) {
    const val = params[0]?.toString();
    const rows = users.filter((u: any) => u.contact_number && u.contact_number === val);
    return { rows: rows.map(u => ({ id: u.id })) };
  }

  // 4. INSERT INTO users (email, contact_number, password, name, role) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, contact_number, name, role
  if (queryStr.startsWith('INSERT INTO users')) {
    const email = params[0] || null;
    const contact_number = params[1];
    const password = params[2];
    const name = params[3];
    const role = params[4] || 'user';
    const nextId = users.length > 0 ? Math.max(...users.map((u: any) => u.id)) + 1 : 1;
    const newUser = {
      id: nextId,
      email,
      contact_number,
      password,
      name,
      role,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    users.push(newUser);
    writeUsers(users);
    return { rows: [{
      id: newUser.id,
      email: newUser.email,
      contact_number: newUser.contact_number,
      name: newUser.name,
      role: newUser.role
    }] };
  }

  // 5. SELECT id, email, contact_number, name, role, created_at FROM users WHERE id = $1
  // or SELECT id, email, contact_number, name, role, created_at, updated_at FROM users WHERE id = $1
  if (queryStr.includes('FROM users WHERE id = $1')) {
    const id = parseInt(params[0], 10);
    const rows = users.filter((u: any) => u.id === id);
    return { rows: rows.map(u => ({
      id: u.id,
      email: u.email,
      contact_number: u.contact_number,
      name: u.name,
      role: u.role,
      created_at: u.created_at,
      updated_at: u.updated_at
    })) };
  }

  // 6. UPDATE users SET name = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id, email, contact_number, name, role, created_at, updated_at
  if (queryStr.startsWith('UPDATE users SET name = $1')) {
    const name = params[0];
    const id = parseInt(params[1], 10);
    const userIndex = users.findIndex((u: any) => u.id === id);
    if (userIndex !== -1) {
      users[userIndex].name = name;
      users[userIndex].updated_at = new Date().toISOString();
      writeUsers(users);
      return { rows: [users[userIndex]] };
    }
    return { rows: [] };
  }

  // 7. UPDATE users SET role = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id, email, contact_number, name, role, created_at, updated_at
  if (queryStr.startsWith('UPDATE users SET role = $1')) {
    const role = params[0];
    const id = parseInt(params[1], 10);
    const userIndex = users.findIndex((u: any) => u.id === id);
    if (userIndex !== -1) {
      users[userIndex].role = role;
      users[userIndex].updated_at = new Date().toISOString();
      writeUsers(users);
      return { rows: [users[userIndex]] };
    }
    return { rows: [] };
  }

  // 8. SELECT id, email, contact_number, name, role, created_at, updated_at FROM users ORDER BY created_at DESC
  if (queryStr.includes('ORDER BY created_at DESC')) {
    const sorted = [...users].sort((a: any, b: any) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    return { rows: sorted.map(u => ({
      id: u.id,
      email: u.email,
      contact_number: u.contact_number,
      name: u.name,
      role: u.role,
      created_at: u.created_at,
      updated_at: u.updated_at
    })) };
  }

  // 9. DELETE FROM users WHERE id = $1 RETURNING id
  if (queryStr.startsWith('DELETE FROM users WHERE id = $1')) {
    const id = parseInt(params[0], 10);
    const userIndex = users.findIndex((u: any) => u.id === id);
    if (userIndex !== -1) {
      const deletedUser = users.splice(userIndex, 1)[0];
      writeUsers(users);
      return { rows: [{ id: deletedUser.id }] };
    }
    return { rows: [] };
  }

  console.warn("⚠️ Unhandled SQL fallback query:", sql);
  return { rows: [] };
}

const wrappedPool = {
  async query(text: string, params?: any[]): Promise<QueryResult<any>> {
    try {
      return await pool.query(text, params);
    } catch (error: any) {
      if (
        error.code === 'ECONNREFUSED' || 
        error.message?.includes('connect') || 
        error.message?.includes('connection')
      ) {
        return await runJsonQuery(text, params || []);
      }
      throw error;
    }
  },
  async connect(): Promise<any> {
    try {
      return await pool.connect();
    } catch (error: any) {
      if (
        error.code === 'ECONNREFUSED' || 
        error.message?.includes('connect') || 
        error.message?.includes('connection')
      ) {
        return {
          query: async (text: string, params?: any[]) => {
            return await runJsonQuery(text, params || []);
          },
          release: () => {}
        };
      }
      throw error;
    }
  },
  end: () => pool.end(),
};

export default wrappedPool;
