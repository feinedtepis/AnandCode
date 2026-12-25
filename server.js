const express = require('express');
const executeCpp = require('./executor');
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
app.listen(3000, '127.0.0.1', ()=>{
    console.log("Server running on port 3000");
});
