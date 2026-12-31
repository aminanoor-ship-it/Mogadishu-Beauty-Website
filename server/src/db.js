import mysql from 'mysql2/promise';
import { config } from './config.js';

export const pool = mysql.createPool({ ...config.db, connectionLimit: 10, dateStrings: true, decimalNumbers: true });

export const query = async (sql, params) => (await pool.query(sql, params))[0];
export const one = async (sql, params) => (await query(sql, params))[0];

export async function transaction(work) {
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    const result = await work(async (sql, params) => (await db.query(sql, params))[0]);
    await db.commit();
    return result;
  } catch (err) {
    await db.rollback();
    throw err;
  } finally {
    db.release();
  }
}
