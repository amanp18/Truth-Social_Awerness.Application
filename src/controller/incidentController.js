// controllers/incidentController.js
import pool from "../config/connectdb.js";
import { createAlert } from "./alertController.js";

export const createIncident = async (req, res) => {
  try {
    const { truth_id, severity } = req.body;

    if (!truth_id || !severity) {
      return res.status(400).json({ message: "truth_id and severity required" });
    }

    // 1️⃣ Fetch truth
    const truthResult = await pool.query(
      `SELECT text, category, location, status
       FROM truths
       WHERE id = $1`,
      [truth_id]
    );

    if (!truthResult.rows.length) {
      return res.status(404).json({ message: "Truth not found" });
    }

    const truth = truthResult.rows[0];

    // 2️⃣ Only VERIFIED truths can create incidents
    if (truth.status !== "VERIFIED") {
      return res.status(400).json({ message: "Truth not verified" });
    }

    // 3️⃣ Create incident
    const title = `${truth.category} reported nearby`;

    const incidentResult = await pool.query(
      `
      INSERT INTO incidents
      (title, description, location, severity, status, created_from_truth, truth_id)
      VALUES ($1,$2,$3,$4,'PENDING',true,$5)
      RETURNING *
      `,
      [
        title,
        truth.text,
        truth.location,
        severity,
        truth_id
      ]
    );

    const incident = incidentResult.rows[0];
    const truthId = truth_id;
    const type = "TRUTH_VERIFIED";
    // 4️⃣ Alert creator (TEMP MVP)
    if (req.user?.id) {
      await createAlert({
        userId: req.user.id,
        incidentId: incident.id,
        truthId: truthId,
        type: type,
        message: "Incident created from verified truth"
      });
    }

    res.status(201).json({ incident });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};



export const updateIncidentStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const { id } = req.params;

    const allowedStatuses = [
      "PENDING",
      "VERIFIED",
      "IN_PROGRESS",
      "RESOLVED"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    // RBAC
    const role = req.user.role;
    console.log("User role:", role);


    if (
      (status === "VERIFIED" || status === "IN_PROGRESS") &&
      !['responder', 'admin', 'volunteer'].includes(role)
    ) {
      return res.status(403).json({ error: "Not allowed" });
    }

    if (status === "RESOLVED" && !["admin"].includes(role)) {
      return res.status(403).json({ error: "Only admin can resolve incident" });
    }

    const result = await pool.query(
      `UPDATE incidents
       SET status = $1
       WHERE id = $2
       RETURNING *`,
      [status, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Incident not found" });
    }

    const truthId = result.rows[0].truth_id;
     const userId = req.user.id;
    const incidentId = id;
    const type = "INCIDENT_UPDATE";
    // Notify reporter about status change
    await createAlert({
      userId: userId,
        incidentId: incidentId,
        truthId: truthId,
        type: type,
        message: "Incident has been updated to " + status
    });



    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update status" });
  }
};


export const listIncidents = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, title, severity, status, created_at
       FROM incidents
       ORDER BY created_at DESC`
    );

    const count = result.rows.length;

    res.json({ count, incidents: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch incidents" });
  }
};
