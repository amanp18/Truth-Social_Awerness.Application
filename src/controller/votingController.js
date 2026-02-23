import pool from "../config/connectdb.js";


const ROLE_FACTOR = {
  citizen: 1,
  responder: 1.5,
  ngo: 1.8,
  admin: 2
}

export const voteTruth = async (req, res) => {
  try {
    const { truthId } = req.params;
    const { vote_type, lat, lng } = req.body;
    const user = req.user;

    /* =========================
       1. BASIC VALIDATION
    ========================== */
    if (!vote_type) {
      return res.status(400).json({ message: "Missing vote_type" });
    }

    if (!lat || !lng) {
      return res.status(400).json({ message: "Latitude and longitude required" });
    }

    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng);

    if (isNaN(latNum) || isNaN(lngNum)) {
      return res.status(400).json({ message: "Invalid latitude or longitude" });
    }

    /* =========================
       2. FETCH DISTANCE
    ========================== */
    const distRes = await pool.query(
      `
      SELECT ST_Distance(
        location,
        ST_SetSRID(ST_MakePoint($1,$2),4326)::geography
      ) AS distance
      FROM truths
      WHERE id = $3
      `,
      [lngNum, latNum, truthId]
    );

    if (distRes.rows.length === 0) {
      return res.status(404).json({ message: "Truth not found" });
    }

    const distance = parseFloat(distRes.rows[0].distance);

    if (isNaN(distance)) {
      return res.status(500).json({ message: "Distance calculation failed" });
    }

    // Max allowed voting distance: 200km
    // if (distance > 200000) {
    //   return res.status(403).json({ message: "Too far to vote on this truth" });
    // }

    /* =========================
       3. CALCULATE VOTE WEIGHT
    ========================== */
    const trustScore = parseFloat(user.trust_score) || 0.5;

    const geo_factor = 1 / (1 + distance / 1000);

    const ROLE_FACTOR = {
      CIVILIAN: 1,
      RESPONDER: 1.5,
      NGO: 1.3,
      ADMIN: 2
    };

    const role_factor = ROLE_FACTOR[user.role] || 1;

    const vote_weight = trustScore * geo_factor * role_factor;

    if (isNaN(vote_weight)) {
      return res.status(500).json({ message: "Vote weight calculation failed" });
    }

    /* =========================
       4. PREVENT DUPLICATE VOTES
    ========================== */
    const existingVote = await pool.query(
      `
      SELECT id FROM truth_votes
      WHERE truth_id = $1 AND user_id = $2
      `,
      [truthId, user.id]
    );

    if (existingVote.rows.length > 0) {
      return res.status(409).json({ message: "You have already voted on this truth" });
    }

    /* =========================
       5. INSERT VOTE
    ========================== */
    await pool.query(
      `
      INSERT INTO truth_votes (
        truth_id,
        user_id,
        vote_type,
        vote_weight,
        created_at
      )
      VALUES ($1,$2,$3,$4,NOW())
      `,
      [truthId, user.id, vote_type, vote_weight]
    );

    /* =========================
       6. RECALCULATE CONFIDENCE
    ========================== */
    const calc = await pool.query(
      `
      SELECT
        SUM(CASE WHEN vote_type='CONFIRM' THEN vote_weight ELSE 0 END) AS confirm,
        SUM(CASE WHEN vote_type='DISPUTE' THEN vote_weight ELSE 0 END) AS dispute,
        SUM(vote_weight) AS total
      FROM truth_votes
      WHERE truth_id = $1
      `,
      [truthId]
    );

    const confirm = parseFloat(calc.rows[0].confirm) || 0;
    const dispute = parseFloat(calc.rows[0].dispute) || 0;
    const total = parseFloat(calc.rows[0].total) || 0;

    const confidence = total > 0 ? (confirm - dispute) / total : 0;

    /* =========================
       7. SET STATUS
    ========================== */
    let status = "LOW";
    if (confidence >= 0.9) status = "VERIFIED";
    else if (confidence >= 0.7) status = "HIGH";
    else if (confidence >= 0.3) status = "MEDIUM";

    /* =========================
       8. UPDATE TRUTH
    ========================== */
    await pool.query(
      `
      UPDATE truths
      SET confidence_score = $1,
          status = $2
      WHERE id = $3
      `,
      [confidence, status, truthId]
    );

    /* =========================
       9. RESPONSE
    ========================== */
    res.status(200).json({
      message: "Vote recorded successfully",
      vote_weight,
      confidence,
      status
    });

  } catch (err) {
    console.error("Vote error:", err);
    res.status(500).json({ message: "Vote failed" });
  }
};
export const getVotesForTruth = async (req, res) => {
  try {
    const { truthId } = req.params;
    const votesRes = await pool.query(
      `
      SELECT user_id, vote_type, vote_weight, created_at
      FROM truth_votes
      WHERE truth_id = $1 
      ORDER BY created_at DESC
      `,
      [truthId]
    );
    res.status(200).json({ votes: votesRes.rows });
  } catch (err) {
    console.error("Get votes error:", err);
    res.status(500).json({ message: "Failed to fetch votes" });
  }
};