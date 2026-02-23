import pool from '../config/connectdb.js'

export const createTruth = async (req, res) => {
  try {
    const { text, category, lat, lng } = req.body
    const userId = req.user.id

    if (!lat || !lng) {
      return res.status(400).json({ message: 'Location required' })
    }
    if (!text || !category) {
      return res.status(400).json({ message: "Please provide text and category" })
    }
    if (req.files.length > 5) {
      return res.status(400).json({ message: "Max 5 media allowed" })
    }

    let media = []

    if (req.files && req.files.length > 0) {
      media = req.files.map(file => ({
        url: `${req.protocol}://${req.get('host')}/${file.path.replace(/\\/g, '/')}`,
        type: file.mimetype.startsWith('video') ? 'video' : 'image'
      }))
    }


    const query = `
      INSERT INTO truths
      (user_id, text, category, media, location)
      VALUES (
        $1,$2,$3,$4,
        ST_SetSRID(ST_MakePoint($5,$6),4326)::geography
      )
      RETURNING *
    `

    const values = [
      userId,
      text,
      category,
      JSON.stringify(media),
      lng,
      lat
    ]

    const result = await pool.query(query, values)
    res.status(201).json({ message: "Truth submitted successfully", truth: result.rows[0] })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Server error' })
  }
}

export const GeoMap = async (req, res) => {
  try {
    const { lat, lng, radius = 90000000 } = req.query;
    if (!lat || !lng) {
      return res.status(400).json({ message: "Please provide latitude and longitude" })
    }
    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng);
    const radiusNum = parseInt(radius);

    if (isNaN(latNum) || isNaN(lngNum) || isNaN(radiusNum)) {
      return res.status(400).json({ message: "Invalid geo parameters" });
    }
    const query = `
      SELECT *,
       id,
        text,
        category,
        media,
        ST_Y(location::geometry) AS lat,
        ST_X(location::geometry) AS lng,
      ST_Distance(
        location,
        ST_SetSRID(ST_MakePoint($1,$2),4326)::geography
      ) AS distance
      FROM truths
      WHERE ST_DWithin(
        location,
        ST_SetSRID(ST_MakePoint($1,$2),4326)::geography,
        $3
      )
      ORDER BY created_at DESC
    `
   const values = [lngNum, latNum, radiusNum];
    const result = await pool.query(query, values)
    const totalresults = result.rows.length;
    res.status(200).json({ totalresults, truths: result.rows })

  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server Error" })


  }
}
export const getTruthById = async (req, res) => {
  try {
    const truthId = req.params.id;
    if (!truthId) {
      return res.status(400).json({ message: "Please provide truth id" })
    }
    const result = await pool.query("SELECT * FROM truths WHERE id=$1", [truthId])
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Truth  not found" })
    }
    res.status(200).json({ truth: result.rows[0] })
  } catch (error) {
    console.log(error)
    res.status(500).json({ message: "Server Error" })
  }

}
export const deleteTruth = async (req, res) => {
  try {
    const truthId = req.params.id;

    if (!truthId) {
      return res.status(404).json({ message: "Please provide truth id" })
    }
    const deleteQuery = 'DELETE FROM truths WHERE id=$1 RETURNING *';
    const result = await pool.query(deleteQuery, [truthId])
    res.status(200).json({ message: "Truth deleted successfully", truth: result.rows[0] })
  } catch (error) {
    console.log(error)
    res.status(500).json({ message: "Server Error" })
  }

}


export const getAllTruths = async (req, res) => {
  try {
    const query = `
      SELECT
        id,
        user_id,
        text,
        category,
        media,
        ST_Y(location::geometry) AS lat,
        ST_X(location::geometry) AS lng,
        created_at
      FROM truths
      ORDER BY created_at DESC
    `;

    const result = await pool.query(query);
    const totalresults = result.rows.length;
    res.status(200).json({ totalresults, truths: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server Error" });
  }
};



export const updateTruth = async (req, res) => {
  try {
    const truthId = req.params.id;
    console.log(req.body);
    const { text, category, lat, lng } = req.body;


    // Fetch existing truth
    const existing = await pool.query("SELECT * FROM truths WHERE id=$1", [truthId]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ message: "Truth not found" });
    }

    // Prepare media
    let media = existing.rows[0].media || [];
    if (req.files && req.files.length > 0) {
      // append new uploads
      const newMedia = req.files.map(file => ({
        url: `${req.protocol}://${req.get('host')}/${file.path}`.replace(/\\/g, '/'),
        type: file.mimetype.startsWith('video') ? 'video' : 'image'
      }));
      media = [...media, ...newMedia];
    }

    // Location update if provided
    let locationQuery = "";
    const values = [text || existing.rows[0].text, category || existing.rows[0].category, JSON.stringify(media)];

    if (lat && lng) {
      const latNum = parseFloat(lat);
      const lngNum = parseFloat(lng);
      if (isNaN(latNum) || isNaN(lngNum)) {
        return res.status(400).json({ message: "Invalid latitude or longitude" });
      }
      locationQuery = ", location = ST_SetSRID(ST_MakePoint($4,$5),4326)::geography";
      values.push(lngNum, latNum);
    }

    values.push(truthId); // $6 if location updated, $4 if not
    const updateQuery = `
      UPDATE truths
      SET text = $1,
          category = $2,
          media = $3
          ${locationQuery || ""}
      WHERE id = $${lat && lng ? 6 : 4}
      RETURNING *
    `;

    const result = await pool.query(updateQuery, values);
    res.status(200).json({ message: "Truth updated successfully", truth: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server Error" });
  }
};
