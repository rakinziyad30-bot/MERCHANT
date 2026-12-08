import mysql from "mysql2/promise";
import { env } from "./env.js";

const db = mysql.createPool({
  host: env.dbHost,
  port: env.dbPort,
  user: env.dbUser,
  password: env.dbPassword,
  database: env.dbName,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true,
  ...(env.dbSsl
    ? {
        ssl: {
          rejectUnauthorized: env.dbSslRejectUnauthorized,
        },
      }
    : {}),
});

export default db;
