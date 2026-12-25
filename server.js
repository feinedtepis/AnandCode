const express = require('express');
const executeCpp = require('./executor');
const pool = require('./db');
const app=express();
app.use(express.json());
app.post('/execute', async (req, res)=>{
    try{
        const {code, input}=req.body;
        if (typeof code !== 'string' || !code.trim()){
            return res.status(400).json({
               error: "Source code is required"
            })
        }

        if (input !== undefined && typeof input !== 'string') {
            return res.status(400).json({
                error: "Input must be a string"
            });
        }

        const result = await executeCpp(code, input ?? '', 2000);

        res.json(result);
    }catch (err) {
        console.error(err);
        res.status(500).json({
            error:"Execution failed"
        });
    }
})
app.get('/problems', async (req, res) => {
    try {
        const search = req.query.search || '';

        const result = await pool.query(`
            SELECT id, title, difficulty, topics, link
            FROM problems
            WHERE title ILIKE $1
            ORDER BY title
            LIMIT 20
        `, [`%${search}%`]);

        res.json(result.rows);

    } catch (err) {
        console.error(err);
        res.status(500).json({
            error: 'Failed to retrieve problems'
        });
    }
});
app.get('/problems/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
            return res.status(400).json({
                error: 'Invalid problem ID'
            });
        }

        const result = await pool.query(`
            SELECT id, title, difficulty, description,
                   topics, acceptance_rate, link
            FROM problems
            WHERE id = $1
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Problem not found'
            });
        }

        res.json(result.rows[0]);

    } catch (err) {
        console.error(err);
        res.status(500).json({
            error: 'Failed to retrieve problem'
        });
    }
});
app.listen(3000, '127.0.0.1', ()=>{
    console.log("Server running on port 3000");
});
