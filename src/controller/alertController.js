import pool from "../config/connectdb.js";

// 🔔 CREATE ALERT (internal use)
export const createAlert = async ({ userId, incidentId, truthId, type, message }) => {
  const result = await pool.query(
    `
    INSERT INTO alerts (user_id, incident_id, truth_id, type, message)
    VALUES ($1,$2,$3,$4,$5)
    RETURNING *
    `,
    [userId, incidentId, truthId, type, message]
  );

  // 🔥 REALTIME PUSH (socket globally attached)
  if (global.io) {
    global.io.to(userId).emit("new-alert", result.rows[0]);
  }

  return result.rows[0];
};

// 📥 GET USER ALERTS
export const getAlerts = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `
      SELECT *
      FROM alerts
      WHERE user_id=$1
      ORDER BY created_at DESC
      `,
      [userId]
    );

    res.status(200).json({ alerts: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ MARK ALERT AS READ
export const markRead = async (req, res) => {
  try {
    const alertId = req.params.id;

    await pool.query(
      `
      UPDATE alerts
      SET is_read=true
      WHERE id=$1
      `,
      [alertId]
    );

    res.json({ message: "Alert marked as read" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
